import { supabase } from '@/integrations/supabase/client';
import { getCachedData, setCachedData } from '@/utils/requestQueue';

// 指数行情数据
export interface IndexDailyData {
  ts_code: string;
  trade_date: string;
  close: number;
  open: number;
  high: number;
  low: number;
  pre_close: number;
  change: number;
  pct_chg: number;
  vol: number;
  amount: number;
}

// 主要指数配置
export const MAJOR_INDEXES = [
  { code: '000001.SH', name: '上证指数' },
  { code: '399001.SZ', name: '深证成指' },
  { code: '399006.SZ', name: '创业板指' },
  { code: '000016.SH', name: '上证50' },
  { code: '000300.SH', name: '沪深300' },
  { code: '000905.SH', name: '中证500' },
];

// 获取指数日行情（使用新浪API）
export async function fetchIndexDaily(indexCode: string): Promise<IndexDailyData[]> {
  try {
    const cacheKey = `index_daily_${indexCode}`;
    const cached = getCachedData<IndexDailyData[]>(cacheKey);
    if (cached) return cached;

    const { data, error } = await supabase.functions.invoke('market-data', {
      body: {
        action: 'index_daily',
        symbols: [indexCode],
      }
    });

    if (error) {
      console.error('Error fetching index daily:', error);
      return [];
    }

    if (data?.code === 0 && data?.data?.items?.length > 0) {
      const item = data.data.items[0];
      const fields = data.data.fields;
      
      const result: IndexDailyData = {
        ts_code: item[fields.indexOf('ts_code')] || indexCode,
        trade_date: item[fields.indexOf('trade_date')] || '',
        open: item[fields.indexOf('open')] || 0,
        high: item[fields.indexOf('high')] || 0,
        low: item[fields.indexOf('low')] || 0,
        close: item[fields.indexOf('close')] || 0,
        pre_close: item[fields.indexOf('pre_close')] || 0,
        change: item[fields.indexOf('change')] || 0,
        pct_chg: item[fields.indexOf('pct_chg')] || 0,
        vol: item[fields.indexOf('vol')] || 0,
        amount: item[fields.indexOf('amount')] || 0,
      };
      
      const resultArray = [result];
      setCachedData(cacheKey, resultArray, 30000); // 30秒缓存
      return resultArray;
    }

    return [];
  } catch (err) {
    console.error('Error in fetchIndexDaily:', err);
    return [];
  }
}

// 获取主要指数的最新数据
export async function fetchMainIndexesLatest(): Promise<IndexDailyData[]> {
  const indexCodes = MAJOR_INDEXES.map(i => i.code);
  const results: IndexDailyData[] = [];
  
  // 并行获取所有指数
  const promises = indexCodes.map(async (code) => {
    const data = await fetchIndexDaily(code);
    if (data.length > 0) {
      return data[0];
    }
    return null;
  });

  const allData = await Promise.all(promises);
  allData.forEach(data => {
    if (data) results.push(data);
  });

  return results;
}
