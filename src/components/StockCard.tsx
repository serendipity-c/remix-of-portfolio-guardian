import { Stock } from '@/types/stock';
import { TrendingUp, TrendingDown, X, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { StockIndicators } from '@/components/StockIndicators';

interface StockCardProps {
  stock: Stock;
  onRemove: (id: string) => void;
  showIndicators?: boolean;
}

export function StockCard({ stock, onRemove, showIndicators = true }: StockCardProps) {
  const isPositive = stock.change >= 0;
  const changeColor = isPositive ? 'text-gain' : 'text-loss';
  const bgGlow = isPositive ? 'hover:shadow-[0_0_30px_hsl(142_76%_45%_/_0.1)]' : 'hover:shadow-[0_0_30px_hsl(0_72%_51%_/_0.1)]';

  const formatNumber = (num: number) => {
    if (num >= 100000000) return (num / 100000000).toFixed(2) + '亿';
    if (num >= 10000) return (num / 10000).toFixed(2) + '万';
    return num.toLocaleString();
  };

  const formatPrice = (price: number) => {
    return price.toFixed(2);
  };

  return (
    <div className={cn(
      "glass-card rounded-xl p-4 transition-all duration-300 group",
      bgGlow
    )}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground font-mono">{stock.symbol}</span>
            <span className="text-foreground font-medium">{stock.name}</span>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={() => onRemove(stock.id)}
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex items-end justify-between mb-4">
        <div>
          <div className={cn("text-3xl font-mono font-semibold", changeColor)}>
            {formatPrice(stock.price)}
          </div>
          <div className={cn("flex items-center gap-2 mt-1", changeColor)}>
            {isPositive ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
            <span className="font-mono text-sm">
              {isPositive ? '+' : ''}{formatPrice(stock.change)}
            </span>
            <span className="font-mono text-sm">
              ({isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%)
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <BarChart3 className="w-4 h-4" />
          <span className="text-xs font-mono">{formatNumber(stock.volume)}</span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 text-xs">
        <div className="bg-secondary/50 rounded-lg p-2 text-center">
          <div className="text-muted-foreground mb-1">开盘</div>
          <div className="font-mono text-foreground">{formatPrice(stock.open)}</div>
        </div>
        <div className="bg-secondary/50 rounded-lg p-2 text-center">
          <div className="text-muted-foreground mb-1">最高</div>
          <div className="font-mono text-gain">{formatPrice(stock.high)}</div>
        </div>
        <div className="bg-secondary/50 rounded-lg p-2 text-center">
          <div className="text-muted-foreground mb-1">最低</div>
          <div className="font-mono text-loss">{formatPrice(stock.low)}</div>
        </div>
        <div className="bg-secondary/50 rounded-lg p-2 text-center">
          <div className="text-muted-foreground mb-1">昨收</div>
          <div className="font-mono text-foreground">{formatPrice(stock.prevClose)}</div>
        </div>
      </div>

      {/* 每日指标 */}
      {showIndicators && (
        <div className="mt-3 pt-3 border-t border-border/50">
          <StockIndicators symbol={stock.symbol} />
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-border/50 flex justify-between items-center">
        <span className="text-xs text-muted-foreground">
          更新于 {stock.lastUpdate.toLocaleTimeString('zh-CN')}
        </span>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-gain animate-pulse" />
          <span className="text-xs text-muted-foreground">实时</span>
        </div>
      </div>
    </div>
  );
}
