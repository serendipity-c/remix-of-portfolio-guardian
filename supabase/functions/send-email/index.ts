// Supabase Edge Function: send-email
// 功能：发送邮件通知（使用 Resend 邮件服务）

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

// Type definitions (inline to avoid import issues)
interface EmailTemplateData {
  to: string;
  subject: string;
  type: 'alert' | 'daily_brief' | 'breaking_news';
  priority: 'urgent' | 'high' | 'normal';
  data: {
    alert?: {
      stockSymbol: string;
      stockName: string;
      alertType: string;
      severity: 'critical' | 'warning' | 'info';
      message: string;
      currentPrice?: number;
      changePercent?: number;
      timestamp: string;
    };
    dailyBrief?: {
      date: Date | string;
      watchlistSummary?: Array<{
        symbol: string;
        name: string;
        price: number;
        change: number;
        changePercent: number;
      }>;
      alerts?: {
        count: number;
        items: Array<{
          stockSymbol: string;
          message: string;
          severity: 'critical' | 'warning' | 'info';
        }>;
      };
      marketSummary?: string;
    };
    breakingNews?: {
      title: string;
      content: string;
      category: string;
      relatedStocks?: string[];
      timestamp: string;
      priority: 'urgent' | 'high';
    };
  };
}

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// 邮件模板生成器
function generateEmailHTML(templateData: EmailTemplateData): string {
  const { type, data } = templateData;

  // 通用样式
  const baseStyle = `
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; }
      .container { max-width: 600px; margin: 0 auto; padding: 20px; }
      .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; border-radius: 8px 8px 0 0; }
      .content { background: #f9f9f9; padding: 30px 20px; }
      .card { background: white; border-radius: 8px; padding: 20px; margin-bottom: 15px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
      .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
      .badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
      .badge-critical { background: #fee2e2; color: #991b1b; }
      .badge-warning { background: #fef3c7; color: #92400e; }
      .badge-info { background: #dbeafe; color: #1e40af; }
      .badge-success { background: #d1fae5; color: #065f46; }
      .price-up { color: #16a34a; }
      .price-down { color: #dc2626; }
      .stock-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
      .stock-row:last-child { border-bottom: none; }
      .alert-item { padding: 10px; margin-bottom: 10px; background: #f3f4f6; border-radius: 6px; border-left: 3px solid #667eea; }
    </style>
  `;

  // 预警邮件模板
  if (type === 'alert' && data.alert) {
    const alert = data.alert;
    const severityBadge = alert.severity === 'critical'
      ? 'badge-critical'
      : alert.severity === 'warning'
      ? 'badge-warning'
      : 'badge-info';

    const changeColor = alert.changePercent && alert.changePercent > 0 ? 'price-up' : 'price-down';
    const changePrefix = alert.changePercent && alert.changePercent > 0 ? '+' : '';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        ${baseStyle}
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔔 股票预警通知</h1>
          </div>
          <div class="content">
            <div class="card">
              <h2 style="margin: 0 0 15px 0;">${alert.stockName} (${alert.stockSymbol})</h2>
              <div style="display: flex; gap: 10px; margin-bottom: 15px;">
                <span class="badge ${severityBadge}">${
                  alert.severity === 'critical' ? '紧急' : alert.severity === 'warning' ? '预警' : '提示'
                }</span>
              </div>
              <p style="font-size: 16px; margin-bottom: 15px;">${alert.message}</p>
              ${alert.currentPrice ? `
                <div style="background: #f3f4f6; padding: 15px; border-radius: 6px;">
                  <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <span style="color: #666;">当前价格</span>
                    <strong style="font-size: 18px;">¥${alert.currentPrice.toFixed(2)}</strong>
                  </div>
                  ${alert.changePercent !== undefined ? `
                    <div style="display: flex; justify-content: space-between;">
                      <span style="color: #666;">涨跌幅</span>
                      <strong class="${changeColor}" style="font-size: 16px;">
                        ${changePrefix}${alert.changePercent.toFixed(2)}%
                      </strong>
                    </div>
                  ` : ''}
                </div>
              ` : ''}
              <p style="color: #666; font-size: 13px; margin-top: 15px;">
                时间：${new Date(alert.timestamp).toLocaleString('zh-CN')}
              </p>
            </div>
            <p style="color: #666; font-size: 13px; text-align: center;">
              此邮件由 Portfolio Guardian 自动发送，请勿直接回复
            </p>
          </div>
          <div class="footer">
            <p>Portfolio Guardian - 您的智能投资助手</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // 每日简报邮件模板
  if (type === 'daily_brief' && data.dailyBrief) {
    const brief = data.dailyBrief;
    const dateStr = new Date(brief.date).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    });

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        ${baseStyle}
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>📊 每日市场简报</h1>
            <p style="margin: 5px 0 0 0; opacity: 0.9;">${dateStr}</p>
          </div>
          <div class="content">
            <!-- 自选股动态 -->
            ${brief.watchlistSummary && brief.watchlistSummary.length > 0 ? `
              <div class="card">
                <h3 style="margin: 0 0 15px 0;">📈 自选股动态</h3>
                ${brief.watchlistSummary.map(stock => {
                  const changeColor = stock.changePercent > 0 ? 'price-up' : 'price-down';
                  const changePrefix = stock.changePercent > 0 ? '+' : '';
                  return `
                    <div class="stock-row">
                      <div>
                        <strong>${stock.name}</strong>
                        <span style="color: #666; font-size: 13px; margin-left: 5px;">${stock.symbol}</span>
                      </div>
                      <div style="text-align: right;">
                        <div style="font-weight: bold;">¥${stock.price.toFixed(2)}</div>
                        <div class="${changeColor}" style="font-size: 13px;">
                          ${changePrefix}${stock.changePercent.toFixed(2)}%
                        </div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : ''}

            <!-- 今日预警 -->
            ${brief.alerts && brief.alerts.items && brief.alerts.items.length > 0 ? `
              <div class="card">
                <h3 style="margin: 0 0 15px 0;">⚠️ 今日预警 (${brief.alerts.count})</h3>
                ${brief.alerts.items.map(alert => {
                  const badgeClass = alert.severity === 'critical'
                    ? 'badge-critical'
                    : alert.severity === 'warning'
                    ? 'badge-warning'
                    : 'badge-info';
                  return `
                    <div class="alert-item">
                      <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                        <span style="font-weight: bold;">${alert.stockSymbol}</span>
                        <span class="badge ${badgeClass}">${alert.severity}</span>
                      </div>
                      <p style="margin: 0; font-size: 14px;">${alert.message}</p>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : ''}

            <!-- 市场总结 -->
            ${brief.marketSummary ? `
              <div class="card">
                <h3 style="margin: 0 0 10px 0;">📋 市场总结</h3>
                <p style="margin: 0; line-height: 1.7;">${brief.marketSummary}</p>
              </div>
            ` : ''}

            <p style="color: #666; font-size: 13px; text-align: center;">
              此邮件由 Portfolio Guardian 自动发送，请勿直接回复
            </p>
          </div>
          <div class="footer">
            <p>Portfolio Guardian - 您的智能投资助手</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // 突发新闻邮件模板
  if (type === 'breaking_news' && data.breakingNews) {
    const news = data.breakingNews;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        ${baseStyle}
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🚨 突发新闻</h1>
            <p style="margin: 5px 0 0 0; opacity: 0.9;">重要市场事件</p>
          </div>
          <div class="content">
            <div class="card">
              <h2 style="margin: 0 0 15px 0;">${news.title}</h2>
              ${news.relatedStocks && news.relatedStocks.length > 0 ? `
                <div style="margin-bottom: 15px;">
                  <span style="color: #666; font-size: 13px;">相关股票：</span>
                  ${news.relatedStocks.map(stock => `
                    <span class="badge" style="background: #e0e7ff; color: #4338ca; margin-left: 5px;">${stock}</span>
                  `).join('')}
                </div>
              ` : ''}
              <div style="line-height: 1.8; color: #444;">
                ${news.content.split('\n').map(para => `<p style="margin: 10px 0;">${para}</p>`).join('')}
              </div>
              <p style="color: #666; font-size: 13px; margin-top: 15px;">
                时间：${new Date(news.timestamp).toLocaleString('zh-CN')}
              </p>
            </div>
            <p style="color: #666; font-size: 13px; text-align: center;">
              此邮件由 Portfolio Guardian 自动发送，请勿直接回复
            </p>
          </div>
          <div class="footer">
            <p>Portfolio Guardian - 您的智能投资助手</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // 默认模板
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      ${baseStyle}
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Portfolio Guardian</h1>
        </div>
        <div class="content">
          <div class="card">
            <p>${templateData.subject}</p>
          </div>
        </div>
        <div class="footer">
          <p>Portfolio Guardian - 您的智能投资助手</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

serve(async (req) => {
  // 处理 CORS 预检请求
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { data, error } = await req.json();

    if (error) {
      return new Response(
        JSON.stringify({ success: false, error: error.message }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    const templateData: EmailTemplateData = data;

    // 获取 Resend API Key（从环境变量中获取）
    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    if (!resendApiKey) {
      return new Response(
        JSON.stringify({ success: false, error: '邮件服务未配置' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      );
    }

    // 生成邮件 HTML
    const emailHtml = generateEmailHTML(templateData);

    // 调用 Resend API 发送邮件
    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Portfolio Guardian <noreply@portfolio-guardian.com>',
        to: [templateData.to],
        subject: templateData.subject,
        html: emailHtml,
      }),
    });

    const resendData = await resendResponse.json();

    if (!resendResponse.ok) {
      console.error('Resend API Error:', resendData);
      return new Response(
        JSON.stringify({ success: false, error: resendData.message || '发送失败' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      );
    }

    return new Response(
      JSON.stringify({ success: true, messageId: resendData.id }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
