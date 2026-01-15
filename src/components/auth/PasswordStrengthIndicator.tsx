import { PasswordStrength } from '@/types/auth';
import { cn } from '@/lib/utils';

interface PasswordStrengthIndicatorProps {
  strength: PasswordStrength;
  className?: string;
}

export function PasswordStrengthIndicator({ strength, className }: PasswordStrengthIndicatorProps) {
  const segments = [
    { index: 0, active: strength.score >= 1 },
    { index: 1, active: strength.score >= 2 },
    { index: 2, active: strength.score >= 3 },
    { index: 3, active: strength.score >= 4 },
  ];

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center gap-1">
        {segments.map((segment) => (
          <div
            key={segment.index}
            className={cn(
              "flex-1 h-1.5 rounded-full transition-all duration-300",
              segment.active
                ? "bg-current"
                : "bg-muted"
            )}
            style={segment.active ? { color: strength.color } : undefined}
          />
        ))}
      </div>
      <div className="flex items-center justify-between mt-1">
        <p
          className={cn(
            "text-xs font-medium transition-colors duration-300"
          )}
          style={{ color: strength.color }}
        >
          {strength.label}
        </p>
        <p className="text-xs text-muted-foreground">
          {strength.score < 2 && '建议使用更复杂的密码'}
          {strength.score >= 2 && strength.score < 4 && '密码强度中等'}
          {strength.score >= 4 && '密码强度很好'}
        </p>
      </div>
    </div>
  );
}
