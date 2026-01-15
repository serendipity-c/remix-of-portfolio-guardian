import { getCachedData, setCachedData } from '@/utils/requestQueue';

export interface StockInfo {
  symbol: string;
  name: string;
  market: string;
  industry?: string;
  listDate?: string;
}

// 港股（真实名称）
const HONG_KONG_STOCKS: StockInfo[] = [
  { symbol: '00700', name: '腾讯控股', market: '港股', industry: '互联网' },
  { symbol: '09988', name: '阿里巴巴', market: '港股', industry: '互联网' },
  { symbol: '03690', name: '美团', market: '港股', industry: '互联网' },
  { symbol: '01810', name: '小米集团', market: '港股', industry: '消费电子' },
  { symbol: '01024', name: '快手', market: '港股', industry: '互联网' },
  { symbol: '02855', name: '比亚迪电子', market: '港股', industry: '消费电子' },
  { symbol: '00941', name: '中国移动', market: '港股', industry: '通信' },
  { symbol: '01398', name: '工商银行', market: '港股', industry: '银行' },
  { symbol: '00939', name: '建设银行', market: '港股', industry: '银行' },
  { symbol: '03988', name: '中国银行', market: '港股', industry: '银行' },
  { symbol: '01288', name: '农业银行', market: '港股', industry: '银行' },
  { symbol: '02318', name: '中国平安', market: '港股', industry: '保险' },
  { symbol: '01299', name: '友邦保险', market: '港股', industry: '保险' },
  { symbol: '00267', name: '中信股份', market: '港股', industry: '综合' },
  { symbol: '00001', name: '长和', market: '港股', industry: '综合' },
  { symbol: '00002', name: '中电控股', market: '港股', industry: '电力' },
];

// 从本地 JSON 文件加载完整的股票数据（从新 Excel 导出）
async function loadCompleteStocks(): Promise<StockInfo[]> {
  try {
    const response = await fetch('/stocks-complete.json');
    if (!response.ok) {
      console.error('Failed to load stocks JSON:', response.status);
      return [];
    }

    const data = await response.json();
    console.log(`Loaded ${data.length} stocks from complete Excel data`);
    return data;
  } catch (error) {
    console.error('Error loading stocks from Excel:', error);
    return [];
  }
}

// 全局股票列表缓存
let globalStockList: StockInfo[] | null = null;
let stockListPromise: Promise<StockInfo[]> | null = null;

// 获取所有股票
export async function getAllStocks(): Promise<StockInfo[]> {
  // 检查缓存
  const cached = getCachedData<StockInfo[]>('stock_list_full');
  if (cached) {
    console.log('Using cached stock list');
    return cached;
  }

  // 如果已经在加载中，返回相同的 Promise
  if (stockListPromise) {
    return stockListPromise;
  }

  // 创建加载 Promise
  stockListPromise = (async () => {
    // 从完整 Excel 文件加载股票数据（5472支A股）
    const excelStocks = await loadCompleteStocks();

    let finalStocks: StockInfo[];

    if (excelStocks && excelStocks.length > 0) {
      // Excel 加载成功，使用真实数据
      finalStocks = [...excelStocks, ...HONG_KONG_STOCKS];
      console.log(`Using ${excelStocks.length} stocks from complete Excel + ${HONG_KONG_STOCKS.length} HK stocks`);
    } else {
      // Excel 加载失败，返回港股
      finalStocks = HONG_KONG_STOCKS;
      console.log('Excel loading failed, using HK stocks only');
    }

    globalStockList = finalStocks;

    // 缓存 24 小时
    setCachedData('stock_list_full', finalStocks, 24 * 60 * 60 * 1000);

    return finalStocks;
  })();

  try {
    const result = await stockListPromise;
    return result;
  } finally {
    stockListPromise = null;
  }
}

// 获取所有股票（同步版本，用于初始化）
export function getAllStocksSync(): StockInfo[] {
  if (globalStockList) {
    return globalStockList;
  }

  const cached = getCachedData<StockInfo[]>('stock_list_full');
  if (cached) {
    return cached;
  }

  // 如果没有缓存，返回港股并启动异步加载
  globalStockList = HONG_KONG_STOCKS;

  // 后台启动加载
  getAllStocks().catch(console.error);

  return HONG_KONG_STOCKS;
}

// 搜索股票
export async function searchStocks(query: string): Promise<StockInfo[]> {
  if (!query || query.trim() === '') {
    return (await getAllStocks()).slice(0, 100);
  }

  const q = query.toLowerCase();
  const allStocks = await getAllStocks();

  return allStocks
    .filter(stock =>
      stock.symbol.toLowerCase().includes(q) ||
      stock.name.toLowerCase().includes(q) ||
      (stock.industry && stock.industry.toLowerCase().includes(q))
    )
    .slice(0, 100); // 限制返回100条结果
}

// 搜索股票（同步版本）
export function searchStocksSync(query: string): StockInfo[] {
  if (!query || query.trim() === '') {
    return getAllStocksSync().slice(0, 100);
  }

  const q = query.toLowerCase();
  const allStocks = getAllStocksSync();

  return allStocks
    .filter(stock =>
      stock.symbol.toLowerCase().includes(q) ||
      stock.name.toLowerCase().includes(q) ||
      (stock.industry && stock.industry.toLowerCase().includes(q))
    )
    .slice(0, 100);
}

// 按市场分类
export function getStocksByMarket(): Record<string, StockInfo[]> {
  const allStocks = getAllStocksSync();
  const markets: Record<string, StockInfo[]> = {};

  allStocks.forEach(stock => {
    if (!markets[stock.market]) {
      markets[stock.market] = [];
    }
    markets[stock.market].push(stock);
  });

  return markets;
}

// 按行业分类
export function getStocksByIndustry(): Record<string, StockInfo[]> {
  const allStocks = getAllStocksSync();
  const industries: Record<string, StockInfo[]> = {};

  allStocks.forEach(stock => {
    const industry = stock.industry || '其他';
    if (!industries[industry]) {
      industries[industry] = [];
    }
    if (stock.industry) {
      industries[industry].push(stock);
    }
  });

  return industries;
}

// 获取港股列表
export function getHongKongStocks(): StockInfo[] {
  return HONG_KONG_STOCKS;
}

// 根据代码获取股票信息
export function getStockBySymbol(symbol: string): StockInfo | undefined {
  const allStocks = getAllStocksSync();
  return allStocks.find(stock => stock.symbol === symbol);
}
