import { useState, useEffect } from 'react';
import { Sun, TrendingUp, TrendingDown, Minus, RefreshCw, Building2, Users, Newspaper, Globe, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Stock, PreMarketData } from '@/types/stock';
import { fetchMacroData, MacroData } from '@/services/stockDataService';

interface PreMarketPanelProps {
  stocks: Stock[];
}

export function PreMarketPanel({ stocks }: PreMarketPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [preMarketData, setPreMarketData] = useState<PreMarketData | null>(null);
  const [macroData, setMacroData] = useState<MacroData[]>([]);
  const [newsData, setNewsData] = useState<any[]>([]);
  const [financeFlash, setFinanceFlash] = useState<any[]>([]);
  const [brokerReports, setBrokerReports] = useState<any[]>([]);
  const [influencerViews, setInfluencerViews] = useState<any[]>([]);
  const [usMarketData, setUsMarketData] = useState<any[]>([]);

  const [isRefreshingBroker, setIsRefreshingBroker] = useState(false);
  const [isRefreshingInfluencer, setIsRefreshingInfluencer] = useState(false);
  const [isRefreshingNews, setIsRefreshingNews] = useState(false);

  // 获取真实数据
  const fetchRealData = async () => {
    setIsLoading(true);
    try {
      // 并行获取所有数据
      const [macroRes, flashRes, brokerRes, influencerRes, usMarketRes] = await Promise.all([
        fetchMacroData(['FEDFUNDS', 'DGS10', 'CPIAUCSL', 'UNRATE']),
        supabase.functions.invoke('market-data', { body: { action: 'finance_flash' } }),
        supabase.functions.invoke('market-data', { body: { action: 'broker_reports' } }),
        supabase.functions.invoke('market-data', { body: { action: 'influencer_views' } }),
        supabase.functions.invoke('market-data', { body: { action: 'batch_quotes', symbols: ['AAPL', 'TSLA', 'NVDA', 'MSFT'] } }),
      ]);

      setMacroData(macroRes);

      if (flashRes.data?.code === 0 && flashRes.data?.data) {
        setFinanceFlash(flashRes.data.data.slice(0, 15));
      }

      if (brokerRes.data?.code === 0 && brokerRes.data?.data) {
        setBrokerReports(brokerRes.data.data);
      }

      if (influencerRes.data?.code === 0 && influencerRes.data?.data) {
        setInfluencerViews(influencerRes.data.data);
      }

      if (usMarketRes.data?.code === 0 && usMarketRes.data?.data) {
        const quotes = Object.entries(usMarketRes.data.data).map(([symbol, val]: [string, any]) => ({
          symbol,
          name: val.data?.name || symbol,
          close: val.data?.price || 0,
          change: val.data?.change || 0,
          changePercent: val.data?.changePercent || 0,
        })).filter(q => q.close > 0);
        setUsMarketData(quotes);
      }
    } catch (error) {
      console.error('Error fetching pre-market data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // 刷新财经快讯
  const refreshFinanceFlash = async () => {
    setIsRefreshingNews(true);
    try {
      const flashRes = await supabase.functions.invoke('market-data', { body: { action: 'finance_flash' } });
      if (flashRes.data?.code === 0 && flashRes.data?.data) {
        setFinanceFlash(flashRes.data.data.slice(0, 15));
        toast.success('财经快讯已刷新');
      }
    } catch (error) {
      console.error('Error refreshing finance flash:', error);
      toast.error('刷新失败');
    } finally {
      setIsRefreshingNews(false);
    }
  };

  // 刷新券商研报数据
  const refreshBrokerReports = async () => {
    setIsRefreshingBroker(true);
    try {
      const brokerRes = await supabase.functions.invoke('market-data', { body: { action: 'broker_reports' } });
      if (brokerRes.data?.code === 0 && brokerRes.data?.data) {
        setBrokerReports(brokerRes.data.data);
        toast.success('券商研报已刷新');
      }
    } catch (error) {
      console.error('Error refreshing broker reports:', error);
      toast.error('刷新失败');
    } finally {
      setIsRefreshingBroker(false);
    }
  };

  // 刷新大V观点数据
  const refreshInfluencerViews = async () => {
    setIsRefreshingInfluencer(true);
    try {
      const influencerRes = await supabase.functions.invoke('market-data', { body: { action: 'influencer_views' } });
      if (influencerRes.data?.code === 0 && influencerRes.data?.data) {
        setInfluencerViews(influencerRes.data.data);
        toast.success('大V观点已刷新');
      }
    } catch (error) {
      console.error('Error refreshing influencer views:', error);
      toast.error('刷新失败');
    } finally {
      setIsRefreshingInfluencer(false);
    }
  };

  useEffect(() => {
    fetchRealData();
  }, []);

  // 基于真实数据的盘前数据
  const generatePreMarketData = (): PreMarketData => {
    const now = new Date();
    
    // 使用真实美股数据或默认数据
    const usMarket = usMarketData.length > 0 ? usMarketData : [
      { symbol: 'AAPL', name: '苹果', close: 0, change: 0, changePercent: 0 },
      { symbol: 'TSLA', name: '特斯拉', close: 0, change: 0, changePercent: 0 },
      { symbol: 'NVDA', name: '英伟达', close: 0, change: 0, changePercent: 0 },
      { symbol: 'MSFT', name: '微软', close: 0, change: 0, changePercent: 0 },
    ];

    // 使用财经快讯数据
    const domesticNews = financeFlash.length > 0 ? financeFlash.map((n, i) => ({
      id: n.id || `flash-${i}`,
      title: n.content || '财经快讯',
      source: n.source || '财经快讯',
      timestamp: n.time ? new Date(typeof n.time === 'string' && n.time.length === 10 ? parseInt(n.time) * 1000 : n.time) : new Date(),
      type: 'news' as const,
      relatedStocks: [],
      importance: n.importance || 'medium' as const,
    })) : [
      { id: '1', title: '暂无新闻数据', source: '系统', timestamp: new Date(), type: 'news' as const, relatedStocks: [], importance: 'medium' as const },
    ];

    // 使用真实券商研报数据
    const brokerMeetings = brokerReports.length > 0 ? brokerReports.map(r => ({
      broker: r.broker,
      title: r.title,
      summary: r.summary,
      rating: r.rating,
    })) : [
      { broker: '数据加载中', title: '正在获取最新研报...', summary: '', rating: '' },
    ];

    // 使用真实大V观点数据
    const influencerViewsData = influencerViews.length > 0 ? influencerViews.map(v => ({
      name: v.name,
      platform: v.platform,
      view: v.view,
      sentiment: v.sentiment as 'bullish' | 'bearish' | 'neutral',
    })) : [
      { name: '数据加载中', platform: '', view: '正在获取最新观点...', sentiment: 'neutral' as const },
    ];

    return {
      usMarket,
      domesticNews,
      brokerMeetings,
      influencerViews: influencerViewsData,
    };
  };

  const generatePreMarketAnalysis = async () => {
    setIsLoading(true);
    const data = generatePreMarketData();
    setPreMarketData(data);

    try {
      const { data: response, error } = await supabase.functions.invoke('ai-analysis', {
        body: {
          type: 'pre_market',
          data: {
            stocks: stocks.map(s => ({ symbol: s.symbol, name: s.name })),
            usMarket: data.usMarket,
            news: data.domesticNews,
            brokerViews: data.brokerMeetings,
            influencerViews: data.influencerViews,
            macroData: macroData,
          }
        }
      });

      if (error) throw error;
      setAiAnalysis(response.analysis);
      toast.success('盘前分析已生成');
    } catch (error) {
      console.error('Pre-market analysis error:', error);
      // 生成本地分析
      const localAnalysis = generateLocalAnalysis(data);
      setAiAnalysis(localAnalysis);
      toast.success('盘前分析已生成');
    } finally {
      setIsLoading(false);
    }
  };

  const generateLocalAnalysis = (data: PreMarketData): string => {
    const usMarketTrend = data.usMarket.reduce((sum, s) => sum + s.changePercent, 0) / data.usMarket.length;
    const bullishViews = data.influencerViews.filter(v => v.sentiment === 'bullish').length;
    
    let analysis = '【盘前市场概况】\n\n';
    
    if (usMarketTrend > 0) {
      analysis += `隔夜美股整体上涨，纳斯达克科技股表现强劲。`;
    } else {
      analysis += `隔夜美股小幅调整，但整体波动有限。`;
    }
    
    analysis += `\n\n【持仓分析】\n`;
    stocks.slice(0, 3).forEach(s => {
      const trend = s.changePercent >= 0 ? '上涨' : '下跌';
      analysis += `• ${s.name}：昨日${trend}${Math.abs(s.changePercent).toFixed(2)}%`;
      if (s.changePercent > 2) {
        analysis += '，关注是否延续强势';
      } else if (s.changePercent < -2) {
        analysis += '，关注是否企稳';
      }
      analysis += '\n';
    });
    
    analysis += `\n【机构观点】\n`;
    data.brokerMeetings.forEach(m => {
      analysis += `• ${m.broker}：${m.title}\n`;
    });
    
    analysis += `\n【操作建议】\n`;
    if (bullishViews >= 2) {
      analysis += '市场情绪偏向乐观，可适当增加仓位。注意设置止损位，控制风险。';
    } else {
      analysis += '市场观望情绪较重，建议维持现有仓位，等待更明确的信号。';
    }
    
    return analysis;
  };

  const getSentimentIcon = (sentiment: 'bullish' | 'bearish' | 'neutral') => {
    switch (sentiment) {
      case 'bullish': return <TrendingUp className="w-4 h-4 text-gain" />;
      case 'bearish': return <TrendingDown className="w-4 h-4 text-loss" />;
      default: return <Minus className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const currentData = preMarketData || generatePreMarketData();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sun className="w-5 h-5 text-warning" />
          <h2 className="text-lg font-semibold">盘前预测</h2>
        </div>
        <Button 
          onClick={generatePreMarketAnalysis} 
          disabled={isLoading}
          size="sm"
          className="gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          {isLoading ? '分析中...' : '生成分析'}
        </Button>
      </div>

      {/* 宏观数据卡片 */}
      {macroData.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {macroData.map((data) => (
            <Card key={data.seriesId} className="glass-card p-3">
              <div className="flex items-center gap-2 mb-1">
                <DollarSign className="w-3 h-3 text-primary" />
                <span className="text-xs text-muted-foreground">{data.title}</span>
              </div>
              <div className="text-lg font-mono font-semibold">{data.value.toFixed(2)}</div>
              <div className="text-xs text-muted-foreground">{data.date}</div>
            </Card>
          ))}
        </div>
      )}

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="text-xs">
            <Globe className="w-3 h-3 mr-1" />
            美股
          </TabsTrigger>
          <TabsTrigger value="news" className="text-xs">
            <Newspaper className="w-3 h-3 mr-1" />
            新闻
          </TabsTrigger>
          <TabsTrigger value="broker" className="text-xs">
            <Building2 className="w-3 h-3 mr-1" />
            晨会
          </TabsTrigger>
          <TabsTrigger value="influencer" className="text-xs">
            <Users className="w-3 h-3 mr-1" />
            大V
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <Card className="glass-card p-4">
            <h3 className="text-sm font-medium mb-3 text-muted-foreground">隔夜美股表现</h3>
            <div className="space-y-3">
              {currentData.usMarket.map((stock) => (
                <div key={stock.symbol} className="flex items-center justify-between p-2 rounded-lg bg-card/50">
                  <div>
                    <span className="font-medium">{stock.name}</span>
                    <span className="text-xs text-muted-foreground ml-2">{stock.symbol}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-mono">${stock.close.toFixed(2)}</div>
                    <div className={`text-sm ${stock.change >= 0 ? 'text-gain' : 'text-loss'}`}>
                      {stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)} ({stock.changePercent.toFixed(2)}%)
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="news" className="mt-4">
          <Card className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-muted-foreground">财经快讯</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={refreshFinanceFlash}
                disabled={isRefreshingNews}
                className="h-7 px-2"
              >
                <RefreshCw className={`w-3 h-3 ${isRefreshingNews ? 'animate-spin' : ''}`} />
              </Button>
            </div>
            <ScrollArea className="h-[200px]">
              <div className="space-y-3">
                {currentData.domesticNews.map((news) => (
                  <div key={news.id} className="p-3 rounded-lg bg-card/50 border-l-2 border-primary">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium">{news.title}</p>
                      <Badge variant={news.importance === 'high' ? 'destructive' : 'secondary'} className="shrink-0">
                        {news.importance === 'high' ? '重要' : '一般'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{news.source}</p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </Card>
        </TabsContent>

        <TabsContent value="broker" className="mt-4">
          <Card className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-muted-foreground">券商晨会观点</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={refreshBrokerReports}
                disabled={isRefreshingBroker}
                className="h-7 px-2"
              >
                <RefreshCw className={`w-3 h-3 ${isRefreshingBroker ? 'animate-spin' : ''}`} />
              </Button>
            </div>
            <ScrollArea className="h-[200px]">
              <div className="space-y-3">
                {currentData.brokerMeetings.map((meeting, index) => (
                  <div key={index} className="p-3 rounded-lg bg-card/50">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-primary">{meeting.broker}</span>
                      {meeting.rating && (
                        <Badge variant="outline" className="text-gain border-gain">
                          {meeting.rating}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm font-medium">{meeting.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">{meeting.summary}</p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </Card>
        </TabsContent>

        <TabsContent value="influencer" className="mt-4">
          <Card className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-muted-foreground">财经大V观点</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={refreshInfluencerViews}
                disabled={isRefreshingInfluencer}
                className="h-7 px-2"
              >
                <RefreshCw className={`w-3 h-3 ${isRefreshingInfluencer ? 'animate-spin' : ''}`} />
              </Button>
            </div>
            <ScrollArea className="h-[200px]">
              <div className="space-y-3">
                {currentData.influencerViews.map((view, index) => (
                  <div key={index} className="p-3 rounded-lg bg-card/50">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{view.name}</span>
                        <span className="text-xs text-muted-foreground">{view.platform}</span>
                      </div>
                      {getSentimentIcon(view.sentiment)}
                    </div>
                    <p className="text-sm">{view.view}</p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </Card>
        </TabsContent>
      </Tabs>

      {aiAnalysis && (
        <Card className="glass-card p-4 border-l-4 border-primary">
          <h3 className="text-sm font-medium mb-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            AI 盘前分析
          </h3>
          <div className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
            {aiAnalysis}
          </div>
        </Card>
      )}
    </div>
  );
}
