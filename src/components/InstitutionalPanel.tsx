import { useState, useEffect } from 'react';
import { Stock } from '@/types/stock';
import { IndexMarketCard } from '@/components/IndexMarketCard';
import { Building2, TrendingUp, TrendingDown, Minus, AlertCircle, Loader2 } from 'lucide-react';
import { fetchInstitutionalEvents, InstitutionalEvent } from '@/services/institutionalEventService';
import { cn } from '@/lib/utils';

interface InstitutionalPanelProps {
  stocks: Stock[];
}

export function InstitutionalPanel({ stocks }: InstitutionalPanelProps) {
  const [events, setEvents] = useState<InstitutionalEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadEvents = async () => {
      setLoading(true);
      try {
        const data = await fetchInstitutionalEvents();
        setEvents(data);
      } catch (error) {
        console.error('Failed to load institutional events:', error);
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
    const interval = setInterval(loadEvents, 300000); // 5分钟刷新
    return () => clearInterval(interval);
  }, []);

  const getDirectionIcon = (direction: InstitutionalEvent['direction']) => {
    switch (direction) {
      case 'bullish': return <TrendingUp className="w-4 h-4 text-gain" />;
      case 'bearish': return <TrendingDown className="w-4 h-4 text-loss" />;
      default: return <Minus className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getIntensityBadge = (intensity: InstitutionalEvent['intensity']) => {
    const styles = {
      high: 'bg-loss/20 text-loss border-loss/30',
      medium: 'bg-warning/20 text-warning border-warning/30',
      low: 'bg-muted text-muted-foreground border-border',
    };
    const labels = { high: '强', medium: '中', low: '弱' };
    return (
      <span className={cn('text-xs px-1.5 py-0.5 rounded border', styles[intensity])}>
        {labels[intensity]}
      </span>
    );
  };

  const getSourceLabel = (sourceType: InstitutionalEvent['sourceType']) => {
    const labels = {
      block_trade: '大宗交易',
      shareholder_change: '股东变动',
      margin_change: '融资融券',
    };
    return labels[sourceType];
  };

  const worthAttentionEvents = events.filter(e => e.worthAttention);
  const otherEvents = events.filter(e => !e.worthAttention);

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Building2 className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">机构动态</h1>
          <p className="text-sm text-muted-foreground">
            识别机构资金、重要股东行为，转化为简明参考提示
          </p>
        </div>
      </div>

      {/* 指数行情 */}
      <IndexMarketCard />

      {/* 值得关注的事件 */}
      {loading ? (
        <div className="glass-card rounded-xl p-8 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-primary mr-2" />
          <span className="text-muted-foreground">加载机构动态...</span>
        </div>
      ) : (
        <>
          {worthAttentionEvents.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-warning" />
                <h2 className="text-lg font-semibold text-foreground">值得关注</h2>
                <span className="text-xs px-2 py-0.5 rounded-full bg-warning/20 text-warning">
                  {worthAttentionEvents.length}
                </span>
              </div>
              <div className="grid gap-3">
                {worthAttentionEvents.map(event => (
                  <div 
                    key={event.id}
                    className={cn(
                      "glass-card rounded-xl p-4 border-l-4 transition-all hover:shadow-md",
                      event.direction === 'bullish' ? 'border-l-gain' :
                      event.direction === 'bearish' ? 'border-l-loss' : 'border-l-muted'
                    )}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {getDirectionIcon(event.direction)}
                          <span className="font-medium text-foreground">
                            {event.stockName || event.stockCode}
                          </span>
                          <span className="text-xs text-muted-foreground font-mono">
                            {event.stockCode}
                          </span>
                        </div>
                        <p className="text-sm text-foreground/90">{event.description}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground">
                          {getSourceLabel(event.sourceType)}
                        </span>
                        {getIntensityBadge(event.intensity)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 其他动态 */}
          {otherEvents.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-foreground">其他动态</h2>
              <div className="grid gap-2">
                {otherEvents.slice(0, 10).map(event => (
                  <div 
                    key={event.id}
                    className="glass-card rounded-lg p-3 opacity-80 hover:opacity-100 transition-opacity"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2 min-w-0">
                        {getDirectionIcon(event.direction)}
                        <span className="text-sm font-medium text-foreground truncate">
                          {event.stockName || event.stockCode}
                        </span>
                        <span className="text-xs text-muted-foreground hidden sm:inline">
                          {event.description}
                        </span>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded bg-muted/50 text-muted-foreground shrink-0">
                        {getSourceLabel(event.sourceType)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {events.length === 0 && !loading && (
            <div className="glass-card rounded-xl p-8 text-center">
              <Building2 className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-muted-foreground">暂无显著机构动态</p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                系统会在检测到重要机构行为时提醒您
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
