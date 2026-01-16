import { useState, useEffect } from 'react';
import { Bell, Check, CheckCheck, Trash2, X, AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

interface StockAlert {
  id: string;
  user_id: string;
  stock_symbol: string;
  stock_name: string;
  severity: 'critical' | 'warning' | 'info';
  message: string;
  action: string;
  confidence: number;
  urgency: 'immediate' | 'today' | 'week' | 'none';
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

interface AlertsCenterProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unreadCount: number;
  onUnreadCountChange?: (count: number) => void;
}

export function AlertsCenter({
  open,
  onOpenChange,
  unreadCount,
  onUnreadCountChange,
}: AlertsCenterProps) {
  const [alerts, setAlerts] = useState<StockAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // 获取提醒列表
  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('stock_alerts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setAlerts(data || []);
    } catch (error) {
      console.error('Failed to fetch alerts:', error);
      toast({
        title: '获取提醒失败',
        description: '请稍后重试',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // 标记单条为已读
  const markAsRead = async (alertId: string) => {
    try {
      const { error } = await supabase
        .from('stock_alerts')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('id', alertId);

      if (error) throw error;

      setAlerts(prev =>
        prev.map(a =>
          a.id === alertId ? { ...a, is_read: true, read_at: new Date().toISOString() } : a
        )
      );

      if (onUnreadCountChange) {
        onUnreadCountChange(Math.max(0, unreadCount - 1));
      }
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  // 标记所有为已读
  const markAllAsRead = async () => {
    try {
      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) return;

      const { error } = await supabase.rpc('mark_all_alerts_read', {
        p_user_id: userId,
      });

      if (error) throw error;

      setAlerts(prev =>
        prev.map(a => ({ ...a, is_read: true, read_at: new Date().toISOString() }))
      );

      if (onUnreadCountChange) {
        onUnreadCountChange(0);
      }

      toast({
        title: '已全部标记为已读',
      });
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  // 删除提醒
  const deleteAlert = async (alertId: string) => {
    try {
      const { error } = await supabase
        .from('stock_alerts')
        .delete()
        .eq('id', alertId);

      if (error) throw error;

      setAlerts(prev => prev.filter(a => a.id !== alertId));

      const deleted = alerts.find(a => a.id === alertId);
      if (deleted?.is_read === false && onUnreadCountChange) {
        onUnreadCountChange(Math.max(0, unreadCount - 1));
      }

      toast({
        title: '提醒已删除',
      });
    } catch (error) {
      console.error('Failed to delete alert:', error);
    }
  };

  // 当对话框打开时获取提醒
  useEffect(() => {
    if (open) {
      fetchAlerts();
    }
  }, [open]);

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      default:
        return <Info className="h-5 w-5 text-blue-500" />;
    }
  };

  const getSeverityLabel = (severity: string) => {
    switch (severity) {
      case 'critical':
        return '紧急';
      case 'warning':
        return '警告';
      default:
        return '提示';
    }
  };

  const getUrgencyBadge = (urgency: string) => {
    switch (urgency) {
      case 'immediate':
        return <Badge className="bg-red-500">立即</Badge>;
      case 'today':
        return <Badge className="bg-yellow-500">今日</Badge>;
      case 'week':
        return <Badge className="bg-blue-500">本周</Badge>;
      default:
        return null;
    }
  };

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      buy: '买入',
      sell: '卖出',
      add: '加仓',
      reduce: '减仓',
      hold: '持有',
      watch: '观望',
    };
    return labels[action] || action;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return '刚刚';
    if (diffMins < 60) return `${diffMins}分钟前`;
    if (diffHours < 24) return `${diffHours}小时前`;
    if (diffDays < 7) return `${diffDays}天前`;
    return date.toLocaleDateString('zh-CN');
  };

  const unreadAlerts = alerts.filter(a => !a.is_read);
  const readAlerts = alerts.filter(a => a.is_read);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              消息中心
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <Badge variant="destructive">{unreadCount} 条未读</Badge>
              )}
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={markAllAsRead}
                  className="h-7 text-xs"
                >
                  <CheckCheck className="h-3 w-3 mr-1" />
                  全部已读
                </Button>
              )}
            </div>
          </DialogTitle>
          <DialogDescription>
            {loading ? '加载中...' : `共 ${alerts.length} 条提醒`}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-4">
            {/* 未读提醒 */}
            {unreadAlerts.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                  未读 ({unreadAlerts.length})
                </h3>
                <div className="space-y-2">
                  {unreadAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={cn(
                        'p-4 rounded-lg border bg-card',
                        !alert.is_read && 'border-l-4 border-l-primary bg-accent/50'
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1">
                          {getSeverityIcon(alert.severity)}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              {alert.stock_name && (
                                <span className="font-semibold">
                                  {alert.stock_name}
                                  {alert.stock_symbol && (
                                    <span className="text-muted-foreground font-normal">
                                      ({alert.stock_symbol})
                                    </span>
                                  )}
                                </span>
                              )}
                              {getUrgencyBadge(alert.urgency)}
                              <Badge variant="outline" className="text-xs">
                                {getSeverityLabel(alert.severity)}
                              </Badge>
                            </div>
                            <p className="text-sm mb-2">{alert.message}</p>
                            {alert.action && (
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <span>建议操作：</span>
                                <Badge variant="secondary" className="text-xs">
                                  {getActionLabel(alert.action)}
                                </Badge>
                                {alert.confidence && (
                                  <span>置信度：{alert.confidence}%</span>
                                )}
                              </div>
                            )}
                            <p className="text-xs text-muted-foreground mt-2">
                              {formatDate(alert.created_at)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {!alert.is_read && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => markAsRead(alert.id)}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => deleteAlert(alert.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 已读提醒 */}
            {readAlerts.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2">
                  已读 ({readAlerts.length})
                </h3>
                <div className="space-y-2">
                  {readAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="p-4 rounded-lg border bg-muted/30"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1">
                          {getSeverityIcon(alert.severity)}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              {alert.stock_name && (
                                <span className="font-medium text-sm">
                                  {alert.stock_name}
                                </span>
                              )}
                              {alert.action && (
                                <Badge variant="secondary" className="text-xs">
                                  {getActionLabel(alert.action)}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground mb-1">
                              {alert.message}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(alert.created_at)}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => deleteAlert(alert.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 空状态 */}
            {!loading && alerts.length === 0 && (
              <div className="text-center py-12">
                <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">暂无提醒</p>
                <p className="text-sm text-muted-foreground mt-1">
                  云端监控会在检测到重要信息时发送提醒
                </p>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
