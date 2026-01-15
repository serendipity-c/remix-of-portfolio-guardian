import { Alert } from '@/types/stock';
import { AlertTriangle, TrendingUp, BarChart3, Newspaper, X, Check, Activity, Building2, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { WeightIndicator } from './WeightIndicator';
import { TRIGGER_TYPE_LABELS } from '@/config/alertWeights';

interface AlertsPanelProps {
  alerts: Alert[];
  open: boolean;
  onClose: () => void;
  onMarkAsRead: (id: string) => void;
  onDismiss: (id: string) => void;
}

export function AlertsPanel({ alerts, open, onClose, onMarkAsRead, onDismiss }: AlertsPanelProps) {
  const getTypeIcon = (type: Alert['type']) => {
    switch (type) {
      case 'price':
        return <TrendingUp className="w-4 h-4" />;
      case 'volume':
        return <BarChart3 className="w-4 h-4" />;
      case 'news':
        return <Newspaper className="w-4 h-4" />;
      case 'technical':
        return <Activity className="w-4 h-4" />;
      case 'institutional':
        return <Building2 className="w-4 h-4" />;
      case 'external':
        return <Globe className="w-4 h-4" />;
      default:
        return <AlertTriangle className="w-4 h-4" />;
    }
  };

  const getSeverityClass = (severity: Alert['severity']) => {
    switch (severity) {
      case 'critical':
        return 'bg-loss/20 border-loss/50 text-loss';
      case 'warning':
        return 'bg-warning/20 border-warning/50 text-warning';
      case 'info':
        return 'bg-info/20 border-info/50 text-info';
    }
  };

  const getSeverityLabel = (severity: Alert['severity']) => {
    switch (severity) {
      case 'critical':
        return '紧急';
      case 'warning':
        return '警告';
      case 'info':
        return '信息';
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  // 按得分排序
  const sortedAlerts = [...alerts].sort((a, b) => 
    (b.scoring?.finalScore ?? 0) - (a.scoring?.finalScore ?? 0)
  );

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="bg-card border-border w-[420px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 text-foreground">
            <AlertTriangle className="w-5 h-5 text-primary" />
            提醒中心
            {alerts.filter(a => !a.read).length > 0 && (
              <span className="text-xs px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground">
                {alerts.filter(a => !a.read).length}
              </span>
            )}
          </SheetTitle>
        </SheetHeader>
        
        <div className="mt-6 space-y-3 max-h-[calc(100vh-120px)] overflow-y-auto scrollbar-thin">
          {sortedAlerts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              暂无提醒
            </div>
          ) : (
            sortedAlerts.map((alert, index) => (
              <div
                key={alert.id}
                className={cn(
                  "p-4 rounded-lg border transition-all duration-300 animate-slide-up",
                  getSeverityClass(alert.severity),
                  !alert.read && 'ring-1 ring-primary/50'
                )}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {getTypeIcon(alert.type)}
                    <span className="font-mono text-sm">{alert.stockSymbol}</span>
                    <span className="text-xs px-1.5 py-0.5 rounded bg-background/50">
                      {getSeverityLabel(alert.severity)}
                    </span>
                    {alert.scoring && (
                      <WeightIndicator scoring={alert.scoring} size="sm" />
                    )}
                  </div>
                  <span className="text-xs opacity-70">{formatTime(alert.timestamp)}</span>
                </div>
                
                <p className="mt-2 text-sm text-foreground/90">{alert.message}</p>
                
                {/* 触发类型标签 */}
                {alert.triggerType && (
                  <div className="mt-2">
                    <span className="text-xs px-1.5 py-0.5 rounded bg-background/30">
                      {TRIGGER_TYPE_LABELS[alert.triggerType] || alert.triggerType}
                    </span>
                  </div>
                )}
                
                {/* 建议操作 */}
                {alert.suggestedAction && (
                  <p className="mt-2 text-xs text-foreground/70 italic">
                    💡 {alert.suggestedAction}
                  </p>
                )}
                
                <div className="mt-3 flex items-center gap-2">
                  {!alert.read && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => onMarkAsRead(alert.id)}
                    >
                      <Check className="w-3 h-3" />
                      标记已读
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs gap-1"
                    onClick={() => onDismiss(alert.id)}
                  >
                    <X className="w-3 h-3" />
                    忽略
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
