/**
 * 邮件服务 - 负责邮件通知的发送和管理
 *
 * 功能：
 * 1. 预警邮件 - 自选股触发重要预警时发送
 * 2. 每日简报 - 每日收盘后发送市场总结
 * 3. 突发新闻 - 重大事件发生时立即发送
 */

import { supabase } from '@/integrations/supabase/client';
import {
  EmailTemplateData,
  EmailSendResult,
  EmailPreferences,
  EmailNotificationType,
  EmailStatus,
  Alert,
  Stock,
  PushMessage,
} from '@/types/stock';

// 默认邮件偏好配置 - 用户注册后默认启用所有邮件
export const DEFAULT_EMAIL_PREFERENCES: EmailPreferences = {
  enabled: true,  // 注册后默认启用邮件通知
  email: '',
  alertNotifications: {
    enabled: true,  // 默认启用预警邮件
    minSeverity: 'warning',
    stocks: [],
  },
  // 新的三次邮件配置（替代原来的 dailyBrief）
  morningBrief: {
    enabled: true,  // 默认启用早上简报
    time: '09:00',
    timezone: 'Asia/Shanghai',
    includeContent: {
      companyNews: true,
      industryNews: true,
      usMarketNews: true,
      aiPrediction: true,
    },
  },
  middayReview: {
    enabled: true,  // 默认启用午间回顾
    time: '12:00',
    timezone: 'Asia/Shanghai',
    includeContent: {
      morningPerformance: true,
      watchlistTrends: true,
      afternoonOutlook: true,
    },
  },
  eodSummary: {
    enabled: true,  // 默认启用收盘总结
    time: '16:30',
    timezone: 'Asia/Shanghai',
    includeContent: {
      fullDayRecap: true,
      watchlistSummary: true,
      topGainersLosers: true,
      tradingVolumeAnalysis: true,
      tomorrowOutlook: true,
    },
  },
  // 保留旧的 dailyBrief 以兼容现有配置
  dailyBrief: {
    enabled: false,
    time: '17:00',
    timezone: 'Asia/Shanghai',
    includeContent: {
      watchlist: true,
      alerts: true,
      marketSummary: true,
      technicalSignals: false,
    },
  },
  breakingNews: {
    enabled: true,  // 默认启用突发新闻
    quietHours: {
      enabled: true,
      start: '23:00',
      end: '07:00',
    },
    categories: ['macro_policy', 'industry_trend', 'company_fundamental'],
  },
  frequencyLimit: {
    maxPerDay: 20,
    maxPerHour: 5,
  },
};

/**
 * 获取用户邮件偏好设置
 */
export async function getUserEmailPreferences(userId: string): Promise<EmailPreferences | null> {
  try {
    // 使用 maybeSingle() 而不是 single()，因为用户可能还没有数据
    const { data, error } = await supabase
      .from('user_email_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.error('获取邮件偏好失败:', error);
      return DEFAULT_EMAIL_PREFERENCES;
    }

    if (!data) {
      console.log('用户邮件偏好不存在，返回默认配置');
      return DEFAULT_EMAIL_PREFERENCES;
    }

    return {
      enabled: data.enabled ?? DEFAULT_EMAIL_PREFERENCES.enabled,
      email: data.email ?? '',
      alertNotifications: data.alert_notifications ?? DEFAULT_EMAIL_PREFERENCES.alertNotifications,
      // 新的三次邮件配置
      morningBrief: data.morning_brief ?? DEFAULT_EMAIL_PREFERENCES.morningBrief,
      middayReview: data.midday_review ?? DEFAULT_EMAIL_PREFERENCES.middayReview,
      eodSummary: data.eod_summary ?? DEFAULT_EMAIL_PREFERENCES.eodSummary,
      // 保留旧的配置以兼容
      dailyBrief: data.daily_brief ?? DEFAULT_EMAIL_PREFERENCES.dailyBrief,
      breakingNews: data.breaking_news ?? DEFAULT_EMAIL_PREFERENCES.breakingNews,
      frequencyLimit: data.frequency_limit ?? DEFAULT_EMAIL_PREFERENCES.frequencyLimit,
    };
  } catch (error) {
    console.error('获取邮件偏好失败:', error);
    return DEFAULT_EMAIL_PREFERENCES;
  }
}

/**
 * 更新用户邮件偏好设置
 */
export async function updateUserEmailPreferences(
  userId: string,
  preferences: Partial<EmailPreferences>
): Promise<boolean> {
  try {
    console.log('📧 开始保存邮件偏好, userId:', userId);
    console.log('📧 偏好数据:', JSON.stringify(preferences, null, 2));

    // Convert camelCase to snake_case for Supabase
    const dbData: any = {
      user_id: userId,
      updated_at: new Date().toISOString(),
    };

    if (preferences.enabled !== undefined) dbData.enabled = preferences.enabled;
    if (preferences.email !== undefined) dbData.email = preferences.email;
    if (preferences.alertNotifications !== undefined) {
      dbData.alert_notifications = preferences.alertNotifications;
    }
    // 新的三次邮件配置
    if (preferences.morningBrief !== undefined) {
      dbData.morning_brief = preferences.morningBrief;
    }
    if (preferences.middayReview !== undefined) {
      dbData.midday_review = preferences.middayReview;
    }
    if (preferences.eodSummary !== undefined) {
      dbData.eod_summary = preferences.eodSummary;
    }
    // 保留旧的配置以兼容
    if (preferences.dailyBrief !== undefined) {
      dbData.daily_brief = preferences.dailyBrief;
    }
    if (preferences.breakingNews !== undefined) {
      dbData.breaking_news = preferences.breakingNews;
    }
    if (preferences.frequencyLimit !== undefined) {
      dbData.frequency_limit = preferences.frequencyLimit;
    }

    console.log('📧 准备写入数据库:', JSON.stringify(dbData, null, 2));

    // 先检查是否存在
    const { data: existing } = await supabase
      .from('user_email_preferences')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle();

    let result;
    if (existing) {
      // 更新现有记录
      console.log('📧 更新现有记录');
      result = await supabase
        .from('user_email_preferences')
        .update(dbData)
        .eq('user_id', userId)
        .select();
    } else {
      // 插入新记录
      console.log('📧 插入新记录');
      result = await supabase
        .from('user_email_preferences')
        .insert(dbData)
        .select();
    }

    const { data, error } = result;

    if (error) {
      console.error('❌ 更新邮件偏好失败:', error);
      console.error('❌ 错误详情:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      return false;
    }

    console.log('✅ 保存成功:', data);
    return true;
  } catch (error) {
    console.error('❌ 更新邮件偏好异常:', error);
    return false;
  }
}

/**
 * 检查是否在勿扰时间内
 */
export function isInQuietHours(preferences: EmailPreferences): boolean {
  if (!preferences.breakingNews.quietHours.enabled) {
    return false;
  }

  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const currentTime = currentHour * 60 + currentMinute;

  const [startHour, startMinute] = preferences.breakingNews.quietHours.start.split(':').map(Number);
  const [endHour, endMinute] = preferences.breakingNews.quietHours.end.split(':').map(Number);

  const startTime = startHour * 60 + startMinute;
  const endTime = endHour * 60 + endMinute;

  // 处理跨日情况
  if (startTime <= endTime) {
    return currentTime >= startTime && currentTime < endTime;
  } else {
    return currentTime >= startTime || currentTime < endTime;
  }
}

/**
 * 检查发送频率限制（使用内存日志）
 */
export function checkFrequencyLimit(
  userId: string,
  preferences: EmailPreferences
): { allowed: boolean; reason?: string } {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const userLogs = emailSendLog.get(userId) || [];

  // 过滤并计数
  const hourlyCount = userLogs.filter(log => log.timestamp >= oneHourAgo).length;
  const dailyCount = userLogs.filter(log => log.timestamp >= todayStart).length;

  if (hourlyCount >= preferences.frequencyLimit.maxPerHour) {
    return { allowed: false, reason: '已达到每小时发送限制' };
  }

  if (dailyCount >= preferences.frequencyLimit.maxPerDay) {
    return { allowed: false, reason: '已达到每日发送限制' };
  }

  return { allowed: true };
}

// 邮件发送日志（内存中，用于频率限制）
interface EmailSendRecord {
  timestamp: Date;
  type: EmailNotificationType;
}

const emailSendLog = new Map<string, EmailSendRecord[]>();

/**
 * 记录邮件发送（内存中）
 */
function recordEmailSend(userId: string, type: EmailNotificationType): void {
  const userLogs = emailSendLog.get(userId) || [];
  userLogs.push({ timestamp: new Date(), type });

  // 清理超过30天的旧记录
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const filteredLogs = userLogs.filter(log => log.timestamp > thirtyDaysAgo);

  emailSendLog.set(userId, filteredLogs);
}

/**
 * 发送邮件（通过 Supabase Edge Function）
 */
export async function sendEmail(
  userId: string,
  templateData: EmailTemplateData,
  preferences: EmailPreferences
): Promise<EmailSendResult> {
  try {
    // 检查总开关
    if (!preferences.enabled) {
      return { success: false, error: '邮件通知未开启' };
    }

    // 检查频率限制
    const limitCheck = checkFrequencyLimit(userId, preferences);
    if (!limitCheck.allowed) {
      return { success: false, error: limitCheck.reason };
    }

    // 调用 Supabase Edge Function 发送邮件
    const { data, error } = await supabase.functions.invoke('send-email', {
      body: templateData,
    });

    if (error || !data?.success) {
      const errorMsg = error?.message || data?.error || '发送失败';
      return { success: false, error: errorMsg };
    }

    // 记录发送成功
    recordEmailSend(userId, templateData.type);
    return { success: true, messageId: data.messageId };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : '未知错误';
    return { success: false, error: errorMsg };
  }
}

/**
 * 发送预警邮件
 */
export async function sendAlertEmail(
  userId: string,
  alert: Alert,
  stock: Stock,
  preferences: EmailPreferences
): Promise<EmailSendResult> {
  // 检查是否启用预警邮件
  if (!preferences.alertNotifications.enabled) {
    return { success: false, error: '预警邮件未开启' };
  }

  // 检查预警级别
  const severityLevels = { critical: 3, warning: 2, info: 1 };
  const minLevel = severityLevels[preferences.alertNotifications.minSeverity];
  const alertLevel = severityLevels[alert.severity];

  if (alertLevel < minLevel) {
    return { success: false, error: '预警级别低于设定阈值' };
  }

  // 检查是否在监控股票列表中
  if (
    preferences.alertNotifications.stocks.length > 0 &&
    !preferences.alertNotifications.stocks.includes(stock.symbol)
  ) {
    return { success: false, error: '股票不在监控列表中' };
  }

  const severityLabels = {
    critical: '🔴 紧急',
    warning: '🟡 预警',
    info: '🔵 提示',
  };

  const templateData: EmailTemplateData = {
    to: preferences.email,
    subject: `${severityLabels[alert.severity]} ${stock.name}(${stock.symbol}) - ${alert.message.substring(0, 30)}...`,
    type: 'alert',
    priority: alert.severity === 'critical' ? 'urgent' : alert.severity === 'warning' ? 'high' : 'normal',
    data: {
      alert: {
        stockSymbol: stock.symbol,
        stockName: stock.name,
        alertType: alert.triggerType,
        severity: alert.severity,
        message: alert.message,
        currentPrice: stock.price,
        changePercent: stock.changePercent,
        timestamp: alert.timestamp,
      },
    },
  };

  return sendEmail(userId, templateData, preferences);
}

/**
 * 发送每日简报邮件
 */
export async function sendDailyBriefEmail(
  userId: string,
  stocks: Stock[],
  alerts: Alert[],
  marketSummary: string,
  preferences: EmailPreferences
): Promise<EmailSendResult> {
  // 检查是否启用每日简报
  if (!preferences.dailyBrief.enabled) {
    return { success: false, error: '每日简报未开启' };
  }

  const watchlistSummary = stocks.map(s => ({
    symbol: s.symbol,
    name: s.name,
    price: s.price,
    change: s.change,
    changePercent: s.changePercent,
  }));

  const alertsSummary = {
    count: alerts.length,
    items: alerts.slice(0, 10).map(a => ({
      stockSymbol: a.stockSymbol,
      message: a.message,
      severity: a.severity,
    })),
  };

  const today = new Date();
  const dateStr = today.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  });

  const templateData: EmailTemplateData = {
    to: preferences.email,
    subject: `📊 每日市场简报 - ${dateStr}`,
    type: 'daily_brief',
    priority: 'normal',
    data: {
      dailyBrief: {
        date: today,
        watchlistSummary,
        alerts: alertsSummary,
        marketSummary: preferences.dailyBrief.includeContent.marketSummary ? marketSummary : undefined,
      },
    },
  };

  return sendEmail(userId, templateData, preferences);
}

/**
 * 发送突发新闻邮件
 */
export async function sendBreakingNewsEmail(
  userId: string,
  message: PushMessage,
  preferences: EmailPreferences
): Promise<EmailSendResult> {
  // 检查是否启用突发新闻
  if (!preferences.breakingNews.enabled) {
    return { success: false, error: '突发新闻未开启' };
  }

  // 检查勿扰时间
  if (isInQuietHours(preferences)) {
    return { success: false, error: '当前在勿扰时间内' };
  }

  // 检查新闻类别
  if (
    preferences.breakingNews.categories.length > 0 &&
    !preferences.breakingNews.categories.includes(message.category)
  ) {
    return { success: false, error: '新闻类别不在关注列表中' };
  }

  const priorityLabels = {
    critical: '🔴',
    high: '🟠',
    medium: '🟡',
  };

  const templateData: EmailTemplateData = {
    to: preferences.email,
    subject: `${priorityLabels[message.importance]} 突发: ${message.fact.substring(0, 40)}...`,
    type: 'breaking_news',
    priority: message.importance === 'critical' ? 'urgent' : 'high',
    data: {
      breakingNews: {
        title: message.fact,
        content: `${message.context}\n\n${message.impact}`,
        category: message.category,
        relatedStocks: message.relatedStocks,
        timestamp: message.timestamp,
        priority: message.importance === 'critical' ? 'urgent' : 'high',
      },
    },
  };

  return sendEmail(userId, templateData, preferences);
}
