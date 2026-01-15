/**
 * 市场信号处理服务
 * 用于捕捉市场观点集中度、机构关注方向以及重大财经新闻事件
 * 所有内容仅用于生成"是否值得关注"的信号，不展示原文
 */

import { 
  MarketSignal, 
  MarketSignalType, 
  SentimentDirection, 
  SignalStrength,
  SignalAggregation,
  SignalProcessingConfig 
} from '@/types/stock';
import { SECTOR_LIST } from '@/config/alertWeights';

// 默认信号处理配置
export const DEFAULT_SIGNAL_CONFIG: SignalProcessingConfig = {
  minResonanceCount: 2,
  resonanceTimeWindow: 120, // 2小时
  minConfidenceScore: 0.3,
  enableMarketView: true,
  enableBrokerFocus: true,
  enableFinanceNews: true,
  strengthWeights: {
    low: 0.3,
    medium: 0.6,
    high: 1.0
  }
};

// 股票代码正则
const STOCK_CODE_REGEX = /[036]\d{5}/g;
const STOCK_CODE_WITH_SUFFIX_REGEX = /[036]\d{5}\.(SH|SZ)/gi;

// 情绪关键词
const SENTIMENT_KEYWORDS = {
  bullish: ['看涨', '看好', '买入', '加仓', '增持', '推荐', '强推', '利好', '上涨', '突破', '龙头', '机会', '布局', '金股', '首推'],
  bearish: ['看跌', '减仓', '卖出', '减持', '风险', '回调', '下跌', '利空', '谨慎', '规避', '警惕', '调整', '压力', '破位'],
};

// 行业关键词映射
const SECTOR_KEYWORDS: Record<string, string[]> = {
  '新能源': ['新能源', '光伏', '风电', '储能', '锂电', '电池', '清洁能源', '碳中和'],
  '人工智能': ['人工智能', 'AI', 'ChatGPT', '大模型', '算力', '智能', '机器学习', '深度学习', 'GPU'],
  '半导体': ['半导体', '芯片', '集成电路', '晶圆', '封测', '光刻', '国产替代', 'EDA'],
  '医药生物': ['医药', '生物', '创新药', '疫苗', 'CXO', '医疗', '制药', '生物医药'],
  '消费': ['消费', '白酒', '食品', '饮料', '零售', '餐饮', '品牌', '内需'],
  '金融': ['银行', '保险', '券商', '金融', '证券', '基金', '资管'],
  '房地产': ['房地产', '地产', '房企', '楼市', '住房', '物业'],
  '军工': ['军工', '国防', '航空', '航天', '军用', '兵器', '船舶'],
  '汽车': ['汽车', '新能源车', '电动车', '整车', '零部件', '智能驾驶'],
  '通信': ['通信', '5G', '6G', '网络', '运营商', '设备商'],
  '有色金属': ['有色', '金属', '黄金', '白银', '铜', '铝', '锂', '钴', '稀土'],
  '化工': ['化工', '化学', '材料', '塑料', '橡胶', '农药', '化肥'],
};

// 重大事件关键词（用于识别市场级事件）
const MAJOR_EVENT_KEYWORDS = [
  '央行', '降息', '降准', '加息', 'LPR', '货币政策', '财政政策',
  '证监会', '监管', '注册制', 'IPO', '退市',
  '国务院', '政策', '改革', '刺激', '补贴',
  '贸易战', '关税', '制裁', '地缘', '冲突',
  'GDP', 'CPI', 'PMI', '就业', '通胀', '利率',
  '北向资金', '外资', '流入', '流出',
];

/**
 * 从文本中提取股票代码
 */
export function extractStockCodes(text: string): string[] {
  const codes = new Set<string>();
  
  // 匹配带后缀的代码
  const withSuffix = text.match(STOCK_CODE_WITH_SUFFIX_REGEX) || [];
  withSuffix.forEach(code => codes.add(code.toUpperCase()));
  
  // 匹配纯数字代码并添加后缀
  const pureNumbers = text.match(STOCK_CODE_REGEX) || [];
  pureNumbers.forEach(code => {
    if (code.startsWith('6')) {
      codes.add(`${code}.SH`);
    } else {
      codes.add(`${code}.SZ`);
    }
  });
  
  return Array.from(codes);
}

/**
 * 从文本中提取关联行业
 */
export function extractSectors(text: string): string[] {
  const sectors = new Set<string>();
  
  for (const [sector, keywords] of Object.entries(SECTOR_KEYWORDS)) {
    for (const keyword of keywords) {
      if (text.includes(keyword)) {
        sectors.add(sector);
        break;
      }
    }
  }
  
  return Array.from(sectors);
}

/**
 * 从文本中提取关键词
 */
export function extractKeywords(text: string, limit: number = 5): string[] {
  const allKeywords = [
    ...SENTIMENT_KEYWORDS.bullish,
    ...SENTIMENT_KEYWORDS.bearish,
    ...MAJOR_EVENT_KEYWORDS,
    ...Object.values(SECTOR_KEYWORDS).flat(),
  ];
  
  const found = allKeywords.filter(kw => text.includes(kw));
  return found.slice(0, limit);
}

/**
 * 分析文本情绪方向
 */
export function analyzeSentiment(text: string): { sentiment: SentimentDirection; score: number } {
  let bullishCount = 0;
  let bearishCount = 0;
  
  SENTIMENT_KEYWORDS.bullish.forEach(kw => {
    if (text.includes(kw)) bullishCount++;
  });
  
  SENTIMENT_KEYWORDS.bearish.forEach(kw => {
    if (text.includes(kw)) bearishCount++;
  });
  
  const total = bullishCount + bearishCount;
  if (total === 0) {
    return { sentiment: 'neutral', score: 0.5 };
  }
  
  const bullishRatio = bullishCount / total;
  
  if (bullishRatio > 0.6) {
    return { sentiment: 'bullish', score: bullishRatio };
  } else if (bullishRatio < 0.4) {
    return { sentiment: 'bearish', score: 1 - bullishRatio };
  }
  
  return { sentiment: 'neutral', score: 0.5 };
}

/**
 * 判断是否为重大事件
 */
export function isMajorEvent(text: string): boolean {
  let matchCount = 0;
  for (const keyword of MAJOR_EVENT_KEYWORDS) {
    if (text.includes(keyword)) {
      matchCount++;
      if (matchCount >= 2) return true;
    }
  }
  return false;
}

/**
 * 计算信号强度
 */
export function calculateStrength(
  text: string,
  relatedStocks: string[],
  relatedSectors: string[],
  isMajor: boolean
): SignalStrength {
  let score = 0;
  
  // 关联股票数量
  if (relatedStocks.length > 0) score += 1;
  if (relatedStocks.length > 2) score += 1;
  
  // 关联行业数量
  if (relatedSectors.length > 0) score += 1;
  if (relatedSectors.length > 1) score += 1;
  
  // 重大事件
  if (isMajor) score += 2;
  
  // 文本长度（更长通常更详细）
  if (text.length > 100) score += 1;
  
  if (score >= 5) return 'high';
  if (score >= 2) return 'medium';
  return 'low';
}

/**
 * 生成简要结论
 */
export function generateConclusion(
  type: MarketSignalType,
  sentiment: SentimentDirection,
  strength: SignalStrength,
  relatedSectors: string[]
): string {
  const strengthLabel = { low: '', medium: '明显', high: '显著' }[strength];
  const sentimentLabel = { bullish: '偏多', bearish: '偏空', neutral: '中性' }[sentiment];
  
  const sectorPart = relatedSectors.length > 0 
    ? `${relatedSectors.slice(0, 2).join('、')}` 
    : '市场';
  
  switch (type) {
    case 'market_view':
      return `${sectorPart}观点${strengthLabel}${sentimentLabel}`;
    case 'broker_focus':
      return `机构关注${sectorPart}${strength === 'high' ? '度上升' : ''}`;
    case 'finance_news':
      return `${sectorPart}相关${strength === 'high' ? '重大' : ''}事件`;
  }
}

/**
 * 从券商研报创建信号
 */
export function createSignalFromBrokerReport(report: {
  broker: string;
  title: string;
  summary: string;
  rating?: string;
  industry?: string;
}): MarketSignal {
  const text = `${report.title} ${report.summary}`;
  const relatedStocks = extractStockCodes(text);
  const relatedSectors = report.industry 
    ? [report.industry, ...extractSectors(text)]
    : extractSectors(text);
  const keywords = extractKeywords(text);
  const { sentiment, score } = analyzeSentiment(text);
  const isMajor = isMajorEvent(text);
  const strength = calculateStrength(text, relatedStocks, relatedSectors, isMajor);
  
  // 根据评级调整情绪
  let adjustedSentiment = sentiment;
  if (report.rating) {
    if (['买入', '强推', '推荐', '增持'].includes(report.rating)) {
      adjustedSentiment = 'bullish';
    } else if (['卖出', '减持', '回避'].includes(report.rating)) {
      adjustedSentiment = 'bearish';
    }
  }
  
  return {
    id: `broker-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'broker_focus',
    relatedStocks: [...new Set(relatedStocks)],
    relatedSectors: [...new Set(relatedSectors)],
    keywords,
    sentiment: adjustedSentiment,
    strength,
    confidenceScore: Math.min(score + 0.2, 1), // 券商有加成
    resonanceCount: 1,
    participateInAlert: true,
    conclusion: generateConclusion('broker_focus', adjustedSentiment, strength, relatedSectors),
    worthAttention: strength !== 'low',
    timestamp: new Date(),
  };
}

/**
 * 从大V观点创建信号
 */
export function createSignalFromInfluencer(view: {
  name: string;
  platform: string;
  view: string;
  sentiment: 'bullish' | 'bearish' | 'neutral';
}): MarketSignal {
  const text = view.view;
  const relatedStocks = extractStockCodes(text);
  const relatedSectors = extractSectors(text);
  const keywords = extractKeywords(text);
  const isMajor = isMajorEvent(text);
  const strength = calculateStrength(text, relatedStocks, relatedSectors, isMajor);
  
  return {
    id: `influencer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'market_view',
    relatedStocks: [...new Set(relatedStocks)],
    relatedSectors: [...new Set(relatedSectors)],
    keywords,
    sentiment: view.sentiment,
    strength,
    confidenceScore: 0.5, // 大V观点基础置信度较低
    resonanceCount: 1,
    participateInAlert: true,
    conclusion: generateConclusion('market_view', view.sentiment, strength, relatedSectors),
    worthAttention: strength === 'high',
    timestamp: new Date(),
  };
}

/**
 * 从财经快讯创建信号
 */
export function createSignalFromNews(news: {
  content: string;
  importance: 'high' | 'medium' | 'low';
  source: string;
}): MarketSignal {
  const text = news.content;
  const relatedStocks = extractStockCodes(text);
  const relatedSectors = extractSectors(text);
  const keywords = extractKeywords(text);
  const { sentiment, score } = analyzeSentiment(text);
  const isMajor = isMajorEvent(text) || news.importance === 'high';
  const strength: SignalStrength = news.importance === 'high' ? 'high' 
    : news.importance === 'medium' ? 'medium' : 'low';
  
  return {
    id: `news-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'finance_news',
    relatedStocks: [...new Set(relatedStocks)],
    relatedSectors: [...new Set(relatedSectors)],
    keywords,
    sentiment,
    strength,
    confidenceScore: score * (isMajor ? 1.2 : 1),
    resonanceCount: 1,
    participateInAlert: isMajor,
    conclusion: generateConclusion('finance_news', sentiment, strength, relatedSectors),
    worthAttention: isMajor || news.importance === 'high',
    timestamp: new Date(),
  };
}

/**
 * 信号聚合 - 多源共振检测
 * 关键规则：单一观点不触发提醒，多来源共振时提高信号强度
 */
export function aggregateSignals(
  signals: MarketSignal[],
  config: SignalProcessingConfig = DEFAULT_SIGNAL_CONFIG
): SignalAggregation[] {
  const aggregations: SignalAggregation[] = [];
  const timeWindow = config.resonanceTimeWindow * 60 * 1000; // 转换为毫秒
  const now = Date.now();
  
  // 按股票聚合
  const stockSignals = new Map<string, MarketSignal[]>();
  // 按行业聚合
  const sectorSignals = new Map<string, MarketSignal[]>();
  
  for (const signal of signals) {
    // 过滤过期和低置信度信号
    if (signal.confidenceScore < config.minConfidenceScore) continue;
    if (now - signal.timestamp.getTime() > timeWindow) continue;
    
    // 按类型过滤
    if (signal.type === 'market_view' && !config.enableMarketView) continue;
    if (signal.type === 'broker_focus' && !config.enableBrokerFocus) continue;
    if (signal.type === 'finance_news' && !config.enableFinanceNews) continue;
    
    // 聚合股票相关信号
    for (const stock of signal.relatedStocks) {
      if (!stockSignals.has(stock)) {
        stockSignals.set(stock, []);
      }
      stockSignals.get(stock)!.push(signal);
    }
    
    // 聚合行业相关信号
    for (const sector of signal.relatedSectors) {
      if (!sectorSignals.has(sector)) {
        sectorSignals.set(sector, []);
      }
      sectorSignals.get(sector)!.push(signal);
    }
  }
  
  // 处理股票聚合
  for (const [stock, stockSigs] of stockSignals) {
    const aggregation = createAggregation(stock, stockSigs, config);
    if (aggregation) {
      aggregations.push(aggregation);
    }
  }
  
  // 处理行业聚合
  for (const [sector, sectorSigs] of sectorSignals) {
    const aggregation = createAggregation(sector, sectorSigs, config);
    if (aggregation) {
      aggregations.push(aggregation);
    }
  }
  
  // 按是否触发提醒和共振等级排序
  return aggregations.sort((a, b) => {
    if (a.shouldTriggerAlert !== b.shouldTriggerAlert) {
      return a.shouldTriggerAlert ? -1 : 1;
    }
    const resonanceOrder = { strong: 3, moderate: 2, weak: 1, none: 0 };
    return resonanceOrder[b.resonanceLevel] - resonanceOrder[a.resonanceLevel];
  });
}

/**
 * 创建单个聚合结果
 */
function createAggregation(
  target: string,
  signals: MarketSignal[],
  config: SignalProcessingConfig
): SignalAggregation | null {
  if (signals.length === 0) return null;
  
  const signalCount = signals.length;
  
  // 计算加权平均强度
  const strengthValues = { low: 1, medium: 2, high: 3 };
  const avgStrengthValue = signals.reduce((sum, s) => sum + strengthValues[s.strength], 0) / signalCount;
  const avgStrength: SignalStrength = avgStrengthValue >= 2.5 ? 'high' 
    : avgStrengthValue >= 1.5 ? 'medium' : 'low';
  
  // 计算主导情绪
  const sentimentCounts = { bullish: 0, bearish: 0, neutral: 0 };
  signals.forEach(s => sentimentCounts[s.sentiment]++);
  const dominantSentiment = Object.entries(sentimentCounts)
    .sort((a, b) => b[1] - a[1])[0][0] as SentimentDirection;
  
  // 判断共振等级
  let resonanceLevel: SignalAggregation['resonanceLevel'] = 'none';
  if (signalCount >= config.minResonanceCount) {
    // 检查信号类型多样性
    const typeSet = new Set(signals.map(s => s.type));
    const typeCount = typeSet.size;
    
    if (signalCount >= 4 && typeCount >= 2) {
      resonanceLevel = 'strong';
    } else if (signalCount >= 3 || typeCount >= 2) {
      resonanceLevel = 'moderate';
    } else {
      resonanceLevel = 'weak';
    }
  }
  
  // 判断是否触发提醒
  // 规则：单一观点不触发，需要多来源共振
  const shouldTriggerAlert = 
    resonanceLevel !== 'none' && 
    signals.some(s => s.participateInAlert);
  
  // 生成提醒消息
  let alertMessage: string | undefined;
  if (shouldTriggerAlert) {
    const sentimentLabel = { bullish: '偏多', bearish: '偏空', neutral: '分歧' }[dominantSentiment];
    const levelLabel = { weak: '', moderate: '明显', strong: '强烈' }[resonanceLevel];
    alertMessage = `${target}：多方信号${levelLabel}共振，市场${sentimentLabel}`;
  }
  
  return {
    stockOrSector: target,
    signalCount,
    avgStrength,
    dominantSentiment,
    resonanceLevel,
    shouldTriggerAlert,
    alertMessage,
  };
}

/**
 * 更新信号的共振计数
 */
export function updateResonanceCount(signals: MarketSignal[]): MarketSignal[] {
  const stockCount = new Map<string, number>();
  const sectorCount = new Map<string, number>();
  
  // 统计每个股票/行业被提及的次数
  for (const signal of signals) {
    for (const stock of signal.relatedStocks) {
      stockCount.set(stock, (stockCount.get(stock) || 0) + 1);
    }
    for (const sector of signal.relatedSectors) {
      sectorCount.set(sector, (sectorCount.get(sector) || 0) + 1);
    }
  }
  
  // 更新共振计数
  return signals.map(signal => {
    let maxResonance = 1;
    
    for (const stock of signal.relatedStocks) {
      maxResonance = Math.max(maxResonance, stockCount.get(stock) || 1);
    }
    for (const sector of signal.relatedSectors) {
      maxResonance = Math.max(maxResonance, sectorCount.get(sector) || 1);
    }
    
    return {
      ...signal,
      resonanceCount: maxResonance,
      // 共振越高，越值得关注
      worthAttention: signal.worthAttention || maxResonance >= 3,
    };
  });
}

/**
 * 获取值得关注的信号摘要（用于前端简要展示）
 */
export function getWorthySignalsSummary(signals: MarketSignal[]): {
  totalCount: number;
  worthyCount: number;
  topConclusions: string[];
} {
  const worthy = signals.filter(s => s.worthAttention);
  
  return {
    totalCount: signals.length,
    worthyCount: worthy.length,
    topConclusions: worthy
      .sort((a, b) => b.confidenceScore - a.confidenceScore)
      .slice(0, 3)
      .map(s => s.conclusion),
  };
}
