import { Button } from '@/components/ui/button';
import { Chrome, Github } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SocialLoginButtonProps {
  provider: 'google' | 'github';
  onClick: () => void;
  isLoading?: boolean;
  className?: string;
}

export function SocialLoginButton({ provider, onClick, isLoading, className }: SocialLoginButtonProps) {
  const config = {
    google: {
      icon: Chrome,
      label: 'Google',
      variant: 'outline' as const,
    },
    github: {
      icon: Github,
      label: 'GitHub',
      variant: 'outline' as const,
    },
  };

  const { icon: Icon, label, variant } = config[provider];

  return (
    <Button
      variant={variant}
      type="button"
      onClick={onClick}
      disabled={isLoading}
      className={cn("w-full gap-2", className)}
    >
      <Icon className="h-4 w-4" />
      <span>{label} 登录</span>
    </Button>
  );
}
