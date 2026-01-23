/**
 * AI报告生成服务
 * 整合市场数据和新闻，生成AI分析报告
 */

import { supabase } from '@/integrations/supabase/client';
import { fetchPreviousTradingDayAllNews } from './newsDataService';
import { fetchIndexData, fetchMorningMarketData, fetchFullDayMarketData, fetchWatchlistPerformance, generateAfternoonOutlook, generateTomorrowOutlook, fetchSectorPerformance, fetchTopMovers } from './marketDataService';
import { Stock } from '@/types/stock';

// AI预测结果
export interface AIPrediction {
  overallTrend: 'bullish' | 'bearish' | 'neutral';
  keyLevels: string;
  sectors: string[];
  riskFactors: string[];
  summary: string;
}

// 上午行情回顾
export interface MorningReview {
  indices: Array<{
    name: string;
    change: number;
    changePercent: number;
  }>;
  marketSentiment: string;
  volume: string;
}

// 收盘总结
export interface EODSummary {
  fullDayRecap: {
    open: number;
    high: number;
    low: number;
    close: number;
    volume: string;
    turnover: string;
  };
  indexPerformance: Array<{
    name: string;
    open: number;
    close: number;
    change: number;
    changePercent: number;
  }>;
  sectorPerformance: Array<{
    sector: string;
    change: number;
    topStocks: string[];
  }>;
  topGainers: Array<{
    symbol: string;
    name: string;
    changePercent: number;
  }>;
  topLosers: Array<{
    symbol: string;
    name: string;
    changePercent: number;
  }>;
  tradingVolumeAnalysis: string;
  tomorrowOutlook: string;
}

/**
 * 生成早上简报的AI预测
 */
export async function generateMorningBriefPrediction(
  userSymbols: string[] = []
): Promise<AIPrediction> {
  try {
    // 获取新闻数据
    const { companyNews, industryNews, usMarketNews } = await fetchPreviousTradingDayAllNews(userSymbols);

    // 获取指数数据
    const indices = await fetchIndexData();
    const shIndex = indices.find(idx => idx.symbol.includes('000001')) || indices[0];

    // 构建AI分析提示
    const prompt = {
      type: 'morning_prediction',
      data: {
        previousClose: shIndex.price,
        companyNews: companyNews.map(n => ({ title: n.title, importance: n.importance })),
        industryNews: industryNews.map(n => ({ title: n.title, industry: n.industry })),
        usMarketNews: usMarketNews.map(n => ({ title: n.title, impact: n.impact })),
        userWatchlist: userSymbols,
      }
    };

    // 调用AI生成预测
    const { data, error } = await supabase.functions.invoke('ai-analysis', {
      body: prompt
    });

    if (!error && data?.prediction) {
      return data.prediction;
    }
  } catch (err) {
    console.error('AI prediction error:', err);
  }

  // 备选方案：生成本地预测
  return generateLocalPrediction();
}

/**
 * 生成本地预测（AI失败时的备选方案）
 */
function generateLocalPrediction(): AIPrediction {
  const random = Math.random();

  let overallTrend: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  if (random > 0.6) overallTrend = 'bullish';
  else if (random < 0.3) overallTrend = 'bearish';

  const sectors = [
    '人工智能', '新能源', '半导体', '医药生物', '军工'
  ];

  return {
    overallTrend,
    keyLevels: '上证指数支撑位3000点，压力位3100点',
    sectors: sectors.slice(0, 3),
    riskFactors: [
      '外部市场波动',
      '政策不确定性',
      '成交量萎缩风险'
    ],
    summary: overallTrend === 'bullish'
      ? '今日市场预期偏多，建议关注领涨板块的持续性，适当参与优质标的。'
      : overallTrend === 'bearish'
      ? '今日市场预期偏弱，建议控制仓位，等待市场企稳信号。'
      : '今日市场预期震荡整理，建议关注成交量变化，谨慎操作。'
  };
}

/**
 * 生成午间回顾报告
 */
export async function generateMiddayReviewReport(
  userSymbols: string[] = []
): Promise<{
  morningMarketSummary: MorningReview;
  watchlistPerformance: Array<{
    symbol: string;
    name: string;
    price: number;
    change: number;
    changePercent: number;
    volume: string;
  }>;
  topGainers: Array<{
    symbol: string;
    name: string;
    changePercent: number;
  }>;
  topLosers: Array<{
    symbol: string;
    name: string;
    changePercent: number;
  }>;
  afternoonOutlook: string;
}> {
  // 获取上午市场数据
  const morningData = await fetchMorningMarketData();
  const indices = await fetchIndexData();

  // 获取自选股表现
  const watchlistPerf = await fetchWatchlistPerformance(userSymbols);

  // 获取涨跌幅榜
  const { gainers, losers } = await fetchTopMovers(5);

  // 生成下午展望
  const afternoonOutlook = generateAfternoonOutlook(morningData);

  return {
    morningMarketSummary: {
      indices: indices.map(idx => ({
        name: idx.name,
        change: idx.change,
        changePercent: idx.changePercent,
      })),
      marketSentiment: morningData.marketSentiment,
      volume: morningData.volume,
    },
    watchlistPerformance: watchlistPerf,
    topGainers: gainers.slice(0, 5),
    topLosers: losers.slice(0, 5),
    afternoonOutlook,
  };
}

/**
 * 生成收盘总结报告
 */
export async function generateEODSummaryReport(
  userSymbols: string[] = []
): Promise<EODSummary> {
  // 获取全天市场数据
  const fullDayData = await fetchFullDayMarketData();
  const indices = await fetchIndexData();

  // 获取板块表现
  const sectors = await fetchSectorPerformance();

  // 获取涨跌幅榜
  const { gainers, losers } = await fetchTopMovers(10);

  // 成交量分析
  const volumeAnalysis = generateVolumeAnalysis(fullDayData);

  // 明日展望
  const marketOverview = {
    indices,
    sectors,
    topGainers: gainers,
    topLosers: losers,
    marketSentiment: '',
    volume: fullDayData.volume,
    turnover: fullDayData.turnover,
  };
  const tomorrowOutlook = generateTomorrowOutlook(marketOverview);

  return {
    fullDayRecap: fullDayData,
    indexPerformance: indices.map(idx => ({
      name: idx.name,
      open: idx.open,
      close: idx.price,
      change: idx.change,
      changePercent: idx.changePercent,
    })),
    sectorPerformance: sectors,
    topGainers: gainers,
    topLosers: losers,
    tradingVolumeAnalysis: volumeAnalysis,
    tomorrowOutlook,
  };
}

/**
 * 生成成交量分析
 */
function generateVolumeAnalysis(data: {
  volume: string;
  turnover: string;
}): string {
  const volumeNum = parseInt(data.volume);
  const turnoverNum = parseInt(data.turnover);

  let analysis = `今日市场成交${data.volume}，成交额${data.turnover}。`;

  if (volumeNum > 4500) {
    analysis += '成交量显著放大，市场交投活跃，表明多空双方分歧较大，资金参与度较高。';
  } else if (volumeNum > 3500) {
    analysis += '成交量温和放大，市场情绪逐步回暖，资金开始活跃。';
  } else if (volumeNum < 2500) {
    analysis += '成交量明显萎缩，市场观望情绪浓厚，建议等待成交量重新放大。';
  } else {
    analysis += '成交量维持正常水平，市场交投平稳。';
  }

  return analysis;
}

/**
 * 生成早上简报完整报告（带AI预测）
 */
export async function generateCompleteMorningBrief(
  userSymbols: string[] = []
): Promise<{
  date: Date;
  previousTradingDay: string;
  companyNews: Array<{
    title: string;
    summary: string;
    relatedStocks: string[];
    importance: string;
  }>;
  industryNews: Array<{
    title: string;
    summary: string;
    industry: string;
    importance: string;
  }>;
  usMarketNews: Array<{
    title: string;
    summary: string;
    impact: string;
  }>;
  aiPrediction: AIPrediction;
}> {
  const today = new Date();
  const previousDay = new Date(today);
  previousDay.setDate(previousDay.getDate() - 1);

  // 跳过周末
  const day = previousDay.getDay();
  if (day === 0) previousDay.setDate(previousDay.getDate() - 2);
  else if (day === 6) previousDay.setDate(previousDay.getDate() - 1);

  const [allNews, aiPrediction] = await Promise.all([
    fetchPreviousTradingDayAllNews(userSymbols),
    generateMorningBriefPrediction(userSymbols),
  ]);

  return {
    date: today,
    previousTradingDay: previousDay.toISOString().split('T')[0],
    companyNews: allNews.companyNews.map(n => ({
      title: n.title,
      summary: n.summary,
      relatedStocks: n.relatedStocks,
      importance: n.importance,
    })),
    industryNews: allNews.industryNews.map(n => ({
      title: n.title,
      summary: n.summary,
      industry: n.industry,
      importance: n.importance,
    })),
    usMarketNews: allNews.usMarketNews.map(n => ({
      title: n.title,
      summary: n.summary,
      impact: n.impact,
    })),
    aiPrediction,
  };
}
