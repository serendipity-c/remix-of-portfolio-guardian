import { SourceType, SourceWeightConfig, PushThresholds } from '@/types/stock';
import { DEFAULT_SOURCE_WEIGHTS, SOURCE_TYPE_LABELS, DEFAULT_PUSH_THRESHOLDS } from '@/config/alertWeights';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WeightConfigPanelProps {
  sourceWeights: Record<SourceType, SourceWeightConfig>;
  pushThresholds: PushThresholds;
  onWeightsChange: (weights: Record<SourceType, SourceWeightConfig>) => void;
  onThresholdsChange: (thresholds: PushThresholds) => void;
}

export function WeightConfigPanel({ 
  sourceWeights, 
  pushThresholds,
  onWeightsChange,
  onThresholdsChange
}: WeightConfigPanelProps) {
  const updateSourceWeight = (type: SourceType, baseWeight: number) => {
    onWeightsChange({
      ...sourceWeights,
      [type]: { ...sourceWeights[type], baseWeight }
    });
  };

  const resetToDefaults = () => {
    onWeightsChange(DEFAULT_SOURCE_WEIGHTS);
    onThresholdsChange(DEFAULT_PUSH_THRESHOLDS);
  };

  // 按权重分组
  const officialSources: SourceType[] = ['company_announcement', 'regulatory_notice', 'market_data'];
  const institutionalSources: SourceType[] = ['top_broker', 'normal_broker', 'us_market'];
  const mediaSources: SourceType[] = ['major_news', 'minor_news'];
  const socialSources: SourceType[] = ['top_influencer', 'normal_influencer', 'rumor'];
  const technicalSources: SourceType[] = ['technical_signal'];

  return (
    <div className="space-y-6">
      {/* 推送阈值设置 */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="text-base font-medium">推送阈值</Label>
        </div>
        
        <div className="grid gap-4">
          <ThresholdSlider
            label="紧急推送"
            value={pushThresholds.critical}
            onChange={(v) => onThresholdsChange({ ...pushThresholds, critical: v })}
            color="text-loss"
            description="得分 ≥ 此值时立即推送紧急提醒"
          />
          <ThresholdSlider
            label="警告推送"
            value={pushThresholds.warning}
            onChange={(v) => onThresholdsChange({ ...pushThresholds, warning: v })}
            color="text-warning"
            description="得分 ≥ 此值时推送警告提醒"
          />
          <ThresholdSlider
            label="信息推送"
            value={pushThresholds.info}
            onChange={(v) => onThresholdsChange({ ...pushThresholds, info: v })}
            color="text-info"
            description="得分 ≥ 此值时推送信息提醒"
          />
          <ThresholdSlider
            label="静默阈值"
            value={pushThresholds.silent}
            onChange={(v) => onThresholdsChange({ ...pushThresholds, silent: v })}
            color="text-muted-foreground"
            description="得分 < 此值时不推送，仅记录"
          />
        </div>
      </div>

      <Separator />

      {/* 信息源权重设置 */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="text-base font-medium">信息源权重</Label>
          <Button variant="ghost" size="sm" onClick={resetToDefaults} className="gap-1">
            <RotateCcw className="w-3 h-3" />
            恢复默认
          </Button>
        </div>

        <div className="space-y-6">
          <WeightGroup
            title="官方数据"
            description="权威性最高的信息来源"
            sources={officialSources}
            sourceWeights={sourceWeights}
            onUpdate={updateSourceWeight}
          />
          
          <WeightGroup
            title="机构研报"
            description="券商和机构的分析观点"
            sources={institutionalSources}
            sourceWeights={sourceWeights}
            onUpdate={updateSourceWeight}
          />
          
          <WeightGroup
            title="新闻媒体"
            description="财经媒体报道"
            sources={mediaSources}
            sourceWeights={sourceWeights}
            onUpdate={updateSourceWeight}
          />
          
          <WeightGroup
            title="社交观点"
            description="大V和市场传闻"
            sources={socialSources}
            sourceWeights={sourceWeights}
            onUpdate={updateSourceWeight}
          />
          
          <WeightGroup
            title="技术信号"
            description="基于技术分析的信号"
            sources={technicalSources}
            sourceWeights={sourceWeights}
            onUpdate={updateSourceWeight}
          />
        </div>
      </div>
    </div>
  );
}

interface ThresholdSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  color: string;
  description: string;
}

function ThresholdSlider({ label, value, onChange, color, description }: ThresholdSliderProps) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className={cn("text-sm font-medium", color)}>{label}</span>
        <span className="text-sm text-muted-foreground">{(value * 100).toFixed(0)}%</span>
      </div>
      <Slider
        value={[value * 100]}
        onValueChange={([v]) => onChange(v / 100)}
        min={5}
        max={100}
        step={5}
      />
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

interface WeightGroupProps {
  title: string;
  description: string;
  sources: SourceType[];
  sourceWeights: Record<SourceType, SourceWeightConfig>;
  onUpdate: (type: SourceType, weight: number) => void;
}

function WeightGroup({ title, description, sources, sourceWeights, onUpdate }: WeightGroupProps) {
  return (
    <div className="space-y-3">
      <div>
        <div className="text-sm font-medium">{title}</div>
        <div className="text-xs text-muted-foreground">{description}</div>
      </div>
      <div className="space-y-3 pl-2">
        {sources.map(source => {
          const config = sourceWeights[source];
          return (
            <div key={source} className="space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">
                  {SOURCE_TYPE_LABELS[source]}
                </span>
                <span className="text-sm font-mono w-12 text-right">
                  {(config.baseWeight * 100).toFixed(0)}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Slider
                  value={[config.baseWeight * 100]}
                  onValueChange={([v]) => onUpdate(source, v / 100)}
                  min={5}
                  max={100}
                  step={5}
                  className="flex-1"
                />
                <WeightBar value={config.baseWeight} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeightBar({ value }: { value: number }) {
  const getColor = (v: number) => {
    if (v >= 0.8) return 'bg-gain';
    if (v >= 0.6) return 'bg-primary';
    if (v >= 0.4) return 'bg-warning';
    return 'bg-muted';
  };

  return (
    <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
      <div 
        className={cn("h-full rounded-full transition-all", getColor(value))}
        style={{ width: `${value * 100}%` }}
      />
    </div>
  );
}
