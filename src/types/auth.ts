// 认证相关类型定义

export interface AuthFormData {
  email: string;
  password: string;
}

export interface SignUpFormData extends AuthFormData {
  confirmPassword: string;
  username?: string;
  riskPreference?: 'low' | 'medium' | 'high';
}

export interface ResetPasswordFormData {
  email: string;
}

export interface NewPasswordFormData {
  password: string;
  confirmPassword: string;
}

export type AuthView =
  | 'welcome'
  | 'login'
  | 'signup'
  | 'forgot-password';

export type AuthErrorType = 'network' | 'auth' | 'validation' | 'unknown';

export interface AuthError {
  type: AuthErrorType;
  message: string;
  code?: string;
}

export interface PasswordStrength {
  score: number; // 0-4
  label: string; // '非常弱' | '弱' | '中' | '强' | '非常强'
  color: string;
}

export interface AuthResult<T = unknown> {
  data?: T;
  error?: AuthError;
  success: boolean;
}
