/**
 * 每日简报服务
 * 负责收集每日市场数据并在指定时间发送邮件简报
 */

import { Stock, Alert } from '@/types/stock';
import { sendDailyBriefEmail } from './emailService';
import { getUserEmailPreferences } from './emailService';

/**
 * 生成市场总结文本
 */
export function generateMarketSummary(stocks: Stock[]): string {
  if (stocks.length === 0) {
    return '今日暂无自选股数据。';
  }

  const upCount = stocks.filter(s => s.changePercent > 0).length;
  const downCount = stocks.filter(s => s.changePercent < 0).length;
  const flatCount = stocks.length - upCount - downCount;

  // 计算平均涨跌幅
  const avgChange = stocks.reduce((sum, s) => sum + s.changePercent, 0) / stocks.length;

  // 找出最大涨幅和跌幅
  const topGainer = stocks.reduce((max, s) =>
    s.changePercent > (max?.changePercent || -Infinity) ? s : max, null as Stock | null
  );
  const topLoser = stocks.reduce((min, s) =>
    s.changePercent < (min?.changePercent || Infinity) ? s : min, null as Stock | null
  );

  let summary = `今日自选股表现：${upCount}只上涨，${downCount}只下跌，${flatCount}只平盘。平均涨跌幅为${avgChange >= 0 ? '+' : ''}${avgChange.toFixed(2)}%。`;

  if (topGainer && topGainer.changePercent > 0) {
    summary += `\n\n涨幅最大：${topGainer.name}(${topGainer.symbol}) +${topGainer.changePercent.toFixed(2)}%`;
  }

  if (topLoser && topLoser.changePercent < 0) {
    summary += `\n跌幅最大：${topLoser.name}(${topLoser.symbol}) ${topLoser.changePercent.toFixed(2)}%`;
  }

  return summary;
}

/**
 * 发送每日简报到所有已启用的用户
 */
export async function sendDailyBriefToAllUsers(
  userIds: string[],
  stocks: Stock[],
  alerts: Alert[]
): Promise<{ success: number; failed: number }> {
  const marketSummary = generateMarketSummary(stocks);
  let successCount = 0;
  let failedCount = 0;

  for (const userId of userIds) {
    try {
      const preferences = await getUserEmailPreferences(userId);

      if (!preferences || !preferences.enabled || !preferences.dailyBrief.enabled) {
        continue; // 跳过未启用的用户
      }

      // 检查发送时间（这里简单检查，实际应该用定时任务）
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      if (currentTime !== preferences.dailyBrief.time) {
        continue; // 不在发送时间
      }

      const result = await sendDailyBriefEmail(userId, stocks, alerts, marketSummary, preferences);

      if (result.success) {
        successCount++;
      } else {
        failedCount++;
      }
    } catch (error) {
      console.error(`发送用户 ${userId} 每日简报失败:`, error);
      failedCount++;
    }
  }

  return { success: successCount, failed: failedCount };
}

/**
 * 获取今日预警摘要
 */
export function getAlertsSummary(alerts: Alert[]): {
  count: number;
  critical: number;
  warning: number;
  info: number;
  byStock: Record<string, number>;
} {
  const summary = {
    count: alerts.length,
    critical: alerts.filter(a => a.severity === 'critical').length,
    warning: alerts.filter(a => a.severity === 'warning').length,
    info: alerts.filter(a => a.severity === 'info').length,
    byStock: {} as Record<string, number>,
  };

  alerts.forEach(alert => {
    summary.byStock[alert.stockSymbol] = (summary.byStock[alert.stockSymbol] || 0) + 1;
  });

  return summary;
}

/**
 * 生成每日简报 HTML（预览用）
 */
export function generateDailyBriefHTML(
  stocks: Stock[],
  alerts: Alert[],
  marketSummary: string
): string {
  const today = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  });

  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1>📊 每日市场简报</h1>
        <p style="margin: 5px 0 0 0; opacity: 0.9;">${today}</p>
      </div>

      <div style="background: #f9f9f9; padding: 30px 20px;">
        ${stocks.length > 0 ? `
          <div style="background: white; border-radius: 8px; padding: 20px; margin-bottom: 15px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h3 style="margin: 0 0 15px 0;">📈 自选股动态</h3>
            ${stocks.map(stock => {
              const changeColor = stock.changePercent > 0 ? '#16a34a' : '#dc2626';
              const changePrefix = stock.changePercent > 0 ? '+' : '';
              return `
                <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb;">
                  <div>
                    <strong>${stock.name}</strong>
                    <span style="color: #666; font-size: 13px; margin-left: 5px;">${stock.symbol}</span>
                  </div>
                  <div style="text-align: right;">
                    <div style="font-weight: bold;">¥${stock.price.toFixed(2)}</div>
                    <div style="color: ${changeColor}; font-size: 13px;">
                      ${changePrefix}${stock.changePercent.toFixed(2)}%
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}

        ${alerts.length > 0 ? `
          <div style="background: white; border-radius: 8px; padding: 20px; margin-bottom: 15px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h3 style="margin: 0 0 15px 0;">⚠️ 今日预警 (${alerts.length})</h3>
            ${alerts.slice(0, 10).map(alert => {
              const badgeColors = {
                critical: 'background: #fee2e2; color: #991b1b;',
                warning: 'background: #fef3c7; color: #92400e;',
                info: 'background: #dbeafe; color: #1e40af;',
              };
              return `
                <div style="padding: 10px; margin-bottom: 10px; background: #f3f4f6; border-radius: 6px; border-left: 3px solid #667eea;">
                  <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                    <span style="font-weight: bold;">${alert.stockSymbol}</span>
                    <span style="padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; ${badgeColors[alert.severity]}">
                      ${alert.severity === 'critical' ? '紧急' : alert.severity === 'warning' ? '预警' : '提示'}
                    </span>
                  </div>
                  <p style="margin: 0; font-size: 14px;">${alert.message}</p>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}

        <div style="background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <h3 style="margin: 0 0 10px 0;">📋 市场总结</h3>
          <p style="margin: 0; line-height: 1.7; white-space: pre-line;">${marketSummary}</p>
        </div>

        <p style="color: #666; font-size: 13px; text-align: center; margin-top: 20px;">
          此邮件由 Portfolio Guardian 自动发送，请勿直接回复
        </p>
      </div>

      <div style="text-align: center; padding: 20px; color: #666; font-size: 12px;">
        <p>Portfolio Guardian - 您的智能投资助手</p>
      </div>
    </div>
  `;
}
