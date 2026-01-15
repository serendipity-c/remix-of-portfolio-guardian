import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Stock } from '@/types/stock';
import { refreshStockQuotes, formatTsCode } from '@/services/stockDataService';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

interface WatchlistItem {
  id: string;
  user_id: string;
  symbol: string;
  name: string;
  added_at: string;
  sort_order: number;
}

// 默认自选股列表（未登录用户使用）
const DEFAULT_SYMBOLS = ['600519', '000858', '300750', '002594', '601318'];

export function useWatchlist() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [watchlistItems, setWatchlistItems] = useState<WatchlistItem[]>([]);

  // 加载用户自选股
  const loadWatchlist = useCallback(async () => {
    if (authLoading) return;
    
    setIsLoading(true);
    try {
      if (isAuthenticated && user) {
        // 登录用户：从数据库加载自选股
        const { data, error } = await supabase
          .from('user_watchlist')
          .select('*')
          .eq('user_id', user.id)
          .order('sort_order', { ascending: true });

        if (error) {
          console.error('加载自选股失败:', error);
          return;
        }

        setWatchlistItems(data || []);

        if (data && data.length > 0) {
          // 获取实时行情
          const symbols = data.map(item => item.symbol);
          const stocksData = await fetchStockQuotes(symbols, data);
          setStocks(stocksData);
        } else {
          setStocks([]);
        }
      } else {
        // 未登录用户：使用默认自选股
        const stocksData = await fetchStockQuotes(DEFAULT_SYMBOLS, null);
        setStocks(stocksData);
      }
    } catch (err) {
      console.error('加载自选股失败:', err);
    } finally {
      setIsLoading(false);
    }
  }, [user, isAuthenticated, authLoading]);

  // 获取股票行情
  const fetchStockQuotes = async (
    symbols: string[], 
    watchlistData: WatchlistItem[] | null
  ): Promise<Stock[]> => {
    try {
      const tsCodes = symbols.map(s => formatTsCode(s));
      const { data, error } = await supabase.functions.invoke('market-data', {
        body: {
          action: 'batch_quotes',
          symbols: tsCodes,
        }
      });

      if (error || data?.code !== 0) {
        console.error('获取行情失败:', error || data?.message);
        return [];
      }

      const stocksData: Stock[] = symbols.map(symbol => {
        const tsCode = formatTsCode(symbol);
        const quote = data.data?.[tsCode];
        const watchlistItem = watchlistData?.find(w => w.symbol === symbol);
        
        if (quote?.code === 0 && quote?.data) {
          const q = quote.data;
          return {
            id: tsCode,
            symbol,
            name: watchlistItem?.name || q.name || symbol,
            price: q.price || q.close || 0,
            change: q.change || 0,
            changePercent: q.changePercent || q.pct_chg || 0,
            volume: q.volume || q.vol || 0,
            high: q.high || 0,
            low: q.low || 0,
            open: q.open || 0,
            prevClose: q.prevClose || q.pre_close || 0,
            lastUpdate: new Date(),
          };
        }
        
        return {
          id: tsCode,
          symbol,
          name: watchlistItem?.name || symbol,
          price: 0,
          change: 0,
          changePercent: 0,
          volume: 0,
          high: 0,
          low: 0,
          open: 0,
          prevClose: 0,
          lastUpdate: new Date(),
        };
      });

      return stocksData;
    } catch (err) {
      console.error('获取行情失败:', err);
      return [];
    }
  };

  // 添加自选股
  const addStock = useCallback(async (stock: Stock) => {
    if (stocks.some(s => s.symbol === stock.symbol)) {
      toast.error('股票已存在', { description: `${stock.name} 已在监控列表中` });
      return false;
    }

    if (isAuthenticated && user) {
      // 登录用户：保存到数据库
      const { error } = await supabase
        .from('user_watchlist')
        .insert({
          user_id: user.id,
          symbol: stock.symbol,
          name: stock.name,
          sort_order: stocks.length,
        });

      if (error) {
        console.error('添加自选股失败:', error);
        toast.error('添加失败', { description: error.message });
        return false;
      }
    }

    setStocks(prev => [...prev, stock]);
    toast.success(`已添加 ${stock.name}`);
    return true;
  }, [stocks, isAuthenticated, user]);

  // 移除自选股
  const removeStock = useCallback(async (symbol: string) => {
    const stock = stocks.find(s => s.symbol === symbol);
    
    if (isAuthenticated && user) {
      // 登录用户：从数据库删除
      const { error } = await supabase
        .from('user_watchlist')
        .delete()
        .eq('user_id', user.id)
        .eq('symbol', symbol);

      if (error) {
        console.error('删除自选股失败:', error);
        toast.error('删除失败');
        return false;
      }
    }

    setStocks(prev => prev.filter(s => s.symbol !== symbol));
    if (stock) {
      toast.success(`已移除 ${stock.name}`);
    }
    return true;
  }, [stocks, isAuthenticated, user]);

  // 刷新行情
  const refreshQuotes = useCallback(async () => {
    if (stocks.length === 0) return stocks;
    
    try {
      const updatedStocks = await refreshStockQuotes(stocks);
      setStocks(updatedStocks);
      return updatedStocks;
    } catch (err) {
      console.error('刷新行情失败:', err);
      return stocks;
    }
  }, [stocks]);

  // 初始化加载
  useEffect(() => {
    loadWatchlist();
  }, [loadWatchlist]);

  // 认证状态变化时重新加载
  useEffect(() => {
    if (!authLoading) {
      loadWatchlist();
    }
  }, [isAuthenticated, authLoading]);

  return {
    stocks,
    setStocks,
    isLoading,
    isAuthenticated,
    addStock,
    removeStock,
    refreshQuotes,
    reload: loadWatchlist,
  };
}
