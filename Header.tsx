import { useState } from 'react';
import { Activity, Bell, Settings, TrendingUp, Brain, User, LogOut, LogIn, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import { AuthDialog } from './AuthDialog';
import { AdminPanel } from './admin';
import { toast } from 'sonner';

interface HeaderProps {
  unreadAlerts: number;
  isMonitoring: boolean;
  onToggleMonitoring: () => void;
  onOpenSettings: () => void;
  onOpenAlerts: () => void;
  isAIScanning?: boolean;
  actionableCount?: number;
}

export function Header({
  unreadAlerts,
  isMonitoring,
  onToggleMonitoring,
  onOpenSettings,
  onOpenAlerts,
  isAIScanning = false,
  actionableCount = 0,
}: HeaderProps) {
  const { user, isAuthenticated, signOut, isLoading } = useAuth();
  const { isAdmin } = useAdmin();
  const [showAuthDialog, setShowAuthDialog] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error) {
      toast.error('登出失败');
    } else {
      toast.success('已登出');
    }
  };

  return (
    <>
      <header className="glass-card border-b border-border/50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center glow-effect">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-foreground">智盯盘</h1>
                <p className="text-xs text-muted-foreground">基金经理AI助手</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* AI Scanning Status */}
            {isMonitoring && (
              <div className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all",
                isAIScanning 
                  ? "bg-primary/20 text-primary animate-pulse" 
                  : "bg-secondary/50 text-muted-foreground"
              )}>
                <Brain className={cn("w-3.5 h-3.5", isAIScanning && "animate-spin")} />
                <span>{isAIScanning ? 'AI分析中...' : 'AI监控中'}</span>
                {actionableCount > 0 && !isAIScanning && (
                  <Badge className="ml-1 h-4 px-1.5 bg-warning text-warning-foreground text-[10px]">
                    {actionableCount}
                  </Badge>
                )}
              </div>
            )}

            {/* Monitoring Status */}
            <Button
              variant={isMonitoring ? "default" : "outline"}
              size="sm"
              onClick={onToggleMonitoring}
              className={`gap-2 ${isMonitoring ? 'glow-effect' : ''}`}
            >
              <Activity className={`w-4 h-4 ${isMonitoring ? 'animate-pulse-subtle' : ''}`} />
              {isMonitoring ? '监控中' : '已暂停'}
            </Button>

            {/* Alerts */}
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={onOpenAlerts}
            >
              <Bell className="w-5 h-5" />
              {unreadAlerts > 0 && (
                <Badge 
                  className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-loss text-xs"
                >
                  {unreadAlerts}
                </Badge>
              )}
            </Button>

            {/* Settings */}
            <Button
              variant="ghost"
              size="icon"
              onClick={onOpenSettings}
            >
              <Settings className="w-5 h-5" />
            </Button>

            {/* User Auth */}
            {isLoading ? (
              <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
            ) : isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                      <User className="w-4 h-4 text-primary" />
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-3 py-2">
                    <p className="text-sm font-medium truncate">{user?.email}</p>
                    <p className="text-xs text-muted-foreground">已登录</p>
                  </div>
                  <DropdownMenuSeparator />
                  {isAdmin && (
                    <DropdownMenuItem onClick={() => setShowAdminPanel(true)} className="cursor-pointer">
                      <Shield className="w-4 h-4 mr-2" />
                      管理员面板
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={handleSignOut} className="text-destructive cursor-pointer">
                    <LogOut className="w-4 h-4 mr-2" />
                    退出登录
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAuthDialog(true)}
                className="gap-2"
              >
                <LogIn className="w-4 h-4" />
                登录
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Auth Dialog */}
      <AuthDialog
        open={showAuthDialog}
        onClose={() => setShowAuthDialog(false)}
        onSuccess={() => setShowAuthDialog(false)}
      />

      {/* Admin Panel */}
      <AdminPanel
        open={showAdminPanel}
        onOpenChange={setShowAdminPanel}
      />
    </>
  );
}
