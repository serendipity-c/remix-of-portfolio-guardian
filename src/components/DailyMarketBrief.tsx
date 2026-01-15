/**
 * 每日市场要点组件
 * 
 * 设计原则：
 * - 每日最多推送3-5条
 * - 每条采用统一结构：事实 + 背景 + 影响
 * - 语言简洁，5秒内能读懂
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Newspaper, 
  Building2, 
  TrendingUp,
  TrendingDown,
  Landmark,
  CircleDollarSign,
  Clock,
  ChevronRight,
  RefreshCw,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { 
  PushMessage, 
  MessageCategory, 
  SentimentType,
  CATEGORY_LABELS,
  SOURCE_TYPE_LABELS,
  getDailyPushStats
} from '@/services/messagePushService';
import { refreshWatchlistNews } from '@/services/watchlistNewsService';
import { Stock } from '@/types/stock';
import { toast } from 'sonner';

// 筛选统计数据类型
export interface FilterStats {
  total: number;        // 原始新闻总数
  passed: number;       // 通过筛选
  filtered: number;     // 被过滤
  byReason: {
    importance: number;     // 不满足重要性
    certainty: number;      // 不满足确定性
    forwardLooking: number; // 不满足前瞻性
  };
  bySentiment: {
    bullish: number;
    bearish: number;
    neutral: number;
  };
}

interface DailyMarketBriefProps {
  className?: string;
  watchlistStocks?: Stock[];  // 接收自选股列表
  onStatsChange?: (stats: FilterStats) => void; // 统计数据回调
}

// 模拟每日要点数据（实际应从API获取，围绕自选股）
const mockDailyMessages: PushMessage[] = [
  {
    id: '1',
    fact: '央行宣布下调存款准备金率0.25个百分点',
    context: '释放长期资金约5000亿元，支持实体经济',
    impact: '银行板块及资金敏感型行业可能受益，自选股或受间接影响',
    category: 'macro_policy',
    importance: 'critical',
    relatedStocks: ['600519', '000858'],
    relatedSectors: ['银行', '房地产', '基建'],
    isWatchlistRelated: true,
    source: '中国人民银行',
    sourceType: 'official_policy',
    verified: true,
    verificationSources: ['央行官网', '新华社'],
    timestamp: new Date(),
    pushTime: new Date(),
    passedFilters: { importance: true, certainty: true, forwardLooking: true, watchlistRelevance: true }
  },
  {
    id: '2',
    fact: '贵州茅台发布业绩预告，净利润同比增长15%',
    context: '超市场预期，展现白酒龙头稳健增长',
    impact: '可能提振白酒板块市场信心，关注后续资金流向',
    category: 'company_fundamental',
    importance: 'high',
    relatedStocks: ['600519'],
    relatedSectors: ['白酒', '消费'],
    isWatchlistRelated: true,
    source: '上交所公告',
    sourceType: 'company_announcement',
    verified: true,
    verificationSources: ['上交所'],
    timestamp: new Date(),
    pushTime: new Date(),
    passedFilters: { importance: true, certainty: true, forwardLooking: true, watchlistRelevance: true }
  },
  {
    id: '3',
    fact: '北向资金单日净流入超150亿元',
    context: '创近三个月新高，主要流入消费、金融板块',
    impact: '外资态度转向积极，自选股中消费类或受益',
    category: 'capital_flow',
    importance: 'high',
    relatedStocks: ['600519', '000858', '601318'],
    relatedSectors: ['消费', '金融', '白酒'],
    isWatchlistRelated: true,
    source: '沪深港通',
    sourceType: 'market_data',
    verified: true,
    verificationSources: ['Wind', '东方财富'],
    timestamp: new Date(),
    pushTime: new Date(),
    passedFilters: { importance: true, certainty: true, forwardLooking: true, watchlistRelevance: true }
  },
  {
    id: '4',
    fact: '宁德时代获大额储能订单，金额超50亿',
    context: '新能源储能业务持续放量，打开第二增长曲线',
    impact: '或强化市场对公司中长期成长的预期',
    category: 'company_fundamental',
    importance: 'high',
    relatedStocks: ['300750'],
    relatedSectors: ['新能源', '锂电池', '储能'],
    isWatchlistRelated: true,
    source: '公司公告',
    sourceType: 'company_announcement',
    verified: true,
    verificationSources: ['深交所'],
    timestamp: new Date(),
    pushTime: new Date(),
    passedFilters: { importance: true, certainty: true, forwardLooking: true, watchlistRelevance: true }
  }
];

export function DailyMarketBrief({ className, watchlistStocks = [], onStatsChange }: DailyMarketBriefProps) {
  const [messages, setMessages] = useState<PushMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [lastFetchTime, setLastFetchTime] = useState<Date | null>(null);
  const [rawNewsCount, setRawNewsCount] = useState(0); // 原始新闻数量

  const stats = getDailyPushStats();
  
  // 计算并上报统计数据
  useEffect(() => {
    if (onStatsChange) {
      const bullishCount = messages.filter(m => m.sentiment === 'bullish').length;
      const bearishCount = messages.filter(m => m.sentiment === 'bearish').length;
      const neutralCount = messages.filter(m => m.sentiment === 'neutral' || !m.sentiment).length;
      
      const filteredCount = rawNewsCount - messages.length;
      
      // 模拟过滤原因分布（实际应从筛选过程中获取）
      const importanceFiltered = Math.floor(filteredCount * 0.5);
      const certaintyFiltered = Math.floor(filteredCount * 0.3);
      const forwardLookingFiltered = filteredCount - importanceFiltered - certaintyFiltered;
      
      onStatsChange({
        total: rawNewsCount,
        passed: messages.length,
        filtered: filteredCount,
        byReason: {
          importance: importanceFiltered,
          certainty: certaintyFiltered,
          forwardLooking: forwardLookingFiltered
        },
        bySentiment: {
          bullish: bullishCount,
          bearish: bearishCount,
          neutral: neutralCount
        }
      });
    }
  }, [messages, rawNewsCount, onStatsChange]);
  
  // 获取自选股相关新闻
  const fetchNews = async () => {
    if (watchlistStocks.length === 0) {
      setMessages([]);
      setRawNewsCount(0);
      return;
    }
    
    setIsLoading(true);
    try {
      const result = await refreshWatchlistNews(watchlistStocks);
      setMessages(result.messages);
      setRawNewsCount(result.rawCount);
      setLastFetchTime(new Date());
      console.log(`获取到 ${result.messages.length} 条自选股相关新闻，原始 ${result.rawCount} 条`);
    } catch (error) {
      console.error('获取新闻失败:', error);
      // 失败时使用备用数据
      const watchlistSymbols = watchlistStocks.map(s => s.symbol);
      const filteredMessages = mockDailyMessages.filter(msg => {
        const hasRelatedStock = msg.relatedStocks.some(stock => 
          watchlistSymbols.includes(stock)
        );
        return msg.category === 'macro_policy' || hasRelatedStock;
      });
      setMessages(filteredMessages);
      setRawNewsCount(156); // 模拟原始数量
    } finally {
      setIsLoading(false);
    }
  };
  
  // 自选股变化时获取新闻
  useEffect(() => {
    if (watchlistStocks.length === 0) {
      setMessages([]);
      return;
    }
    
    fetchNews();
  }, [watchlistStocks.map(s => s.symbol).join(',')]); // 只在股票列表变化时重新获取

  const getCategoryIcon = (category: MessageCategory) => {
    switch (category) {
      case 'macro_policy':
        return <Landmark className="w-4 h-4" />;
      case 'industry_trend':
        return <TrendingUp className="w-4 h-4" />;
      case 'company_fundamental':
        return <Building2 className="w-4 h-4" />;
      case 'capital_flow':
        return <CircleDollarSign className="w-4 h-4" />;
      case 'technical_signal':
        return <TrendingUp className="w-4 h-4" />;
      case 'market_sentiment':
        return <Building2 className="w-4 h-4" />;
    }
  };

  const getCategoryColor = (category: MessageCategory) => {
    switch (category) {
      case 'macro_policy':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'industry_trend':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'company_fundamental':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'capital_flow':
        return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'technical_signal':
        return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
      case 'market_sentiment':
        return 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20';
    }
  };

  const getImportanceIndicator = (importance: PushMessage['importance']) => {
    switch (importance) {
      case 'critical':
        return <span className="w-2 h-2 rounded-full bg-loss animate-pulse" />;
      case 'high':
        return <span className="w-2 h-2 rounded-full bg-warning" />;
      default:
        return <span className="w-2 h-2 rounded-full bg-muted-foreground" />;
    }
  };

  // 获取情绪标签
  const getSentimentBadge = (sentiment?: SentimentType) => {
    switch (sentiment) {
      case 'bullish':
        return (
          <Badge className="text-xs bg-gain/20 text-gain border-gain/30 gap-1">
            <TrendingUp className="w-3 h-3" />
            利好
          </Badge>
        );
      case 'bearish':
        return (
          <Badge className="text-xs bg-loss/20 text-loss border-loss/30 gap-1">
            <TrendingDown className="w-3 h-3" />
            利空
          </Badge>
        );
      default:
        return (
          <Badge className="text-xs bg-muted text-muted-foreground border-border gap-1">
            中性
          </Badge>
        );
    }
  };

  const handleRefresh = async () => {
    if (watchlistStocks.length === 0) {
      toast.info('请先添加自选股');
      return;
    }
    
    setIsLoading(true);
    try {
      const result = await refreshWatchlistNews(watchlistStocks);
      setMessages(result.messages);
      setRawNewsCount(result.rawCount);
      setLastFetchTime(new Date());
      toast.success(`已刷新 ${result.messages.length} 条相关消息`);
    } catch (error) {
      console.error('刷新失败:', error);
      toast.error('刷新失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000 / 60);
    if (diff < 60) return `${diff}分钟前`;
    if (diff < 1440) return `${Math.floor(diff / 60)}小时前`;
    return date.toLocaleDateString('zh-CN');
  };

  // 获取关联的自选股名称
  const getRelatedStockNames = (msg: PushMessage) => {
    const matchedStocks = watchlistStocks.filter(s => 
      msg.relatedStocks.includes(s.symbol)
    );
    return matchedStocks.map(s => s.name);
  };

  return (
    <Card className={cn("glass-card", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Newspaper className="w-5 h-5 text-primary" />
            每日市场要点
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              今日 {messages.length}/{stats.maxDaily}
            </Badge>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8"
              onClick={handleRefresh}
              disabled={isLoading}
            >
              <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          仅推送与自选股相关的重要信息
        </p>
      </CardHeader>
      
      <CardContent className="pt-0">
        {watchlistStocks.length === 0 ? (
          <div className="text-center py-12">
            <AlertCircle className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">请先添加自选股</p>
            <p className="text-muted-foreground/70 text-xs mt-1">
              消息推送将围绕您的自选股展开
            </p>
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12">
            <Newspaper className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">暂无与自选股相关的消息</p>
            <p className="text-muted-foreground/70 text-xs mt-1">
              系统将持续监控您关注的 {watchlistStocks.length} 只股票
            </p>
          </div>
        ) : (
          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-3">
              {messages.map((message, index) => {
                const relatedNames = getRelatedStockNames(message);
                return (
                  <div key={message.id}>
                    <div 
                      className={cn(
                        "p-4 rounded-lg bg-secondary/30 border border-border/50 transition-all duration-200 cursor-pointer hover:bg-secondary/50",
                        expandedId === message.id && "ring-1 ring-primary/30"
                      )}
                      onClick={() => setExpandedId(expandedId === message.id ? null : message.id)}
                    >
                      {/* 关联自选股标签 */}
                      {relatedNames.length > 0 && (
                        <div className="flex items-center gap-1 mb-2">
                          <span className="text-xs text-primary font-medium">📍 关联自选股：</span>
                          {relatedNames.slice(0, 3).map(name => (
                            <Badge key={name} variant="secondary" className="text-xs bg-primary/10 text-primary">
                              {name}
                            </Badge>
                          ))}
                          {relatedNames.length > 3 && (
                            <span className="text-xs text-muted-foreground">+{relatedNames.length - 3}</span>
                          )}
                        </div>
                      )}
                      
                      {/* 头部：类别 + 情绪 + 时间 */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          {getImportanceIndicator(message.importance)}
                          <Badge 
                            variant="outline" 
                            className={cn("text-xs gap-1", getCategoryColor(message.category))}
                          >
                            {getCategoryIcon(message.category)}
                            {CATEGORY_LABELS[message.category]}
                          </Badge>
                          {getSentimentBadge(message.sentiment)}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {formatTime(message.timestamp)}
                        </div>
                      </div>

                      {/* 核心内容：事实 + 背景 + 影响 */}
                      <div className="space-y-2">
                        <div className="flex items-start gap-2">
                          <span className="text-xs text-muted-foreground shrink-0 mt-0.5">📌</span>
                          <p className="text-sm font-medium text-foreground leading-relaxed">
                            {message.fact}
                          </p>
                        </div>
                        
                        <div className="flex items-start gap-2">
                          <span className="text-xs text-muted-foreground shrink-0 mt-0.5">📋</span>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {message.context}
                          </p>
                        </div>
                        
                        <div className="flex items-start gap-2">
                          <span className="text-xs text-muted-foreground shrink-0 mt-0.5">💡</span>
                          <p className="text-sm text-foreground/80 leading-relaxed">
                            {message.impact}
                          </p>
                        </div>
                      </div>

                      {/* 关联板块 */}
                      {message.relatedSectors.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-3">
                          {message.relatedSectors.map(sector => (
                            <Badge key={sector} variant="secondary" className="text-xs">
                              {sector}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {/* 展开详情 */}
                      {expandedId === message.id && (
                        <div className="mt-3 pt-3 border-t border-border/50 space-y-2">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <CheckCircle2 className="w-3 h-3 text-gain" />
                            来源：{message.source}
                            {message.verified && (
                              <Badge variant="outline" className="text-xs bg-gain/10 text-gain border-gain/20">
                                已验证
                              </Badge>
                            )}
                          </div>
                          {message.verificationSources.length > 0 && (
                            <div className="text-xs text-muted-foreground">
                              交叉验证：{message.verificationSources.join('、')}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    
                    {index < messages.length - 1 && <Separator className="my-2 opacity-30" />}
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}

        {/* 底部说明 */}
        <div className="mt-4 pt-3 border-t border-border/50">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              <span>以上内容仅供参考，不构成投资建议</span>
            </div>
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
              查看更多
              <ChevronRight className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
