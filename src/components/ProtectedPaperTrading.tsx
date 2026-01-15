import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lock, LogOut, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { AuthDialog } from './AuthDialog';
import { PaperTradingDashboard } from './PaperTradingDashboard';

export function ProtectedPaperTrading() {
  const { user, isLoading, isAuthenticated, signOut } = useAuth();
  const [showAuthDialog, setShowAuthDialog] = useState(false);

  const handleSignOut = async () => {
    await signOut();
  };

  // 加载中状态
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // 未登录状态
  if (!isAuthenticated) {
    return (
      <>
        <Card className="max-w-md mx-auto mt-12">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <Lock className="h-8 w-8 text-primary" />
            </div>
            <CardTitle>需要登录</CardTitle>
            <CardDescription>
              模拟盘评估系统包含敏感策略数据，请登录后访问
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button onClick={() => setShowAuthDialog(true)} size="lg">
              登录 / 注册
            </Button>
          </CardContent>
        </Card>

        <AuthDialog 
          open={showAuthDialog} 
          onClose={() => setShowAuthDialog(false)}
          onSuccess={() => {}}
        />
      </>
    );
  }

  // 已登录状态
  return (
    <div className="space-y-4">
      {/* 用户信息栏 */}
      <div className="flex items-center justify-between bg-card/50 rounded-lg px-4 py-2 border border-border/50">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <User className="h-4 w-4" />
          <span>{user?.email}</span>
        </div>
        <Button variant="ghost" size="sm" onClick={handleSignOut}>
          <LogOut className="h-4 w-4 mr-1" />
          退出登录
        </Button>
      </div>

      {/* 模拟盘仪表盘 */}
      <PaperTradingDashboard />
    </div>
  );
}
