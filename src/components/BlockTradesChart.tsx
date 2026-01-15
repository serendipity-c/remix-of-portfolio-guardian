import { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { BlockTradeData, fetchInstitutionalDataBatch } from '@/services/institutionalDataService';
import { Stock } from '@/types/stock';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';

interface BlockTradesChartProps {
  stocks: Stock[];
  className?: string;
}

interface ChartData {
  name: string;
  symbol: string;
  amount: number;
  premium: number;
  buyer: string;
  seller: string;
}

export function BlockTradesChart({ stocks, className }: BlockTradesChartProps) {
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchData = async () => {
    if (stocks.length === 0) return;
    
    setIsLoading(true);
    try {
      const symbols = stocks.map(s => s.symbol);
      const { blockTrades } = await fetchInstitutionalDataBatch(symbols);
      
      const data: ChartData[] = [];
      blockTrades.forEach((tradeList, symbol) => {
        const stock = stocks.find(s => s.symbol === symbol);
        if (!stock) return;

        // 合并同一股票的所有大宗交易
        let totalAmount = 0;
        let totalPremium = 0;
        let buyers: string[] = [];
        let sellers: string[] = [];

        tradeList.forEach(trade => {
          totalAmount += trade.amount || 0;
          const premium = stock.price > 0 
            ? ((trade.price - stock.price) / stock.price) * 100 
            : 0;
          totalPremium += premium;
          if (trade.buyer && !buyers.includes(trade.buyer)) buyers.push(trade.buyer);
          if (trade.seller && !sellers.includes(trade.seller)) sellers.push(trade.seller);
        });

        if (totalAmount > 0) {
          data.push({
            name: stock.name,
            symbol,
            amount: totalAmount,
            premium: tradeList.length > 0 ? totalPremium / tradeList.length : 0,
            buyer: buyers.slice(0, 2).join(', ') || '未知',
            seller: sellers.slice(0, 2).join(', ') || '未知',
          });
        }
      });

      // 按金额排序
      data.sort((a, b) => b.amount - a.amount);
      setChartData(data.slice(0, 10));
    } catch (error) {
      console.error('Error fetching block trades:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [stocks]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as ChartData;
      return (
        <div className="glass-card rounded-lg p-3 border border-border/50">
          <p className="font-medium text-foreground mb-2">{data.name}</p>
          <div className="space-y-1 text-sm">
            <p className="text-muted-foreground">
              成交金额: <span className="text-foreground font-mono">{data.amount.toFixed(0)}万</span>
            </p>
            <p className={cn(
              data.premium >= 0 ? "text-gain" : "text-loss"
            )}>
              {data.premium >= 0 ? '溢价' : '折价'}: {Math.abs(data.premium).toFixed(2)}%
            </p>
            <p className="text-muted-foreground">买方: {data.buyer}</p>
            <p className="text-muted-foreground">卖方: {data.seller}</p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className={cn("glass-card rounded-xl p-4", className)}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">大宗交易</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={fetchData}
          disabled={isLoading}
        >
          <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
        </Button>
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : chartData.length > 0 ? (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 5, right: 30, left: 60, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis 
                type="number" 
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                tickFormatter={(value) => `${value}万`}
              />
              <YAxis 
                type="category" 
                dataKey="name" 
                width={50}
                tick={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine x={0} stroke="hsl(var(--border))" />
              <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                {chartData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`}
                    fill={entry.premium >= 0 
                      ? "hsl(142, 76%, 45%)" 
                      : "hsl(0, 72%, 51%)"
                    }
                    fillOpacity={0.8}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-64 flex items-center justify-center text-muted-foreground">
          暂无大宗交易数据
        </div>
      )}

      {/* 图例 */}
      <div className="flex items-center justify-center gap-6 mt-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-gain" />
          <span className="text-muted-foreground">溢价交易</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-loss" />
          <span className="text-muted-foreground">折价交易</span>
        </div>
      </div>
    </div>
  );
}
