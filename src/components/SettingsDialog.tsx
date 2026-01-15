import { MonitoringSettings } from '@/types/stock';
import { Settings, Clock, Bell, TrendingUp, BarChart3, User, Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PushRulesSettings } from './PushRulesSettings';
import { UserPreferencesPanel } from './UserPreferencesPanel';
import { WeightConfigPanel } from './WeightConfigPanel';
import { DEFAULT_PUSH_RULES, DEFAULT_USER_PREFERENCES, DEFAULT_SOURCE_WEIGHTS, DEFAULT_PUSH_THRESHOLDS } from '@/config/alertWeights';

interface SettingsDialogProps {
  settings: MonitoringSettings;
  open: boolean;
  onClose: () => void;
  onUpdate: (settings: MonitoringSettings) => void;
}

export function SettingsDialog({ settings, open, onClose, onUpdate }: SettingsDialogProps) {
  const handleIntervalChange = (value: number[]) => {
    onUpdate({ ...settings, interval: value[0] });
  };

  const formatInterval = (seconds: number) => {
    if (seconds < 60) return `${seconds}秒`;
    return `${Math.floor(seconds / 60)}分钟`;
  };

  const pushRules = settings.pushRules ?? DEFAULT_PUSH_RULES;
  const userPreferences = settings.userPreferences ?? DEFAULT_USER_PREFERENCES;
  const sourceWeights = settings.sourceWeights ?? DEFAULT_SOURCE_WEIGHTS;
  const pushThresholds = settings.pushThresholds ?? DEFAULT_PUSH_THRESHOLDS;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <Settings className="w-5 h-5 text-primary" />
            监控设置
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="basic" className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="grid grid-cols-4">
            <TabsTrigger value="basic" className="gap-1 text-xs">
              <Settings className="w-3 h-3" />
              基础
            </TabsTrigger>
            <TabsTrigger value="rules" className="gap-1 text-xs">
              <Bell className="w-3 h-3" />
              推送规则
            </TabsTrigger>
            <TabsTrigger value="preferences" className="gap-1 text-xs">
              <User className="w-3 h-3" />
              偏好
            </TabsTrigger>
            <TabsTrigger value="weights" className="gap-1 text-xs">
              <Scale className="w-3 h-3" />
              权重
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto mt-4 pr-2 scrollbar-thin">
            <TabsContent value="basic" className="mt-0 space-y-6">
              {/* Monitoring Interval */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <Label className="text-foreground">扫描间隔</Label>
                </div>
                <div className="px-2">
                  <Slider
                    value={[settings.interval]}
                    onValueChange={handleIntervalChange}
                    min={30}
                    max={600}
                    step={30}
                    className="w-full"
                  />
                  <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                    <span>30秒</span>
                    <span className="text-primary font-medium">
                      当前: {formatInterval(settings.interval)}
                    </span>
                    <span>10分钟</span>
                  </div>
                </div>
              </div>

              {/* Alert Toggles */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-muted-foreground" />
                  <Label className="text-foreground">提醒设置</Label>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-primary" />
                      <span className="text-sm">价格变动提醒</span>
                    </div>
                    <Switch
                      checked={settings.enablePriceAlerts}
                      onCheckedChange={(checked) => 
                        onUpdate({ ...settings, enablePriceAlerts: checked })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-primary" />
                      <span className="text-sm">成交量异动提醒</span>
                    </div>
                    <Switch
                      checked={settings.enableVolumeAlerts}
                      onCheckedChange={(checked) => 
                        onUpdate({ ...settings, enableVolumeAlerts: checked })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-primary" />
                      <span className="text-sm">资讯推送</span>
                    </div>
                    <Switch
                      checked={settings.enableNews}
                      onCheckedChange={(checked) => 
                        onUpdate({ ...settings, enableNews: checked })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Thresholds */}
              <div className="space-y-4">
                <Label className="text-foreground">触发阈值</Label>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">价格变动阈值</span>
                      <span className="text-primary font-mono">{settings.priceChangeThreshold}%</span>
                    </div>
                    <Slider
                      value={[settings.priceChangeThreshold]}
                      onValueChange={(value) => 
                        onUpdate({ ...settings, priceChangeThreshold: value[0] })
                      }
                      min={1}
                      max={10}
                      step={0.5}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">成交量变动阈值</span>
                      <span className="text-primary font-mono">{settings.volumeChangeThreshold}%</span>
                    </div>
                    <Slider
                      value={[settings.volumeChangeThreshold]}
                      onValueChange={(value) => 
                        onUpdate({ ...settings, volumeChangeThreshold: value[0] })
                      }
                      min={50}
                      max={300}
                      step={10}
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="rules" className="mt-0">
              <PushRulesSettings
                rules={pushRules}
                onChange={(rules) => onUpdate({ ...settings, pushRules: rules })}
              />
            </TabsContent>

            <TabsContent value="preferences" className="mt-0">
              <UserPreferencesPanel
                preferences={userPreferences}
                onChange={(prefs) => onUpdate({ ...settings, userPreferences: prefs })}
              />
            </TabsContent>

            <TabsContent value="weights" className="mt-0">
              <WeightConfigPanel
                sourceWeights={sourceWeights}
                pushThresholds={pushThresholds}
                onWeightsChange={(weights) => onUpdate({ ...settings, sourceWeights: weights })}
                onThresholdsChange={(thresholds) => onUpdate({ ...settings, pushThresholds: thresholds })}
              />
            </TabsContent>
          </div>
        </Tabs>

        <div className="flex justify-end pt-4 border-t border-border">
          <Button onClick={onClose}>
            保存设置
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
