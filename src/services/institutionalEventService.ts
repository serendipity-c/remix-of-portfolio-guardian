import { supabase } from '@/integrations/supabase/client';
import { getCachedData, setCachedData } from '@/utils/requestQueue';

// ==================== 统一机构事件抽象 ====================
export interface InstitutionalEvent {
  id: string;
  stockCode: string;
  stockName: string;
  sourceType: 'block_trade' | 'shareholder_change' | 'margin_change';
  direction: 'bullish' | 'bearish' | 'neutral';
  intensity: 'low' | 'medium' | 'high';
  eventTime: Date;
  shouldAlert: boolean;
  description: string;  // 简短自然语言描述
  worthAttention: boolean;
  // 内部使用，不对外展示
  _rawData?: any;
  _importance?: number;
}

// ==================== 数据获取 ====================
async function fetchInstitutionalRawData(): Promise<{
  blockTrades: any[];
  marginData: any[];
  shareholderTrades: any[];
}> {
  const cacheKey = 'institutional_raw_data';
  const cached = getCachedData<any>(cacheKey);
  if (cached) return cached;

  try {
    const { data, error } = await supabase.functions.invoke('market-data', {
      body: { action: 'batch_institutional', pageSize: 50 }
    });

    if (error || data?.code !== 0) {
      console.error('Fetch institutional data error:', error);
      return { blockTrades: [], marginData: [], shareholderTrades: [] };
    }

    const result = {
      blockTrades: data.data?.blockTrades || [],
      marginData: data.data?.marginData || [],
      shareholderTrades: data.data?.shareholderTrades || [],
    };

    setCachedData(cacheKey, result, 300000); // 5分钟缓存
    return result;
  } catch (error) {
    console.error('Fetch institutional data error:', error);
    return { blockTrades: [], marginData: [], shareholderTrades: [] };
  }
}

// ==================== 重要性判断逻辑（后台） ====================

function evaluateBlockTradeImportance(trade: any): { importance: number; direction: InstitutionalEvent['direction']; intensity: InstitutionalEvent['intensity'] } {
  let importance = 0;
  
  // 1. 交易金额（相对规模）
  const amount = trade.amount || 0; // 万元
  if (amount >= 10000) importance += 40;      // 1亿以上
  else if (amount >= 5000) importance += 30;  // 5000万以上
  else if (amount >= 1000) importance += 20;  // 1000万以上
  else importance += 5;

  // 2. 溢价/折价信号
  const premium = trade.premium || 0;
  if (premium > 5) importance += 25;          // 大幅溢价
  else if (premium > 0) importance += 15;     // 小幅溢价
  else if (premium < -5) importance += 20;    // 大幅折价（减持信号）
  else if (premium < -2) importance += 10;

  // 3. 买卖方身份
  const buyer = (trade.buyer || '').toLowerCase();
  const seller = (trade.seller || '').toLowerCase();
  if (buyer.includes('机构') || seller.includes('机构')) importance += 15;

  // 确定方向
  let direction: InstitutionalEvent['direction'] = 'neutral';
  if (premium > 2) direction = 'bullish';
  else if (premium < -3) direction = 'bearish';

  // 确定强度
  let intensity: InstitutionalEvent['intensity'] = 'low';
  if (importance >= 60) intensity = 'high';
  else if (importance >= 35) intensity = 'medium';

  return { importance, direction, intensity };
}

function evaluateMarginImportance(margin: any): { importance: number; direction: InstitutionalEvent['direction']; intensity: InstitutionalEvent['intensity'] } {
  let importance = 0;
  
  // 融资净买入额
  const rzjme = margin.rzjme || 0;
  const rzjmeAbs = Math.abs(rzjme);
  
  // 1. 净变化规模
  if (rzjmeAbs >= 100000000) importance += 40;      // 1亿以上
  else if (rzjmeAbs >= 50000000) importance += 30;  // 5000万以上
  else if (rzjmeAbs >= 10000000) importance += 15;  // 1000万以上
  else importance += 5;

  // 2. 融资余额规模判断异常
  const rzye = margin.rzye || 0;
  if (rzye > 0 && rzjmeAbs / rzye > 0.02) {
    importance += 20; // 变动超过余额2%
  }

  // 确定方向
  let direction: InstitutionalEvent['direction'] = 'neutral';
  if (rzjme > 50000000) direction = 'bullish';
  else if (rzjme < -50000000) direction = 'bearish';

  // 确定强度
  let intensity: InstitutionalEvent['intensity'] = 'low';
  if (importance >= 50) intensity = 'high';
  else if (importance >= 25) intensity = 'medium';

  return { importance, direction, intensity };
}

function evaluateShareholderImportance(trade: any): { importance: number; direction: InstitutionalEvent['direction']; intensity: InstitutionalEvent['intensity'] } {
  let importance = 0;
  
  // 1. 变动比例
  const changeRatio = Math.abs(trade.change_ratio || 0);
  if (changeRatio >= 1) importance += 40;       // 1%以上
  else if (changeRatio >= 0.5) importance += 30;
  else if (changeRatio >= 0.1) importance += 15;
  else importance += 5;

  // 2. 持股人身份
  const holderType = trade.holder_type || '';
  if (holderType === '高管') importance += 20;
  else if (holderType === '大股东') importance += 25;

  // 3. 增持比减持更值得关注
  const isIncrease = trade.in_de === 'IN';
  if (isIncrease) importance += 10;

  // 确定方向
  const direction: InstitutionalEvent['direction'] = isIncrease ? 'bullish' : 'bearish';

  // 确定强度
  let intensity: InstitutionalEvent['intensity'] = 'low';
  if (importance >= 55) intensity = 'high';
  else if (importance >= 30) intensity = 'medium';

  return { importance, direction, intensity };
}

// ==================== 生成事件描述 ====================

function generateBlockTradeDescription(trade: any, direction: InstitutionalEvent['direction']): string {
  const amount = trade.amount || 0;
  const amountStr = amount >= 10000 ? `${(amount / 10000).toFixed(1)}亿` : `${amount.toFixed(0)}万`;
  const premium = trade.premium || 0;
  
  if (direction === 'bullish') {
    return `大宗交易${amountStr}溢价${premium.toFixed(1)}%成交，机构看好`;
  } else if (direction === 'bearish') {
    return `大宗交易${amountStr}折价${Math.abs(premium).toFixed(1)}%成交，注意风险`;
  }
  return `大宗交易${amountStr}平价成交`;
}

function generateMarginDescription(margin: any, direction: InstitutionalEvent['direction']): string {
  const rzjme = margin.rzjme || 0;
  const rzjmeAbs = Math.abs(rzjme);
  const rzjmeStr = rzjmeAbs >= 100000000 ? `${(rzjmeAbs / 100000000).toFixed(2)}亿` : `${(rzjmeAbs / 10000).toFixed(0)}万`;
  
  if (direction === 'bullish') {
    return `融资净买入${rzjmeStr}，资金做多`;
  } else if (direction === 'bearish') {
    return `融资净流出${rzjmeStr}，资金撤离`;
  }
  return `融资资金变动不大`;
}

function generateShareholderDescription(trade: any, direction: InstitutionalEvent['direction']): string {
  const holderType = trade.holder_type || '股东';
  const holderName = trade.holder_name || '';
  const changeRatio = Math.abs(trade.change_ratio || 0);
  
  if (direction === 'bullish') {
    return `${holderType}${holderName ? holderName.slice(0, 6) : ''}增持${changeRatio.toFixed(2)}%，看好后市`;
  }
  return `${holderType}${holderName ? holderName.slice(0, 6) : ''}减持${changeRatio.toFixed(2)}%，留意动向`;
}

// ==================== 主函数：获取机构事件 ====================

export async function fetchInstitutionalEvents(): Promise<InstitutionalEvent[]> {
  const rawData = await fetchInstitutionalRawData();
  const events: InstitutionalEvent[] = [];
  const eventMap = new Map<string, InstitutionalEvent[]>(); // 用于合并同股票事件

  // 处理大宗交易
  for (const trade of rawData.blockTrades) {
    const { importance, direction, intensity } = evaluateBlockTradeImportance(trade);
    
    // 只有重要性足够才生成事件
    if (importance < 20) continue;
    
    const event: InstitutionalEvent = {
      id: `block_${trade.ts_code}_${trade.trade_date}`,
      stockCode: trade.ts_code,
      stockName: trade.name || '',
      sourceType: 'block_trade',
      direction,
      intensity,
      eventTime: new Date(),
      shouldAlert: importance >= 40,
      description: generateBlockTradeDescription(trade, direction),
      worthAttention: importance >= 35,
      _importance: importance,
    };
    
    events.push(event);
  }

  // 处理融资融券
  for (const margin of rawData.marginData) {
    const { importance, direction, intensity } = evaluateMarginImportance(margin);
    
    if (importance < 20) continue;
    
    const event: InstitutionalEvent = {
      id: `margin_${margin.ts_code}_${margin.trade_date}`,
      stockCode: margin.ts_code,
      stockName: margin.name || '',
      sourceType: 'margin_change',
      direction,
      intensity,
      eventTime: new Date(),
      shouldAlert: importance >= 45,
      description: generateMarginDescription(margin, direction),
      worthAttention: importance >= 30,
      _importance: importance,
    };
    
    events.push(event);
  }

  // 处理股东增减持
  for (const trade of rawData.shareholderTrades) {
    const { importance, direction, intensity } = evaluateShareholderImportance(trade);
    
    if (importance < 20) continue;
    
    const event: InstitutionalEvent = {
      id: `shareholder_${trade.ts_code}_${trade.ann_date}`,
      stockCode: trade.ts_code,
      stockName: trade.name || '',
      sourceType: 'shareholder_change',
      direction,
      intensity,
      eventTime: new Date(),
      shouldAlert: importance >= 45,
      description: generateShareholderDescription(trade, direction),
      worthAttention: importance >= 30,
      _importance: importance,
    };
    
    events.push(event);
  }

  // 按重要性排序，合并同股票事件
  events.sort((a, b) => (b._importance || 0) - (a._importance || 0));

  // 去重：同一股票只保留最重要的事件
  const uniqueEvents: InstitutionalEvent[] = [];
  const seenStocks = new Set<string>();
  
  for (const event of events) {
    const key = `${event.stockCode}_${event.sourceType}`;
    if (!seenStocks.has(key)) {
      seenStocks.add(key);
      uniqueEvents.push(event);
    }
  }

  return uniqueEvents.slice(0, 30); // 最多返回30条
}

// 获取需要提醒的事件
export async function fetchAlertableEvents(): Promise<InstitutionalEvent[]> {
  const events = await fetchInstitutionalEvents();
  return events.filter(e => e.shouldAlert);
}
