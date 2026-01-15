import { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, Mail, Eye, EyeOff, AlertCircle, ArrowLeft, Sparkles, TrendingUp, Shield } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { AuthView, SignUpFormData } from '@/types/auth';
import { validateEmail, validatePassword, validatePasswordMatch, calculatePasswordStrength } from '@/utils/validation';
import { PasswordStrengthIndicator } from './auth/PasswordStrengthIndicator';
import { SocialLoginButton } from './auth/SocialLoginButton';

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AuthDialog({ open, onClose, onSuccess }: AuthDialogProps) {
  const { signIn, signUp, resetPassword, oAuthLogin } = useAuth();
  const [currentView, setCurrentView] = useState<AuthView>('welcome');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');

  const [resetEmail, setResetEmail] = useState('');

  // 重置表单
  const resetForm = () => {
    setError(null);
    setLoginEmail('');
    setLoginPassword('');
    setSignupEmail('');
    setSignupPassword('');
    setSignupConfirmPassword('');
    setResetEmail('');
    setCurrentView('welcome');
  };

  // 切换视图时重置错误
  useEffect(() => {
    setError(null);
  }, [currentView]);

  // 关闭对话框时重置
  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const emailValidation = validateEmail(loginEmail);
    if (!emailValidation.valid) {
      setError(emailValidation.error);
      return;
    }

    const passwordValidation = validatePassword(loginPassword);
    if (!passwordValidation.valid) {
      setError(passwordValidation.error);
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await signIn(loginEmail, loginPassword);
      if (error) {
        setError(error.message === 'Invalid login credentials'
          ? '邮箱或密码错误'
          : error.message);
      } else {
        toast.success('登录成功');
        onSuccess();
        onClose();
      }
    } catch (err) {
      setError('登录失败，请重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const emailValidation = validateEmail(signupEmail);
    if (!emailValidation.valid) {
      setError(emailValidation.error);
      return;
    }

    const passwordValidation = validatePassword(signupPassword);
    if (!passwordValidation.valid) {
      setError(passwordValidation.error);
      return;
    }

    const matchValidation = validatePasswordMatch(signupPassword, signupConfirmPassword);
    if (!matchValidation.valid) {
      setError(matchValidation.error);
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await signUp(signupEmail, signupPassword);
      if (error) {
        setError(error.message);
      } else {
        toast.success('注册成功，已自动登录');
        onSuccess();
        onClose();
      }
    } catch (err) {
      setError('注册失败，请重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const emailValidation = validateEmail(resetEmail);
    if (!emailValidation.valid) {
      setError(emailValidation.error);
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await resetPassword(resetEmail);
      if (error) {
        setError('发送重置邮件失败');
      } else {
        toast.success('重置邮件已发送', {
          description: '请检查您的邮箱',
        });
        onClose();
      }
    } catch (err) {
      setError('发送失败，请重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'github') => {
    try {
      const { error } = await oAuthLogin(provider);
      if (error) {
        toast.error('社交登录失败', {
          description: error.message,
        });
      }
    } catch (err) {
      toast.error('登录失败，请重试');
    }
  };

  const handleBack = () => {
    setCurrentView('login');
    setError(null);
  };

  // 渲染欢迎页面
  const renderWelcomeView = () => (
    <div className="space-y-6 py-4">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center glow-effect">
            <TrendingUp className="w-8 h-8 text-primary" />
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">欢迎来到智盯盘</h2>
          <p className="text-sm text-muted-foreground">基金经理AI助手，让投资更简单</p>
        </div>
      </div>

      <div className="space-y-3">
        <Button
          type="button"
          className="w-full glow-effect"
          onClick={() => setCurrentView('signup')}
        >
          立即注册
        </Button>
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">已有账号？</span>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => setCurrentView('login')}
        >
          登录
        </Button>
      </div>

      <div className="pt-4">
        <p className="text-xs text-center text-muted-foreground mb-4">核心功能</p>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <p className="text-xs text-muted-foreground">AI决策</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <p className="text-xs text-muted-foreground">实时监控</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <p className="text-xs text-muted-foreground">智能预警</p>
          </div>
        </div>
      </div>
    </div>
  );

  // 渲染登录表单
  const renderLoginForm = () => (
    <div className="space-y-4 py-4">
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold text-foreground">登录</h2>
        <p className="text-sm text-muted-foreground mt-1">欢迎回来</p>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-email">邮箱</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="login-email"
              type="email"
              placeholder="your@email.com"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              className="pl-10"
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">密码</Label>
            <button
              type="button"
              onClick={() => setCurrentView('forgot-password')}
              className="text-xs text-primary hover:underline"
            >
              忘记密码？
            </button>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="输入密码"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              className="pl-10 pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        <Button type="submit" className="w-full glow-effect" disabled={isLoading}>
          {isLoading ? '登录中...' : '登录'}
        </Button>
      </form>

      <div className="space-y-3">
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">或使用以下方式登录</span>
          </div>
        </div>
        <SocialLoginButton
          provider="google"
          onClick={() => handleSocialLogin('google')}
          isLoading={isLoading}
        />
        <SocialLoginButton
          provider="github"
          onClick={() => handleSocialLogin('github')}
          isLoading={isLoading}
        />
      </div>

      <p className="text-center text-xs text-muted-foreground">
        还没有账号？
        <button
          type="button"
          onClick={() => setCurrentView('signup')}
          className="text-primary hover:underline ml-1"
        >
          立即注册
        </button>
      </p>
    </div>
  );

  // 渲染注册表单
  const renderSignupForm = () => {
    const passwordStrength = calculatePasswordStrength(signupPassword);
    const isFormValid =
      validateEmail(signupEmail).valid &&
      validatePassword(signupPassword).valid &&
      validatePasswordMatch(signupPassword, signupConfirmPassword).valid;

    return (
      <div className="space-y-4 py-4">
        <div className="text-center mb-4">
          <h2 className="text-xl font-bold text-foreground">注册</h2>
          <p className="text-sm text-muted-foreground mt-1">创建您的账号</p>
        </div>

        <form onSubmit={handleSignup} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="signup-email">邮箱</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="signup-email"
                type="email"
                placeholder="your@email.com"
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                className="pl-10"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="signup-password">密码</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="至少6位密码"
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                className="pl-10 pr-10"
                required
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {signupPassword && (
              <PasswordStrengthIndicator strength={passwordStrength} />
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="signup-confirm">确认密码</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="signup-confirm"
                type={showPassword ? 'text' : 'password'}
                placeholder="再次输入密码"
                value={signupConfirmPassword}
                onChange={(e) => setSignupConfirmPassword(e.target.value)}
                className="pl-10"
                required
                minLength={6}
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}

          <Button
            type="submit"
            className="w-full glow-effect"
            disabled={isLoading || !isFormValid}
          >
            {isLoading ? '注册中...' : '注册'}
          </Button>
        </form>

        <p className="text-center text-xs text-muted-foreground">
          已有账号？
          <button
            type="button"
            onClick={() => setCurrentView('login')}
            className="text-primary hover:underline ml-1"
          >
            登录
          </button>
        </p>
      </div>
    );
  };

  // 渲染忘记密码表单
  const renderForgotPasswordForm = () => (
    <div className="space-y-4 py-4">
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold text-foreground">重置密码</h2>
        <p className="text-sm text-muted-foreground mt-1">输入您的邮箱，我们将发送重置链接</p>
      </div>

      <form onSubmit={handleResetPassword} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-email">邮箱</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="reset-email"
              type="email"
              placeholder="your@email.com"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              className="pl-10"
              required
            />
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        <Button type="submit" className="w-full glow-effect" disabled={isLoading}>
          {isLoading ? '发送中...' : '发送重置链接'}
        </Button>
      </form>

      <div className="flex items-center justify-center">
        <button
          type="button"
          onClick={handleBack}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          返回登录
        </button>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        {currentView === 'welcome' && renderWelcomeView()}
        {currentView === 'login' && renderLoginForm()}
        {currentView === 'signup' && renderSignupForm()}
        {currentView === 'forgot-password' && renderForgotPasswordForm()}
      </DialogContent>
    </Dialog>
  );
}
