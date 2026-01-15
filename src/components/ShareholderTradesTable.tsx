import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, RefreshCw, User, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ShareholderTradeData, fetchInstitutionalDataBatch } from '@/services/institutionalDataService';
import { Stock } from '@/types/stock';

interface ShareholderTradesTableProps {
  stocks: Stock[];
  className?: string;
}

export function ShareholderTradesTable({ stocks, className }: ShareholderTradesTableProps) {
  const [trades, setTrades] = useState<(ShareholderTradeData & { stockName: string })[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchData = async () => {
    if (stocks.length === 0) return;
    
    setIsLoading(true);
    try {
      const symbols = stocks.map(s => s.symbol);
      const { shareholderTrades } = await fetchInstitutionalDataBatch(symbols);
      
      const allTrades: (ShareholderTradeData & { stockName: string })[] = [];
      shareholderTrades.forEach((tradeList, symbol) => {
        const stock = stocks.find(s => s.symbol === symbol);
        tradeList.forEach(trade => {
          allTrades.push({
            ...trade,
            stockName: stock?.name || symbol,
          });
        });
      });

      // 按日期排序
      allTrades.sort((a, b) => b.ann_date.localeCompare(a.ann_date));
      setTrades(allTrades.slice(0, 20)); // 最多显示20条
    } catch (error) {
      console.error('Error fetching shareholder trades:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [stocks]);

  const formatDate = (dateStr: string) => {
    if (!dateStr || dateStr.length !== 8) return dateStr;
    return `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}`;
  };

  return (
    <div className={cn("glass-card rounded-xl p-4", className)}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">股东增减持</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={fetchData}
          disabled={isLoading}
        >
          <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
        </Button>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">股票</TableHead>
              <TableHead>股东</TableHead>
              <TableHead className="text-center">类型</TableHead>
              <TableHead className="text-center">方向</TableHead>
              <TableHead className="text-right">变动比例</TableHead>
              <TableHead className="text-right">均价</TableHead>
              <TableHead className="text-right">日期</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <TableCell key={j}>
                      <div className="h-4 bg-muted rounded animate-pulse" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : trades.length > 0 ? (
              trades.map((trade, index) => {
                const isIncrease = trade.in_de === 'IN';
                return (
                  <TableRow key={`${trade.ts_code}-${trade.ann_date}-${index}`}>
                    <TableCell>
                      <div>
                        <div className="font-medium text-foreground">{trade.stockName}</div>
                        <div className="text-xs text-muted-foreground font-mono">{trade.ts_code}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {trade.holder_type === '高管' ? (
                          <User className="w-3 h-3 text-muted-foreground" />
                        ) : (
                          <Building2 className="w-3 h-3 text-muted-foreground" />
                        )}
                        <span className="text-sm truncate max-w-[120px]" title={trade.holder_name}>
                          {trade.holder_name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="text-xs">
                        {trade.holder_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className={cn(
                        "flex items-center justify-center gap-1",
                        isIncrease ? "text-gain" : "text-loss"
                      )}>
                        {isIncrease ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : (
                          <TrendingDown className="w-3 h-3" />
                        )}
                        <span className="text-xs font-medium">
                          {isIncrease ? '增持' : '减持'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={cn(
                        "font-mono text-sm",
                        isIncrease ? "text-gain" : "text-loss"
                      )}>
                        {isIncrease ? '+' : '-'}{Math.abs(trade.change_ratio || 0).toFixed(2)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      ¥{(trade.avg_price || 0).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {formatDate(trade.ann_date)}
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  暂无股东增减持数据
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
