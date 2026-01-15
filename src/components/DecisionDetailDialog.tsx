import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { StockDecision, getActionLabel, getActionColor } from '@/services/aiDecisionService';
import { TrendingUp, TrendingDown, AlertTriangle, Clock, CheckCircle, Info, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DecisionDetailDialogProps {
  decision: StockDecision | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  marketData?: {
    news?: { title: string; importance: string }[];
    institutionalSummary?: {
      shareholderActivity?: string;
      blockTradeActivity?: string;
      marginActivity?: string;
      sentiment?: string;
    };
  };
}

export function DecisionDetailDialog({ 
  decision, 
  open, 
  onOpenChange,
  marketData 
}: DecisionDetailDialogProps) {
  if (!decision) return null;

  const getActionIcon = (action: StockDecision['action']) => {
    if (action === 'buy' || action === 'add') {
      return <TrendingUp className="w-5 h-5" />;
    }
    if (action === 'sell' || action === 'reduce') {
      return <TrendingDown className="w-5 h-5" />;
    }
    return <CheckCircle className="w-5 h-5" />;
  };

  const getUrgencyLabel = (urgency: StockDecision['urgency']) => {
    const labels = {
      immediate: '立即执行',
      today: '今日内',
      week: '本周内',
      none: '无时间限制',
    };
    return labels[urgency];
  };

  const getUrgencyColor = (urgency: StockDecision['urgency']) => {
    const colors = {
      immediate: 'text-destructive bg-destructive/10',
      today: 'text-warning bg-warning/10',
      week: 'text-info bg-info/10',
      none: 'text-muted-foreground bg-muted/50',
    };
    return colors[urgency];
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <span>{decision.name}</span>
            <span className="text-sm font-normal text-muted-foreground">{decision.symbol}</span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-5">
          {/* 核心建议 */}
          <div className={cn(
            "p-4 rounded-xl flex items-center gap-4",
            getActionColor(decision.action)
          )}>
            {getActionIcon(decision.action)}
            <div className="flex-1">
              <div className="text-lg font-bold">
                建议{getActionLabel(decision.action)}
              </div>
              <div className="text-sm opacity-80">
                置信度 {decision.confidence}%
              </div>
            </div>
            <span className={cn(
              "px-2 py-1 rounded-lg text-xs font-medium",
              getUrgencyColor(decision.urgency)
            )}>
              {getUrgencyLabel(decision.urgency)}
            </span>
          </div>

          {/* 建议原因 */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
              <Info className="w-4 h-4 text-primary" />
              建议原因
            </h4>
            <p className="text-sm text-muted-foreground bg-secondary/30 p-3 rounded-xl">
              {decision.reason}
            </p>
          </div>

          {/* 关键因素 */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-warning" />
              关键影响因素
            </h4>
            <div className="space-y-2">
              {decision.keyFactors.map((factor, index) => (
                <div 
                  key={index}
                  className="flex items-center gap-2 text-sm text-muted-foreground bg-secondary/20 p-2 rounded-lg"
                >
                  <ArrowRight className="w-3 h-3 text-primary" />
                  {factor}
                </div>
              ))}
            </div>
          </div>

          {/* 相关信息摘要 */}
          {marketData && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                <Clock className="w-4 h-4 text-info" />
                相关信息摘要
              </h4>
              <div className="text-xs text-muted-foreground space-y-2 bg-secondary/20 p-3 rounded-xl">
                {marketData.institutionalSummary?.shareholderActivity && (
                  <p>• 股东动态：{marketData.institutionalSummary.shareholderActivity}</p>
                )}
                {marketData.institutionalSummary?.blockTradeActivity && (
                  <p>• 大宗交易：{marketData.institutionalSummary.blockTradeActivity}</p>
                )}
                {marketData.institutionalSummary?.marginActivity && (
                  <p>• 融资融券：{marketData.institutionalSummary.marginActivity}</p>
                )}
                {marketData.news && marketData.news.length > 0 && (
                  <div>
                    <p className="font-medium mt-2 mb-1">相关新闻：</p>
                    {marketData.news.slice(0, 3).map((news, index) => (
                      <p key={index} className="truncate">• {news.title}</p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 免责提示 */}
          <p className="text-xs text-muted-foreground text-center pt-2 border-t border-border">
            以上建议仅供参考，请结合个人情况做出投资决策
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
