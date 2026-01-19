/**
 * 邮件通知 Hook
 * 管理邮件发送、偏好设置等功能
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { useWatchlist } from './useWatchlist';
import {
  EmailPreferences,
  DEFAULT_EMAIL_PREFERENCES,
  getUserEmailPreferences,
  updateUserEmailPreferences,
  sendAlertEmail,
  sendDailyBriefEmail,
  sendBreakingNewsEmail,
} from '@/services/emailService';
import { Alert, Stock, PushMessage } from '@/types/stock';
import { toast } from 'sonner';

export function useEmailNotifications() {
  const { user, isAuthenticated } = useAuth();
  const { stocks } = useWatchlist();

  const [preferences, setPreferences] = useState<EmailPreferences>(DEFAULT_EMAIL_PREFERENCES);
  const [isLoadingPrefs, setIsLoadingPrefs] = useState(true);
  const [isSending, setIsSending] = useState(false);

  // 加载邮件偏好设置
  useEffect(() => {
    if (isAuthenticated && user) {
      loadPreferences();
    }
  }, [isAuthenticated, user]);

  const loadPreferences = async () => {
    if (!user) return;

    setIsLoadingPrefs(true);
    try {
      const prefs = await getUserEmailPreferences(user.id);
      if (prefs) {
        setPreferences(prefs);
      }
    } catch (error) {
      console.error('加载邮件偏好失败:', error);
    } finally {
      setIsLoadingPrefs(false);
    }
  };

  const updatePreferences = async (updates: Partial<EmailPreferences>) => {
    if (!user) return false;

    try {
      const success = await updateUserEmailPreferences(user.id, updates);
      if (success) {
        setPreferences(prev => ({ ...prev, ...updates }));
        toast.success('设置已保存');
      } else {
        toast.error('保存失败');
      }
      return success;
    } catch (error) {
      toast.error('保存失败');
      return false;
    }
  };

  /**
   * 发送预警邮件
   */
  const sendAlert = async (alert: Alert): Promise<boolean> => {
    if (!user || !isAuthenticated) return false;

    // 检查总开关
    if (!preferences.enabled) {
      return false;
    }

    // 检查预警邮件开关
    if (!preferences.alertNotifications.enabled) {
      return false;
    }

    // 查找对应的股票信息
    const stock = stocks.find(s => s.symbol === alert.stockSymbol);
    if (!stock) {
      console.warn(`未找到股票: ${alert.stockSymbol}`);
      return false;
    }

    setIsSending(true);
    try {
      const result = await sendAlertEmail(user.id, alert, stock, preferences);

      if (result.success) {
        toast.success('预警邮件已发送', {
          description: `${stock.name}(${stock.symbol})`,
        });
        return true;
      } else {
        // 如果是频率限制或配置原因导致的失败，不显示错误提示
        if (
          result.error?.includes('未开启') ||
          result.error?.includes('限制') ||
          result.error?.includes('阈值') ||
          result.error?.includes('监控列表')
        ) {
          console.log('邮件未发送:', result.error);
          return false;
        }
        toast.error('邮件发送失败', { description: result.error });
        return false;
      }
    } catch (error) {
      console.error('发送预警邮件失败:', error);
      return false;
    } finally {
      setIsSending(false);
    }
  };

  /**
   * 发送每日简报邮件
   */
  const sendDailyBrief = async (
    alerts: Alert[],
    marketSummary: string
  ): Promise<boolean> => {
    if (!user || !isAuthenticated) return false;

    // 检查总开关
    if (!preferences.enabled) {
      return false;
    }

    // 检查每日简报开关
    if (!preferences.dailyBrief.enabled) {
      return false;
    }

    setIsSending(true);
    try {
      const result = await sendDailyBriefEmail(
        user.id,
        stocks,
        alerts,
        marketSummary,
        preferences
      );

      if (result.success) {
        toast.success('每日简报已发送');
        return true;
      } else {
        console.log('简报邮件未发送:', result.error);
        return false;
      }
    } catch (error) {
      console.error('发送每日简报失败:', error);
      return false;
    } finally {
      setIsSending(false);
    }
  };

  /**
   * 发送突发新闻邮件
   */
  const sendBreakingNews = async (message: PushMessage): Promise<boolean> => {
    if (!user || !isAuthenticated) return false;

    // 检查总开关
    if (!preferences.enabled) {
      return false;
    }

    // 检查突发新闻开关
    if (!preferences.breakingNews.enabled) {
      return false;
    }

    // 只发送重要级别的新闻
    if (message.importance !== 'critical' && message.importance !== 'high') {
      return false;
    }

    setIsSending(true);
    try {
      const result = await sendBreakingNewsEmail(user.id, message, preferences);

      if (result.success) {
        toast.success('突发新闻已发送到邮箱');
        return true;
      } else {
        console.log('突发新闻邮件未发送:', result.error);
        return false;
      }
    } catch (error) {
      console.error('发送突发新闻失败:', error);
      return false;
    } finally {
      setIsSending(false);
    }
  };

  /**
   * 批量发送预警邮件（多个预警）
   */
  const sendBatchAlerts = async (alerts: Alert[]): Promise<number> => {
    if (!user || !isAuthenticated) return 0;

    let sentCount = 0;

    for (const alert of alerts) {
      const sent = await sendAlert(alert);
      if (sent) sentCount++;

      // 避免发送过快，添加小延迟
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return sentCount;
  };

  return {
    preferences,
    setPreferences,
    isLoadingPrefs,
    isSending,
    loadPreferences,
    updatePreferences,
    sendAlert,
    sendDailyBrief,
    sendBreakingNews,
    sendBatchAlerts,
  };
}
