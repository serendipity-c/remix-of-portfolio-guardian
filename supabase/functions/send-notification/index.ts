import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EmailRequest {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

interface AlertNotification {
  userId: string;
  email: string;
  urgentAlerts: Array<{ message: string; action: string }>;
  actionableDecisions: Array<{
    name: string;
    symbol: string;
    action: string;
    reason: string;
    urgency: string;
  }>;
}

// 生成邮件 HTML 内容
function generateEmailHtml(data: AlertNotification): string {
  const { urgentAlerts, actionableDecisions } = data;

  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>智盯盘 - 投资提醒</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .header h1 { margin: 0; font-size: 24px; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
        .alert-section { margin-bottom: 25px; }
        .alert-title { font-size: 18px; font-weight: bold; margin-bottom: 15px; color: #444; }
        .critical { border-left: 4px solid #ef4444; padding-left: 15px; }
        .warning { border-left: 4px solid #f59e0b; padding-left: 15px; }
        .alert-item { background: white; padding: 15px; margin-bottom: 10px; border-radius: 4px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .alert-item strong { color: #667eea; }
        .urgency-badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; margin-left: 8px; }
        .urgency-immediate { background: #ef4444; color: white; }
        .urgency-today { background: #f59e0b; color: white; }
        .urgency-week { background: #3b82f6; color: white; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
        .button { display: inline-block; padding: 12px 24px; background: #667eea; color: white; text-decoration: none; border-radius: 6px; margin-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>📊 智盯盘 AI 投资助理</h1>
          <p style="margin: 10px 0 0 0; opacity: 0.9;">您的自选股有新的分析结果</p>
        </div>
        <div class="content">
  `;

  if (urgentAlerts.length > 0) {
    html += `
      <div class="alert-section critical">
        <div class="alert-title">🚨 紧急提醒</div>
    `;
    for (const alert of urgentAlerts) {
      html += `
        <div class="alert-item">
          <strong>⚠️ ${alert.message}</strong><br>
          建议操作：${alert.action}
        </div>
      `;
    }
    html += `</div>`;
  }

  if (actionableDecisions.length > 0) {
    html += `
      <div class="alert-section warning">
        <div class="alert-title">📋 操作建议</div>
    `;
    for (const decision of actionableDecisions.slice(0, 10)) {
      const actionLabel = {
        buy: '买入',
        sell: '卖出',
        add: '加仓',
        reduce: '减仓',
      }[decision.action] || decision.action;

      const urgencyClass = `urgency-${decision.urgency === 'immediate' ? 'immediate' : decision.urgency === 'today' ? 'today' : 'week'}`;

      html += `
        <div class="alert-item">
          <strong>${decision.name}（${decision.symbol}）</strong>
          <span class="urgency-badge ${urgencyClass}">
            ${decision.urgency === 'immediate' ? '立即' : decision.urgency === 'today' ? '今日' : '本周'}
          </span><br>
          <strong>建议：</strong>${actionLabel}<br>
          <strong>理由：</strong>${decision.reason}
        </div>
      `;
    }
    html += `</div>`;
  }

  html += `
        </div>
        <div class="footer">
          <p>登录智盯盘查看详细分析</p>
          <a href="https://your-app-url.com" class="button">查看详情</a>
          <p style="margin-top: 20px; font-size: 12px; color: #999;">
            这是一封自动邮件，请勿直接回复<br>
            如需关闭邮件通知，请在设置中调整
          </p>
        </div>
      </div>
    </body>
    </html>
  `;

  return html;
}

// 生成邮件纯文本内容
function generateEmailText(data: AlertNotification): string {
  const { urgentAlerts, actionableDecisions } = data;
  let text = `您好，\n\n您的自选股有新的 AI 分析结果：\n\n`;

  if (urgentAlerts.length > 0) {
    text += `【紧急提醒】\n`;
    for (const alert of urgentAlerts) {
      text += `⚠️ ${alert.message}\n   建议：${alert.action}\n\n`;
    }
  }

  if (actionableDecisions.length > 0) {
    text += `【操作建议】\n`;
    for (const decision of actionableDecisions.slice(0, 10)) {
      const actionLabel = {
        buy: '买入',
        sell: '卖出',
        add: '加仓',
        reduce: '减仓',
      }[decision.action] || decision.action;

      text += `${decision.name}（${decision.symbol}）\n`;
      text += `  建议：${actionLabel}\n`;
      text += `  理由：${decision.reason}\n`;
      text += `  紧急度：${decision.urgency === 'immediate' ? '立即' : decision.urgency === 'today' ? '今日' : '本周'}\n\n`;
    }
  }

  text += `\n登录智盯盘查看详情：https://your-app-url.com\n\n`;
  text += `这是一封自动邮件，请勿直接回复。\n`;

  return text;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { emailRequest, alertData }: { emailRequest?: EmailRequest; alertData?: AlertNotification } = await req.json();

    if (!emailRequest && !alertData) {
      return new Response(JSON.stringify({ error: 'Missing emailRequest or alertData' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 获取邮件服务配置
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    let to: string;
    let subject: string;
    let text: string;
    let html: string;

    if (alertData) {
      // 使用模板生成邮件内容
      to = alertData.email;
      const actionableCount = alertData.actionableDecisions.filter(
        d => d.action !== 'hold' && d.action !== 'watch'
      ).length;
      const criticalCount = alertData.urgentAlerts.length;

      subject = criticalCount > 0
        ? `🚨 ${criticalCount} 条紧急投资提醒 - 智盯盘`
        : `📊 ${actionableCount} 条投资操作建议 - 智盯盘`;

      text = generateEmailText(alertData);
      html = generateEmailHtml(alertData);
    } else {
      // 直接使用提供的邮件内容
      to = emailRequest!.to;
      subject = emailRequest!.subject;
      text = emailRequest!.text || '';
      html = emailRequest!.html || '';
    }

    // 检查是否有有效的提醒
    if (alertData) {
      const actionableCount = alertData.actionableDecisions.filter(
        d => d.action !== 'hold' && d.action !== 'watch'
      ).length;
      const criticalCount = alertData.urgentAlerts.length;

      if (actionableCount === 0 && criticalCount === 0) {
        console.log('No important alerts, skipping email');
        return new Response(JSON.stringify({
          success: true,
          message: 'No important alerts to send',
          sent: false,
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
    }

    // 使用 Resend 发送邮件
    if (resendApiKey) {
      const resend = new Resend(resendApiKey);

      const { data, error } = await resend.emails.send({
        from: '智盯盘 <noreply@yourdomain.com>',
        to,
        subject,
        text,
        html,
      });

      if (error) {
        throw error;
      }

      console.log(`Email sent successfully to ${to}:`, data);

      // 记录发送日志
      await supabase.from('notification_logs').insert({
        user_id: alertData?.userId || null,
        email: to,
        subject,
        sent_at: new Date().toISOString(),
        status: 'sent',
        provider: 'resend',
      });

      return new Response(JSON.stringify({
        success: true,
        message: 'Email sent successfully',
        sent: true,
        data,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    } else {
      // 备用方案：使用 Supabase 邮件功能（如果配置了）
      console.warn('RESEND_API_KEY not configured, using Supabase email');

      // 这里可以添加其他邮件服务的实现
      // 或者返回错误让用户配置邮件服务

      return new Response(JSON.stringify({
        success: false,
        error: 'Email service not configured',
        message: 'Please set RESEND_API_KEY in Supabase secrets',
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

  } catch (error) {
    console.error('Send notification error:', error);
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : 'Unknown error',
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
