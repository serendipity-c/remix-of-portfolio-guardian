import { useState, useEffect } from 'react';
import { RefreshCw, TrendingUp, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { MarginDetailData, fetchInstitutionalDataBatch } from '@/services/institutionalDataService';
import { Stock } from '@/types/stock';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface MarginDataChartProps {
  stocks: Stock[];
  className?: string;
}

interface ChartData {
  name: string;
  symbol: string;
  rzye: number; // 融资余额（亿）
  rqye: number; // 融券余额（亿）
  netBuy: number; // 净买入（万）
  direction: 'bullish' | 'bearish' | 'neutral';
}

export function MarginDataChart({ stocks, className }: MarginDataChartProps) {
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchData = async () => {
    if (stocks.length === 0) return;
    
    setIsLoading(true);
    try {
      const symbols = stocks.map(s => s.symbol);
      const { marginDetails } = await fetchInstitutionalDataBatch(symbols);
      
      const data: ChartData[] = [];
      marginDetails.forEach((marginList, symbol) => {
        const stock = stocks.find(s => s.symbol === symbol);
        if (!stock || marginList.length === 0) return;

        const latest = marginList[0];
        const netBuy = (latest.rzmre - latest.rzche) / 10000; // 转为万
        
        const direction = netBuy > 100 ? 'bullish' 
          : netBuy < -100 ? 'bearish' 
          : 'neutral';

        data.push({
          name: stock.name,
          symbol,
          rzye: latest.rzye / 100000000, // 转为亿
          rqye: latest.rqye / 100000000,
          netBuy,
          direction,
        });
      });

      // 按融资余额排序
      data.sort((a, b) => b.rzye - a.rzye);
      setChartData(data.slice(0, 8));
    } catch (error) {
      console.error('Error fetching margin data:', error);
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
              融资余额: <span className="text-foreground font-mono">{data.rzye.toFixed(2)}亿</span>
            </p>
            <p className="text-muted-foreground">
              融券余额: <span className="text-foreground font-mono">{data.rqye.toFixed(4)}亿</span>
            </p>
            <p className={cn(
              data.netBuy >= 0 ? "text-gain" : "text-loss"
            )}>
              净买入: {data.netBuy >= 0 ? '+' : ''}{data.netBuy.toFixed(0)}万
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  // 汇总数据
  const totalRzye = chartData.reduce((sum, d) => sum + d.rzye, 0);
  const totalNetBuy = chartData.reduce((sum, d) => sum + d.netBuy, 0);
  const bullishCount = chartData.filter(d => d.direction === 'bullish').length;
  const bearishCount = chartData.filter(d => d.direction === 'bearish').length;

  return (
    <div className={cn("glass-card rounded-xl p-4", className)}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">融资融券</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={fetchData}
          disabled={isLoading}
        >
          <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
        </Button>
      </div>

      {/* 汇总统计 */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-secondary/50 rounded-lg p-3 text-center">
          <div className="text-xs text-muted-foreground mb-1">融资余额合计</div>
          <div className="text-lg font-mono font-semibold text-foreground">
            {totalRzye.toFixed(2)}亿
          </div>
        </div>
        <div className="bg-secondary/50 rounded-lg p-3 text-center">
          <div className="text-xs text-muted-foreground mb-1">净买入合计</div>
          <div className={cn(
            "text-lg font-mono font-semibold",
            totalNetBuy >= 0 ? "text-gain" : "text-loss"
          )}>
            {totalNetBuy >= 0 ? '+' : ''}{(totalNetBuy / 10000).toFixed(2)}亿
          </div>
        </div>
        <div className="bg-secondary/50 rounded-lg p-3 text-center">
          <div className="text-xs text-muted-foreground mb-1">多空比</div>
          <div className="flex items-center justify-center gap-2">
            <div className="flex items-center gap-1 text-gain">
              <TrendingUp className="w-3 h-3" />
              <span className="font-mono">{bullishCount}</span>
            </div>
            <span className="text-muted-foreground">:</span>
            <div className="flex items-center gap-1 text-loss">
              <TrendingDown className="w-3 h-3" />
              <span className="font-mono">{bearishCount}</span>
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : chartData.length > 0 ? (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis 
                dataKey="name" 
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                angle={-15}
                textAnchor="end"
                height={50}
              />
              <YAxis 
                yAxisId="left"
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                tickFormatter={(value) => `${value}亿`}
              />
              <YAxis 
                yAxisId="right"
                orientation="right"
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                tickFormatter={(value) => `${value}万`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend 
                wrapperStyle={{ paddingTop: 10 }}
                formatter={(value) => <span className="text-muted-foreground text-sm">{value}</span>}
              />
              <Bar 
                yAxisId="left"
                dataKey="rzye" 
                name="融资余额"
                fill="hsl(175, 80%, 45%)" 
                fillOpacity={0.7}
                radius={[4, 4, 0, 0]}
              />
              <Line 
                yAxisId="right"
                type="monotone" 
                dataKey="netBuy" 
                name="净买入"
                stroke="hsl(38, 92%, 50%)"
                strokeWidth={2}
                dot={{ fill: "hsl(38, 92%, 50%)", strokeWidth: 0, r: 4 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-64 flex items-center justify-center text-muted-foreground">
          暂无融资融券数据
        </div>
      )}
    </div>
  );
}
