/**
 * 自选股管理面板
 * 
 * 功能：
 * - 显示用户自选股列表
 * - 支持添加/删除股票
 * - 显示实时行情
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Star, 
  Plus, 
  Trash2, 
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Stock } from '@/types/stock';
import { AddStockDialog } from './AddStockDialog';

interface WatchlistPanelProps {
  stocks: Stock[];
  isLoading: boolean;
  isAuthenticated: boolean;
  onAddStock: (stock: Stock) => void;
  onRemoveStock: (symbol: string) => void;
  onRefresh: () => void;
  className?: string;
}

export function WatchlistPanel({
  stocks,
  isLoading,
  isAuthenticated,
  onAddStock,
  onRemoveStock,
  onRefresh,
  className
}: WatchlistPanelProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setIsRefreshing(false);
  };

  const formatPrice = (price: number) => {
    return price.toFixed(2);
  };

  const formatChange = (change: number, percent: number) => {
    const sign = change >= 0 ? '+' : '';
    return `${sign}${change.toFixed(2)} (${sign}${percent.toFixed(2)}%)`;
  };

  const getTrendIcon = (change: number) => {
    if (change > 0) return <TrendingUp className="w-4 h-4" />;
    if (change < 0) return <TrendingDown className="w-4 h-4" />;
    return <Minus className="w-4 h-4" />;
  };

  const getTrendColor = (change: number) => {
    if (change > 0) return 'text-gain';
    if (change < 0) return 'text-loss';
    return 'text-muted-foreground';
  };

  return (
    <Card className={cn("glass-card", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Star className="w-5 h-5 text-warning" />
            我的自选股
            <Badge variant="secondary" className="ml-2">
              {stocks.length}
            </Badge>
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleRefresh}
              disabled={isRefreshing || isLoading}
            >
              <RefreshCw className={cn("w-4 h-4", (isRefreshing || isLoading) && "animate-spin")} />
            </Button>
            <AddStockDialog
              onAdd={onAddStock}
              existingSymbols={stocks.map(s => s.symbol)}
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          所有消息推送仅围绕自选股 · 点击股票查看详情
        </p>
      </CardHeader>

      <CardContent className="pt-0">
        {!isAuthenticated && (
          <div className="mb-3 p-3 rounded-lg bg-warning/10 border border-warning/20 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <div className="text-xs text-warning">
              <p className="font-medium">登录后可保存自选股</p>
              <p className="text-warning/80 mt-0.5">当前使用默认自选股列表</p>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : stocks.length === 0 ? (
          <div className="text-center py-12">
            <Star className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">暂无自选股</p>
            <p className="text-muted-foreground/70 text-xs mt-1">
              点击上方"添加股票"开始添加
            </p>
          </div>
        ) : (
          <ScrollArea className="h-[320px]">
            <div className="space-y-2 pr-2">
              {stocks.map((stock) => (
                <div
                  key={stock.symbol}
                  className="group p-3 rounded-lg bg-secondary/30 border border-border/50 hover:bg-secondary/50 transition-all"
                >
                  <div className="flex items-center justify-between">
                    {/* 股票信息 */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground truncate">
                          {stock.name}
                        </span>
                        <span className="text-xs text-muted-foreground font-mono">
                          {stock.symbol}
                        </span>
                      </div>
                      
                      {/* 行情信息 */}
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-lg font-semibold text-foreground">
                          {formatPrice(stock.price)}
                        </span>
                        <div className={cn("flex items-center gap-1 text-sm", getTrendColor(stock.change))}>
                          {getTrendIcon(stock.change)}
                          <span>{formatChange(stock.change, stock.changePercent)}</span>
                        </div>
                      </div>
                    </div>

                    {/* 删除按钮 */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-loss"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveStock(stock.symbol);
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* 更多信息 */}
                  <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                    <span>开: {formatPrice(stock.open)}</span>
                    <span>高: {formatPrice(stock.high)}</span>
                    <span>低: {formatPrice(stock.low)}</span>
                    {stock.volume > 0 && (
                      <span>量: {(stock.volume / 10000).toFixed(0)}万手</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}

        {/* 底部提示 */}
        {stocks.length > 0 && (
          <div className="mt-3 pt-3 border-t border-border/50">
            <p className="text-xs text-muted-foreground text-center">
              消息推送将聚焦于以上 {stocks.length} 只股票的相关信息
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
