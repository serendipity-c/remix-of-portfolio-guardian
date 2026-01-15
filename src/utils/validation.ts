// 表单验证工具

import { PasswordStrength } from '@/types/auth';

/**
 * 验证邮箱格式
 */
export function validateEmail(email: string): { valid: boolean; error?: string } {
  if (!email) {
    return { valid: false, error: '请输入邮箱' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: '邮箱格式不正确' };
  }

  return { valid: true };
}

/**
 * 计算密码强度
 */
export function calculatePasswordStrength(password: string): PasswordStrength {
  let score = 0;

  // 长度检查
  if (password.length >= 6) score++;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;

  // 复杂度检查
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  // 标准化到 0-4
  score = Math.min(Math.floor(score / 1.5), 4);

  const strengthMap: Record<number, { label: string; color: string }> = {
    0: { label: '非常弱', color: 'hsl(0 72% 51%)' },     // 红色
    1: { label: '弱', color: 'hsl(38 92% 50%)' },       // 黄色
    2: { label: '中', color: 'hsl(199 89% 48%)' },     // 蓝色
    3: { label: '强', color: 'hsl(142 76% 45%)' },      // 绿色
    4: { label: '非常强', color: 'hsl(175 80% 45%)' },  // 青色
  };

  return {
    score,
    label: strengthMap[score].label,
    color: strengthMap[score].color,
  };
}

/**
 * 验证密码强度
 */
export function validatePassword(password: string): { valid: boolean; error?: string } {
  if (!password) {
    return { valid: false, error: '请输入密码' };
  }

  if (password.length < 6) {
    return { valid: false, error: '密码至少需要6个字符' };
  }

  return { valid: true };
}

/**
 * 验证密码匹配
 */
export function validatePasswordMatch(password: string, confirmPassword: string): { valid: boolean; error?: string } {
  if (!confirmPassword) {
    return { valid: false, error: '请再次输入密码' };
  }

  if (password !== confirmPassword) {
    return { valid: false, error: '两次输入的密码不一致' };
  }

  return { valid: true };
}

/**
 * 验证用户名
 */
export function validateUsername(username: string): { valid: boolean; error?: string } {
  if (!username) {
    return { valid: false, error: '请输入用户名' };
  }

  if (username.length < 2) {
    return { valid: false, error: '用户名至少需要2个字符' };
  }

  if (username.length > 20) {
    return { valid: false, error: '用户名不能超过20个字符' };
  }

  const usernameRegex = /^[a-zA-Z0-9_\u4e00-\u9fa5]+$/;
  if (!usernameRegex.test(username)) {
    return { valid: false, error: '用户名只能包含字母、数字、下划线和中文' };
  }

  return { valid: true };
}
