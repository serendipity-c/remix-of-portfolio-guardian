import { supabase } from '@/integrations/supabase/client';
import { getCachedData, setCachedData } from '@/utils/requestQueue';
import { getStockName } from '@/services/stockDataService';

// 股东增减持数据
export interface ShareholderTradeData {
  ts_code: string;
  ann_date: string;
  holder_name: string;
  holder_type: string;
  in_de: 'IN' | 'DE';
  change_vol: number;
  change_ratio: number;
  after_share: number;
  after_ratio: number;
  avg_price: number;
  total_share: number;
  name?: string;
}

// 大宗交易数据
export interface BlockTradeData {
  ts_code: string;
  trade_date: string;
  price: number;
  vol: number;
  amount: number;
  buyer: string;
  seller: string;
  name?: string;
  premium?: number;
  close_price?: number;
}

// 融资融券数据
export interface MarginDetailData {
  ts_code: string;
  trade_date: string;
  rzye: number;
  rqye: number;
  rzrqye: number;
  rzmre: number;
  rzche: number;
  rqmcl: number;
  rqchl: number;
  rqjme: number;
  rzrqjme: number;
  name?: string;
  rzjme?: number;
  rqjmg?: number;
}

// 每日指标数据
export interface DailyBasicData {
  ts_code: string;
  trade_date: string;
  close: number;
  turnover_rate: number;
  turnover_rate_f: number;
  volume_ratio: number;
  pe: number;
  pe_ttm: number;
  pb: number;
  ps: number;
  ps_ttm: number;
  dv_ratio: number;
  dv_ttm: number;
  total_share: number;
  float_share: number;
  free_share: number;
  total_mv: number;
  circ_mv: number;
}

// 从东方财富获取真实机构数据
async function fetchEastMoneyData(action: string, pageSize: number = 50): Promise<any> {
  const cacheKey = `em_${action}_${pageSize}`;
  const cached = getCachedData<any>(cacheKey);
  if (cached) return cached;

  try {
    console.log(`Fetching EastMoney ${action} data...`);
    const { data, error } = await supabase.functions.invoke('market-data', {
      body: { action, pageSize }
    });

    if (error) {
      console.error(`EastMoney ${action} error:`, error);
      return null;
    }

    if (data?.code === 0 && data?.data) {
      console.log(`EastMoney ${action}: fetched ${data.data.length || 'batch'} records from ${data.source}`);
      setCachedData(cacheKey, data.data, 300000); // 缓存5分钟
      return data.data;
    }

    return null;
  } catch (error) {
    console.error(`EastMoney ${action} error:`, error);
    return null;
  }
}

// 批量获取多只股票的机构数据
export async function fetchInstitutionalDataBatch(
  symbols: string[],
  date?: Date
): Promise<{
  shareholderTrades: Map<string, ShareholderTradeData[]>;
  blockTrades: Map<string, BlockTradeData[]>;
  marginDetails: Map<string, MarginDetailData[]>;
}> {
  const shareholderTrades = new Map<string, ShareholderTradeData[]>();
  const blockTrades = new Map<string, BlockTradeData[]>();
  const marginDetails = new Map<string, MarginDetailData[]>();

  if (!symbols.length) {
    return { shareholderTrades, blockTrades, marginDetails };
  }

  try {
    // 批量获取所有机构数据
    const batchData = await fetchEastMoneyData('batch_institutional', 50);
    
    if (batchData) {
      // 处理股东增减持数据
      if (batchData.shareholderTrades) {
        for (const trade of batchData.shareholderTrades) {
          const symbol = trade.ts_code;
          if (!shareholderTrades.has(symbol)) {
            shareholderTrades.set(symbol, []);
          }
          shareholderTrades.get(symbol)!.push(trade);
        }
      }

      // 处理大宗交易数据
      if (batchData.blockTrades) {
        for (const trade of batchData.blockTrades) {
          const symbol = trade.ts_code;
          if (!blockTrades.has(symbol)) {
            blockTrades.set(symbol, []);
          }
          blockTrades.get(symbol)!.push(trade);
        }
      }

      // 处理融资融券数据
      if (batchData.marginData) {
        for (const margin of batchData.marginData) {
          const symbol = margin.ts_code;
          if (!marginDetails.has(symbol)) {
            marginDetails.set(symbol, []);
          }
          marginDetails.get(symbol)!.push(margin);
        }
      }
    }

    // 确保每个请求的symbol都有数据（即使是空数组）
    for (const symbol of symbols) {
      if (!shareholderTrades.has(symbol)) shareholderTrades.set(symbol, []);
      if (!blockTrades.has(symbol)) blockTrades.set(symbol, []);
      if (!marginDetails.has(symbol)) marginDetails.set(symbol, []);
    }

  } catch (error) {
    console.error('Batch institutional data error:', error);
    // 返回空数据
    for (const symbol of symbols) {
      shareholderTrades.set(symbol, []);
      blockTrades.set(symbol, []);
      marginDetails.set(symbol, []);
    }
  }

  return { shareholderTrades, blockTrades, marginDetails };
}

// 获取单只股票的股东增减持
export async function fetchShareholderTrades(symbol?: string): Promise<ShareholderTradeData[]> {
  const data = await fetchEastMoneyData('stk_holdertrade', 50);
  if (!data || !Array.isArray(data)) return [];
  
  if (symbol) {
    return data.filter((t: ShareholderTradeData) => t.ts_code === symbol);
  }
  return data;
}

// 获取所有大宗交易数据
export async function fetchBlockTrades(symbol?: string): Promise<BlockTradeData[]> {
  const data = await fetchEastMoneyData('block_trade', 50);
  if (!data || !Array.isArray(data)) return [];
  
  if (symbol) {
    return data.filter((t: BlockTradeData) => t.ts_code === symbol);
  }
  return data;
}

// 获取所有融资融券数据
export async function fetchMarginDetail(symbol?: string): Promise<MarginDetailData[]> {
  const data = await fetchEastMoneyData('margin_detail', 50);
  if (!data || !Array.isArray(data)) return [];
  
  if (symbol) {
    return data.filter((m: MarginDetailData) => m.ts_code === symbol);
  }
  return data;
}

// 获取每日指标（使用模拟数据 - 暂无免费数据源）
export async function fetchDailyBasic(symbol: string): Promise<DailyBasicData[]> {
  const seed = parseInt(symbol.replace(/\D/g, '').slice(0, 4)) || 1000;
  const today = new Date();
  
  return [{
    ts_code: symbol,
    trade_date: today.toISOString().split('T')[0].replace(/-/g, ''),
    close: 50 + (seed % 200),
    turnover_rate: 1 + (seed % 10) / 10,
    turnover_rate_f: 1.5 + (seed % 10) / 10,
    volume_ratio: 0.8 + (seed % 5) / 10,
    pe: 15 + (seed % 30),
    pe_ttm: 14 + (seed % 30),
    pb: 1 + (seed % 10) / 5,
    ps: 2 + (seed % 10) / 5,
    ps_ttm: 2 + (seed % 10) / 5,
    dv_ratio: (seed % 5) / 10,
    dv_ttm: (seed % 5) / 10,
    total_share: 1000000000 + seed * 1000000,
    float_share: 800000000 + seed * 800000,
    free_share: 500000000 + seed * 500000,
    total_mv: (50 + seed % 200) * 10000000,
    circ_mv: (50 + seed % 200) * 8000000,
  }];
}

// 机构动态分析结果
export interface InstitutionalAnalysis {
  symbol: string;
  shareholderActivity: {
    hasActivity: boolean;
    netDirection: 'increase' | 'decrease' | 'neutral';
    totalChangeRatio: number;
    keyHolders: string[];
    summary: string;
  };
  blockTradeActivity: {
    hasActivity: boolean;
    totalAmount: number;
    avgPremium: number;
    summary: string;
  };
  marginActivity: {
    hasActivity: boolean;
    rzChange: number;
    rqChange: number;
    netDirection: 'bullish' | 'bearish' | 'neutral';
    summary: string;
  };
  overallSentiment: 'bullish' | 'bearish' | 'neutral';
  alertLevel: 'critical' | 'warning' | 'info' | 'none';
}

// 分析机构动态
export function analyzeInstitutionalData(
  symbol: string,
  shareholderTrades: ShareholderTradeData[],
  blockTrades: BlockTradeData[],
  marginDetail: MarginDetailData[],
  currentPrice?: number
): InstitutionalAnalysis {
  const shareholderActivity = analyzeShareholderTrades(shareholderTrades);
  const blockTradeActivity = analyzeBlockTrades(blockTrades, currentPrice);
  const marginActivity = analyzeMarginData(marginDetail);

  let bullishSignals = 0;
  let bearishSignals = 0;

  if (shareholderActivity.netDirection === 'increase') bullishSignals++;
  if (shareholderActivity.netDirection === 'decrease') bearishSignals++;
  if (blockTradeActivity.avgPremium > 0) bullishSignals++;
  if (blockTradeActivity.avgPremium < -5) bearishSignals++;
  if (marginActivity.netDirection === 'bullish') bullishSignals++;
  if (marginActivity.netDirection === 'bearish') bearishSignals++;

  const overallSentiment = bullishSignals > bearishSignals ? 'bullish' 
    : bearishSignals > bullishSignals ? 'bearish' 
    : 'neutral';

  let alertLevel: InstitutionalAnalysis['alertLevel'] = 'none';
  const hasSignificantActivity = 
    shareholderActivity.hasActivity || 
    blockTradeActivity.hasActivity || 
    marginActivity.hasActivity;

  if (hasSignificantActivity) {
    if (Math.abs(shareholderActivity.totalChangeRatio) > 1 || 
        blockTradeActivity.totalAmount > 10000 ||
        Math.abs(marginActivity.rzChange) > 10) {
      alertLevel = 'critical';
    } else if (Math.abs(shareholderActivity.totalChangeRatio) > 0.5 ||
               blockTradeActivity.totalAmount > 5000 ||
               Math.abs(marginActivity.rzChange) > 5) {
      alertLevel = 'warning';
    } else {
      alertLevel = 'info';
    }
  }

  return {
    symbol,
    shareholderActivity,
    blockTradeActivity,
    marginActivity,
    overallSentiment,
    alertLevel,
  };
}

function analyzeShareholderTrades(trades: ShareholderTradeData[]): InstitutionalAnalysis['shareholderActivity'] {
  if (!trades.length) {
    return {
      hasActivity: false,
      netDirection: 'neutral',
      totalChangeRatio: 0,
      keyHolders: [],
      summary: '无股东增减持记录',
    };
  }

  let totalIncrease = 0;
  let totalDecrease = 0;
  const keyHolders: string[] = [];

  trades.forEach(trade => {
    if (trade.in_de === 'IN') {
      totalIncrease += trade.change_ratio || 0;
    } else {
      totalDecrease += Math.abs(trade.change_ratio) || 0;
    }
    if (trade.holder_name && !keyHolders.includes(trade.holder_name)) {
      keyHolders.push(trade.holder_name);
    }
  });

  const netChange = totalIncrease - totalDecrease;
  const netDirection = netChange > 0.1 ? 'increase' 
    : netChange < -0.1 ? 'decrease' 
    : 'neutral';

  const summary = netDirection === 'increase' 
    ? `股东净增持 ${netChange.toFixed(2)}%`
    : netDirection === 'decrease'
    ? `股东净减持 ${Math.abs(netChange).toFixed(2)}%`
    : '股东持股稳定';

  return {
    hasActivity: trades.length > 0,
    netDirection,
    totalChangeRatio: netChange,
    keyHolders: keyHolders.slice(0, 5),
    summary,
  };
}

function analyzeBlockTrades(trades: BlockTradeData[], currentPrice?: number): InstitutionalAnalysis['blockTradeActivity'] {
  if (!trades.length) {
    return {
      hasActivity: false,
      totalAmount: 0,
      avgPremium: 0,
      summary: '无大宗交易记录',
    };
  }

  const totalAmount = trades.reduce((sum, t) => sum + (t.amount || 0), 0);
  
  // 使用数据中的溢价率
  let avgPremium = 0;
  const tradesWithPremium = trades.filter(t => t.premium !== undefined);
  if (tradesWithPremium.length > 0) {
    avgPremium = tradesWithPremium.reduce((sum, t) => sum + (t.premium || 0), 0) / tradesWithPremium.length;
  } else if (currentPrice && currentPrice > 0) {
    const totalPremium = trades.reduce((sum, t) => {
      const premium = ((t.price - currentPrice) / currentPrice) * 100;
      return sum + premium;
    }, 0);
    avgPremium = totalPremium / trades.length;
  }

  const summary = avgPremium > 0 
    ? `大宗交易 ${totalAmount.toFixed(0)}万，溢价${avgPremium.toFixed(1)}%`
    : avgPremium < -3
    ? `大宗交易 ${totalAmount.toFixed(0)}万，折价${Math.abs(avgPremium).toFixed(1)}%`
    : `大宗交易 ${totalAmount.toFixed(0)}万，平价成交`;

  return {
    hasActivity: trades.length > 0,
    totalAmount,
    avgPremium,
    summary,
  };
}

function analyzeMarginData(margins: MarginDetailData[]): InstitutionalAnalysis['marginActivity'] {
  if (!margins.length) {
    return {
      hasActivity: false,
      rzChange: 0,
      rqChange: 0,
      netDirection: 'neutral',
      summary: '无融资融券数据',
    };
  }

  const latest = margins[0];
  // 使用净买入额（如果有的话）
  const rzChange = latest.rzjme !== undefined 
    ? latest.rzjme / 100000000 
    : (latest.rzmre - latest.rzche) / 100000000;
  const rqChange = latest.rqjmg !== undefined
    ? latest.rqjmg / 100000000
    : (latest.rqmcl - latest.rqchl) / 100000000;

  const netDirection = rzChange > 0.5 ? 'bullish' 
    : rzChange < -0.5 ? 'bearish'
    : 'neutral';

  const summary = rzChange > 0 
    ? `融资净买入 ${rzChange.toFixed(2)}亿`
    : rzChange < 0
    ? `融资净流出 ${Math.abs(rzChange).toFixed(2)}亿`
    : '融资资金平稳';

  return {
    hasActivity: true,
    rzChange,
    rqChange,
    netDirection,
    summary,
  };
}
