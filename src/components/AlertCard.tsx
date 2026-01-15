import { Alert } from '@/types/stock';
import { AlertTriangle, Bell, Info, ChevronRight, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface AlertCardProps {
  alert: Alert;
  onMarkAsRead: (id: string) => void;
  onDismiss: (id: string) => void;
  onClick?: () => void;
}

export function AlertCard({ alert, onMarkAsRead, onDismiss, onClick }: AlertCardProps) {
  const getSeverityConfig = () => {
    switch (alert.severity) {
      case 'critical':
        return {
          icon: AlertTriangle,
          label: '紧急',
          borderColor: 'border-destructive',
          bgColor: 'bg-destructive/10',
          labelBg: 'bg-destructive',
          labelText: 'text-destructive-foreground',
          iconColor: 'text-destructive',
          actionColor: 'text-destructive',
        };
      case 'warning':
        return {
          icon: Bell,
          label: '关注',
          borderColor: 'border-warning',
          bgColor: 'bg-warning/5',
          labelBg: 'bg-warning/20',
          labelText: 'text-warning',
          iconColor: 'text-warning',
          actionColor: 'text-warning',
        };
      default:
        return {
          icon: Info,
          label: '消息',
          borderColor: 'border-info',
          bgColor: 'bg-info/5',
          labelBg: 'bg-info/20',
          labelText: 'text-info',
          iconColor: 'text-info',
          actionColor: 'text-info',
        };
    }
  };

  const config = getSeverityConfig();
  const Icon = config.icon;

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);

    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    if (hours < 24) return `${hours}小时前`;
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  };

  return (
    <div 
      className={cn(
        "glass-card rounded-xl p-4 border-l-4 transition-all duration-200",
        config.borderColor,
        config.bgColor,
        onClick && "cursor-pointer hover:scale-[1.01]",
        alert.read && "opacity-60"
      )}
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        <div className={cn("p-2 rounded-full", config.bgColor)}>
          <Icon className={cn("w-5 h-5", config.iconColor)} />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={cn(
              "text-xs font-medium px-2 py-0.5 rounded",
              config.labelBg,
              config.labelText
            )}>
              {config.label}
            </span>
            <span className="text-xs text-muted-foreground font-mono-numbers">
              {alert.stockSymbol}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatTime(new Date(alert.timestamp))}
            </span>
          </div>
          
          <p className="text-foreground font-medium">{alert.message}</p>
          
          {alert.suggestedAction && (
            <p className={cn("text-sm font-medium mt-2", config.actionColor)}>
              建议：{alert.suggestedAction}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {!alert.read && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={(e) => {
                e.stopPropagation();
                onMarkAsRead(alert.id);
              }}
            >
              <Check className="w-4 h-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={(e) => {
              e.stopPropagation();
              onDismiss(alert.id);
            }}
          >
            <X className="w-4 h-4" />
          </Button>
          {onClick && <ChevronRight className="w-5 h-5 text-muted-foreground" />}
        </div>
      </div>
    </div>
  );
}
