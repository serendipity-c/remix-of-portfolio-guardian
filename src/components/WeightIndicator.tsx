import { cn } from '@/lib/utils';
import { AlertScoring } from '@/types/stock';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface WeightIndicatorProps {
  scoring: AlertScoring;
  size?: 'sm' | 'md' | 'lg';
  showDetails?: boolean;
}

export function WeightIndicator({ scoring, size = 'sm', showDetails = false }: WeightIndicatorProps) {
  const { finalScore, factors } = scoring;
  
  // 根据得分确定颜色
  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'text-loss bg-loss/20';
    if (score >= 0.5) return 'text-warning bg-warning/20';
    return 'text-info bg-info/20';
  };
  
  const sizeClasses = {
    sm: 'text-xs px-1.5 py-0.5',
    md: 'text-sm px-2 py-1',
    lg: 'text-base px-3 py-1.5'
  };
  
  const scoreDisplay = (finalScore * 100).toFixed(0);
  
  if (!showDetails) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className={cn(
              'font-mono rounded',
              sizeClasses[size],
              getScoreColor(finalScore)
            )}>
              {scoreDisplay}
            </span>
          </TooltipTrigger>
          <TooltipContent className="bg-card border-border">
            <div className="space-y-1 text-xs">
              <div className="font-medium">权重评分详情</div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-muted-foreground">
                <span>来源权重:</span>
                <span>{(scoring.sourceWeight * 100).toFixed(0)}%</span>
                <span>时效衰减:</span>
                <span>{(scoring.timeDecay * 100).toFixed(0)}%</span>
                <span>一致性加成:</span>
                <span>+{(scoring.consistencyBonus * 100).toFixed(0)}%</span>
                <span>相关度:</span>
                <span>{(scoring.relevanceScore * 100).toFixed(0)}%</span>
              </div>
              {factors.length > 0 && (
                <div className="pt-1 border-t border-border">
                  <span className="text-muted-foreground">触发因素: </span>
                  <span className="text-foreground">{factors.join(', ')}</span>
                </div>
              )}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className={cn(
          'font-mono rounded font-bold',
          sizeClasses[size],
          getScoreColor(finalScore)
        )}>
          {scoreDisplay}
        </span>
        <span className="text-xs text-muted-foreground">综合评分</span>
      </div>
      
      <div className="grid grid-cols-2 gap-2 text-xs">
        <ScoreBar label="来源权重" value={scoring.sourceWeight} />
        <ScoreBar label="时效性" value={scoring.timeDecay} />
        <ScoreBar label="相关度" value={scoring.relevanceScore} />
        <ScoreBar label="偏好匹配" value={scoring.userPreferenceScore} />
      </div>
      
      {factors.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {factors.map((factor, i) => (
            <span 
              key={i}
              className="text-xs px-1.5 py-0.5 rounded bg-primary/20 text-primary"
            >
              {factor}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-0.5">
      <div className="flex justify-between text-muted-foreground">
        <span>{label}</span>
        <span>{(value * 100).toFixed(0)}%</span>
      </div>
      <div className="h-1 bg-muted rounded-full overflow-hidden">
        <div 
          className="h-full bg-primary rounded-full transition-all"
          style={{ width: `${value * 100}%` }}
        />
      </div>
    </div>
  );
}
