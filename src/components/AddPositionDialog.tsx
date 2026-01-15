import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Plus, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatTsCode } from '@/services/stockDataService';

interface StockInfo {
  symbol: string;
  name: string;
  market: string;
  industry?: string;
}

interface AddPositionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accountId: string;
  onPositionAdded: () => void;
}

export function AddPositionDialog({ 
  open, 
  onOpenChange, 
  accountId,
  onPositionAdded 
}: AddPositionDialogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [stockList, setStockList] = useState<StockInfo[]>([]);
  const [filteredStocks, setFilteredStocks] = useState<StockInfo[]>([]);
  const [selectedStock, setSelectedStock] = useState<StockInfo | null>(null);
  const [quantity, setQuantity] = useState('100');
  const [price, setPrice] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);

  // 加载股票列表
  const loadStockList = useCallback(async () => {
    setIsSearching(true);
    try {
      const { data, error } = await supabase.functions.invoke('market-data', {
        body: { action: 'stock_list' }
      });

      if (!error && data?.code === 0 && data?.data) {
        setStockList(data.data);
      }
    } catch (err) {
      console.error('加载股票列表失败:', err);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // 搜索过滤
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredStocks(stockList.slice(0, 30));
      return;
    }

    const q = searchQuery.toLowerCase();
    const results = stockList
      .filter(stock => 
        stock.symbol.includes(q) || 
        stock.name.toLowerCase().includes(q) ||
        (stock.industry && stock.industry.toLowerCase().includes(q))
      )
      .slice(0, 50);
    
    setFilteredStocks(results);
  }, [searchQuery, stockList]);

  // 首次打开时加载
  useEffect(() => {
    if (open && stockList.length === 0) {
      loadStockList();
    }
  }, [open, stockList.length, loadStockList]);

  // 获取实时价格
  const fetchCurrentPrice = async (symbol: string) => {
    setIsLoading(true);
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
          const p = quote.data.price || quote.data.close || 0;
          setCurrentPrice(p);
          setPrice(p.toFixed(2));
        }
      }
    } catch (err) {
      console.error('获取价格失败:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // 选择股票
  const handleSelectStock = (stock: StockInfo) => {
    setSelectedStock(stock);
    fetchCurrentPrice(stock.symbol);
  };

  // 添加持仓
  const handleAddPosition = async () => {
    if (!selectedStock || !quantity || !price || !accountId) return;

    const qty = parseInt(quantity);
    const prc = parseFloat(price);
    
    if (isNaN(qty) || qty <= 0 || isNaN(prc) || prc <= 0) {
      return;
    }

    setIsAdding(true);
    try {
      // 获取当前用户ID
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('paper_positions')
        .insert({
          account_id: accountId,
          symbol: selectedStock.symbol,
          name: selectedStock.name,
          quantity: qty,
          avg_cost: prc,
          current_price: prc,
          market_value: qty * prc,
          unrealized_pnl: 0,
          user_id: user?.id
        });

      if (error) {
        console.error('添加持仓失败:', error);
        return;
      }

      // 重置并关闭
      setSelectedStock(null);
      setQuantity('100');
      setPrice('');
      setCurrentPrice(null);
      onPositionAdded();
      onOpenChange(false);
    } catch (err) {
      console.error('添加持仓失败:', err);
    } finally {
      setIsAdding(false);
    }
  };

  // 重置状态
  useEffect(() => {
    if (!open) {
      setSelectedStock(null);
      setSearchQuery('');
      setQuantity('100');
      setPrice('');
      setCurrentPrice(null);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>添加A股持仓</DialogTitle>
          <DialogDescription>
            搜索并添加A股股票到模拟持仓（共 {stockList.length} 只股票可选）
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* 搜索框 */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="输入股票代码、名称或行业搜索..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* 股票列表 */}
          {!selectedStock && (
            <ScrollArea className="h-64 border rounded-md">
              <div className="p-2 space-y-1">
                {isSearching ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-muted-foreground text-sm">加载股票列表...</span>
                  </div>
                ) : filteredStocks.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4">
                    未找到匹配的股票
                  </p>
                ) : (
                  filteredStocks.map((stock) => (
                    <button
                      key={stock.symbol}
                      className="w-full flex items-center justify-between p-2 rounded hover:bg-muted/50 transition-colors text-left"
                      onClick={() => handleSelectStock(stock)}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{stock.name}</span>
                          <span className="text-sm text-muted-foreground">
                            {stock.symbol}.{stock.market}
                          </span>
                        </div>
                        {stock.industry && (
                          <span className="text-xs text-muted-foreground">{stock.industry}</span>
                        )}
                      </div>
                      <Plus className="h-4 w-4 text-muted-foreground" />
                    </button>
                  ))
                )}
              </div>
            </ScrollArea>
          )}

          {/* 已选股票详情 */}
          {selectedStock && (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-lg">{selectedStock.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedStock.symbol}.{selectedStock.market}
                    {selectedStock.industry && ` · ${selectedStock.industry}`}
                  </p>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => {
                    setSelectedStock(null);
                    setPrice('');
                    setCurrentPrice(null);
                  }}
                >
                  重新选择
                </Button>
              </div>

              {isLoading ? (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>获取实时价格...</span>
                </div>
              ) : currentPrice && (
                <p className="text-sm">
                  当前价格: <span className="font-medium">¥{currentPrice.toFixed(2)}</span>
                </p>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>数量（股）</Label>
                  <Input
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    min="1"
                    step="100"
                  />
                </div>
                <div className="space-y-2">
                  <Label>成本价（元）</Label>
                  <Input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    min="0.01"
                    step="0.01"
                  />
                </div>
              </div>

              {quantity && price && (
                <p className="text-sm text-muted-foreground">
                  持仓市值: ¥{(parseInt(quantity) * parseFloat(price) || 0).toLocaleString()}
                </p>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button 
            onClick={handleAddPosition}
            disabled={!selectedStock || !quantity || !price || isAdding}
          >
            {isAdding && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            添加持仓
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
