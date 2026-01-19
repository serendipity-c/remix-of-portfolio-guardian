/**
 * 突发推送组件
 * 
 * 触发条件（极度克制）：
 * - 重磅宏观或行业政策正式发布
 * - 龙头公司重大利好/利空事件
 * - 可能引发系统性风险的市场变化
 * 
 * 原则：
 * - 宁缺毋滥
 * - 每日突发推送不超过2次
 */

import { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  Zap, 
  X, 
  Bell,
  Landmark,
  Building2,
  TrendingDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { 
  BreakingPush as BreakingPushType, 
  BreakingPushReason,
  CATEGORY_LABELS 
} from '@/services/messagePushService';

interface BreakingPushProps {
  push: BreakingPushType;
  onDismiss: () => void;
  className?: string;
}

const REASON_CONFIG: Record<BreakingPushReason, { 
  icon: React.ReactNode; 
  label: string; 
  color: string;
}> = {
  major_policy: {
    icon: <Landmark className="w-5 h-5" />,
    label: '重磅政策',
    color: 'text-red-500'
  },
  leader_event: {
    icon: <Building2 className="w-5 h-5" />,
    label: '龙头事件',
    color: 'text-amber-500'
  },
  systemic_risk: {
    icon: <TrendingDown className="w-5 h-5" />,
    label: '系统风险',
    color: 'text-red-600'
  },
  watchlist_critical: {
    icon: <AlertTriangle className="w-5 h-5" />,
    label: '自选股异动',
    color: 'text-orange-500'
  }
};

export function BreakingPushCard({ push, onDismiss, className }: BreakingPushProps) {
  const [isVisible, setIsVisible] = useState(true);
  const config = REASON_CONFIG[push.reason];

  const handleDismiss = () => {
    setIsVisible(false);
    setTimeout(onDismiss, 300);
  };

  if (!isVisible) return null;

  return (
    <div 
      className={cn(
        "fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-lg",
        "animate-in slide-in-from-top-4 fade-in duration-300",
        className
      )}
    >
      <div className="glass-card rounded-xl border-2 border-loss/50 shadow-2xl overflow-hidden">
        {/* 顶部警告条 */}
        <div className="bg-loss/20 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-loss animate-pulse" />
            <span className="text-sm font-medium text-loss">突发消息</span>
            <Badge 
              variant="outline" 
              className={cn("text-xs", config.color, "border-current bg-current/10")}
            >
              {config.icon}
              {config.label}
            </Badge>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6" 
            onClick={handleDismiss}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* 内容区 */}
        <div className="p-4 space-y-3">
          {/* 事实 */}
          <div className="flex items-start gap-2">
            <span className="text-sm text-muted-foreground shrink-0">📌</span>
            <p className="text-base font-semibold text-foreground leading-relaxed">
              {push.message.fact}
            </p>
          </div>
          
          {/* 背景 */}
          <div className="flex items-start gap-2">
            <span className="text-sm text-muted-foreground shrink-0">📋</span>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {push.message.context}
            </p>
          </div>
          
          {/* 影响 */}
          <div className="flex items-start gap-2">
            <span className="text-sm text-muted-foreground shrink-0">💡</span>
            <p className="text-sm text-foreground/80 leading-relaxed">
              {push.message.impact}
            </p>
          </div>

          {/* 关联板块 */}
          {push.message.relatedSectors.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-2">
              {push.message.relatedSectors.map(sector => (
                <Badge 
                  key={sector} 
                  variant="secondary" 
                  className="text-xs"
                >
                  {sector}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* 底部 */}
        <div className="px-4 py-2 bg-secondary/30 flex items-center justify-between text-xs text-muted-foreground">
          <span>来源：{push.message.source}</span>
          <span>{new Date(push.timestamp).toLocaleTimeString('zh-CN')}</span>
        </div>
      </div>
    </div>
  );
}

// 突发推送管理器
interface BreakingPushManagerProps {
  pushes: BreakingPushType[];
  onDismiss: (id: string) => void;
  onEmailSent?: (push: BreakingPushType) => void; // 新增：邮件发送回调
}

export function BreakingPushManager({ pushes, onDismiss, onEmailSent }: BreakingPushManagerProps) {
  const [activePush, setActivePush] = useState<BreakingPushType | null>(null);
  const [emailSent, setEmailSent] = useState<Set<string>>(new Set());

  useEffect(() => {
    // 只显示最新的未处理推送
    const latestPush = pushes[pushes.length - 1];
    if (latestPush && latestPush.id !== activePush?.id) {
      setActivePush(latestPush);

      // 自动发送突发新闻邮件（如果启用了）
      if (latestPush && !emailSent.has(latestPush.id)) {
        sendBreakingNewsEmail(latestPush);
        setEmailSent(prev => new Set([...prev, latestPush.id]));
      }
    }
  }, [pushes]);

  // 发送突发新闻邮件
  const sendBreakingNewsEmail = async (push: BreakingPushType) => {
    if (onEmailSent) {
      try {
        onEmailSent(push);
      } catch (error) {
        console.error('发送突发新闻邮件失败:', error);
      }
    }
  };

  if (!activePush) return null;

  return (
    <BreakingPushCard
      push={activePush}
      onDismiss={() => {
        onDismiss(activePush.id);
        setActivePush(null);
      }}
    />
  );
}

// 突发推送指示器（用于Header显示）
interface BreakingIndicatorProps {
  count: number;
  onClick: () => void;
}

export function BreakingIndicator({ count, onClick }: BreakingIndicatorProps) {
  if (count === 0) return null;

  return (
    <Button
      variant="ghost"
      size="sm"
      className="relative h-8 gap-1 text-loss hover:text-loss hover:bg-loss/10"
      onClick={onClick}
    >
      <Bell className="w-4 h-4 animate-pulse" />
      <span className="text-xs">突发</span>
      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-loss text-white text-xs flex items-center justify-center">
        {count}
      </span>
    </Button>
  );
}
