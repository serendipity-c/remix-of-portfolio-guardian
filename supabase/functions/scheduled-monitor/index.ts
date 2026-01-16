import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// 判断是否在交易时段（工作日 9:15-15:30）
function isTradingTime(): boolean {
  const now = new Date();
  const day = now.getDay();

  // 周末不交易
  if (day === 0 || day === 6) return false;

  const hours = now.getHours();
  const minutes = now.getMinutes();
  const timeInMinutes = hours * 60 + minutes;

  // 交易时段：9:15-11:30, 13:00-15:30
  const morningStart = 9 * 60 + 15;  // 9:15
  const morningEnd = 11 * 60 + 30;   // 11:30
  const afternoonStart = 13 * 60;     // 13:00
  const afternoonEnd = 15 * 60 + 30;  // 15:30

  return (timeInMinutes >= morningStart && timeInMinutes <= morningEnd) ||
         (timeInMinutes >= afternoonStart && timeInMinutes <= afternoonEnd);
}

interface Stock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
}

// 获取股票实时价格
async function fetchStockQuotes(symbols: string[], marketDataUrl: string): Promise<Stock[]> {
  try {
    const response = await fetch(marketDataUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'batch_quotes', symbols }),
    });

    const data = await response.json();
    if (data.code !== 0) return [];

    const stocks: Stock[] = [];
    for (const [symbol, quoteData] of Object.entries(data.data)) {
      const quote = quoteData as any;
      if (quote.data) {
        stocks.push({
          symbol: quote.data.symbol,
          name: quote.data.name || symbol,
          price: quote.data.price,
          change: quote.data.change,
          changePercent: quote.data.changePercent,
        });
      }
    }
    return stocks;
  } catch (error) {
    console.error('Failed to fetch stock quotes:', error);
    return [];
  }
}

// 调用 AI 决策
async function generateAIDecisions(stocks: Stock[], aiDecisionUrl: string): Promise<any> {
  try {
    const response = await fetch(aiDecisionUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: stocks }),
    });

    if (!response.ok) {
      throw new Error(`AI decision failed: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to generate AI decisions:', error);
    return null;
  }
}

// 保存提醒到数据库
async function saveAlerts(
  supabase: any,
  userId: string,
  decisions: any[],
  urgentAlerts: any[]
): Promise<void> {
  const alerts = [];

  // 从决策生成提醒
  for (const decision of decisions) {
    if (decision.action !== 'hold' && decision.action !== 'watch') {
      const severity = decision.urgency === 'immediate' ? 'critical' : 'warning';
      alerts.push({
        user_id: userId,
        stock_symbol: decision.symbol,
        stock_name: decision.name,
        severity,
        message: decision.reason,
        action: decision.action,
        confidence: decision.confidence,
        urgency: decision.urgency,
        is_read: false,
        created_at: new Date().toISOString(),
      });
    }
  }

  // 添加紧急提醒
  for (const alert of urgentAlerts) {
    alerts.push({
      user_id: userId,
      stock_symbol: '',
      stock_name: '',
      severity: 'critical',
      message: alert.message,
      action: alert.action,
      confidence: 100,
      urgency: 'immediate',
      is_read: false,
      created_at: new Date().toISOString(),
    });
  }

  if (alerts.length > 0) {
    await supabase.from('stock_alerts').insert(alerts);
    console.log(`Saved ${alerts.length} alerts for user ${userId}`);
  }
}

// 发送邮件通知
async function sendEmailNotification(
  supabase: any,
  userId: string,
  email: string,
  decisions: any[],
  urgentAlerts: any[]
): Promise<void> {
  const actionableCount = decisions.filter(d => d.action !== 'hold' && d.action !== 'watch').length;
  const criticalCount = urgentAlerts.length;

  if (actionableCount === 0 && criticalCount === 0) {
    return; // 没有重要提醒，不发送邮件
  }

  // 构建邮件内容
  const subject = criticalCount > 0
    ? `🚨 ${criticalCount} 条紧急投资提醒 - 智盯盘`
    : `📊 ${actionableCount} 条投资操作建议 - 智盯盘`;

  let text = `您好，\n\n您的自选股有新的 AI 分析结果：\n\n`;

  if (urgentAlerts.length > 0) {
    text += `【紧急提醒】\n`;
    for (const alert of urgentAlerts) {
      text += `⚠️ ${alert.message}\n   建议：${alert.action}\n\n`;
    }
  }

  const actionableDecisions = decisions.filter(d => d.action !== 'hold' && d.action !== 'watch');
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

  // 使用 Supabase 邮件发送功能
  try {
    const { error } = await supabase.auth.admin.invokeAction({
      action: 'send_email',
      payload: {
        to: email,
        subject,
        text,
      },
    });

    if (error) {
      console.error('Failed to send email:', error);
    } else {
      console.log(`Email sent to ${email}`);
    }
  } catch (error) {
    console.error('Email error:', error);
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Scheduled monitor started at', new Date().toISOString());

    // 检查是否在交易时段
    if (!isTradingTime()) {
      console.log('Outside trading hours, skipping monitor');
      return new Response(JSON.stringify({
        success: true,
        message: 'Outside trading hours',
        monitored: 0,
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // 初始化 Supabase 客户端（使用 service role）
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 获取 Edge Functions 的 URL
    const marketDataUrl = `${supabaseUrl}/functions/v1/market-data`;
    const aiDecisionUrl = `${supabaseUrl}/functions/v1/ai-decision`;

    // 获取所有有自选股的用户
    const { data: watchlists, error: watchlistError } = await supabase
      .from('user_watchlist')
      .select('user_id, symbol, name, user_profiles!inner(email, notifications_enabled)');

    if (watchlistError) {
      throw watchlistError;
    }

    if (!watchlists || watchlists.length === 0) {
      console.log('No watchlists found');
      return new Response(JSON.stringify({
        success: true,
        message: 'No watchlists to monitor',
        monitored: 0,
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // 按用户分组
    const userWatchlists = new Map<string, Array<{ symbol: string; name: string }>>();
    const userEmails = new Map<string, string>();
    const userNotificationsEnabled = new Map<string, boolean>();

    for (const item of watchlists) {
      const userId = item.user_id;
      if (!userWatchlists.has(userId)) {
        userWatchlists.set(userId, []);
      }
      userWatchlists.get(userId)!.push({ symbol: item.symbol, name: item.name });

      if (item.user_profiles) {
        userEmails.set(userId, item.user_profiles.email);
        userNotificationsEnabled.set(userId, item.user_profiles.notifications_enabled ?? true);
      }
    }

    console.log(`Found ${userWatchlists.size} users with watchlists`);

    let totalMonitored = 0;
    let totalAlerts = 0;

    // 为每个用户执行监控
    for (const [userId, stocks] of userWatchlists.entries()) {
      try {
        // 获取股票价格
        const symbols = stocks.map(s => s.symbol);
        const quotes = await fetchStockQuotes(symbols, marketDataUrl);

        if (quotes.length === 0) {
          console.log(`No quotes for user ${userId}, skipping`);
          continue;
        }

        // 调用 AI 分析
        const aiResult = await generateAIDecisions(quotes, aiDecisionUrl);

        if (!aiResult) {
          console.log(`AI analysis failed for user ${userId}, skipping`);
          continue;
        }

        const { decisions = [], urgentAlerts = [] } = aiResult;

        // 保存提醒到数据库
        await saveAlerts(supabase, userId, decisions, urgentAlerts);

        // 发送邮件通知（如果启用）
        const notificationsEnabled = userNotificationsEnabled.get(userId) ?? true;
        if (notificationsEnabled) {
          const email = userEmails.get(userId);
          if (email) {
            await sendEmailNotification(supabase, userId, email, decisions, urgentAlerts);
          }
        }

        totalMonitored++;
        const alertCount = decisions.filter(d => d.action !== 'hold' && d.action !== 'watch').length + urgentAlerts.length;
        totalAlerts += alertCount;

        console.log(`User ${userId}: monitored ${quotes.length} stocks, generated ${alertCount} alerts`);

        // 避免请求过于频繁
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        console.error(`Error monitoring user ${userId}:`, error);
      }
    }

    console.log(`Scheduled monitor completed: ${totalMonitored} users, ${totalAlerts} alerts`);

    return new Response(JSON.stringify({
      success: true,
      message: 'Monitor completed',
      monitored: totalMonitored,
      alerts: totalAlerts,
      timestamp: new Date().toISOString(),
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Scheduled monitor error:', error);
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : 'Unknown error',
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
