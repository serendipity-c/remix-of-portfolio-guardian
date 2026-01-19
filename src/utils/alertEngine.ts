import { 
  SourceType, 
  SourceWeightConfig, 
  AlertScoring, 
  Alert, 
  AlertTriggerType,
  PushRuleConfig,
  UserPreferences,
  PushThresholds,
  Stock,
  NewsItem
} from '@/types/stock';
import { 
  DEFAULT_SOURCE_WEIGHTS, 
  DEFAULT_PUSH_THRESHOLDS,
  TOP_BROKERS,
  TOP_INFLUENCERS,
  MAJOR_NEWS_SOURCES 
} from '@/config/alertWeights';

interface AlertInput {
  type: Alert['type'];
  triggerType: AlertTriggerType;
  sourceType: SourceType;
  stockSymbol: string;
  message: string;
  timestamp: Date;
  rawValue?: number;
  threshold?: number;
  relatedSources?: string[];
  verified?: boolean;
}

interface EvaluationResult {
  shouldPush: boolean;
  severity: Alert['severity'];
  scoring: AlertScoring;
  suggestedAction?: string;
}

// 计算信息源权重
export function calculateSourceWeight(
  sourceType: SourceType,
  sourceWeights: Record<SourceType, SourceWeightConfig> = DEFAULT_SOURCE_WEIGHTS
): number {
  const config = sourceWeights[sourceType];
  return config?.baseWeight ?? 0.5;
}

// 计算时效衰减
export function calculateTimeDecay(
  timestamp: Date,
  sourceType: SourceType,
  sourceWeights: Record<SourceType, SourceWeightConfig> = DEFAULT_SOURCE_WEIGHTS
): number {
  const config = sourceWeights[sourceType];
  const hoursOld = (Date.now() - new Date(timestamp).getTime()) / (1000 * 60 * 60);
  const decay = Math.max(1 - config.timeDecayRate * hoursOld, 0);
  return Math.max(decay, config.minWeight / config.baseWeight);
}

// 计算多源一致性加成
export function calculateConsistencyBonus(
  relatedSources: string[] = [],
  verified: boolean = false,
  sourceType: SourceType,
  sourceWeights: Record<SourceType, SourceWeightConfig> = DEFAULT_SOURCE_WEIGHTS
): number {
  const config = sourceWeights[sourceType];
  let bonus = 0;
  
  // 多源验证加成
  if (verified) {
    bonus += config.verificationBonus;
  }
  
  // 相关信息源数量加成
  if (relatedSources.length > 1) {
    bonus += Math.min(relatedSources.length * 0.05, 0.2);
  }
  
  return bonus;
}

// 计算与用户持仓相关度
export function calculateRelevanceScore(
  stockSymbol: string,
  userStocks: string[] = [],
  userPreferences?: UserPreferences
): number {
  let score = 0.5; // 基础分
  
  // 用户持仓股票
  if (userStocks.includes(stockSymbol)) {
    score = 1.0;
  }
  
  // 用户偏好股票
  if (userPreferences?.preferredStocks?.includes(stockSymbol)) {
    score = Math.max(score, 0.9);
  }
  
  return score;
}

// 计算用户偏好匹配度
export function calculateUserPreferenceScore(
  triggerType: AlertTriggerType,
  sourceType: SourceType,
  userPreferences?: UserPreferences
): number {
  if (!userPreferences) return 1.0;
  
  let score = 1.0;
  
  // 根据风险偏好调整
  switch (userPreferences.riskTolerance) {
    case 'conservative':
      // 保守型：偏好官方来源
      if (['company_announcement', 'regulatory_notice', 'market_data'].includes(sourceType)) {
        score *= 1.2;
      }
      if (['rumor', 'normal_influencer'].includes(sourceType)) {
        score *= 0.5;
      }
      break;
    case 'aggressive':
      // 激进型：接受更多信息
      if (['rumor', 'top_influencer', 'normal_influencer'].includes(sourceType)) {
        score *= 1.1;
      }
      break;
  }
  
  // 根据推送强度调整
  switch (userPreferences.pushIntensity) {
    case 'low':
      score *= 0.7;
      break;
    case 'high':
      score *= 1.3;
      break;
  }
  
  return Math.min(score, 1.5);
}

// 综合评估函数
export function evaluateAlert(
  input: AlertInput,
  userStocks: string[] = [],
  userPreferences?: UserPreferences,
  pushRules?: PushRuleConfig,
  sourceWeights: Record<SourceType, SourceWeightConfig> = DEFAULT_SOURCE_WEIGHTS,
  pushThresholds: PushThresholds = DEFAULT_PUSH_THRESHOLDS
): EvaluationResult {
  // 1. 计算各项得分
  const sourceWeight = calculateSourceWeight(input.sourceType, sourceWeights);
  const timeDecay = calculateTimeDecay(input.timestamp, input.sourceType, sourceWeights);
  const consistencyBonus = calculateConsistencyBonus(
    input.relatedSources, 
    input.verified, 
    input.sourceType, 
    sourceWeights
  );
  const relevanceScore = calculateRelevanceScore(input.stockSymbol, userStocks, userPreferences);
  const userPreferenceScore = calculateUserPreferenceScore(
    input.triggerType, 
    input.sourceType, 
    userPreferences
  );
  
  // 2. 计算基础分数（基于触发阈值）
  let baseScore = 0.5;
  if (input.rawValue !== undefined && input.threshold !== undefined) {
    const exceedRatio = Math.abs(input.rawValue) / input.threshold;
    baseScore = Math.min(exceedRatio * 0.5, 1.0);
  }
  
  // 3. 综合计算最终得分
  const finalScore = Math.min(
    baseScore * 
    sourceWeight * 
    timeDecay * 
    (1 + consistencyBonus) * 
    relevanceScore * 
    userPreferenceScore,
    1.0
  );
  
  // 4. 收集触发因素
  const factors: string[] = [];
  if (baseScore >= 0.7) factors.push('超阈值');
  if (sourceWeight >= 0.8) factors.push('高权重来源');
  if (consistencyBonus > 0) factors.push('多源验证');
  if (relevanceScore >= 0.9) factors.push('高相关度');
  if (timeDecay >= 0.9) factors.push('时效性强');
  
  const scoring: AlertScoring = {
    baseScore,
    sourceWeight,
    timeDecay,
    consistencyBonus,
    relevanceScore,
    userPreferenceScore,
    finalScore,
    factors
  };
  
  // 5. 确定是否推送
  const shouldPush = finalScore >= pushThresholds.info;
  
  // 6. 确定严重程度
  const severity = determineSeverity(finalScore, pushThresholds);
  
  // 7. 生成建议操作
  const suggestedAction = generateSuggestedAction(input.triggerType, severity);
  
  return {
    shouldPush,
    severity,
    scoring,
    suggestedAction
  };
}

// 根据得分确定严重程度
export function determineSeverity(
  finalScore: number,
  thresholds: PushThresholds = DEFAULT_PUSH_THRESHOLDS
): Alert['severity'] {
  if (finalScore >= thresholds.critical) return 'critical';
  if (finalScore >= thresholds.warning) return 'warning';
  return 'info';
}

// 生成建议操作
export function generateSuggestedAction(
  triggerType: AlertTriggerType,
  severity: Alert['severity']
): string | undefined {
  const actions: Record<AlertTriggerType, Record<Alert['severity'], string>> = {
    price_surge: {
      critical: '建议关注是否需要止盈',
      warning: '关注涨势持续性',
      info: '持续观察'
    },
    price_drop: {
      critical: '建议评估是否需要止损',
      warning: '关注支撑位',
      info: '持续观察'
    },
    volume_spike: {
      critical: '异常放量，建议重点关注',
      warning: '成交活跃，关注后续走势',
      info: '量能提升'
    },
    earnings_report: {
      critical: '财报重大变化，立即分析',
      warning: '财报发布，建议关注',
      info: '财报已发布'
    },
    management_change: {
      critical: '重大人事变动',
      warning: '管理层变动',
      info: '人事调整'
    },
    merger_acquisition: {
      critical: '重大并购事件',
      warning: '并购相关消息',
      info: '并购传闻'
    },
    policy_change: {
      critical: '重大政策变化',
      warning: '政策调整',
      info: '政策动态'
    },
    market_sentiment: {
      critical: '市场情绪剧烈波动',
      warning: '市场情绪变化',
      info: '情绪信号'
    },
    sector_trend: {
      critical: '板块异动明显',
      warning: '板块走强/走弱',
      info: '板块联动'
    },
    tech_breakout: {
      critical: '突破关键阻力位',
      warning: '接近阻力位',
      info: '技术信号'
    },
    tech_breakdown: {
      critical: '跌破关键支撑位',
      warning: '接近支撑位',
      info: '技术信号'
    },
    macd_signal: {
      critical: 'MACD金叉/死叉',
      warning: 'MACD即将交叉',
      info: 'MACD变化'
    },
    rsi_signal: {
      critical: 'RSI极端区域',
      warning: 'RSI超买/超卖',
      info: 'RSI变化'
    },
    institutional_trade: {
      critical: '大额机构交易',
      warning: '机构买卖',
      info: '机构动向'
    },
    shareholder_change: {
      critical: '重大股东变动',
      warning: '股东增减持',
      info: '股东动态'
    },
    geopolitical: {
      critical: '重大地缘事件',
      warning: '地缘风险',
      info: '国际动态'
    },
    macro_economic: {
      critical: '重大经济数据',
      warning: '经济指标发布',
      info: '宏观信息'
    },
    general: {
      critical: '重要信息',
      warning: '相关信息',
      info: '信息更新'
    }
  };
  
  return actions[triggerType]?.[severity];
}

// 判断信息源类型
export function determineSourceType(
  source: string,
  type: NewsItem['type']
): SourceType {
  // 公告类
  if (type === 'announcement') {
    if (source.includes('监管') || source.includes('证监会') || source.includes('交易所')) {
      return 'regulatory_notice';
    }
    return 'company_announcement';
  }
  
  // 券商类
  if (type === 'broker') {
    if (TOP_BROKERS.some(b => source.includes(b))) {
      return 'top_broker';
    }
    return 'normal_broker';
  }
  
  // 大V类
  if (type === 'influencer') {
    if (TOP_INFLUENCERS.some(i => source.includes(i))) {
      return 'top_influencer';
    }
    return 'normal_influencer';
  }
  
  // 传闻类
  if (type === 'rumor') {
    return 'rumor';
  }
  
  // 新闻类
  if (type === 'news') {
    if (MAJOR_NEWS_SOURCES.some(s => source.includes(s))) {
      return 'major_news';
    }
    return 'minor_news';
  }
  
  return 'minor_news';
}

// 评估价格变化是否触发推送
export function evaluatePriceChange(
  stock: Stock,
  rules: PushRuleConfig
): AlertInput | null {
  if (!rules.priceChange.enabled) return null;
  
  const threshold = rules.priceChange.customThreshold ?? rules.priceChange.defaultThreshold;
  const absChange = Math.abs(stock.changePercent);
  
  if (absChange >= threshold) {
    return {
      type: 'price',
      triggerType: stock.changePercent > 0 ? 'price_surge' : 'price_drop',
      sourceType: 'market_data',
      stockSymbol: stock.symbol,
      message: `${stock.name}(${stock.symbol}) ${stock.changePercent > 0 ? '上涨' : '下跌'} ${absChange.toFixed(2)}%`,
      timestamp: stock.lastUpdate,
      rawValue: absChange,
      threshold
    };
  }
  
  return null;
}

// 评估成交量变化是否触发推送
export function evaluateVolumeChange(
  stock: Stock,
  avgVolume: number,
  rules: PushRuleConfig
): AlertInput | null {
  if (!rules.volumeChange.enabled) return null;
  
  const volumeRatio = stock.volume / avgVolume;
  
  if (volumeRatio >= rules.volumeChange.historicalMultiple) {
    return {
      type: 'volume',
      triggerType: 'volume_spike',
      sourceType: 'market_data',
      stockSymbol: stock.symbol,
      message: `${stock.name}(${stock.symbol}) 成交量异常，为均量的 ${volumeRatio.toFixed(1)} 倍`,
      timestamp: stock.lastUpdate,
      rawValue: volumeRatio,
      threshold: rules.volumeChange.historicalMultiple
    };
  }
  
  return null;
}

// 评估股东增减持是否触发推送
export function evaluateShareholderChange(
  symbol: string,
  stockName: string,
  holderName: string,
  holderType: string,
  direction: 'IN' | 'DE',
  changeRatio: number,
  avgPrice: number,
  rules: PushRuleConfig
): AlertInput | null {
  if (!rules.institutionalActivity.enabled || !rules.institutionalActivity.shareholderChange) {
    return null;
  }

  // 变动比例超过0.1%才触发
  if (Math.abs(changeRatio) < 0.1) return null;

  const typeLabel = holderType === '高管' ? '高管' : '大股东';
  const directionLabel = direction === 'IN' ? '增持' : '减持';
  const severity = Math.abs(changeRatio) > 1 ? '大额' : '';

  return {
    type: 'institutional',
    triggerType: 'shareholder_change',
    sourceType: 'market_data',
    stockSymbol: symbol,
    message: `${stockName}(${symbol}) ${typeLabel}${holderName}${severity}${directionLabel} ${Math.abs(changeRatio).toFixed(2)}%，均价${avgPrice.toFixed(2)}元`,
    timestamp: new Date(),
    rawValue: Math.abs(changeRatio),
    threshold: 0.1
  };
}

// 评估大宗交易是否触发推送
export function evaluateBlockTrade(
  symbol: string,
  stockName: string,
  amount: number, // 万元
  price: number,
  currentPrice: number,
  buyer: string,
  seller: string,
  rules: PushRuleConfig
): AlertInput | null {
  if (!rules.institutionalActivity.enabled) return null;

  // 金额超过阈值才触发（默认500万）
  const threshold = rules.institutionalActivity.largeTradeThreshold || 500;
  if (amount < threshold) return null;

  const premium = ((price - currentPrice) / currentPrice) * 100;
  const premiumLabel = premium > 0 ? `溢价${premium.toFixed(1)}%` 
    : premium < -3 ? `折价${Math.abs(premium).toFixed(1)}%` 
    : '平价';

  return {
    type: 'institutional',
    triggerType: 'institutional_trade',
    sourceType: 'market_data',
    stockSymbol: symbol,
    message: `${stockName}(${symbol}) 大宗交易 ${(amount / 10000).toFixed(2)}亿元，${premiumLabel}成交`,
    timestamp: new Date(),
    rawValue: amount,
    threshold
  };
}

// 评估融资融券变化是否触发推送
export function evaluateMarginChange(
  symbol: string,
  stockName: string,
  rzChange: number, // 融资净变化（亿）
  rqChange: number, // 融券净变化（亿）
  rules: PushRuleConfig
): AlertInput | null {
  if (!rules.institutionalActivity.enabled) return null;

  // 融资变化超过1亿才触发
  const threshold = 1;
  if (Math.abs(rzChange) < threshold && Math.abs(rqChange) < threshold) {
    return null;
  }

  let message = '';
  let triggerType: AlertTriggerType = 'institutional_trade';

  if (Math.abs(rzChange) >= threshold) {
    const direction = rzChange > 0 ? '净买入' : '净偿还';
    message = `${stockName}(${symbol}) 融资${direction} ${Math.abs(rzChange).toFixed(2)}亿`;
  } else if (Math.abs(rqChange) >= threshold) {
    const direction = rqChange > 0 ? '净卖出' : '净归还';
    message = `${stockName}(${symbol}) 融券${direction} ${Math.abs(rqChange).toFixed(2)}亿`;
  }

  return {
    type: 'institutional',
    triggerType,
    sourceType: 'market_data',
    stockSymbol: symbol,
    message,
    timestamp: new Date(),
    rawValue: Math.abs(rzChange) + Math.abs(rqChange),
    threshold
  };
}

// 邮件发送回调类型
export type EmailSendCallback = (alert: Alert) => Promise<boolean>;

// 批量评估并生成警报
export function processAlerts(
  inputs: AlertInput[],
  userStocks: string[] = [],
  userPreferences?: UserPreferences,
  pushRules?: PushRuleConfig,
  sourceWeights?: Record<SourceType, SourceWeightConfig>,
  pushThresholds?: PushThresholds,
  emailCallback?: EmailSendCallback  // 新增：邮件发送回调
): Alert[] {
  const alerts: Alert[] = [];

  for (const input of inputs) {
    const result = evaluateAlert(
      input,
      userStocks,
      userPreferences,
      pushRules,
      sourceWeights,
      pushThresholds
    );

    if (result.shouldPush) {
      const alert: Alert = {
        id: `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        stockSymbol: input.stockSymbol,
        message: input.message,
        type: input.type,
        triggerType: input.triggerType,
        severity: result.severity,
        timestamp: input.timestamp,
        read: false,
        scoring: result.scoring,
        actionable: result.severity !== 'info',
        suggestedAction: result.suggestedAction
      };

      alerts.push(alert);

      // 如果提供了邮件回调，异步发送邮件
      if (emailCallback) {
        // 只对 warning 和 critical 级别的预警发送邮件
        if (alert.severity === 'warning' || alert.severity === 'critical') {
          // 异步发送，不阻塞主流程
          emailCallback(alert).catch(error => {
            console.error('发送预警邮件失败:', error);
          });
        }
      }
    }
  }

  // 按最终得分排序
  return alerts.sort((a, b) =>
    (b.scoring?.finalScore ?? 0) - (a.scoring?.finalScore ?? 0)
  );
}
