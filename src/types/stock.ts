// Re-export MessageCategory from messagePushService for email preferences
export type { MessageCategory } from '@/services/messagePushService';

export interface Stock {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  high: number;
  low: number;
  open: number;
  prevClose: number;
  lastUpdate: Date;
  usSymbol?: string;
}

// 推送触发类型
export type AlertTriggerType = 
  | 'price_surge'           // 价格急涨
  | 'price_drop'            // 价格急跌
  | 'volume_spike'          // 成交量激增
  | 'earnings_report'       // 财报发布
  | 'management_change'     // 高管变动
  | 'merger_acquisition'    // 并购收购
  | 'policy_change'         // 政策变化
  | 'market_sentiment'      // 市场情绪
  | 'sector_trend'          // 板块联动
  | 'tech_breakout'         // 技术突破
  | 'tech_breakdown'        // 技术跌破
  | 'macd_signal'           // MACD信号
  | 'rsi_signal'            // RSI信号
  | 'institutional_trade'   // 机构交易
  | 'shareholder_change'    // 股东变动
  | 'geopolitical'          // 地缘政治
  | 'macro_economic'        // 宏观经济
  | 'general';              // 通用

// 信息源类型
export type SourceType = 
  | 'company_announcement'  // 公司公告 (权重: 1.0)
  | 'regulatory_notice'     // 监管公告 (权重: 0.95)
  | 'us_market'             // 美股隔夜 (权重: 0.85)
  | 'top_broker'            // 顶级券商 (权重: 0.80)
  | 'normal_broker'         // 普通券商 (权重: 0.65)
  | 'major_news'            // 主流财经 (权重: 0.70)
  | 'minor_news'            // 一般新闻 (权重: 0.45)
  | 'top_influencer'        // 知名大V (权重: 0.55)
  | 'normal_influencer'     // 一般大V (权重: 0.35)
  | 'rumor'                 // 传闻消息 (权重: 0.15)
  | 'market_data'           // 市场数据 (权重: 0.90)
  | 'technical_signal';     // 技术信号 (权重: 0.75)

// 信息源权重配置
export interface SourceWeightConfig {
  type: SourceType;
  baseWeight: number;
  timeDecayRate: number;
  minWeight: number;
  verificationBonus: number;
}

// 推送规则配置
export interface PushRuleConfig {
  priceChange: {
    enabled: boolean;
    defaultThreshold: number;
    customThreshold?: number;
    timeWindow: number;
    weight: number;
  };
  volumeChange: {
    enabled: boolean;
    historicalMultiple: number;
    percentageThreshold: number;
    weight: number;
  };
  companyNews: {
    enabled: boolean;
    earningsReport: boolean;
    managementChange: boolean;
    mergerAcquisition: boolean;
    policyChange: boolean;
    weight: number;
  };
  marketSentiment: {
    enabled: boolean;
    indexThreshold: number;
    sectorTracking: boolean;
    weight: number;
  };
  technicalIndicators: {
    enabled: boolean;
    supportResistance: boolean;
    macdCross: boolean;
    rsiLevels: {
      overbought: number;
      oversold: number;
    };
    weight: number;
  };
  institutionalActivity: {
    enabled: boolean;
    largeTradeThreshold: number;
    shareholderChange: boolean;
    weight: number;
  };
  externalFactors: {
    enabled: boolean;
    geopolitical: boolean;
    macroEconomic: boolean;
    weight: number;
  };
}

// 用户偏好配置
export interface UserPreferences {
  riskTolerance: 'conservative' | 'balanced' | 'aggressive';
  preferredSectors: string[];
  preferredStocks: string[];
  excludedSectors: string[];
  pushIntensity: 'low' | 'medium' | 'high';
  quietHours?: {
    start: string;
    end: string;
  };
}

// 推送阈值配置
export interface PushThresholds {
  critical: number;
  warning: number;
  info: number;
  silent: number;
}

// 加权评估得分
export interface AlertScoring {
  baseScore: number;
  sourceWeight: number;
  timeDecay: number;
  consistencyBonus: number;
  relevanceScore: number;
  userPreferenceScore: number;
  finalScore: number;
  factors: string[];
}

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  timestamp: Date;
  type: 'announcement' | 'news' | 'rumor' | 'broker' | 'influencer';
  relatedStocks: string[];
  importance: 'high' | 'medium' | 'low';
  summary?: string;
  sourceType?: SourceType;
  scoring?: AlertScoring;
  verified?: boolean;
}

export interface Alert {
  id: string;
  stockSymbol: string;
  message: string;
  type: 'price' | 'volume' | 'news' | 'strategy' | 'technical' | 'institutional' | 'external';
  triggerType?: AlertTriggerType;
  severity: 'critical' | 'warning' | 'info';
  timestamp: Date;
  read: boolean;
  scoring?: AlertScoring;
  actionable?: boolean;
  suggestedAction?: string;
}

export interface MonitoringSettings {
  interval: number;
  enableNews: boolean;
  enablePriceAlerts: boolean;
  enableVolumeAlerts: boolean;
  priceChangeThreshold: number;
  volumeChangeThreshold: number;
  pushRules?: PushRuleConfig;
  userPreferences?: UserPreferences;
  pushThresholds?: PushThresholds;
  sourceWeights?: Record<SourceType, SourceWeightConfig>;
}

export interface PreMarketData {
  usMarket: {
    symbol: string;
    name: string;
    close: number;
    change: number;
    changePercent: number;
  }[];
  domesticNews: NewsItem[];
  brokerMeetings: {
    broker: string;
    title: string;
    summary: string;
    rating?: string;
    targetPrice?: number;
    sourceType?: SourceType;
    scoring?: AlertScoring;
  }[];
  influencerViews: {
    name: string;
    platform: string;
    view: string;
    sentiment: 'bullish' | 'bearish' | 'neutral';
    sourceType?: SourceType;
    scoring?: AlertScoring;
  }[];
}

export interface PostMarketData {
  dailyPerformance: {
    symbol: string;
    name: string;
    open: number;
    close: number;
    high: number;
    low: number;
    change: number;
    changePercent: number;
    volume: number;
    volumeChange: number;
  }[];
  keyEvents: {
    time: string;
    event: string;
    impact: 'positive' | 'negative' | 'neutral';
    relatedStocks: string[];
  }[];
  sectorPerformance: {
    sector: string;
    change: number;
    topGainers: string[];
    topLosers: string[];
  }[];
}

export interface StrategyConfig {
  id: string;
  name: string;
  description: string;
  rules: {
    type: 'buy' | 'sell' | 'stop_loss' | 'take_profit';
    condition: string;
    value: number;
    enabled: boolean;
  }[];
  performance: {
    totalReturn: number;
    winRate: number;
    maxDrawdown: number;
    sharpeRatio: number;
  };
  lastOptimized?: Date;
}

export interface AIAnalysisResult {
  type: 'pre_market' | 'post_market' | 'strategy_optimize' | 'realtime_alert';
  analysis: string;
  timestamp: Date;
  confidence?: number;
  suggestions?: string[];
}

// 技术指标数据
export interface TechnicalIndicators {
  macd: {
    macd: number;
    signal: number;
    histogram: number;
    crossover?: 'bullish' | 'bearish';
  };
  rsi: {
    value: number;
    status: 'overbought' | 'oversold' | 'neutral';
  };
  supportResistance: {
    support: number[];
    resistance: number[];
  };
  breakout?: {
    type: 'support' | 'resistance';
    level: number;
    direction: 'up' | 'down';
  };
}

// ==================== 市场信号系统 ====================

// 信号类型
export type MarketSignalType = 
  | 'market_view'       // 市场观点（大V、股吧）
  | 'broker_focus'      // 券商关注（研报、晨会）
  | 'finance_news';     // 财经新闻（重大事件）

// 情绪方向
export type SentimentDirection = 'bullish' | 'bearish' | 'neutral';

// 信号强度
export type SignalStrength = 'low' | 'medium' | 'high';

// 市场信号对象
export interface MarketSignal {
  id: string;
  type: MarketSignalType;
  
  // 关联信息（不展示原文）
  relatedStocks: string[];      // 关联股票代码
  relatedSectors: string[];     // 关联行业
  keywords: string[];           // 提取的关键词
  
  // 情绪与强度
  sentiment: SentimentDirection;
  strength: SignalStrength;
  
  // 信号评估
  confidenceScore: number;      // 置信度 0-1
  resonanceCount: number;       // 共振来源数量
  participateInAlert: boolean;  // 是否参与提醒判断
  
  // 简要结论（用于前端展示）
  conclusion: string;           // 如"机构关注度上升"
  worthAttention: boolean;      // 是否值得关注
  
  // 元数据
  timestamp: Date;
  expiresAt?: Date;             // 信号有效期
}

// 信号聚合结果（多源共振后的综合判断）
export interface SignalAggregation {
  stockOrSector: string;        // 股票或行业代码
  signalCount: number;          // 信号数量
  avgStrength: SignalStrength;  // 平均强度
  dominantSentiment: SentimentDirection; // 主导情绪
  resonanceLevel: 'none' | 'weak' | 'moderate' | 'strong'; // 共振等级
  shouldTriggerAlert: boolean;  // 是否触发提醒
  alertMessage?: string;        // 提醒消息
}

// 信号处理配置
export interface SignalProcessingConfig {
  // 共振判断阈值
  minResonanceCount: number;    // 最少共振来源数（默认2）
  resonanceTimeWindow: number;  // 共振时间窗口（分钟，默认120）
  
  // 信号过滤
  minConfidenceScore: number;   // 最低置信度（默认0.3）
  enableMarketView: boolean;    // 启用市场观点
  enableBrokerFocus: boolean;   // 启用券商关注
  enableFinanceNews: boolean;   // 启用财经新闻
  
  // 强度权重
  strengthWeights: {
    low: number;
    medium: number;
    high: number;
  };
}

// ==================== 邮件通知系统 ====================

// 邮件类型
export type EmailNotificationType =
  | 'alert'              // 预警邮件
  | 'daily_brief'        // 每日简报（已废弃，使用以下三种替代）
  | 'breaking_news'      // 突发新闻
  | 'morning_brief'      // 早上9点邮件：新闻摘要+预测
  | 'midday_review'      // 中午12点邮件：上午行情回顾
  | 'eod_summary';       // 下午4点半邮件：全天复盘

// 邮件状态
export type EmailStatus = 'pending' | 'sent' | 'failed';

// 邮件优先级
export type EmailPriority = 'low' | 'normal' | 'high' | 'urgent';

// 邮件偏好配置
export interface EmailPreferences {
  enabled: boolean;                      // 总开关
  email: string;                         // 接收邮箱
  alertNotifications: {
    enabled: boolean;                    // 预警邮件开关
    minSeverity: 'critical' | 'warning' | 'info';  // 最低预警级别
    stocks: string[];                    // 监控的股票代码（空=全部）
  };
  // 新的三次邮件配置（替代原来的 dailyBrief）
  morningBrief: {
    enabled: boolean;                    // 早上9点邮件开关
    time: string;                        // 发送时间，默认 "09:00"
    timezone: string;                    // 时区，默认 "Asia/Shanghai"
    includeContent: {
      companyNews: boolean;              // 包含上市公司新闻
      industryNews: boolean;             // 包含行业新闻
      usMarketNews: boolean;             // 包含美股隔夜新闻
      aiPrediction: boolean;             // 包含AI预测
    };
  };
  middayReview: {
    enabled: boolean;                    // 中午12点邮件开关
    time: string;                        // 发送时间，默认 "12:00"
    timezone: string;                    // 时区，默认 "Asia/Shanghai"
    includeContent: {
      morningPerformance: boolean;       // 包含上午行情表现
      watchlistTrends: boolean;          // 包含自选股走势
      afternoonOutlook: boolean;         // 包含下午展望
    };
  };
  eodSummary: {
    enabled: boolean;                    // 下午4点半邮件开关
    time: string;                        // 发送时间，默认 "16:30"
    timezone: string;                    // 时区，默认 "Asia/Shanghai"
    includeContent: {
      fullDayRecap: boolean;             // 包含全天回顾
      watchlistSummary: boolean;         // 包含自选股总结
      topGainersLosers: boolean;         // 包含涨跌幅榜
      tradingVolumeAnalysis: boolean;    // 包含成交量分析
      tomorrowOutlook: boolean;          // 包含明日展望
    };
  };
  // 保留旧的 dailyBrief 以兼容现有配置
  dailyBrief?: {
    enabled: boolean;
    time: string;
    timezone: string;
    includeContent: {
      watchlist: boolean;
      alerts: boolean;
      marketSummary: boolean;
      technicalSignals: boolean;
    };
  };
  breakingNews: {
    enabled: boolean;                    // 突发新闻开关
    quietHours: {
      enabled: boolean;                  // 启用勿扰模式
      start: string;                     // 开始时间 (HH:mm)
      end: string;                       // 结束时间 (HH:mm)
    };
    categories: MessageCategory[];       // 关注的新闻类别
  };
  frequencyLimit: {
    maxPerDay: number;                   // 每日最大邮件数
    maxPerHour: number;                  // 每小时最大邮件数
  };
}

// 邮件模板数据
export interface EmailTemplateData {
  to: string;
  subject: string;
  type: EmailNotificationType;
  priority: EmailPriority;
  data: {
    // 预警邮件数据
    alert?: {
      stockSymbol: string;
      stockName: string;
      alertType: AlertTriggerType;
      severity: 'critical' | 'warning' | 'info';
      message: string;
      currentPrice?: number;
      changePercent?: number;
      timestamp: Date;
    };
    // 每日简报数据（已废弃）
    dailyBrief?: {
      date: Date;
      watchlistSummary: {
        symbol: string;
        name: string;
        price: number;
        change: number;
        changePercent: number;
      }[];
      alerts: {
        count: number;
        items: Array<{
          stockSymbol: string;
          message: string;
          severity: string;
        }>;
      };
      marketSummary?: string;
      technicalSignals?: Array<{
        stockSymbol: string;
        signal: string;
        type: string;
      }>;
    };
    // 突发新闻数据
    breakingNews?: {
      title: string;
      content: string;
      category: MessageCategory;
      relatedStocks: string[];
      timestamp: Date;
      priority: 'high' | 'urgent';
    };
    // 早上9点邮件数据：新闻摘要+预测
    morningBrief?: {
      date: Date;
      previousTradingDay: string;         // 前一交易日日期
      companyNews: Array<{                // 上市公司新闻
        title: string;
        summary: string;
        relatedStocks: string[];
        importance: 'high' | 'medium' | 'low';
      }>;
      industryNews: Array<{               // 行业新闻
        title: string;
        summary: string;
        industry: string;
        importance: 'high' | 'medium' | 'low';
      }>;
      usMarketNews: Array<{               // 美股隔夜新闻
        title: string;
        summary: string;
        impact: string;                   // 对A股的影响
      }>;
      aiPrediction: {                     // AI预测
        overallTrend: 'bullish' | 'bearish' | 'neutral';
        keyLevels: string;                // 关键点位
        sectors: string[];                // 关注板块
        riskFactors: string[];            // 风险因素
        summary: string;                  // 预测摘要
      };
    };
    // 中午12点邮件数据：上午行情回顾
    middayReview?: {
      date: Date;
      morningMarketSummary: {             // 上午市场总结
        indexPerformance: Array<{
          name: string;
          change: number;
          changePercent: number;
        }>;
        marketSentiment: string;
        volume: string;
      };
      watchlistPerformance: Array<{       // 自选股表现
        symbol: string;
        name: string;
        price: number;
        change: number;
        changePercent: number;
        volume: string;
      }>;
      topGainers: Array<{                 // 上午涨幅榜
        symbol: string;
        name: string;
        changePercent: number;
      }>;
      topLosers: Array<{                  // 上午跌幅榜
        symbol: string;
        name: string;
        changePercent: number;
      }>;
      afternoonOutlook: string;           // 下午展望
    };
    // 下午4点半邮件数据：全天复盘
    eodSummary?: {
      date: Date;
      fullDayMarketRecap: {               // 全天市场回顾
        open: number;
        high: number;
        low: number;
        close: number;
        volume: string;
        turnover: string;
      };
      indexPerformance: Array<{           // 指数表现
        name: string;
        open: number;
        close: number;
        change: number;
        changePercent: number;
      }>;
      sectorPerformance: Array<{          // 板块表现
        sector: string;
        change: number;
        topStocks: string[];
      }>;
      watchlistSummary: Array<{           // 自选股总结
        symbol: string;
        name: string;
        price: number;
        change: number;
        changePercent: number;
        high: number;
        low: number;
        volume: string;
      }>;
      topGainers: Array<{                 // 全天涨幅榜
        symbol: string;
        name: string;
        changePercent: number;
        reason: string;
      }>;
      topLosers: Array<{                  // 全天跌幅榜
        symbol: string;
        name: string;
        changePercent: number;
        reason: string;
      }>;
      tradingVolumeAnalysis: string;      // 成交量分析
      institutionalActivity: {           // 机构动向
        blockTrades: string;
        marginTrading: string;
        shareholderChanges: string;
      };
      tomorrowOutlook: {                  // 明日展望
        prediction: string;
        keyEvents: string[];
        riskWarnings: string[];
      };
    };
  };
}

// 邮件发送记录
export interface EmailLog {
  id: string;
  userId: string;
  type: EmailNotificationType;
  status: EmailStatus;
  priority: EmailPriority;
  to: string;
  subject: string;
  error?: string;
  sentAt?: Date;
  createdAt: Date;
}

// 邮件发送结果
export interface EmailSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}
