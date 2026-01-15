import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { fetchMainIndexesLatest, IndexDailyData, MAJOR_INDEXES } from '@/services/indexDataService';
import { AreaChart, Area, ResponsiveContainer, YAxis } from 'recharts';

interface IndexMarketCardProps {
  className?: string;
}

export function IndexMarketCard({ className }: IndexMarketCardProps) {
  const [indexes, setIndexes] = useState<IndexDailyData[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const data = await fetchMainIndexesLatest();
      setIndexes(data);
    } catch (error) {
      console.error('Error fetching index data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getIndexName = (code: string) => {
    return MAJOR_INDEXES.find(i => i.code === code)?.name || code;
  };

  // 生成模拟的迷你走势数据
  const generateMiniChartData = (index: IndexDailyData) => {
    const points = 20;
    const data = [];
    let value = index.pre_close;
    const range = (index.high - index.low) || index.close * 0.02;
    
    for (let i = 0; i < points; i++) {
      value += (Math.random() - 0.5) * range * 0.1;
      value = Math.max(index.low, Math.min(index.high, value));
      data.push({ value });
    }
    // 确保最后一个点是收盘价
    data[points - 1] = { value: index.close };
    return data;
  };

  return (
    <div className={cn("glass-card rounded-xl p-4", className)}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">指数行情</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={fetchData}
          disabled={isLoading}
        >
          <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {indexes.length > 0 ? indexes.slice(0, 6).map((index) => {
          const isPositive = index.pct_chg >= 0;
          const chartData = generateMiniChartData(index);
          
          return (
            <div 
              key={index.ts_code}
              className="bg-secondary/50 rounded-lg p-3 hover:bg-secondary/70 transition-colors"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-muted-foreground truncate">
                  {getIndexName(index.ts_code)}
                </span>
                {isPositive ? (
                  <TrendingUp className="w-3 h-3 text-gain" />
                ) : (
                  <TrendingDown className="w-3 h-3 text-loss" />
                )}
              </div>
              
              <div className={cn(
                "text-lg font-mono font-semibold",
                isPositive ? "text-gain" : "text-loss"
              )}>
                {index.close.toFixed(2)}
              </div>
              
              <div className={cn(
                "text-xs font-mono",
                isPositive ? "text-gain" : "text-loss"
              )}>
                {isPositive ? '+' : ''}{index.pct_chg.toFixed(2)}%
              </div>

              {/* 迷你走势图 */}
              <div className="h-8 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id={`gradient-${index.ts_code}`} x1="0" y1="0" x2="0" y2="1">
                        <stop 
                          offset="5%" 
                          stopColor={isPositive ? "hsl(142, 76%, 45%)" : "hsl(0, 72%, 51%)"} 
                          stopOpacity={0.3}
                        />
                        <stop 
                          offset="95%" 
                          stopColor={isPositive ? "hsl(142, 76%, 45%)" : "hsl(0, 72%, 51%)"} 
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <YAxis domain={['dataMin', 'dataMax']} hide />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke={isPositive ? "hsl(142, 76%, 45%)" : "hsl(0, 72%, 51%)"}
                      strokeWidth={1.5}
                      fill={`url(#gradient-${index.ts_code})`}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        }) : (
          // 骨架屏
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-secondary/50 rounded-lg p-3 animate-pulse">
              <div className="h-3 bg-muted rounded w-16 mb-2" />
              <div className="h-5 bg-muted rounded w-20 mb-1" />
              <div className="h-3 bg-muted rounded w-12" />
              <div className="h-8 bg-muted/50 rounded mt-2" />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
