import { NewsItem } from '@/types/stock';
import { FileText, Newspaper, MessageCircle, AlertTriangle, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface NewsFeedProps {
  news: NewsItem[];
}

export function NewsFeed({ news }: NewsFeedProps) {
  const getTypeIcon = (type: NewsItem['type']) => {
    switch (type) {
      case 'announcement':
        return <FileText className="w-4 h-4" />;
      case 'news':
        return <Newspaper className="w-4 h-4" />;
      case 'rumor':
        return <MessageCircle className="w-4 h-4" />;
    }
  };

  const getTypeLabel = (type: NewsItem['type']) => {
    switch (type) {
      case 'announcement':
        return '公告';
      case 'news':
        return '新闻';
      case 'rumor':
        return '传闻';
    }
  };

  const getTypeBadgeClass = (type: NewsItem['type']) => {
    switch (type) {
      case 'announcement':
        return 'bg-info/20 text-info border-info/30';
      case 'news':
        return 'bg-primary/20 text-primary border-primary/30';
      case 'rumor':
        return 'bg-warning/20 text-warning border-warning/30';
    }
  };

  const getImportanceClass = (importance: NewsItem['importance']) => {
    switch (importance) {
      case 'high':
        return 'border-l-loss';
      case 'medium':
        return 'border-l-warning';
      case 'low':
        return 'border-l-muted-foreground';
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000 / 60);
    if (diff < 1) return '刚刚';
    if (diff < 60) return `${diff}分钟前`;
    if (diff < 1440) return `${Math.floor(diff / 60)}小时前`;
    return date.toLocaleDateString('zh-CN');
  };

  return (
    <div className="glass-card rounded-xl h-full flex flex-col">
      <div className="p-4 border-b border-border/50">
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
          <Newspaper className="w-5 h-5 text-primary" />
          资讯动态
        </h2>
      </div>
      
      <div className="flex-1 overflow-y-auto scrollbar-thin p-2">
        <div className="space-y-2">
          {news.map((item, index) => (
            <div
              key={item.id}
              className={cn(
                "p-3 rounded-lg bg-secondary/30 border-l-2 transition-all duration-300 hover:bg-secondary/50 cursor-pointer animate-fade-in",
                getImportanceClass(item.importance)
              )}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <Badge 
                  variant="outline" 
                  className={cn("text-xs gap-1", getTypeBadgeClass(item.type))}
                >
                  {getTypeIcon(item.type)}
                  {getTypeLabel(item.type)}
                </Badge>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  {formatTime(item.timestamp)}
                </div>
              </div>
              
              <h3 className="text-sm font-medium text-foreground mb-1 line-clamp-2">
                {item.title}
              </h3>
              
              {item.summary && (
                <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                  {item.summary}
                </p>
              )}
              
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{item.source}</span>
                <div className="flex gap-1">
                  {item.relatedStocks.map(symbol => (
                    <Badge 
                      key={symbol}
                      variant="secondary" 
                      className="text-xs font-mono"
                    >
                      {symbol}
                    </Badge>
                  ))}
                </div>
              </div>
              
              {item.importance === 'high' && (
                <div className="mt-2 flex items-center gap-1 text-xs text-loss">
                  <AlertTriangle className="w-3 h-3" />
                  重要信息
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
