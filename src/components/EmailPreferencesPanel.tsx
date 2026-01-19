import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Mail,
  Bell,
  Clock,
  TrendingUp,
  AlertTriangle,
  Newspaper,
  Check,
  Loader2,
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
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // 加载用户偏好设置
  useEffect(() => {
    if (open && isAuthenticated && user) {
      loadPreferences();
    }
  }, [open, isAuthenticated, user]);

  const loadPreferences = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const prefs = await getUserEmailPreferences(user.id);
      if (prefs) {
        setPreferences(prefs);
      }
    } catch (error) {
      console.error('加载邮件偏好失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setIsSaving(true);
    try {
      const success = await updateUserEmailPreferences(user.id, preferences);
      if (success) {
        toast.success('保存成功', { description: '邮件偏好设置已更新' });
      } else {
        toast.error('保存失败', { description: '请稍后重试' });
      }
    } catch (error) {
      toast.error('保存失败', { description: '发生未知错误' });
    } finally {
      setIsSaving(false);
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <ScrollArea className="h-[calc(100vh-120px)]">
      <div className="space-y-6 p-6">
        {/* 总开关和邮箱设置 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              邮件通知设置
            </CardTitle>
            <CardDescription>配置接收投资相关邮件通知的方式</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>启用邮件通知</Label>
                <p className="text-sm text-muted-foreground">开启后将发送相关邮件到您的邮箱</p>
              </div>
              <Switch
                checked={preferences.enabled}
                onCheckedChange={(checked) => updatePreference('enabled', checked)}
              />
            </div>

            {preferences.enabled && (
              <div className="space-y-2">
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
            {/* 预警邮件设置 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  预警邮件
                </CardTitle>
                <CardDescription>自选股触发重要预警时发送邮件</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>启用预警邮件</Label>
                    <p className="text-sm text-muted-foreground">
                      自选股价格异动、成交量激增等预警
                    </p>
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
                    <div className="space-y-2">
                      <Label>最低预警级别</Label>
                      <Select
                        value={preferences.alertNotifications.minSeverity}
                        onValueChange={(value: 'critical' | 'warning' | 'info') =>
                          updateNestedPreference('alertNotifications', 'minSeverity', value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="critical">🔴 仅紧急</SelectItem>
                          <SelectItem value="warning">🟡 预警及以上</SelectItem>
                          <SelectItem value="info">🔵 所有级别</SelectItem>
                        </SelectContent>
                      </Select>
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

            {/* 每日简报设置 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  每日简报
                </CardTitle>
                <CardDescription>每日收盘后发送市场总结到邮箱</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>启用每日简报</Label>
                    <p className="text-sm text-muted-foreground">
                      自选股动态、今日预警、市场总结
                    </p>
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
                        <Select
                          value={preferences.dailyBrief.timezone}
                          onValueChange={(value) =>
                            updateNestedPreference('dailyBrief', 'timezone', value)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Asia/Shanghai">北京时间 (UTC+8)</SelectItem>
                            <SelectItem value="America/New_York">美东时间 (UTC-5)</SelectItem>
                            <SelectItem value="Europe/London">伦敦时间 (UTC+0)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <Label>包含内容</Label>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">自选股动态</Label>
                          <Switch
                            checked={preferences.dailyBrief.includeContent.watchlist}
                            onCheckedChange={(checked) =>
                              setPreferences(prev => ({
                                ...prev,
                                dailyBrief: {
                                  ...prev.dailyBrief,
                                  includeContent: {
                                    ...prev.dailyBrief.includeContent,
                                    watchlist: checked,
                                  },
                                },
                              }))
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">今日预警</Label>
                          <Switch
                            checked={preferences.dailyBrief.includeContent.alerts}
                            onCheckedChange={(checked) =>
                              setPreferences(prev => ({
                                ...prev,
                                dailyBrief: {
                                  ...prev.dailyBrief,
                                  includeContent: {
                                    ...prev.dailyBrief.includeContent,
                                    alerts: checked,
                                  },
                                },
                              }))
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">市场总结</Label>
                          <Switch
                            checked={preferences.dailyBrief.includeContent.marketSummary}
                            onCheckedChange={(checked) =>
                              setPreferences(prev => ({
                                ...prev,
                                dailyBrief: {
                                  ...prev.dailyBrief,
                                  includeContent: {
                                    ...prev.dailyBrief.includeContent,
                                    marketSummary: checked,
                                  },
                                },
                              }))
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label className="text-sm">技术信号</Label>
                          <Switch
                            checked={preferences.dailyBrief.includeContent.technicalSignals}
                            onCheckedChange={(checked) =>
                              setPreferences(prev => ({
                                ...prev,
                                dailyBrief: {
                                  ...prev.dailyBrief,
                                  includeContent: {
                                    ...prev.dailyBrief.includeContent,
                                    technicalSignals: checked,
                                  },
                                },
                              }))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* 突发新闻设置 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Newspaper className="w-5 h-5" />
                  突发新闻
                </CardTitle>
                <CardDescription>重大事件发生时立即发送邮件</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>启用突发新闻</Label>
                    <p className="text-sm text-muted-foreground">
                      重磅政策、重大事件等紧急新闻
                    </p>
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
                        <p className="text-sm text-muted-foreground">
                          在指定时间段内不发送突发新闻
                        </p>
                      </div>
                      <Switch
                        checked={preferences.breakingNews.quietHours.enabled}
                        onCheckedChange={(checked) =>
                          setPreferences(prev => ({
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
                              setPreferences(prev => ({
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
                              setPreferences(prev => ({
                                ...prev,
                                breakingNews: {
                                  ...prev.breakingNews,
                                  quietHours: { ...prev.breakingNews.quietHours, end: e.target.value },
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
                        {([
                          'macro_policy',
                          'industry_trend',
                          'company_fundamental',
                          'capital_flow',
                          'technical_signal',
                          'market_sentiment',
                        ] as const).map(category => {
                          const labels = {
                            macro_policy: '宏观政策',
                            industry_trend: '行业趋势',
                            company_fundamental: '公司基本面',
                            capital_flow: '资金动向',
                            technical_signal: '技术信号',
                            market_sentiment: '市场情绪',
                          };
                          const isSelected = preferences.breakingNews.categories.includes(category);
                          return (
                            <Badge
                              key={category}
                              variant={isSelected ? 'default' : 'outline'}
                              className="cursor-pointer"
                              onClick={() => {
                                setPreferences(prev => ({
                                  ...prev,
                                  breakingNews: {
                                    ...prev.breakingNews,
                                    categories: isSelected
                                      ? prev.breakingNews.categories.filter(c => c !== category)
                                      : [...prev.breakingNews.categories, category],
                                  },
                                }));
                              }}
                            >
                              {isSelected && <Check className="w-3 h-3 mr-1" />}
                              {labels[category]}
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
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  发送频率限制
                </CardTitle>
                <CardDescription>防止邮件过多打扰</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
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

            {/* 保存按钮 */}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                取消
              </Button>
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                保存设置
              </Button>
            </div>
          </>
        )}
      </div>
    </ScrollArea>
  );
}
