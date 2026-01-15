import { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { DailyBasicData, fetchDailyBasic } from '@/services/institutionalDataService';

interface StockIndicatorsProps {
  symbol: string;
  className?: string;
}

export function StockIndicators({ symbol, className }: StockIndicatorsProps) {
  const [data, setData] = useState<DailyBasicData | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const result = await fetchDailyBasic(symbol);
        if (result.length > 0) {
          setData(result[0]);
        }
      } catch (error) {
        console.error('Error fetching daily basic:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [symbol]);

  if (isLoading) {
    return (
      <div className={cn("flex flex-wrap gap-1.5 animate-pulse", className)}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-5 w-16 bg-muted rounded" />
        ))}
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const formatNumber = (num: number | undefined | null, suffix = '') => {
    if (num === undefined || num === null || isNaN(num)) return '--';
    return num.toFixed(2) + suffix;
  };

  const formatMv = (num: number | undefined | null) => {
    if (num === undefined || num === null || isNaN(num)) return '--';
    if (num >= 10000) return (num / 10000).toFixed(0) + '亿';
    return num.toFixed(0) + '万';
  };

  const getPeColor = (pe: number) => {
    if (pe < 0) return 'text-muted-foreground';
    if (pe < 15) return 'text-gain';
    if (pe < 30) return 'text-foreground';
    if (pe < 60) return 'text-warning';
    return 'text-loss';
  };

  const getTurnoverColor = (rate: number) => {
    if (rate < 1) return 'text-muted-foreground';
    if (rate < 3) return 'text-foreground';
    if (rate < 8) return 'text-warning';
    return 'text-loss';
  };

  const indicators = [
    { label: 'PE', value: formatNumber(data.pe_ttm), color: getPeColor(data.pe_ttm) },
    { label: 'PB', value: formatNumber(data.pb), color: data.pb < 1 ? 'text-gain' : 'text-foreground' },
    { label: '换手', value: formatNumber(data.turnover_rate, '%'), color: getTurnoverColor(data.turnover_rate) },
    { label: '量比', value: formatNumber(data.volume_ratio), color: data.volume_ratio > 2 ? 'text-warning' : 'text-foreground' },
  ];

  const expandedIndicators = [
    { label: '总市值', value: formatMv(data.total_mv) },
    { label: '流通值', value: formatMv(data.circ_mv) },
    { label: '股息率', value: formatNumber(data.dv_ttm, '%') },
    { label: 'PS', value: formatNumber(data.ps_ttm) },
  ];

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-wrap gap-1.5">
        {indicators.map((ind) => (
          <Badge 
            key={ind.label}
            variant="secondary" 
            className={cn("text-xs font-mono", ind.color)}
          >
            {ind.label}: {ind.value}
          </Badge>
        ))}
        <Button
          variant="ghost"
          size="sm"
          className="h-5 px-1.5"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? (
            <ChevronUp className="w-3 h-3" />
          ) : (
            <ChevronDown className="w-3 h-3" />
          )}
        </Button>
      </div>

      {isExpanded && (
        <div className="flex flex-wrap gap-1.5 animate-fade-in">
          {expandedIndicators.map((ind) => (
            <Badge 
              key={ind.label}
              variant="outline" 
              className="text-xs font-mono text-muted-foreground"
            >
              {ind.label}: {ind.value}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
