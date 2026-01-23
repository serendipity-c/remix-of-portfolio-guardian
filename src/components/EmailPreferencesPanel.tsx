import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import {
  EmailPreferences,
  DEFAULT_EMAIL_PREFERENCES,
  getUserEmailPreferences,
  updateUserEmailPreferences,
} from '@/services/emailService';
import { toast } from 'sonner';

interface EmailPreferencesPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EmailPreferencesPanel({ open, onOpenChange }: EmailPreferencesPanelProps) {
  const { user, isAuthenticated } = useAuth();
  const [preferences, setPreferences] = useState<EmailPreferences>(DEFAULT_EMAIL_PREFERENCES);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const isMounted = useRef(true);

  // 加载用户偏好设置
  useEffect(() => {
    isMounted.current = true;

    if (open && isAuthenticated && user) {
      loadPreferences();
    }

    return () => {
      isMounted.current = false;
    };
  }, [open, isAuthenticated, user]);

  const loadPreferences = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const prefs = await getUserEmailPreferences(user.id);
      if (isMounted.current && prefs) {
        setPreferences(prefs);
      }
    } catch (error) {
      console.error('加载邮件偏好失败:', error);
    } finally {
      if (isMounted.current) {
        setIsLoading(false);
      }
    }
  };

  const handleSave = async () => {
    if (!user) {
      console.error('❌ 用户未登录');
      toast.error('保存失败', { description: '用户未登录' });
      return;
    }

    console.log('💾 点击保存按钮');
    console.log('💾 当前用户:', user.id, user.email);
    console.log('💾 要保存的设置:', preferences);

    setIsSaving(true);
    try {
      const success = await updateUserEmailPreferences(user.id, preferences);
      console.log('💾 保存结果:', success);

      if (isMounted.current) {
        if (success) {
          toast.success('保存成功', { description: '邮件偏好设置已更新' });
          console.log('✅ 显示成功提示，准备关闭 Dialog');
          onOpenChange(false);
        } else {
          console.error('❌ 保存失败');
          toast.error('保存失败', { description: '请检查控制台查看详细错误' });
        }
      }
    } catch (error) {
      console.error('❌ 保存过程异常:', error);
      if (isMounted.current) {
        toast.error('保存失败', { description: '发生未知错误' });
      }
    } finally {
      if (isMounted.current) {
        setIsSaving(false);
      }
    }
  };

  const updatePreference = <K extends keyof EmailPreferences>(
    key: K,
    value: EmailPreferences[K]
  ) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
  };

  // 切换每日邮件（三封一起开关）
  const toggleDailyEmails = (enabled: boolean) => {
    setPreferences(prev => ({
      ...prev,
      morningBrief: { ...prev.morningBrief, enabled },
      middayReview: { ...prev.middayReview, enabled },
      eodSummary: { ...prev.eodSummary, enabled },
    }));
  };

  // 检查是否所有每日邮件都启用
  const areAllDailyEmailsEnabled =
    preferences.morningBrief.enabled &&
    preferences.middayReview.enabled &&
    preferences.eodSummary.enabled;

  // 条件渲染：当 Dialog 关闭时完全卸载
  if (!open) {
    return null;
  }

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={() => !isSaving && onOpenChange(false)}>
        <DialogContent className="max-w-md max-h-[85vh]">
          <div className="flex items-center justify-center p-12">
            <div className="text-center">
              <div className="text-4xl mb-4">⏳</div>
              <p className="text-muted-foreground">加载中...</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isSaving && !isOpen && onOpenChange(false)}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>📧</span>
            邮件通知设置
          </DialogTitle>
          <DialogDescription>
            开启后将自动发送每日投资简报到您的邮箱
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1">
          <div className="space-y-4 p-6">
            {/* 主开关 */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">启用邮件通知</Label>
                    <p className="text-sm text-muted-foreground">开启后将发送相关邮件到您的邮箱</p>
                  </div>
                  <Switch
                    checked={preferences.enabled}
                    onCheckedChange={(checked) => updatePreference('enabled', checked)}
                  />
                </div>

                {preferences.enabled && (
                  <div className="mt-4 space-y-2">
                    <Label htmlFor="email">接收邮箱</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="your-email@example.com"
                      value={preferences.email}
                      onChange={(e) => updatePreference('email', e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      留空则使用注册邮箱
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {preferences.enabled && (
              <>
                {/* 每日邮件 - 三封一起 */}
                <Card className="border-2 border-primary/20">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <span>📅</span>
                          每日投资简报
                        </CardTitle>
                        <CardDescription className="text-xs mt-1">
                          基于自选股自动生成 · 北京时间
                        </CardDescription>
                      </div>
                      <Switch
                        checked={areAllDailyEmailsEnabled}
                        onCheckedChange={toggleDailyEmails}
                      />
                    </div>
                  </CardHeader>
                  {areAllDailyEmailsEnabled && (
                    <CardContent className="space-y-3">
                      <div className="text-sm space-y-2">
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-blue-50 dark:bg-blue-950/20">
                          <span>🌅</span>
                          <div className="flex-1">
                            <div className="font-medium text-sm">早上简报</div>
                            <div className="text-xs text-muted-foreground">9:00 · 新闻 + AI预测</div>
                          </div>
                          <Badge variant="outline" className="text-xs">已启用</Badge>
                        </div>
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-50 dark:bg-amber-950/20">
                          <span>☀️</span>
                          <div className="flex-1">
                            <div className="font-medium text-sm">午间回顾</div>
                            <div className="text-xs text-muted-foreground">12:00 · 上午行情</div>
                          </div>
                          <Badge variant="outline" className="text-xs">已启用</Badge>
                        </div>
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-purple-50 dark:bg-purple-950/20">
                          <span>🌆</span>
                          <div className="flex-1">
                            <div className="font-medium text-sm">收盘总结</div>
                            <div className="text-xs text-muted-foreground">16:30 · 全天复盘</div>
                          </div>
                          <Badge variant="outline" className="text-xs">已启用</Badge>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground text-center pt-2">
                        工作日自动发送，节假日暂停
                      </p>
                    </CardContent>
                  )}
                </Card>

                {/* 预警邮件 */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-base flex items-center gap-2">
                          <span>⚠️</span>
                          预警邮件
                        </CardTitle>
                        <CardDescription className="text-xs mt-1">
                          自选股触发重要预警时发送
                        </CardDescription>
                      </div>
                      <Switch
                        checked={preferences.alertNotifications.enabled}
                        onCheckedChange={(checked) =>
                          setPreferences(prev => ({
                            ...prev,
                            alertNotifications: { ...prev.alertNotifications, enabled: checked }
                          }))
                        }
                      />
                    </div>
                  </CardHeader>
                </Card>

                {/* 突发新闻 */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-base flex items-center gap-2">
                          <span>📰</span>
                          突发新闻
                        </CardTitle>
                        <CardDescription className="text-xs mt-1">
                          重大事件发生时立即发送
                        </CardDescription>
                      </div>
                      <Switch
                        checked={preferences.breakingNews.enabled}
                        onCheckedChange={(checked) =>
                          setPreferences(prev => ({
                            ...prev,
                            breakingNews: { ...prev.breakingNews, enabled: checked }
                          }))
                        }
                      />
                    </div>
                  </CardHeader>
                </Card>
              </>
            )}
          </div>
        </ScrollArea>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            取消
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <span>⏳ 保存中...</span>
            ) : (
              <span>✓ 保存设置</span>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
