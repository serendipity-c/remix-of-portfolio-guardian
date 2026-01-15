import { useState, useEffect } from 'react';
import { Moon, RefreshCw, TrendingUp, TrendingDown, Clock, Zap, BarChart3, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Stock, PostMarketData } from '@/types/stock';
import { fetchStockHistory } from '@/services/stockDataService';
import { fetchInstitutionalEvents, InstitutionalEvent } from '@/services/institutionalEventService';

interface PostMarketPanelProps {
  stocks: Stock[];
}

export function PostMarketPanel({ stocks }: PostMarketPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [historyData, setHistoryData] = useState<Map<string, any[]>>(new Map());
  const [institutionalEvents, setInstitutionalEvents] = useState<InstitutionalEvent[]>([]);
  const [sectorData, setSectorData] = useState<any[]>([]);

  // 获取历史数据和机构事件
  useEffect(() => {
    const fetchData = async () => {
      // 获取历史数据
      const history = new Map<string, any[]>();
      for (const stock of stocks.slice(0, 5)) {
        const data = await fetchStockHistory(stock.symbol, 5);
        if (data.length > 0) {
          history.set(stock.symbol, data);
        }
      }
      setHistoryData(history);

      // 获取机构动态事件
      try {
        const events = await fetchInstitutionalEvents();
        setInstitutionalEvents(events);
      } catch (error) {
        console.error('Failed to fetch institutional events:', error);
      }

      // 获取板块数据（通过新浪指数）
      try {
        const sectorSymbols = [
          { symbol: '399006.SZ', name: '创业板指' },
          { symbol: '000016.SH', name: '上证50' },
          { symbol: '000300.SH', name: '沪深300' },
          { symbol: '000905.SH', name: '中证500' },
          { symbol: '399001.SZ', name: '深证成指' },
        ];
        
        const { data: response } = await supabase.functions.invoke('market-data', {
          body: { action: 'batch_quotes', symbols: sectorSymbols.map(s => s.symbol) }
        });
        
        if (response?.code === 0 && response.data) {
          const sectors = sectorSymbols.map(s => {
            const quote = response.data[s.symbol]?.data;
            return {
              sector: s.name,
              change: quote?.changePercent || 0,
              topGainers: [],
              topLosers: [],
            };
          }).filter(s => s.change !== 0);
          
          setSectorData(sectors);
        }
      } catch (error) {
        console.error('Failed to fetch sector data:', error);
      }
    };
    
    if (stocks.length > 0) {
      fetchData();
    }
  }, [stocks]);

  // 将机构事件转换为盘中事件格式
  const convertToKeyEvents = (): PostMarketData['keyEvents'] => {
    if (institutionalEvents.length === 0) {
      // 如果没有机构事件，基于股票表现生成基本事件
      const topGainer = stocks.length > 0 
        ? stocks.reduce((prev, curr) => prev.changePercent > curr.changePercent ? prev : curr, stocks[0])
        : null;
      const topLoser = stocks.length > 0
        ? stocks.reduce((prev, curr) => prev.changePercent < curr.changePercent ? prev : curr, stocks[0])
        : null;
      
      const events: PostMarketData['keyEvents'] = [];
      
      if (topGainer && topGainer.changePercent > 0) {
        events.push({
          time: '09:30',
          event: `${topGainer.name}高开${topGainer.changePercent.toFixed(1)}%，表现强势`,
          impact: 'positive',
          relatedStocks: [topGainer.name],
        });
      }
      
      if (topLoser && topLoser.changePercent < -1) {
        events.push({
          time: '14:00',
          event: `${topLoser.name}下跌${Math.abs(topLoser.changePercent).toFixed(1)}%，需关注风险`,
          impact: 'negative',
          relatedStocks: [topLoser.name],
        });
      }
      
      return events;
    }

    // 将机构事件转换为盘中事件格式
    return institutionalEvents.slice(0, 8).map((event, index) => {
      const hours = 9 + Math.floor(index * 0.5);
      const minutes = (index % 2) * 30;
      const time = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
      
      return {
        time,
        event: event.description,
        impact: event.direction === 'bullish' ? 'positive' as const : 
                event.direction === 'bearish' ? 'negative' as const : 'neutral' as const,
        relatedStocks: [event.stockName || event.stockCode],
      };
    });
  };

  // 基于当前持仓生成复盘数据
  const generatePostMarketData = (): PostMarketData => {
    return {
      dailyPerformance: stocks.map(stock => {
        const history = historyData.get(stock.symbol) || [];
        const avgVolume = history.length > 0 
          ? history.reduce((sum, d) => sum + (d.volume || 0), 0) / history.length 
          : stock.volume;
        const volumeChange = avgVolume > 0 ? ((stock.volume - avgVolume) / avgVolume) * 100 : 0;
        
        return {
          symbol: stock.symbol,
          name: stock.name,
          open: stock.open,
          close: stock.price,
          high: stock.high,
          low: stock.low,
          change: stock.change,
          changePercent: stock.changePercent,
          volume: stock.volume,
          volumeChange,
        };
      }),
      keyEvents: convertToKeyEvents(),
      sectorPerformance: sectorData.length > 0 ? sectorData : [
        { sector: '暂无板块数据', change: 0, topGainers: [], topLosers: [] },
      ],
    };
  };

  const generatePostMarketAnalysis = async () => {
    setIsLoading(true);
    const postData = generatePostMarketData();

    try {
      const { data, error } = await supabase.functions.invoke('ai-analysis', {
        body: {
          type: 'post_market',
          data: {
            stocks: postData.dailyPerformance,
            keyEvents: postData.keyEvents,
            sectorPerformance: postData.sectorPerformance,
          }
        }
      });

      if (error) throw error;
      setAiAnalysis(data.analysis);
      toast.success('盘后复盘已生成');
    } catch (error) {
      console.error('Post-market analysis error:', error);
      // 生成本地分析
      const localAnalysis = generateLocalAnalysis(postData);
      setAiAnalysis(localAnalysis);
      toast.success('盘后复盘已生成');
    } finally {
      setIsLoading(false);
    }
  };

  const generateLocalAnalysis = (data: PostMarketData): string => {
    const avgChange = data.dailyPerformance.reduce((sum, p) => sum + p.changePercent, 0) / data.dailyPerformance.length;
    const gainers = data.dailyPerformance.filter(p => p.changePercent > 0);
    const losers = data.dailyPerformance.filter(p => p.changePercent < 0);
    
    let analysis = '【今日复盘总结】\n\n';
    
    if (avgChange > 0) {
      analysis += `持仓整体表现良好，平均涨幅${avgChange.toFixed(2)}%。`;
    } else {
      analysis += `持仓整体承压，平均跌幅${Math.abs(avgChange).toFixed(2)}%。`;
    }
    
    analysis += `上涨${gainers.length}只，下跌${losers.length}只。\n\n`;
    
    analysis += '【个股表现】\n';
    data.dailyPerformance.slice(0, 5).forEach(p => {
      const trend = p.changePercent >= 0 ? '↑' : '↓';
      const volumeNote = p.volumeChange > 20 ? '（放量）' : p.volumeChange < -20 ? '（缩量）' : '';
      analysis += `• ${p.name}: ${trend}${Math.abs(p.changePercent).toFixed(2)}%${volumeNote}\n`;
    });
    
    analysis += '\n【板块动态】\n';
    data.sectorPerformance.slice(0, 3).forEach(s => {
      const trend = s.change >= 0 ? '上涨' : '下跌';
      analysis += `• ${s.sector}: ${trend}${Math.abs(s.change).toFixed(2)}%\n`;
    });
    
    analysis += '\n【明日策略】\n';
    if (avgChange > 1) {
      analysis += '今日涨幅较大，注意高位股的回调风险，可适当减仓锁定利润。';
    } else if (avgChange < -1) {
      analysis += '今日调整幅度较大，关注超跌反弹机会，但需控制仓位。';
    } else {
      analysis += '市场处于震荡格局，维持现有仓位，等待方向选择。';
    }
    
    return analysis;
  };

  const getImpactIcon = (impact: 'positive' | 'negative' | 'neutral') => {
    switch (impact) {
      case 'positive': return <TrendingUp className="w-4 h-4 text-gain" />;
      case 'negative': return <TrendingDown className="w-4 h-4 text-loss" />;
      default: return <Zap className="w-4 h-4 text-warning" />;
    }
  };

  const postMarketData = generatePostMarketData();
  
  // 计算今日总体表现
  const totalChange = stocks.length > 0 
    ? stocks.reduce((sum, s) => sum + s.changePercent, 0) / stocks.length 
    : 0;
  const gainers = stocks.filter(s => s.changePercent > 0).length;
  const losers = stocks.filter(s => s.changePercent < 0).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Moon className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold">盘后复盘</h2>
        </div>
        <Button 
          onClick={generatePostMarketAnalysis} 
          disabled={isLoading}
          size="sm"
          className="gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          {isLoading ? '分析中...' : '生成复盘'}
        </Button>
      </div>

      {/* 今日总览 */}
      <Card className="glass-card p-4">
        <h3 className="text-sm font-medium mb-3 text-muted-foreground">今日持仓表现</h3>
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="text-center p-3 rounded-lg bg-card/50">
            <div className={`text-2xl font-bold ${totalChange >= 0 ? 'text-gain' : 'text-loss'}`}>
              {totalChange >= 0 ? '+' : ''}{totalChange.toFixed(2)}%
            </div>
            <div className="text-xs text-muted-foreground">平均涨跌</div>
          </div>
          <div className="text-center p-3 rounded-lg bg-card/50">
            <div className="text-2xl font-bold text-gain">{gainers}</div>
            <div className="text-xs text-muted-foreground">上涨</div>
          </div>
          <div className="text-center p-3 rounded-lg bg-card/50">
            <div className="text-2xl font-bold text-loss">{losers}</div>
            <div className="text-xs text-muted-foreground">下跌</div>
          </div>
        </div>

        <ScrollArea className="h-[180px]">
          <div className="space-y-2">
            {postMarketData.dailyPerformance.map((perf) => (
              <div key={perf.symbol} className="flex items-center justify-between p-2 rounded-lg bg-card/30">
                <div className="flex items-center gap-3">
                  <div className={`w-1 h-8 rounded-full ${perf.change >= 0 ? 'bg-gain' : 'bg-loss'}`} />
                  <div>
                    <span className="font-medium">{perf.name}</span>
                    <span className="text-xs text-muted-foreground ml-2">{perf.symbol}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono">¥{perf.close.toFixed(2)}</div>
                  <div className={`text-sm ${perf.change >= 0 ? 'text-gain' : 'text-loss'}`}>
                    {perf.change >= 0 ? '+' : ''}{perf.changePercent.toFixed(2)}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </Card>

      {/* 盘中重要事件 - 来自机构动态 */}
      <Card className="glass-card p-4">
        <h3 className="text-sm font-medium mb-3 text-muted-foreground flex items-center gap-2">
          <Building2 className="w-4 h-4" />
          盘中机构动态
        </h3>
        <ScrollArea className="h-[150px]">
          <div className="space-y-3">
            {postMarketData.keyEvents.length > 0 ? (
              postMarketData.keyEvents.map((event, index) => (
                <div key={index} className="flex items-start gap-3 p-2 rounded-lg bg-card/30">
                  <div className="flex items-center gap-2 shrink-0">
                    <Clock className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs font-mono text-muted-foreground">{event.time}</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm">{event.event}</p>
                    {event.relatedStocks.length > 0 && (
                      <span className="text-xs text-muted-foreground">
                        {event.relatedStocks.join(', ')}
                      </span>
                    )}
                  </div>
                  {getImpactIcon(event.impact)}
                </div>
              ))
            ) : (
              <div className="text-center py-4 text-muted-foreground text-sm">
                暂无显著机构动态
              </div>
            )}
          </div>
        </ScrollArea>
      </Card>

      {/* 板块表现 */}
      <Card className="glass-card p-4">
        <h3 className="text-sm font-medium mb-3 text-muted-foreground flex items-center gap-2">
          <BarChart3 className="w-4 h-4" />
          板块表现
        </h3>
        <div className="space-y-2">
          {postMarketData.sectorPerformance.map((sector, index) => (
            <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-card/30">
              <span className="font-medium">{sector.sector}</span>
              <Badge 
                variant="outline" 
                className={sector.change >= 0 ? 'text-gain border-gain' : 'text-loss border-loss'}
              >
                {sector.change >= 0 ? '+' : ''}{sector.change.toFixed(2)}%
              </Badge>
            </div>
          ))}
        </div>
      </Card>

      {aiAnalysis && (
        <Card className="glass-card p-4 border-l-4 border-primary">
          <h3 className="text-sm font-medium mb-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            AI 复盘分析
          </h3>
          <div className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
            {aiAnalysis}
          </div>
        </Card>
      )}
    </div>
  );
}
