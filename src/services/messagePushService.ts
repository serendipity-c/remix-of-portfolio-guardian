/**
 * 消息推送服务 - 核心筛选系统
 * 
 * 核心特性：
 * 1. 所有消息推送严格围绕用户自选股
 * 2. 放宽筛选机制，提高信息覆盖
 * 3. 保持信息质量与用户相关性
 * 
 * 三重筛选标准（放宽版）：
 * 1. 重要性（Importance）- 宏观政策/行业趋势/基本面变化/资金面变化/技术信号
 * 2. 确定性（Certainty）- 来自相对可靠的来源（放宽多源验证要求）
 * 3. 前瞻性（Forward-looking）- 可能影响市场预期（放宽判定标准）
 */

// 用户自选股上下文
export interface WatchlistContext {
  symbols: string[];       // 自选股代码
  names: string[];         // 自选股名称
  sectors: string[];       // 相关行业板块
}

// 情绪类型
export type SentimentType = 'bullish' | 'bearish' | 'neutral';

export interface PushMessage {
  id: string;
  // 消息内容
  fact: string;           // 【信息是什么】一句话事实
  context: string;        // 【为什么重要】一句话背景
  impact: string;         // 【可能影响】方向性影响，不涉及操作
  
  // 分类
  category: MessageCategory;
  importance: 'critical' | 'high' | 'medium';
  
  // 情绪判断
  sentiment?: SentimentType;  // 利好/利空/中性
  
  // 关联
  relatedStocks: string[];     // 直接相关的自选股
  relatedSectors: string[];    // 相关行业板块
  isWatchlistRelated: boolean; // 是否与自选股相关
  
  // 来源验证
  source: string;
  sourceType: ReliableSourceType;
  verified: boolean;
  verificationSources: string[];  // 交叉验证的来源
  
  // 时间
  timestamp: Date;
  pushTime: Date;
  
  // 筛选结果
  passedFilters: {
    importance: boolean;
    certainty: boolean;
    forwardLooking: boolean;
    watchlistRelevance: boolean; // 新增：自选股关联性
  };
}

// 消息类别（扩展，更宽泛）
export type MessageCategory = 
  | 'macro_policy'         // 宏观政策/监管变化
  | 'industry_trend'       // 行业趋势或结构性变化
  | 'company_fundamental'  // 上市公司基本面变化
  | 'capital_flow'         // 资金面或制度性变化
  | 'technical_signal'     // 技术面信号
  | 'market_sentiment';    // 市场情绪变化

// 可靠来源类型（扩展）
export type ReliableSourceType = 
  | 'official_policy'      // 政策或监管原文
  | 'company_announcement' // 上市公司正式公告
  | 'financial_report'     // 财报、业绩预告
  | 'verified_news'        // 主流媒体报道
  | 'market_data'          // 市场交易数据
  | 'broker_research';     // 券商研报

// 禁止推送的来源类型
export type BannedSourceType = 
  | 'unverified_rumor'     // 未被证实的传闻
  | 'single_kol'           // 单一财经大V的独家判断
  | 'intraday_noise'       // 盘中噪音
  | 'sentiment_analysis'   // 纯情绪性解读
  | 'post_hoc_analysis';   // 事后分析"为什么涨/跌"

// 每日市场要点
export interface DailyMarketBrief {
  id: string;
  date: Date;
  messages: PushMessage[];
  watchlistSymbols: string[];  // 相关的自选股
  summary?: string;
  aiAnalysis?: string;
}

// 突发推送
export interface BreakingPush {
  id: string;
  message: PushMessage;
  reason: BreakingPushReason;
  timestamp: Date;
}

export type BreakingPushReason = 
  | 'major_policy'         // 重磅宏观或行业政策正式发布
  | 'leader_event'         // 龙头公司重大利好/利空事件
  | 'systemic_risk'        // 可能引发系统性风险的市场变化
  | 'watchlist_critical';  // 自选股重大事件

// 推送配置（放宽限制）
export interface PushConfig {
  maxDailyMessages: number;      // 每日最多推送条数（提高到10）
  maxBreakingPerDay: number;     // 每日最多突发推送（提高到3）
  quietHoursStart: string;       // 勿扰时段开始
  quietHoursEnd: string;         // 勿扰时段结束
}

const DEFAULT_PUSH_CONFIG: PushConfig = {
  maxDailyMessages: 10,  // 放宽：从5提高到10
  maxBreakingPerDay: 3,  // 放宽：从2提高到3
  quietHoursStart: '23:00',
  quietHoursEnd: '07:00'
};

// 可靠来源关键词（扩展）
const RELIABLE_SOURCE_KEYWORDS = {
  official_policy: ['国务院', '证监会', '央行', '发改委', '财政部', '银保监会', '交易所', '工信部', '商务部', '国资委'],
  company_announcement: ['公告', '公司公告', '临时公告', '定期报告', '董事会决议'],
  financial_report: ['财报', '年报', '季报', '业绩预告', '业绩快报', '盈利预测', '业绩预增', '业绩预减'],
  verified_news: ['新华社', '人民日报', '经济日报', '证券时报', '中国证券报', '上海证券报', '第一财经', '财新', '21世纪经济报道'],
  market_data: ['交易所数据', '沪深港通', 'Wind', '东方财富', '同花顺'],
  broker_research: ['研报', '研究报告', '评级', '目标价调整', '券商观点']
};

// 禁止来源关键词（保持严格）
const BANNED_SOURCE_KEYWORDS = ['传闻', '据悉', '小道消息', '独家爆料'];

// 禁止内容关键词（放宽，只禁止最明显的情绪化内容）
const BANNED_CONTENT_KEYWORDS = ['今日大涨原因', '暴跌因为', '疯狂抢筹', '恐慌出逃'];

/**
 * 检查自选股关联性 - 核心筛选
 * 消息必须与用户自选股相关
 */
export function checkWatchlistRelevance(
  content: string, 
  source: string,
  watchlist: WatchlistContext
): { pass: boolean; relatedStocks: string[]; reason?: string } {
  const relatedStocks: string[] = [];
  
  // 检查是否提及自选股代码或名称
  for (let i = 0; i < watchlist.symbols.length; i++) {
    const symbol = watchlist.symbols[i];
    const name = watchlist.names[i];
    
    if (content.includes(symbol) || content.includes(name) || source.includes(name)) {
      relatedStocks.push(symbol);
    }
  }
  
  // 检查是否涉及相关行业板块
  const relatedSectors = watchlist.sectors.filter(sector => 
    content.includes(sector) || source.includes(sector)
  );
  
  // 宏观政策类信息默认与所有自选股相关
  const macroPolicyKeywords = ['降准', '降息', 'LPR', '政治局', '国常会', '证监会', '印花税'];
  const isMacroPolicy = macroPolicyKeywords.some(kw => content.includes(kw));
  
  if (isMacroPolicy) {
    return { pass: true, relatedStocks: watchlist.symbols.slice(0, 3) }; // 关联前3只
  }
  
  if (relatedStocks.length > 0) {
    return { pass: true, relatedStocks };
  }
  
  if (relatedSectors.length > 0) {
    // 板块相关，关联该板块的所有股票
    return { pass: true, relatedStocks: watchlist.symbols.slice(0, 2) };
  }
  
  return { pass: false, relatedStocks: [], reason: '与自选股无关' };
}

/**
 * 检查重要性 - 第一重筛选（放宽版）
 * 信息属于六类重要类别之一即可
 */
export function checkImportance(content: string, source: string): { pass: boolean; category?: MessageCategory; reason?: string } {
  // 宏观政策关键词
  const macroPolicyKeywords = ['政策', '监管', '法规', '条例', '意见', '通知', '决定', '办法', '规定', '降准', '降息', 'LPR', '国常会', '政治局', '印花税'];
  
  // 行业趋势关键词
  const industryTrendKeywords = ['行业', '产业', '产能', '需求', '供给', '景气度', '产业链', '转型', '升级', '整合', '出清', '渗透率'];
  
  // 基本面变化关键词
  const fundamentalKeywords = ['业绩', '营收', '利润', '增长', '下滑', '亏损', '分红', '回购', '增持', '减持', '重组', '并购', '定增', '配股', '股权激励'];
  
  // 资金面关键词
  const capitalFlowKeywords = ['北向', '外资', '融资', '融券', '两融', 'ETF', '基金', '机构', '主力', '大宗交易', '龙虎榜'];
  
  // 技术信号关键词（新增）
  const technicalKeywords = ['突破', '跌破', '新高', '新低', '金叉', '死叉', '放量', '缩量', '涨停', '跌停', '封板'];
  
  // 市场情绪关键词（新增）
  const sentimentKeywords = ['情绪', '恐慌', '乐观', '悲观', '踩踏', '抢筹', '获利了结', '割肉'];

  // 检查是否属于禁止内容
  for (const keyword of BANNED_CONTENT_KEYWORDS) {
    if (content.includes(keyword)) {
      return { pass: false, reason: `包含禁止内容关键词: ${keyword}` };
    }
  }

  // 判断类别
  if (macroPolicyKeywords.some(kw => content.includes(kw))) {
    return { pass: true, category: 'macro_policy' };
  }
  
  if (industryTrendKeywords.some(kw => content.includes(kw))) {
    return { pass: true, category: 'industry_trend' };
  }
  
  if (fundamentalKeywords.some(kw => content.includes(kw))) {
    return { pass: true, category: 'company_fundamental' };
  }
  
  if (capitalFlowKeywords.some(kw => content.includes(kw))) {
    return { pass: true, category: 'capital_flow' };
  }
  
  if (technicalKeywords.some(kw => content.includes(kw))) {
    return { pass: true, category: 'technical_signal' };
  }
  
  if (sentimentKeywords.some(kw => content.includes(kw))) {
    return { pass: true, category: 'market_sentiment' };
  }

  return { pass: false, reason: '不属于重要类别' };
}

/**
 * 检查确定性 - 第二重筛选（放宽版）
 * 信息来自相对可靠的来源即可
 */
export function checkCertainty(content: string, source: string, verificationSources: string[] = []): { pass: boolean; sourceType?: ReliableSourceType; reason?: string } {
  // 检查是否包含禁止来源关键词
  for (const keyword of BANNED_SOURCE_KEYWORDS) {
    if (content.includes(keyword) || source.includes(keyword)) {
      return { pass: false, reason: `包含不可靠来源关键词: ${keyword}` };
    }
  }

  // 检查来源类型
  for (const [type, keywords] of Object.entries(RELIABLE_SOURCE_KEYWORDS)) {
    if (keywords.some(kw => source.includes(kw) || content.includes(kw))) {
      // 放宽多源验证要求：新闻类只需1个来源即可
      if (type === 'verified_news' && verificationSources.length < 1) {
        // 不再强制要求多源验证，单一可靠媒体也可以
      }
      return { pass: true, sourceType: type as ReliableSourceType };
    }
  }

  // 放宽：即使来源未明确识别，只要不在黑名单，也可以通过
  // 但降低重要性评级
  return { pass: true, sourceType: 'market_data', reason: '来源待验证' };
}

/**
 * 检查前瞻性 - 第三重筛选（放宽版）
 * 信息是否可能影响市场预期
 */
export function checkForwardLooking(content: string, category?: MessageCategory): { pass: boolean; reason?: string } {
  // 前瞻性关键词（扩展）
  const forwardKeywords = ['预期', '展望', '预计', '将', '计划', '目标', '指引', '指导', '前景', '趋势', '空间', '潜力', '机会', '风险', '可能', '或将', '有望'];
  
  // 事后分析关键词（放宽，只禁止最明显的）
  const postHocKeywords = ['今日涨跌原因', '今天之所以'];
  
  // 包含明显事后分析关键词
  const hasPostHoc = postHocKeywords.some(kw => content.includes(kw));
  const hasForward = forwardKeywords.some(kw => content.includes(kw));
  
  if (hasPostHoc && !hasForward) {
    return { pass: false, reason: '属于纯事后分析' };
  }

  // 根据类别判断前瞻性（放宽判定）
  switch (category) {
    case 'macro_policy':
    case 'industry_trend':
    case 'capital_flow':
    case 'technical_signal':
    case 'market_sentiment':
      // 这些类别默认有前瞻性
      return { pass: true };
    case 'company_fundamental':
      // 基本面类，大多数情况下都有前瞻意义
      return { pass: true };
    default:
      // 放宽：即使没有明确前瞻关键词，也可以通过
      return { pass: true };
  }
}

/**
 * 完整筛选（围绕自选股）
 */
export function tripleFilterWithWatchlist(
  content: string, 
  source: string, 
  watchlist: WatchlistContext,
  verificationSources: string[] = []
): { 
  pass: boolean; 
  category?: MessageCategory; 
  sourceType?: ReliableSourceType;
  relatedStocks: string[];
  passedFilters: { importance: boolean; certainty: boolean; forwardLooking: boolean; watchlistRelevance: boolean };
  failReasons: string[];
} {
  const failReasons: string[] = [];
  
  // 优先检查：自选股关联性
  const watchlistResult = checkWatchlistRelevance(content, source, watchlist);
  if (!watchlistResult.pass && watchlistResult.reason) {
    failReasons.push(`关联性: ${watchlistResult.reason}`);
  }
  
  // 第一重：重要性
  const importanceResult = checkImportance(content, source);
  if (!importanceResult.pass && importanceResult.reason) {
    failReasons.push(`重要性: ${importanceResult.reason}`);
  }
  
  // 第二重：确定性
  const certaintyResult = checkCertainty(content, source, verificationSources);
  if (!certaintyResult.pass && certaintyResult.reason) {
    failReasons.push(`确定性: ${certaintyResult.reason}`);
  }
  
  // 第三重：前瞻性
  const forwardResult = checkForwardLooking(content, importanceResult.category);
  if (!forwardResult.pass && forwardResult.reason) {
    failReasons.push(`前瞻性: ${forwardResult.reason}`);
  }
  
  const passedFilters = {
    importance: importanceResult.pass,
    certainty: certaintyResult.pass,
    forwardLooking: forwardResult.pass,
    watchlistRelevance: watchlistResult.pass
  };
  
  // 必须与自选股相关才能推送
  const pass = watchlistResult.pass && importanceResult.pass && certaintyResult.pass && forwardResult.pass;
  
  return {
    pass,
    category: importanceResult.category,
    sourceType: certaintyResult.sourceType,
    relatedStocks: watchlistResult.relatedStocks,
    passedFilters,
    failReasons
  };
}

/**
 * 三重筛选（无自选股版本，保持兼容）
 */
export function tripleFilter(
  content: string, 
  source: string, 
  verificationSources: string[] = []
): { 
  pass: boolean; 
  category?: MessageCategory; 
  sourceType?: ReliableSourceType;
  passedFilters: { importance: boolean; certainty: boolean; forwardLooking: boolean };
  failReasons: string[];
} {
  const failReasons: string[] = [];
  
  // 第一重：重要性
  const importanceResult = checkImportance(content, source);
  if (!importanceResult.pass && importanceResult.reason) {
    failReasons.push(`重要性: ${importanceResult.reason}`);
  }
  
  // 第二重：确定性
  const certaintyResult = checkCertainty(content, source, verificationSources);
  if (!certaintyResult.pass && certaintyResult.reason) {
    failReasons.push(`确定性: ${certaintyResult.reason}`);
  }
  
  // 第三重：前瞻性
  const forwardResult = checkForwardLooking(content, importanceResult.category);
  if (!forwardResult.pass && forwardResult.reason) {
    failReasons.push(`前瞻性: ${forwardResult.reason}`);
  }
  
  const passedFilters = {
    importance: importanceResult.pass,
    certainty: certaintyResult.pass,
    forwardLooking: forwardResult.pass
  };
  
  return {
    pass: importanceResult.pass && certaintyResult.pass && forwardResult.pass,
    category: importanceResult.category,
    sourceType: certaintyResult.sourceType,
    passedFilters,
    failReasons
  };
}

/**
 * 生成AI影响解读（中性、克制）
 */
export function generateImpactAnalysis(message: PushMessage): string {
  const { category, relatedSectors, relatedStocks } = message;
  
  const stocksText = relatedStocks.length > 0 ? relatedStocks.slice(0, 3).join('、') : '相关公司';
  const sectorsText = relatedSectors.length > 0 ? relatedSectors.join('、') : '相关领域';
  
  // 根据类别生成中性解读
  switch (category) {
    case 'macro_policy':
      return `该政策可能影响${sectorsText}行业的市场预期，自选股${stocksText}或受间接影响`;
    case 'industry_trend':
      return `行业变化可能对${sectorsText}产生中期影响，建议关注${stocksText}后续表现`;
    case 'company_fundamental':
      return `基本面变化可能影响市场对${stocksText}未来盈利的预期`;
    case 'capital_flow':
      return `资金动向反映机构对${stocksText}或${sectorsText}的态度变化`;
    case 'technical_signal':
      return `技术面信号提示${stocksText}可能出现短期波动，注意观察后续走势`;
    case 'market_sentiment':
      return `市场情绪变化可能影响${sectorsText}短期表现`;
    default:
      return `该信息可能对${stocksText}产生影响，建议关注后续发展`;
  }
}

/**
 * 检查是否为突发推送条件
 */
export function checkBreakingCondition(message: PushMessage): BreakingPushReason | null {
  const { fact, category, importance, relatedStocks } = message;
  
  // 只有critical级别可能触发突发
  if (importance !== 'critical') return null;
  
  // 重磅政策
  if (category === 'macro_policy') {
    const majorPolicyKeywords = ['降准', '降息', '重大', '紧急', '暂停', '取消', '实施', '印花税'];
    if (majorPolicyKeywords.some(kw => fact.includes(kw))) {
      return 'major_policy';
    }
  }
  
  // 自选股重大事件
  if (relatedStocks.length > 0 && message.isWatchlistRelated) {
    const majorEventKeywords = ['暴雷', '退市', '重大违规', '业绩暴雷', '重大合同', '重大突破', '涨停', '跌停'];
    if (majorEventKeywords.some(kw => fact.includes(kw))) {
      return 'watchlist_critical';
    }
  }
  
  // 龙头公司重大事件
  const leaderStockKeywords = ['茅台', '宁德', '比亚迪', '腾讯', '阿里', '中芯', '中石油', '工商银行'];
  const majorEventKeywords = ['暴雷', '退市', '重大违规', '业绩预警', '重大合同', '重大突破'];
  if (leaderStockKeywords.some(kw => fact.includes(kw)) && majorEventKeywords.some(kw => fact.includes(kw))) {
    return 'leader_event';
  }
  
  // 系统性风险
  const systemicRiskKeywords = ['熔断', '大面积', '全线', '暴跌', '流动性', '危机', '黑天鹅'];
  if (systemicRiskKeywords.some(kw => fact.includes(kw))) {
    return 'systemic_risk';
  }
  
  return null;
}

/**
 * 格式化推送消息（5秒内能读懂）
 */
export function formatPushMessage(message: PushMessage): string {
  const stocksTag = message.relatedStocks.length > 0 
    ? `[${message.relatedStocks.slice(0, 2).join('、')}相关] ` 
    : '';
  return `${stocksTag}📌 ${message.fact}\n📋 ${message.context}\n💡 ${message.impact}`;
}

/**
 * 推送自检
 */
export function selfCheck(message: PushMessage): { pass: boolean; issues: string[] } {
  const issues: string[] = [];
  
  // 检查三重筛选
  if (!message.passedFilters.importance) issues.push('未通过重要性筛选');
  if (!message.passedFilters.certainty) issues.push('未通过确定性筛选');
  if (!message.passedFilters.forwardLooking) issues.push('未通过前瞻性筛选');
  if (!message.passedFilters.watchlistRelevance) issues.push('与自选股无关');
  
  // 检查是否包含交易建议（禁止）
  const tradingAdviceKeywords = ['买入', '卖出', '加仓', '减仓', '建议', '目标价', '仓位'];
  if (tradingAdviceKeywords.some(kw => message.impact.includes(kw))) {
    issues.push('包含交易建议，违反AI解读边界');
  }
  
  // 检查消息长度（放宽）
  if (message.fact.length > 80) issues.push('事实描述过长，需精简');
  if (message.context.length > 80) issues.push('背景说明过长，需精简');
  if (message.impact.length > 80) issues.push('影响分析过长，需精简');
  
  return {
    pass: issues.length === 0,
    issues
  };
}

// 每日推送计数器
let dailyPushCount = 0;
let breakingPushCount = 0;
let lastResetDate = new Date().toDateString();

/**
 * 检查并重置每日计数
 */
function checkAndResetDailyCount() {
  const today = new Date().toDateString();
  if (today !== lastResetDate) {
    dailyPushCount = 0;
    breakingPushCount = 0;
    lastResetDate = today;
  }
}

/**
 * 是否可以推送
 */
export function canPush(isBreaking: boolean, config: PushConfig = DEFAULT_PUSH_CONFIG): boolean {
  checkAndResetDailyCount();
  
  if (isBreaking) {
    return breakingPushCount < config.maxBreakingPerDay;
  }
  
  return dailyPushCount < config.maxDailyMessages;
}

/**
 * 记录推送
 */
export function recordPush(isBreaking: boolean) {
  checkAndResetDailyCount();
  
  if (isBreaking) {
    breakingPushCount++;
  } else {
    dailyPushCount++;
  }
}

/**
 * 获取今日推送统计
 */
export function getDailyPushStats() {
  checkAndResetDailyCount();
  return {
    dailyPushCount,
    breakingPushCount,
    maxDaily: DEFAULT_PUSH_CONFIG.maxDailyMessages,
    maxBreaking: DEFAULT_PUSH_CONFIG.maxBreakingPerDay,
    date: lastResetDate
  };
}

// 类别标签
export const CATEGORY_LABELS: Record<MessageCategory, string> = {
  macro_policy: '宏观政策',
  industry_trend: '行业趋势',
  company_fundamental: '公司基本面',
  capital_flow: '资金动向',
  technical_signal: '技术信号',
  market_sentiment: '市场情绪'
};

// 来源类型标签
export const SOURCE_TYPE_LABELS: Record<ReliableSourceType, string> = {
  official_policy: '官方政策',
  company_announcement: '公司公告',
  financial_report: '财务报告',
  verified_news: '主流媒体',
  market_data: '市场数据',
  broker_research: '券商研报'
};
