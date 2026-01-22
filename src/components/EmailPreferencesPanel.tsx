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
import {
  Mail,
  Bell,
  Clock,
  TrendingUp,
  AlertTriangle,
  Newspaper,
  Check,
} from 'lucide-react';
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
          // 关闭 Dialog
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

  const updateNestedPreference = <T extends keyof EmailPreferences['alertNotifications']>(
    section: 'alertNotifications' | 'dailyBrief' | 'breakingNews',
    key: T,
    value: any
  ) => {
    setPreferences(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }));
  };

  // 条件渲染：当 Dialog 关闭时完全卸载
  if (!open) {
    return null;
  }

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={() => !isSaving && onOpenChange(false)}>
        <DialogContent className="max-w-2xl max-h-[85vh]">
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
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-primary" />
            邮件通知设置
          </DialogTitle>
          <DialogDescription>
            配置接收投资相关邮件通知的方式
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
                {/* 预警邮件 - 使用单选按钮替代 Select */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <AlertTriangle className="w-4 h-4" />
                      预警邮件
                    </CardTitle>
                    <CardDescription className="text-xs">自选股触发重要预警时发送邮件</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>启用预警邮件</Label>
                      </div>
                      <Switch
                        checked={preferences.alertNotifications.enabled}
                        onCheckedChange={(checked) =>
                          updateNestedPreference('alertNotifications', 'enabled', checked)
                        }
                      />
                    </div>

                    {preferences.alertNotifications.enabled && (
                      <>
                        <div className="space-y-3">
                          <Label>最低预警级别</Label>
                          <div className="flex flex-wrap gap-2">
                            {[
                              { value: 'info', label: '🔵 所有', desc: 'info' },
                              { value: 'warning', label: '🟡 预警及以上', desc: 'warning' },
                              { value: 'critical', label: '🔴 仅紧急', desc: 'critical' },
                            ].map((option) => (
                              <button
                                key={option.value}
                                type="button"
                                onClick={() =>
                                  updateNestedPreference('alertNotifications', 'minSeverity', option.value)
                                }
                                className={`px-4 py-2 rounded-lg border-2 transition-colors ${
                                  preferences.alertNotifications.minSeverity === option.value
                                    ? 'border-primary bg-primary/10'
                                    : 'border-muted hover:border-muted-foreground/50'
                                }`}
                              >
                                {option.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label>监控股票（留空表示全部）</Label>
                          <Input
                            placeholder="如: 600519,000858"
                            value={preferences.alertNotifications.stocks.join(',')}
                            onChange={(e) =>
                              updateNestedPreference(
                                'alertNotifications',
                                'stocks',
                                e.target.value.split(',').filter(Boolean).map(s => s.trim())
                              )
                            }
                          />
                          <p className="text-xs text-muted-foreground">
                            用逗号分隔多个股票代码
                          </p>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* 每日简报 */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <TrendingUp className="w-4 h-4" />
                      每日简报
                    </CardTitle>
                    <CardDescription className="text-xs">每日收盘后发送市场总结到邮箱</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>启用每日简报</Label>
                      </div>
                      <Switch
                        checked={preferences.dailyBrief.enabled}
                        onCheckedChange={(checked) =>
                          updateNestedPreference('dailyBrief', 'enabled', checked)
                        }
                      />
                    </div>

                    {preferences.dailyBrief.enabled && (
                      <>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>发送时间</Label>
                            <Input
                              type="time"
                              value={preferences.dailyBrief.time}
                              onChange={(e) =>
                                updateNestedPreference('dailyBrief', 'time', e.target.value)
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>时区</Label>
                            <div className="flex gap-2">
                              {[
                                { value: 'Asia/Shanghai', label: '北京' },
                                { value: 'America/New_York', label: '纽约' },
                                { value: 'Europe/London', label: '伦敦' },
                              ].map((tz) => (
                                <button
                                  key={tz.value}
                                  type="button"
                                  onClick={() =>
                                    updateNestedPreference('dailyBrief', 'timezone', tz.value)
                                  }
                                  className={`flex-1 px-3 py-2 text-sm rounded-md border transition-colors ${
                                    preferences.dailyBrief.timezone === tz.value
                                      ? 'border-primary bg-primary/10'
                                      : 'border-muted hover:border-muted-foreground/50'
                                  }`}
                                >
                                  {tz.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <Label>包含内容</Label>
                          <div className="space-y-2">
                            {[
                              { key: 'watchlist', label: '自选股动态' },
                              { key: 'alerts', label: '今日预警' },
                              { key: 'marketSummary', label: '市场总结' },
                              { key: 'technicalSignals', label: '技术信号' },
                            ].map((item) => (
                              <div
                                key={item.key}
                                className="flex items-center justify-between p-2 rounded border"
                              >
                                <Label className="cursor-pointer">{item.label}</Label>
                                <Switch
                                  checked={preferences.dailyBrief.includeContent[item.key]}
                                  onCheckedChange={(checked) =>
                                    setPreferences((prev) => ({
                                      ...prev,
                                      dailyBrief: {
                                        ...prev.dailyBrief,
                                        includeContent: {
                                          ...prev.dailyBrief.includeContent,
                                          [item.key]: checked,
                                        },
                                      },
                                    }))
                                  }
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* 突发新闻 */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Newspaper className="w-4 h-4" />
                      突发新闻
                    </CardTitle>
                    <CardDescription className="text-xs">重大事件发生时立即发送邮件</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>启用突发新闻</Label>
                      </div>
                      <Switch
                        checked={preferences.breakingNews.enabled}
                        onCheckedChange={(checked) =>
                          updateNestedPreference('breakingNews', 'enabled', checked)
                        }
                      />
                    </div>

                    {preferences.breakingNews.enabled && (
                      <>
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <Label>勿扰模式</Label>
                            <p className="text-xs text-muted-foreground">
                              在指定时间段内不发送突发新闻
                            </p>
                          </div>
                          <Switch
                            checked={preferences.breakingNews.quietHours.enabled}
                            onCheckedChange={(checked) =>
                              setPreferences((prev) => ({
                                ...prev,
                                breakingNews: {
                                  ...prev.breakingNews,
                                  quietHours: { ...prev.breakingNews.quietHours, enabled: checked },
                                },
                              }))
                            }
                          />
                        </div>

                        {preferences.breakingNews.quietHours.enabled && (
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>开始时间</Label>
                              <Input
                                type="time"
                                value={preferences.breakingNews.quietHours.start}
                                onChange={(e) =>
                                  setPreferences((prev) => ({
                                    ...prev,
                                    breakingNews: {
                                      ...prev.breakingNews,
                                      quietHours: {
                                        ...prev.breakingNews.quietHours,
                                        start: e.target.value,
                                      },
                                    },
                                  }))
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>结束时间</Label>
                              <Input
                                type="time"
                                value={preferences.breakingNews.quietHours.end}
                                onChange={(e) =>
                                  setPreferences((prev) => ({
                                    ...prev,
                                    breakingNews: {
                                      ...prev.breakingNews,
                                      quietHours: {
                                        ...prev.breakingNews.quietHours,
                                        end: e.target.value,
                                      },
                                    },
                                  }))
                                }
                              />
                            </div>
                          </div>
                        )}

                        <div className="space-y-2">
                          <Label>关注新闻类别</Label>
                          <div className="flex flex-wrap gap-2">
                            {[
                              { value: 'macro_policy', label: '宏观政策' },
                              { value: 'industry_trend', label: '行业趋势' },
                              { value: 'company_fundamental', label: '公司基本面' },
                              { value: 'capital_flow', label: '资金动向' },
                              { value: 'technical_signal', label: '技术信号' },
                              { value: 'market_sentiment', label: '市场情绪' },
                            ].map((category) => {
                              const isSelected = preferences.breakingNews.categories.includes(
                                category.value as any
                              );
                              return (
                                <Badge
                                  key={category.value}
                                  variant={isSelected ? 'default' : 'outline'}
                                  className="cursor-pointer px-3 py-1"
                                  onClick={() => {
                                    setPreferences((prev) => ({
                                      ...prev,
                                      breakingNews: {
                                        ...prev.breakingNews,
                                        categories: isSelected
                                          ? prev.breakingNews.categories.filter((c) => c !== category.value)
                                          : [...prev.breakingNews.categories, category.value],
                                      },
                                    }));
                                  }}
                                >
                                  {isSelected && <Check className="w-3 h-3 mr-1" />}
                                  {category.label}
                                </Badge>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* 频率限制 */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Clock className="w-4 h-4" />
                      发送频率限制
                    </CardTitle>
                    <CardDescription className="text-xs">防止邮件过多打扰</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>每日最大邮件数</Label>
                        <Input
                          type="number"
                          min="1"
                          max="50"
                          value={preferences.frequencyLimit.maxPerDay}
                          onChange={(e) =>
                            setPreferences((prev) => ({
                              ...prev,
                              frequencyLimit: {
                                ...prev.frequencyLimit,
                                maxPerDay: parseInt(e.target.value) || 20,
                              },
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>每小时最大邮件数</Label>
                        <Input
                          type="number"
                          min="1"
                          max="20"
                          value={preferences.frequencyLimit.maxPerHour}
                          onChange={(e) =>
                            setPreferences((prev) => ({
                              ...prev,
                              frequencyLimit: {
                                ...prev.frequencyLimit,
                                maxPerHour: parseInt(e.target.value) || 5,
                              },
                            }))
                          }
                        />
                      </div>
                    </div>
                  </CardContent>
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
              <>
                <Check className="w-4 h-4 mr-2" />
                保存设置
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
