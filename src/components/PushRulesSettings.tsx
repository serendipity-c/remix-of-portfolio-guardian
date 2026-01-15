import { PushRuleConfig } from '@/types/stock';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { 
  TrendingUp, 
  BarChart3, 
  Newspaper, 
  TrendingDown, 
  Activity, 
  Building2, 
  Globe 
} from 'lucide-react';

interface PushRulesSettingsProps {
  rules: PushRuleConfig;
  onChange: (rules: PushRuleConfig) => void;
}

export function PushRulesSettings({ rules, onChange }: PushRulesSettingsProps) {
  const updateRule = <K extends keyof PushRuleConfig>(
    key: K, 
    value: Partial<PushRuleConfig[K]>
  ) => {
    onChange({
      ...rules,
      [key]: { ...rules[key], ...value }
    });
  };

  return (
    <div className="space-y-6">
      {/* 价格变化规则 */}
      <RuleSection
        icon={<TrendingUp className="w-4 h-4" />}
        title="价格变化"
        description="当股票价格在短时间内剧烈波动时推送"
        enabled={rules.priceChange.enabled}
        onEnabledChange={(enabled) => updateRule('priceChange', { enabled })}
        weight={rules.priceChange.weight}
        onWeightChange={(weight) => updateRule('priceChange', { weight })}
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <Label>默认阈值</Label>
              <span className="text-muted-foreground">{rules.priceChange.defaultThreshold}%</span>
            </div>
            <Slider
              value={[rules.priceChange.defaultThreshold]}
              onValueChange={([v]) => updateRule('priceChange', { defaultThreshold: v })}
              min={1}
              max={15}
              step={0.5}
              disabled={!rules.priceChange.enabled}
            />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <Label>时间窗口</Label>
              <span className="text-muted-foreground">{rules.priceChange.timeWindow}分钟</span>
            </div>
            <Slider
              value={[rules.priceChange.timeWindow]}
              onValueChange={([v]) => updateRule('priceChange', { timeWindow: v })}
              min={5}
              max={120}
              step={5}
              disabled={!rules.priceChange.enabled}
            />
          </div>
        </div>
      </RuleSection>

      <Separator />

      {/* 成交量变化规则 */}
      <RuleSection
        icon={<BarChart3 className="w-4 h-4" />}
        title="成交量变化"
        description="当成交量异常放大时推送"
        enabled={rules.volumeChange.enabled}
        onEnabledChange={(enabled) => updateRule('volumeChange', { enabled })}
        weight={rules.volumeChange.weight}
        onWeightChange={(weight) => updateRule('volumeChange', { weight })}
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <Label>历史均量倍数</Label>
              <span className="text-muted-foreground">{rules.volumeChange.historicalMultiple}倍</span>
            </div>
            <Slider
              value={[rules.volumeChange.historicalMultiple]}
              onValueChange={([v]) => updateRule('volumeChange', { historicalMultiple: v })}
              min={1}
              max={5}
              step={0.5}
              disabled={!rules.volumeChange.enabled}
            />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <Label>百分比阈值</Label>
              <span className="text-muted-foreground">{rules.volumeChange.percentageThreshold}%</span>
            </div>
            <Slider
              value={[rules.volumeChange.percentageThreshold]}
              onValueChange={([v]) => updateRule('volumeChange', { percentageThreshold: v })}
              min={20}
              max={200}
              step={10}
              disabled={!rules.volumeChange.enabled}
            />
          </div>
        </div>
      </RuleSection>

      <Separator />

      {/* 公司新闻规则 */}
      <RuleSection
        icon={<Newspaper className="w-4 h-4" />}
        title="公司新闻公告"
        description="财报、高管变动、并购等重大事件"
        enabled={rules.companyNews.enabled}
        onEnabledChange={(enabled) => updateRule('companyNews', { enabled })}
        weight={rules.companyNews.weight}
        onWeightChange={(weight) => updateRule('companyNews', { weight })}
      >
        <div className="grid grid-cols-2 gap-3">
          <ToggleItem
            label="财报发布"
            checked={rules.companyNews.earningsReport}
            onChange={(checked) => updateRule('companyNews', { earningsReport: checked })}
            disabled={!rules.companyNews.enabled}
          />
          <ToggleItem
            label="高管变动"
            checked={rules.companyNews.managementChange}
            onChange={(checked) => updateRule('companyNews', { managementChange: checked })}
            disabled={!rules.companyNews.enabled}
          />
          <ToggleItem
            label="并购收购"
            checked={rules.companyNews.mergerAcquisition}
            onChange={(checked) => updateRule('companyNews', { mergerAcquisition: checked })}
            disabled={!rules.companyNews.enabled}
          />
          <ToggleItem
            label="政策变化"
            checked={rules.companyNews.policyChange}
            onChange={(checked) => updateRule('companyNews', { policyChange: checked })}
            disabled={!rules.companyNews.enabled}
          />
        </div>
      </RuleSection>

      <Separator />

      {/* 市场情绪规则 */}
      <RuleSection
        icon={<TrendingDown className="w-4 h-4" />}
        title="市场情绪"
        description="大盘波动、板块联动信号"
        enabled={rules.marketSentiment.enabled}
        onEnabledChange={(enabled) => updateRule('marketSentiment', { enabled })}
        weight={rules.marketSentiment.weight}
        onWeightChange={(weight) => updateRule('marketSentiment', { weight })}
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <Label>大盘波动阈值</Label>
              <span className="text-muted-foreground">{rules.marketSentiment.indexThreshold}%</span>
            </div>
            <Slider
              value={[rules.marketSentiment.indexThreshold]}
              onValueChange={([v]) => updateRule('marketSentiment', { indexThreshold: v })}
              min={1}
              max={5}
              step={0.5}
              disabled={!rules.marketSentiment.enabled}
            />
          </div>
          <ToggleItem
            label="板块追踪"
            checked={rules.marketSentiment.sectorTracking}
            onChange={(checked) => updateRule('marketSentiment', { sectorTracking: checked })}
            disabled={!rules.marketSentiment.enabled}
          />
        </div>
      </RuleSection>

      <Separator />

      {/* 技术指标规则 */}
      <RuleSection
        icon={<Activity className="w-4 h-4" />}
        title="技术指标"
        description="MACD、RSI、支撑阻力位等技术信号"
        enabled={rules.technicalIndicators.enabled}
        onEnabledChange={(enabled) => updateRule('technicalIndicators', { enabled })}
        weight={rules.technicalIndicators.weight}
        onWeightChange={(weight) => updateRule('technicalIndicators', { weight })}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <ToggleItem
              label="支撑/阻力位"
              checked={rules.technicalIndicators.supportResistance}
              onChange={(checked) => updateRule('technicalIndicators', { supportResistance: checked })}
              disabled={!rules.technicalIndicators.enabled}
            />
            <ToggleItem
              label="MACD交叉"
              checked={rules.technicalIndicators.macdCross}
              onChange={(checked) => updateRule('technicalIndicators', { macdCross: checked })}
              disabled={!rules.technicalIndicators.enabled}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <Label>RSI超买线</Label>
                <span className="text-muted-foreground">{rules.technicalIndicators.rsiLevels.overbought}</span>
              </div>
              <Slider
                value={[rules.technicalIndicators.rsiLevels.overbought]}
                onValueChange={([v]) => updateRule('technicalIndicators', { 
                  rsiLevels: { ...rules.technicalIndicators.rsiLevels, overbought: v }
                })}
                min={60}
                max={90}
                step={5}
                disabled={!rules.technicalIndicators.enabled}
              />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <Label>RSI超卖线</Label>
                <span className="text-muted-foreground">{rules.technicalIndicators.rsiLevels.oversold}</span>
              </div>
              <Slider
                value={[rules.technicalIndicators.rsiLevels.oversold]}
                onValueChange={([v]) => updateRule('technicalIndicators', { 
                  rsiLevels: { ...rules.technicalIndicators.rsiLevels, oversold: v }
                })}
                min={10}
                max={40}
                step={5}
                disabled={!rules.technicalIndicators.enabled}
              />
            </div>
          </div>
        </div>
      </RuleSection>

      <Separator />

      {/* 机构动态规则 */}
      <RuleSection
        icon={<Building2 className="w-4 h-4" />}
        title="机构动态"
        description="大宗交易、股东增减持等"
        enabled={rules.institutionalActivity.enabled}
        onEnabledChange={(enabled) => updateRule('institutionalActivity', { enabled })}
        weight={rules.institutionalActivity.weight}
        onWeightChange={(weight) => updateRule('institutionalActivity', { weight })}
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <Label>大宗交易阈值</Label>
              <span className="text-muted-foreground">{rules.institutionalActivity.largeTradeThreshold}万元</span>
            </div>
            <Slider
              value={[rules.institutionalActivity.largeTradeThreshold]}
              onValueChange={([v]) => updateRule('institutionalActivity', { largeTradeThreshold: v })}
              min={100}
              max={2000}
              step={100}
              disabled={!rules.institutionalActivity.enabled}
            />
          </div>
          <ToggleItem
            label="股东变动"
            checked={rules.institutionalActivity.shareholderChange}
            onChange={(checked) => updateRule('institutionalActivity', { shareholderChange: checked })}
            disabled={!rules.institutionalActivity.enabled}
          />
        </div>
      </RuleSection>

      <Separator />

      {/* 外部因素规则 */}
      <RuleSection
        icon={<Globe className="w-4 h-4" />}
        title="外部因素"
        description="地缘政治、宏观经济事件"
        enabled={rules.externalFactors.enabled}
        onEnabledChange={(enabled) => updateRule('externalFactors', { enabled })}
        weight={rules.externalFactors.weight}
        onWeightChange={(weight) => updateRule('externalFactors', { weight })}
      >
        <div className="grid grid-cols-2 gap-3">
          <ToggleItem
            label="地缘政治"
            checked={rules.externalFactors.geopolitical}
            onChange={(checked) => updateRule('externalFactors', { geopolitical: checked })}
            disabled={!rules.externalFactors.enabled}
          />
          <ToggleItem
            label="宏观经济"
            checked={rules.externalFactors.macroEconomic}
            onChange={(checked) => updateRule('externalFactors', { macroEconomic: checked })}
            disabled={!rules.externalFactors.enabled}
          />
        </div>
      </RuleSection>
    </div>
  );
}

interface RuleSectionProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  weight: number;
  onWeightChange: (weight: number) => void;
  children: React.ReactNode;
}

function RuleSection({ 
  icon, 
  title, 
  description, 
  enabled, 
  onEnabledChange, 
  weight,
  onWeightChange,
  children 
}: RuleSectionProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            {icon}
          </div>
          <div>
            <div className="font-medium text-foreground">{title}</div>
            <div className="text-sm text-muted-foreground">{description}</div>
          </div>
        </div>
        <Switch checked={enabled} onCheckedChange={onEnabledChange} />
      </div>
      
      {enabled && (
        <>
          <div className="space-y-2 pl-11">
            <div className="flex justify-between text-sm">
              <Label>规则权重</Label>
              <span className="text-muted-foreground">{(weight * 100).toFixed(0)}%</span>
            </div>
            <Slider
              value={[weight * 100]}
              onValueChange={([v]) => onWeightChange(v / 100)}
              min={5}
              max={50}
              step={5}
            />
          </div>
          <div className="pl-11">
            {children}
          </div>
        </>
      )}
    </div>
  );
}

interface ToggleItemProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

function ToggleItem({ label, checked, onChange, disabled }: ToggleItemProps) {
  return (
    <div className="flex items-center justify-between">
      <Label className="text-sm text-muted-foreground">{label}</Label>
      <Switch 
        checked={checked} 
        onCheckedChange={onChange} 
        disabled={disabled}
        className="scale-75"
      />
    </div>
  );
}
