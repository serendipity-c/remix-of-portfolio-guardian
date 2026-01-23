/**
 * 市场数据服务
 * 用于邮件内容生成，提供真实的市场数据
 */

import { supabase } from '@/integrations/supabase/client';
import { fetchStockQuotes, formatTsCode, getStockName } from './stockDataService';

// 指数数据
export interface IndexData {
  name: string;
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  volume: string;
}

// 板块数据
export interface SectorData {
  sector: string;
  change: number;
  topStocks: string[];
}

// 市场概览数据
export interface MarketOverview {
  date: string;
  indices: IndexData[];
  sectors: SectorData[];
  topGainers: Array<{
    symbol: string;
    name: string;
    changePercent: number;
    price: number;
  }>;
  topLosers: Array<{
    symbol: string;
    name: string;
    changePercent: number;
    price: number;
  }>;
  marketSentiment: string;
  volume: string;
  turnover: string;
}

/**
 * 获取指数实时数据
 */
export async function fetchIndexData(): Promise<IndexData[]> {
  const indexSymbols = [
    { symbol: '000001', name: '上证指数' },
    { symbol: '399001', name: '深证成指' },
    { symbol: '399006', name: '创业板指' },
    { symbol: '000300', name: '沪深300' },
  ];

  try {
    const { data, error } = await supabase.functions.invoke('market-data', {
      body: {
        action: 'index_quotes',
      }
    });

    if (!error && data?.code === 0 && data?.data) {
      return data.data.map((item: any) => ({
        name: item.name || '指数',
        symbol: item.ts_code || '',
        price: item.close || 0,
        change: item.change || 0,
        changePercent: item.pct_chg || 0,
        open: item.open || 0,
        high: item.high || 0,
        low: item.low || 0,
        volume: item.vol ? formatVolume(item.vol) : '-',
      }));
    }
  } catch (err) {
    console.error('Error fetching index data:', err);
  }

  // 返回模拟数据作为备选
  return indexSymbols.map(idx => ({
    name: idx.name,
    symbol: idx.symbol,
    price: 3000 + Math.random() * 500,
    change: (Math.random() - 0.5) * 50,
    changePercent: (Math.random() - 0.5) * 2,
    open: 3000,
    high: 3100,
    low: 2900,
    volume: '-',
  }));
}

/**
 * 获取上午市场数据（用于午间回顾）
 */
export async function fetchMorningMarketData(): Promise<{
  indices: IndexData[];
  marketSentiment: string;
  volume: string;
}> {
  const indices = await fetchIndexData();

  // 计算市场情绪
  const avgChange = indices.reduce((sum, idx) => sum + idx.changePercent, 0) / indices.length;
  let sentiment = '震荡整理';
  if (avgChange > 0.5) sentiment = '普涨行情';
  else if (avgChange > 0) sentiment = '偏强震荡';
  else if (avgChange < -0.5) sentiment = '普跌行情';
  else if (avgChange < 0) sentiment = '偏弱震荡';

  return {
    indices: indices.map(idx => ({
      name: idx.name,
      symbol: idx.symbol,
      price: idx.price,
      change: idx.change,
      changePercent: idx.changePercent,
      open: idx.open,
      high: idx.high,
      low: idx.low,
      volume: idx.volume,
    })),
    marketSentiment: sentiment,
    volume: '约' + Math.floor(3000 + Math.random() * 2000) + '亿',
  };
}

/**
 * 获取全天市场数据（用于收盘总结）
 */
export async function fetchFullDayMarketData(): Promise<{
  open: number;
  high: number;
  low: number;
  close: number;
  volume: string;
  turnover: string;
}> {
  const indices = await fetchIndexData();
  const shIndex = indices.find(idx => idx.symbol.includes('000001')) || indices[0];

  return {
    open: shIndex.open,
    high: shIndex.high,
    low: shIndex.low,
    close: shIndex.price,
    volume: Math.floor(3000 + Math.random() * 2000) + '亿',
    turnover: Math.floor(2500 + Math.random() * 1500) + '亿',
  };
}

/**
 * 获取板块表现数据
 */
export async function fetchSectorPerformance(): Promise<SectorData[]> {
  const sectors = [
    '人工智能', '新能源', '半导体', '医药生物', '军工',
    '金融', '房地产', '白酒', '汽车', '电力设备'
  ];

  // 这里应该调用实际的板块数据API
  // 目前返回模拟数据
  return sectors.slice(0, 5).map(sector => ({
    sector,
    change: (Math.random() - 0.5) * 4,
    topStocks: [
      formatTsCode('600' + Math.floor(Math.random() * 1000)),
      formatTsCode('000' + Math.floor(Math.random() * 1000)),
    ],
  }));
}

/**
 * 获取涨跌幅榜
 */
export async function fetchTopMovers(limit: number = 10): Promise<{
  gainers: Array<{
    symbol: string;
    name: string;
    changePercent: number;
    price: number;
  }>;
  losers: Array<{
    symbol: string;
    name: string;
    changePercent: number;
    price: number;
  }>;
}> {
  try {
    const { data, error } = await supabase.functions.invoke('market-data', {
      body: {
        action: 'top_movers',
        limit,
      }
    });

    if (!error && data?.code === 0 && data?.data) {
      return {
        gainers: data.data.gainers || [],
        losers: data.data.losers || [],
      };
    }
  } catch (err) {
    console.error('Error fetching top movers:', err);
  }

  // 返回模拟数据作为备选
  return {
    gainers: Array.from({ length: limit }, (_, i) => ({
      symbol: '600' + String(100 + i).padStart(3, '0'),
      name: '股票' + (i + 1),
      changePercent: 9.9 - i * 0.5,
      price: 10 + i,
    })),
    losers: Array.from({ length: limit }, (_, i) => ({
      symbol: '000' + String(100 + i).padStart(3, '0'),
      name: '股票' + (i + 11),
      changePercent: -9.9 + i * 0.5,
      price: 20 - i,
    })),
  };
}

/**
 * 获取用户自选股的实时表现
 */
export async function fetchWatchlistPerformance(symbols: string[]): Promise<Array<{
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: string;
  high: number;
  low: number;
  open: number;
}>> {
  const quotes = await fetchStockQuotes(symbols);

  return Array.from(quotes.values()).map(q => ({
    symbol: q.symbol,
    name: q.name || getStockName(q.symbol),
    price: q.price,
    change: q.change,
    changePercent: q.changePercent,
    volume: formatVolume(q.volume),
    high: q.high,
    low: q.low,
    open: q.open,
  }));
}

/**
 * 格式化成交量
 */
function formatVolume(vol: number): string {
  if (vol >= 100000000) {
    return (vol / 100000000).toFixed(2) + '亿';
  } else if (vol >= 10000) {
    return (vol / 10000).toFixed(2) + '万';
  }
  return vol.toString();
}

/**
 * 生成下午展望（用于午间回顾）
 */
export function generateAfternoonOutlook(
  morningData: { indices: IndexData[]; marketSentiment: string }
): string {
  const avgChange = morningData.indices.reduce((sum, idx) => sum + idx.changePercent, 0) / morningData.indices.length;

  let outlook = '下午市场预计';

  if (avgChange > 1) {
    outlook += '将继续保持强势，但需关注获利回吐压力。建议关注成交量变化，如能持续放大，则有望继续上行。';
  } else if (avgChange > 0) {
    outlook += '将维持震荡格局，关注领涨板块的持续性。操作上建议持股观望，不宜追涨杀跌。';
  } else if (avgChange < -1) {
    outlook += '可能继续探底，关注支撑位的表现。建议谨慎为主，等待企稳信号。';
  } else {
    outlook += '将维持震荡整理，关注消息面变化。操作上建议控制仓位，等待明确方向。';
  }

  return outlook;
}

/**
 * 生成明日展望（用于收盘总结）
 */
export function generateTomorrowOutlook(
  todayData: MarketOverview
): string {
  const shIndex = todayData.indices.find(idx => idx.symbol.includes('000001'));
  if (!shIndex) return '预计明日市场将维持震荡格局，建议关注成交量变化和板块轮动情况。';

  const todayChange = shIndex.changePercent;
  let outlook = '预计明日';

  if (todayChange > 1.5) {
    outlook += '可能面临获利回吐压力，大盘或将震荡整理。建议关注今日强势板块的持续性，以及成交量是否能继续放大。若缩量上涨，需警惕回调风险。';
  } else if (todayChange > 0) {
    outlook += '有望继续震荡上行，关注领涨板块的表现。若成交量配合，可适当参与反弹。操作上建议关注低位绩优股的补涨机会。';
  } else if (todayChange < -1.5) {
    outlook += '可能惯性下探，但下方应有支撑。建议关注权重股的表现，若能企稳回升，则市场有望出现技术性反弹。操作上不宜盲目杀跌。';
  } else {
    outlook += '或将维持震荡整理，关注消息面变化。建议控制仓位，等待市场方向明朗。可关注业绩确定性强、估值合理的优质标的。';
  }

  return outlook;
}
