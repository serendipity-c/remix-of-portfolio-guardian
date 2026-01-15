import { SourceType, SourceWeightConfig, PushRuleConfig, PushThresholds, UserPreferences } from '@/types/stock';

// 默认信息源权重配置
export const DEFAULT_SOURCE_WEIGHTS: Record<SourceType, SourceWeightConfig> = {
  company_announcement: { 
    type: 'company_announcement', 
    baseWeight: 1.0, 
    timeDecayRate: 0.02, 
    minWeight: 0.8, 
    verificationBonus: 0 
  },
  regulatory_notice: { 
    type: 'regulatory_notice', 
    baseWeight: 0.95, 
    timeDecayRate: 0.02, 
    minWeight: 0.75, 
    verificationBonus: 0 
  },
  market_data: { 
    type: 'market_data', 
    baseWeight: 0.90, 
    timeDecayRate: 0.10, 
    minWeight: 0.5, 
    verificationBonus: 0 
  },
  us_market: { 
    type: 'us_market', 
    baseWeight: 0.85, 
    timeDecayRate: 0.05, 
    minWeight: 0.6, 
    verificationBonus: 0.05 
  },
  top_broker: { 
    type: 'top_broker', 
    baseWeight: 0.80, 
    timeDecayRate: 0.03, 
    minWeight: 0.5, 
    verificationBonus: 0.1 
  },
  technical_signal: { 
    type: 'technical_signal', 
    baseWeight: 0.75, 
    timeDecayRate: 0.08, 
    minWeight: 0.4, 
    verificationBonus: 0.15 
  },
  major_news: { 
    type: 'major_news', 
    baseWeight: 0.70, 
    timeDecayRate: 0.05, 
    minWeight: 0.4, 
    verificationBonus: 0.1 
  },
  normal_broker: { 
    type: 'normal_broker', 
    baseWeight: 0.65, 
    timeDecayRate: 0.04, 
    minWeight: 0.35, 
    verificationBonus: 0.1 
  },
  top_influencer: { 
    type: 'top_influencer', 
    baseWeight: 0.55, 
    timeDecayRate: 0.08, 
    minWeight: 0.25, 
    verificationBonus: 0.15 
  },
  minor_news: { 
    type: 'minor_news', 
    baseWeight: 0.45, 
    timeDecayRate: 0.06, 
    minWeight: 0.2, 
    verificationBonus: 0.1 
  },
  normal_influencer: { 
    type: 'normal_influencer', 
    baseWeight: 0.35, 
    timeDecayRate: 0.10, 
    minWeight: 0.15, 
    verificationBonus: 0.2 
  },
  rumor: { 
    type: 'rumor', 
    baseWeight: 0.15, 
    timeDecayRate: 0.15, 
    minWeight: 0.05, 
    verificationBonus: 0.3 
  },
};

// 默认推送规则
export const DEFAULT_PUSH_RULES: PushRuleConfig = {
  priceChange: {
    enabled: true,
    defaultThreshold: 5,
    timeWindow: 30,
    weight: 0.25
  },
  volumeChange: {
    enabled: true,
    historicalMultiple: 2.0,
    percentageThreshold: 50,
    weight: 0.15
  },
  companyNews: {
    enabled: true,
    earningsReport: true,
    managementChange: true,
    mergerAcquisition: true,
    policyChange: true,
    weight: 0.20
  },
  marketSentiment: {
    enabled: true,
    indexThreshold: 2,
    sectorTracking: true,
    weight: 0.10
  },
  technicalIndicators: {
    enabled: true,
    supportResistance: true,
    macdCross: true,
    rsiLevels: { overbought: 70, oversold: 30 },
    weight: 0.15
  },
  institutionalActivity: {
    enabled: true,
    largeTradeThreshold: 500,
    shareholderChange: true,
    weight: 0.10
  },
  externalFactors: {
    enabled: false,
    geopolitical: true,
    macroEconomic: true,
    weight: 0.05
  }
};

// 默认推送阈值
export const DEFAULT_PUSH_THRESHOLDS: PushThresholds = {
  critical: 0.8,
  warning: 0.5,
  info: 0.3,
  silent: 0.15
};

// 默认用户偏好
export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  riskTolerance: 'balanced',
  preferredSectors: [],
  preferredStocks: [],
  excludedSectors: [],
  pushIntensity: 'medium'
};

// 风险偏好预设
export const RISK_PRESETS = {
  conservative: { 
    pushThreshold: 0.85, 
    priceThreshold: 8, 
    volumeMultiple: 3,
    description: '仅推送高确定性信息'
  },
  balanced: { 
    pushThreshold: 0.6, 
    priceThreshold: 5, 
    volumeMultiple: 2,
    description: '平衡推送频率与信息价值'
  },
  aggressive: { 
    pushThreshold: 0.4, 
    priceThreshold: 2, 
    volumeMultiple: 1.5,
    description: '积极推送潜在机会'
  }
};

// 顶级券商名单
export const TOP_BROKERS = [
  '中信证券', 
  '海通证券', 
  '国泰君安', 
  '华泰证券', 
  '招商证券', 
  '中金公司', 
  '申万宏源', 
  '广发证券',
  '银河证券',
  '国信证券'
];

// 知名大V名单
export const TOP_INFLUENCERS = [
  '但斌', 
  '林园', 
  '李大霄', 
  '杨德龙', 
  '任泽平',
  '管清友',
  '洪灝'
];

// 主流财经媒体
export const MAJOR_NEWS_SOURCES = [
  '财联社',
  '证券时报',
  '上海证券报',
  '中国证券报',
  '经济观察报',
  '第一财经',
  '21世纪经济报道'
];

// 行业板块列表
export const SECTOR_LIST = [
  '新能源',
  '人工智能',
  '半导体',
  '医药生物',
  '消费',
  '金融',
  '房地产',
  '军工',
  '汽车',
  '通信',
  '有色金属',
  '化工'
];

// 信息源类型中文名称
export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  company_announcement: '公司公告',
  regulatory_notice: '监管公告',
  us_market: '美股隔夜',
  top_broker: '顶级券商',
  normal_broker: '普通券商',
  major_news: '主流财经',
  minor_news: '一般新闻',
  top_influencer: '知名大V',
  normal_influencer: '一般大V',
  rumor: '传闻消息',
  market_data: '市场数据',
  technical_signal: '技术信号'
};

// 触发类型中文名称
export const TRIGGER_TYPE_LABELS: Record<string, string> = {
  price_surge: '价格急涨',
  price_drop: '价格急跌',
  volume_spike: '成交量激增',
  earnings_report: '财报发布',
  management_change: '高管变动',
  merger_acquisition: '并购收购',
  policy_change: '政策变化',
  market_sentiment: '市场情绪',
  sector_trend: '板块联动',
  tech_breakout: '技术突破',
  tech_breakdown: '技术跌破',
  macd_signal: 'MACD信号',
  rsi_signal: 'RSI信号',
  institutional_trade: '机构交易',
  shareholder_change: '股东变动',
  block_trade: '大宗交易',
  margin_change: '融资融券',
  geopolitical: '地缘政治',
  macro_economic: '宏观经济',
  general: '通用',
  // 新增机构事件类型
  bullish: '偏多信号',
  bearish: '偏空信号',
  neutral: '中性信号',
};
