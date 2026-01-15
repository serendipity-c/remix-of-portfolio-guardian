import { UserPreferences } from '@/types/stock';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { SECTOR_LIST, RISK_PRESETS } from '@/config/alertWeights';
import { Shield, Gauge, Zap, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

interface UserPreferencesPanelProps {
  preferences: UserPreferences;
  onChange: (preferences: UserPreferences) => void;
}

export function UserPreferencesPanel({ preferences, onChange }: UserPreferencesPanelProps) {
  const [newStock, setNewStock] = useState('');

  const updatePreference = <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    onChange({ ...preferences, [key]: value });
  };

  const toggleSector = (sector: string, listKey: 'preferredSectors' | 'excludedSectors') => {
    const currentList = preferences[listKey];
    const oppositeKey = listKey === 'preferredSectors' ? 'excludedSectors' : 'preferredSectors';
    
    if (currentList.includes(sector)) {
      updatePreference(listKey, currentList.filter(s => s !== sector));
    } else {
      // 从对立列表中移除
      const oppositeList = preferences[oppositeKey].filter(s => s !== sector);
      onChange({
        ...preferences,
        [listKey]: [...currentList, sector],
        [oppositeKey]: oppositeList
      });
    }
  };

  const addPreferredStock = () => {
    if (newStock.trim() && !preferences.preferredStocks.includes(newStock.trim().toUpperCase())) {
      updatePreference('preferredStocks', [...preferences.preferredStocks, newStock.trim().toUpperCase()]);
      setNewStock('');
    }
  };

  const removePreferredStock = (stock: string) => {
    updatePreference('preferredStocks', preferences.preferredStocks.filter(s => s !== stock));
  };

  return (
    <div className="space-y-6">
      {/* 风险偏好 */}
      <div className="space-y-4">
        <Label className="text-base font-medium">风险偏好</Label>
        <RadioGroup
          value={preferences.riskTolerance}
          onValueChange={(value) => updatePreference('riskTolerance', value as UserPreferences['riskTolerance'])}
          className="grid grid-cols-3 gap-3"
        >
          <Label
            htmlFor="conservative"
            className={`flex flex-col items-center gap-2 p-4 rounded-lg border cursor-pointer transition-all ${
              preferences.riskTolerance === 'conservative'
                ? 'border-primary bg-primary/10'
                : 'border-border hover:border-primary/50'
            }`}
          >
            <RadioGroupItem value="conservative" id="conservative" className="sr-only" />
            <Shield className="w-6 h-6 text-info" />
            <span className="font-medium">保守型</span>
            <span className="text-xs text-center text-muted-foreground">
              {RISK_PRESETS.conservative.description}
            </span>
          </Label>
          
          <Label
            htmlFor="balanced"
            className={`flex flex-col items-center gap-2 p-4 rounded-lg border cursor-pointer transition-all ${
              preferences.riskTolerance === 'balanced'
                ? 'border-primary bg-primary/10'
                : 'border-border hover:border-primary/50'
            }`}
          >
            <RadioGroupItem value="balanced" id="balanced" className="sr-only" />
            <Gauge className="w-6 h-6 text-warning" />
            <span className="font-medium">平衡型</span>
            <span className="text-xs text-center text-muted-foreground">
              {RISK_PRESETS.balanced.description}
            </span>
          </Label>
          
          <Label
            htmlFor="aggressive"
            className={`flex flex-col items-center gap-2 p-4 rounded-lg border cursor-pointer transition-all ${
              preferences.riskTolerance === 'aggressive'
                ? 'border-primary bg-primary/10'
                : 'border-border hover:border-primary/50'
            }`}
          >
            <RadioGroupItem value="aggressive" id="aggressive" className="sr-only" />
            <Zap className="w-6 h-6 text-loss" />
            <span className="font-medium">激进型</span>
            <span className="text-xs text-center text-muted-foreground">
              {RISK_PRESETS.aggressive.description}
            </span>
          </Label>
        </RadioGroup>
      </div>

      {/* 推送强度 */}
      <div className="space-y-4">
        <Label className="text-base font-medium">推送强度</Label>
        <RadioGroup
          value={preferences.pushIntensity}
          onValueChange={(value) => updatePreference('pushIntensity', value as UserPreferences['pushIntensity'])}
          className="flex gap-3"
        >
          <Label
            htmlFor="push-low"
            className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border cursor-pointer transition-all ${
              preferences.pushIntensity === 'low'
                ? 'border-primary bg-primary/10'
                : 'border-border hover:border-primary/50'
            }`}
          >
            <RadioGroupItem value="low" id="push-low" className="sr-only" />
            <span>低频</span>
          </Label>
          
          <Label
            htmlFor="push-medium"
            className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border cursor-pointer transition-all ${
              preferences.pushIntensity === 'medium'
                ? 'border-primary bg-primary/10'
                : 'border-border hover:border-primary/50'
            }`}
          >
            <RadioGroupItem value="medium" id="push-medium" className="sr-only" />
            <span>适中</span>
          </Label>
          
          <Label
            htmlFor="push-high"
            className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border cursor-pointer transition-all ${
              preferences.pushIntensity === 'high'
                ? 'border-primary bg-primary/10'
                : 'border-border hover:border-primary/50'
            }`}
          >
            <RadioGroupItem value="high" id="push-high" className="sr-only" />
            <span>高频</span>
          </Label>
        </RadioGroup>
      </div>

      {/* 关注股票 */}
      <div className="space-y-4">
        <Label className="text-base font-medium">关注股票</Label>
        <div className="flex gap-2">
          <Input
            placeholder="输入股票代码，如 600519"
            value={newStock}
            onChange={(e) => setNewStock(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addPreferredStock()}
            className="flex-1"
          />
          <Button onClick={addPreferredStock} size="icon" variant="outline">
            <Plus className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {preferences.preferredStocks.map(stock => (
            <Badge key={stock} variant="secondary" className="gap-1">
              {stock}
              <X 
                className="w-3 h-3 cursor-pointer hover:text-destructive" 
                onClick={() => removePreferredStock(stock)}
              />
            </Badge>
          ))}
          {preferences.preferredStocks.length === 0 && (
            <span className="text-sm text-muted-foreground">暂无关注股票</span>
          )}
        </div>
      </div>

      {/* 偏好板块 */}
      <div className="space-y-4">
        <Label className="text-base font-medium">偏好板块 <span className="text-xs text-muted-foreground font-normal">(点击选择)</span></Label>
        <div className="flex flex-wrap gap-2">
          {SECTOR_LIST.map(sector => {
            const isPreferred = preferences.preferredSectors.includes(sector);
            const isExcluded = preferences.excludedSectors.includes(sector);
            
            return (
              <Badge
                key={sector}
                variant={isPreferred ? 'default' : isExcluded ? 'destructive' : 'outline'}
                className="cursor-pointer transition-all"
                onClick={() => toggleSector(sector, 'preferredSectors')}
              >
                {sector}
              </Badge>
            );
          })}
        </div>
      </div>

      {/* 排除板块 */}
      <div className="space-y-4">
        <Label className="text-base font-medium">排除板块 <span className="text-xs text-muted-foreground font-normal">(点击选择)</span></Label>
        <div className="flex flex-wrap gap-2">
          {SECTOR_LIST.map(sector => {
            const isPreferred = preferences.preferredSectors.includes(sector);
            const isExcluded = preferences.excludedSectors.includes(sector);
            
            return (
              <Badge
                key={sector}
                variant={isExcluded ? 'destructive' : isPreferred ? 'secondary' : 'outline'}
                className={`cursor-pointer transition-all ${isPreferred ? 'opacity-50' : ''}`}
                onClick={() => !isPreferred && toggleSector(sector, 'excludedSectors')}
              >
                {sector}
              </Badge>
            );
          })}
        </div>
      </div>

      {/* 免打扰时段 */}
      <div className="space-y-4">
        <Label className="text-base font-medium">免打扰时段</Label>
        <div className="flex items-center gap-3">
          <Input
            type="time"
            value={preferences.quietHours?.start || '22:00'}
            onChange={(e) => updatePreference('quietHours', {
              start: e.target.value,
              end: preferences.quietHours?.end || '08:00'
            })}
            className="w-32"
          />
          <span className="text-muted-foreground">至</span>
          <Input
            type="time"
            value={preferences.quietHours?.end || '08:00'}
            onChange={(e) => updatePreference('quietHours', {
              start: preferences.quietHours?.start || '22:00',
              end: e.target.value
            })}
            className="w-32"
          />
        </div>
      </div>
    </div>
  );
}
