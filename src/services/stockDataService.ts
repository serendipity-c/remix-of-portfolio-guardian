import { supabase } from '@/integrations/supabase/client';
import { Stock, NewsItem } from '@/types/stock';
import { getCachedData, setCachedData } from '@/utils/requestQueue';

// 格式化日期为 YYYYMMDD
function formatDate(date: Date): string {
  return date.toISOString().split('T')[0].replace(/-/g, '');
}

// 获取最近的交易日（跳过周末）
function getLastTradingDate(): Date {
  const now = new Date();
  const day = now.getDay();
  
  if (day === 6) now.setDate(now.getDate() - 1);
  else if (day === 0) now.setDate(now.getDate() - 2);
  else if (day === 1 && now.getHours() < 9) now.setDate(now.getDate() - 3);
  else if (now.getHours() < 9) now.setDate(now.getDate() - 1);
  
  return now;
}

// 转换股票代码格式：600519 -> 600519.SH, 00700 -> 00700.HK
export function formatTsCode(symbol: string): string {
  if (symbol.includes('.')) return symbol;
  // 港股：5位数字，如 00700.HK
  if (/^\d{5}$/.test(symbol)) {
    return `${symbol}.HK`;
  }
  // A股上海：6或9开头的6位数字
  if (/^[69]\d{5}$/.test(symbol)) {
    return `${symbol}.SH`;
  }
  // A股深圳：其他6位数字
  if (/^\d{6}$/.test(symbol)) {
    return `${symbol}.SZ`;
  }
  // 其他情况保持原样
  return symbol;
}

// 解析 ts_code 获取纯代码
export function parseSymbol(tsCode: string): string {
  return tsCode.split('.')[0];
}

// 统一的行情数据接口
interface QuoteData {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  prevClose: number;
  name?: string;
}

// 批量获取股票实时行情
export async function fetchStockQuotes(symbols: string[]): Promise<Map<string, QuoteData>> {
  const quotes = new Map<string, QuoteData>();
  if (!symbols.length) return quotes;

  const tradingDate = getLastTradingDate();
  const dateStr = formatDate(tradingDate);
  const cacheKey = `stock_quotes_${symbols.join('_')}_${dateStr}`;

  const cached = getCachedData<Record<string, QuoteData>>(cacheKey);
  if (cached) {
    Object.entries(cached).forEach(([k, v]) => quotes.set(k, v));
    return quotes;
  }

  try {
    const tsCodes = symbols.map(s => formatTsCode(s));
    
    const { data, error } = await supabase.functions.invoke('market-data', {
      body: {
        action: 'batch_quotes',
        symbols: tsCodes,
      }
    });

    if (!error && data?.code === 0 && data?.data) {
      for (const symbol of symbols) {
        const tsCode = formatTsCode(symbol);
        const quoteResponse = data.data[tsCode];
        
        if (quoteResponse?.code === 0 && quoteResponse?.data) {
          const q = quoteResponse.data;
          quotes.set(symbol, {
            symbol,
            price: q.price || q.close || 0,
            change: q.change || 0,
            changePercent: q.changePercent || q.pct_chg || 0,
            open: q.open || 0,
            high: q.high || 0,
            low: q.low || 0,
            volume: q.volume || q.vol || 0,
            prevClose: q.prevClose || q.pre_close || 0,
            name: q.name,
          });
        }
      }
      
      if (quotes.size > 0) {
        setCachedData(cacheKey, Object.fromEntries(quotes), 30000); // 30秒缓存
      }
    }
  } catch (err) {
    console.error('Error fetching batch quotes:', err);
  }
  
  return quotes;
}

// 将 QuoteData 转换为 Stock
export function quoteToStock(quote: QuoteData, name: string): Stock {
  return {
    id: formatTsCode(quote.symbol),
    symbol: parseSymbol(quote.symbol),
    name: quote.name || name,
    price: quote.price,
    change: quote.change,
    changePercent: quote.changePercent,
    volume: quote.volume,
    high: quote.high,
    low: quote.low,
    open: quote.open,
    prevClose: quote.prevClose,
    lastUpdate: new Date(),
  };
}

// 股票基本信息（名称映射）
const STOCK_NAMES: Record<string, string> = {
  '600519': '贵州茅台',
  '000858': '五粮液',
  '601318': '中国平安',
  '300750': '宁德时代',
  '600036': '招商银行',
  '000001': '平安银行',
  '600900': '长江电力',
  '601899': '紫金矿业',
  '002594': '比亚迪',
  '600276': '恒瑞医药',
  '601012': '隆基绿能',
  '000333': '美的集团',
  '600030': '中信证券',
  '601166': '兴业银行',
  '600000': '浦发银行',
  '000002': '万科A',
  '600887': '伊利股份',
  '000568': '泸州老窖',
  '002714': '牧原股份',
  '300059': '东方财富',
};

export function getStockName(symbol: string): string {
  return STOCK_NAMES[symbol] || symbol;
}

// 获取初始自选股（真实数据）
export async function fetchInitialStocks(defaultSymbols: string[] = ['600519', '000858', '601318', '300750', '600036']): Promise<Stock[]> {
  const stocks: Stock[] = [];
  const quotes = await fetchStockQuotes(defaultSymbols);

  for (const symbol of defaultSymbols) {
    const quote = quotes.get(symbol);
    if (quote && quote.price > 0) {
      stocks.push(quoteToStock(quote, getStockName(symbol)));
    } else {
      stocks.push({
        id: formatTsCode(symbol),
        symbol,
        name: getStockName(symbol),
        price: 0,
        change: 0,
        changePercent: 0,
        volume: 0,
        high: 0,
        low: 0,
        open: 0,
        prevClose: 0,
        lastUpdate: new Date(),
      });
    }
  }

  return stocks;
}

// 刷新股票行情
export async function refreshStockQuotes(stocks: Stock[]): Promise<Stock[]> {
  const symbols = stocks.map(s => s.symbol);
  const quotes = await fetchStockQuotes(symbols);

  return stocks.map(stock => {
    const quote = quotes.get(stock.symbol);
    if (quote && quote.price > 0) {
      return quoteToStock(quote, stock.name);
    }
    return stock;
  });
}

// 获取历史数据
export async function fetchStockHistory(symbol: string, days: number = 30): Promise<any[]> {
  const tsCode = formatTsCode(symbol);
  const cacheKey = `history_${tsCode}_${days}`;
  
  const cached = getCachedData<any[]>(cacheKey);
  if (cached) return cached;

  try {
    const { data, error } = await supabase.functions.invoke('market-data', {
      body: {
        action: 'history',
        symbols: [tsCode],
        days,
      }
    });

    if (!error && data?.code === 0 && data?.data) {
      setCachedData(cacheKey, data.data, 300000); // 5分钟缓存
      return data.data;
    }
  } catch (err) {
    console.error('Error fetching history:', err);
  }

  return [];
}

// 获取新闻资讯
export async function fetchRelatedNews(symbols: string[]): Promise<NewsItem[]> {
  const news: NewsItem[] = [];
  if (!symbols.length) return news;

  const cacheKey = `news_${symbols.slice(0, 3).join('_')}`;
  const cached = getCachedData<NewsItem[]>(cacheKey);
  if (cached) return cached;

  try {
    const { data, error } = await supabase.functions.invoke('market-data', {
      body: {
        action: 'news',
      }
    });

    if (!error && data?.code === 0 && data?.data) {
      const stockNames = symbols.map(s => getStockName(s));
      
      for (const item of data.data) {
        const content = (item.title || '') + (item.summary || '');
        const relatedSymbols: string[] = [];

        symbols.forEach((symbol, i) => {
          if (content.includes(stockNames[i]) || content.includes(symbol)) {
            relatedSymbols.push(symbol);
          }
        });

        // 判断新闻重要性
        let importance: 'high' | 'medium' | 'low' = 'medium';
        const title = (item.title || '').toLowerCase();
        if (title.includes('突发') || title.includes('重大') || title.includes('暴跌') || title.includes('暴涨')) {
          importance = 'high';
        }

        news.push({
          id: `news-${item.id || Date.now()}`,
          title: item.title,
          source: item.source || '财经新闻',
          timestamp: new Date(item.datetime || Date.now()),
          type: 'news',
          relatedStocks: relatedSymbols,
          importance,
          summary: item.summary?.substring(0, 150),
        });
      }
    }

    setCachedData(cacheKey, news, 600000); // 10分钟缓存
  } catch (err) {
    console.error('Error fetching news:', err);
  }

  return news.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, 20);
}

// 获取公告（使用本地生成）
export async function fetchRelatedAnnouncements(symbols: string[]): Promise<NewsItem[]> {
  const news: NewsItem[] = [];
  if (!symbols.length) return news;

  const cacheKey = `announcements_${symbols.join('_')}`;
  const cached = getCachedData<NewsItem[]>(cacheKey);
  if (cached) return cached;

  const stockNames = symbols.map(s => getStockName(s));
  
  // 基于股票生成模拟公告（实际生产环境可接入公告API）
  symbols.slice(0, 3).forEach((symbol, idx) => {
    const name = stockNames[idx];
    const baseAnnouncements = [
      { title: `${name}发布投资者关系活动记录表`, importance: 'medium' as const },
      { title: `${name}关于股东减持股份进展公告`, importance: 'high' as const },
    ];
    
    baseAnnouncements.forEach((ann, annIdx) => {
      news.push({
        id: `ann-${symbol}-${annIdx}`,
        title: ann.title,
        source: symbol.startsWith('6') ? '上交所公告' : '深交所公告',
        timestamp: new Date(Date.now() - (idx * 24 + annIdx * 8) * 60 * 60 * 1000),
        type: 'announcement',
        relatedStocks: [symbol],
        importance: ann.importance,
      });
    });
  });

  setCachedData(cacheKey, news, 300000);
  return news.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
}

// 获取所有资讯
export async function fetchAllRelatedNews(symbols: string[]): Promise<NewsItem[]> {
  const [announcements, news] = await Promise.all([
    fetchRelatedAnnouncements(symbols),
    fetchRelatedNews(symbols),
  ]);

  return [...announcements, ...news]
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, 30);
}

// 宏观经济数据接口
export interface MacroData {
  seriesId: string;
  title: string;
  value: number;
  date: string;
}

export async function fetchMacroData(seriesIds?: string[]): Promise<MacroData[]> {
  const cacheKey = `macro_${(seriesIds || []).join('_')}`;
  const cached = getCachedData<MacroData[]>(cacheKey);
  if (cached) return cached;

  try {
    const { data, error } = await supabase.functions.invoke('market-data', {
      body: {
        action: 'macro',
        seriesIds,
      }
    });

    if (!error && data?.code === 0 && data?.data) {
      setCachedData(cacheKey, data.data, 3600000); // 1小时缓存
      return data.data;
    }
  } catch (err) {
    console.error('Error fetching macro data:', err);
  }

  return [];
}
