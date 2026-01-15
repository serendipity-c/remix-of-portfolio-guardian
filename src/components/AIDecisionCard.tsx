import { useState } from 'react';
import { Stock } from '@/types/stock';
import { 
  AIDecisionResult, 
  StockDecision, 
  generateAIDecisions, 
  getActionLabel, 
  getActionColor 
} from '@/services/aiDecisionService';
import { Brain, RefreshCw, TrendingUp, TrendingDown, AlertTriangle, Clock, ChevronRight, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { DecisionDetailDialog } from './DecisionDetailDialog';

interface AIDecisionCardProps {
  stocks: Stock[];
  onViewStock?: (symbol: string) => void;
}

export function AIDecisionCard({ stocks, onViewStock }: AIDecisionCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AIDecisionResult | null>(null);
  const [selectedDecision, setSelectedDecision] = useState<StockDecision | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const { toast } = useToast();

  const generateDecisions = async () => {
    setIsLoading(true);
    try {
      const decisions = await generateAIDecisions(stocks);
      setResult(decisions);
      toast({
        title: "AI分析完成",
        description: `已为${stocks.length}只股票生成操作建议`,
      });
    } catch (error) {
      console.error('Generate decisions error:', error);
      toast({
        title: "分析失败",
        description: "请稍后重试",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewDetail = (decision: StockDecision, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedDecision(decision);
    setDetailOpen(true);
  };

  const getUrgencyIcon = (urgency: StockDecision['urgency']) => {
    switch (urgency) {
      case 'immediate':
        return <AlertTriangle className="w-4 h-4 text-destructive" />;
      case 'today':
        return <Clock className="w-4 h-4 text-warning" />;
      default:
        return null;
    }
  };

  const getActionIcon = (action: StockDecision['action']) => {
    if (action === 'buy' || action === 'add') {
      return <TrendingUp className="w-4 h-4" />;
    }
    if (action === 'sell' || action === 'reduce') {
      return <TrendingDown className="w-4 h-4" />;
    }
    return null;
  };

  // 判断是否为需要操作的建议（非持有）
  const isActionableDecision = (action: StockDecision['action']) => {
    return action !== 'hold';
  };

  if (!result) {
    return (
      <div className="glass-card rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary/10">
              <Brain className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">AI智能助手</h3>
              <p className="text-xs text-muted-foreground">整合分析，一键获取操作建议</p>
            </div>
          </div>
        </div>
        
        <p className="text-sm text-muted-foreground mb-4">
          AI将分析新闻、机构动态、股东变动等信息，为您的每只持仓股票生成简洁的操作建议。
        </p>
        
        <button
          onClick={generateDecisions}
          disabled={isLoading || stocks.length === 0}
          className={cn(
            "w-full py-3 rounded-xl font-medium transition-all",
            "bg-primary text-primary-foreground hover:bg-primary/90",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            "flex items-center justify-center gap-2"
          )}
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              分析中...
            </>
          ) : (
            <>
              <Brain className="w-4 h-4" />
              生成操作建议
            </>
          )}
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="glass-card rounded-2xl p-6 space-y-4">
        {/* 头部 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary/10">
              <Brain className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">AI操作建议</h3>
              <p className="text-xs text-muted-foreground">
                {result.timestamp.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })} 更新
              </p>
            </div>
          </div>
          <button
            onClick={generateDecisions}
            disabled={isLoading}
            className="p-2 rounded-lg hover:bg-secondary transition-colors"
          >
            <RefreshCw className={cn("w-4 h-4 text-muted-foreground", isLoading && "animate-spin")} />
          </button>
        </div>

        {/* 市场概览 */}
        <div className="p-3 rounded-xl bg-secondary/30">
          <p className="text-sm font-medium text-foreground">{result.marketOverview}</p>
          <p className="text-xs text-muted-foreground mt-1">{result.portfolioAdvice}</p>
        </div>

        {/* 紧急警报 */}
        {result.urgentAlerts.length > 0 && (
          <div className="space-y-2">
            {result.urgentAlerts.map((alert, index) => (
              <div 
                key={index}
                className={cn(
                  "p-3 rounded-xl flex items-start gap-3",
                  alert.severity === 'critical' 
                    ? "bg-destructive/10 border border-destructive/20" 
                    : "bg-warning/10 border border-warning/20"
                )}
              >
                <AlertTriangle className={cn(
                  "w-4 h-4 mt-0.5",
                  alert.severity === 'critical' ? "text-destructive" : "text-warning"
                )} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{alert.message}</p>
                  <p className={cn(
                    "text-xs mt-1",
                    alert.severity === 'critical' ? "text-destructive" : "text-warning"
                  )}>
                    {alert.action}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 股票决策列表 */}
        <div className="space-y-2">
          {result.decisions.map((decision) => (
            <div 
              key={decision.symbol}
              className="p-3 rounded-xl bg-secondary/20 hover:bg-secondary/30 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  {getUrgencyIcon(decision.urgency)}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{decision.name}</span>
                      <span className="text-xs text-muted-foreground">{decision.symbol}</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {decision.reason}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={cn(
                    "px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1",
                    getActionColor(decision.action)
                  )}>
                    {getActionIcon(decision.action)}
                    {getActionLabel(decision.action)}
                  </span>
                  {/* 非持有建议显示查看详情按钮 */}
                  {isActionableDecision(decision.action) && (
                    <button
                      onClick={(e) => handleViewDetail(decision, e)}
                      className="p-1.5 rounded-lg hover:bg-secondary transition-colors group"
                      title="查看详情"
                    >
                      <Eye className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </button>
                  )}
                </div>
              </div>
              
              {/* 关键因素标签 */}
              {decision.keyFactors.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {decision.keyFactors.slice(0, 3).map((factor, index) => (
                    <span 
                      key={index}
                      className="px-2 py-0.5 rounded bg-muted/50 text-xs text-muted-foreground"
                    >
                      {factor}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* 置信度说明 */}
        <p className="text-xs text-muted-foreground text-center">
          建议仅供参考，请结合个人情况做出投资决策
        </p>
      </div>

      {/* 详情弹窗 */}
      <DecisionDetailDialog
        decision={selectedDecision}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </>
  );
}
