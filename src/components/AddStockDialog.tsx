import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Stock } from '@/types/stock';
import { supabase } from '@/integrations/supabase/client';
import { formatTsCode, getStockName } from '@/services/stockDataService';

interface AddStockDialogProps {
  onAdd: (stock: Stock) => void;
  existingSymbols: string[];
}

interface StockInfo {
  symbol: string;
  name: string;
  market: string;
  industry?: string;
}

export function AddStockDialog({ onAdd, existingSymbols }: AddStockDialogProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [stockList, setStockList] = useState<StockInfo[]>([]);
  const [filteredStocks, setFilteredStocks] = useState<StockInfo[]>([]);

  // 加载股票列表
  const loadStockList = useCallback(async () => {
    setIsSearching(true);
    try {
      const { data, error } = await supabase.functions.invoke('market-data', {
        body: { action: 'stock_list' }
      });

      if (!error && data?.code === 0 && data?.data) {
        setStockList(data.data);
        console.log(`Loaded ${data.data.length} stocks`);
      }
    } catch (err) {
      console.error('加载股票列表失败:', err);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // 搜索股票
  useEffect(() => {
    if (!search.trim()) {
      // 没有搜索时显示前20个热门股票
      setFilteredStocks(
        stockList
          .filter(s => !existingSymbols.includes(s.symbol))
          .slice(0, 20)
      );
      return;
    }

    const q = search.toLowerCase();
    const results = stockList
      .filter(stock => 
        !existingSymbols.includes(stock.symbol) &&
        (stock.symbol.includes(q) || 
         stock.name.toLowerCase().includes(q) ||
         (stock.industry && stock.industry.toLowerCase().includes(q)))
      )
      .slice(0, 50);
    
    setFilteredStocks(results);
  }, [search, stockList, existingSymbols]);

  // 首次打开时加载列表
  useEffect(() => {
    if (open && stockList.length === 0) {
      loadStockList();
    }
  }, [open, stockList.length, loadStockList]);

  // 获取股票真实行情
  const fetchRealQuote = async (symbol: string): Promise<Stock | null> => {
    try {
      const tsCode = formatTsCode(symbol);
      
      const { data, error } = await supabase.functions.invoke('market-data', {
        body: {
          action: 'batch_quotes',
          symbols: [tsCode],
        }
      });

      if (!error && data?.code === 0 && data?.data?.[tsCode]) {
        const quote = data.data[tsCode];
        if (quote?.code === 0 && quote?.data) {
          const q = quote.data;
          return {
            id: tsCode,
            symbol,
            name: getStockName(symbol),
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
      }
    } catch (err) {
      console.error('Error fetching quote:', err);
    }
    return null;
  };

  const handleAdd = async (stockInfo: StockInfo) => {
    setIsLoading(true);
    
    // 尝试获取真实行情
    const realStock = await fetchRealQuote(stockInfo.symbol);
    
    if (realStock) {
      realStock.name = stockInfo.name;
      onAdd(realStock);
    } else {
      // 如果获取失败，使用基本信息
      const newStock: Stock = {
        id: formatTsCode(stockInfo.symbol),
        symbol: stockInfo.symbol,
        name: stockInfo.name,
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
      onAdd(newStock);
    }
    
    setSearch('');
    setOpen(false);
    setIsLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 glow-effect">
          <Plus className="w-4 h-4" />
          添加股票
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card border-border sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle className="text-foreground">添加自选股</DialogTitle>
        </DialogHeader>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="输入股票代码、名称或行业搜索..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-secondary/50 border-border"
          />
        </div>

        <ScrollArea className="h-[350px] mt-2">
          {isSearching ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">加载股票列表...</span>
            </div>
          ) : filteredStocks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              {search ? '未找到匹配的股票' : '所有股票已添加'}
            </div>
          ) : (
            <div className="space-y-1 pr-2">
              {filteredStocks.map((stock) => (
                <button
                  key={stock.symbol}
                  className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-secondary/50 transition-colors text-left disabled:opacity-50"
                  onClick={() => handleAdd(stock)}
                  disabled={isLoading}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm text-muted-foreground">
                        {stock.symbol}
                      </span>
                      <span className="text-foreground font-medium">{stock.name}</span>
                    </div>
                    {stock.industry && (
                      <span className="text-xs text-muted-foreground">{stock.industry}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{stock.market}</span>
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 text-primary animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4 text-primary" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
        
        <div className="text-xs text-muted-foreground text-center">
          共 {stockList.length} 只A股可选
        </div>
      </DialogContent>
    </Dialog>
  );
}
