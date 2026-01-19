// Supabase Edge Function: daily-brief
// 功能：定时发送每日市场简报邮件

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EmailPreference {
  user_id: string;
  enabled: boolean;
  email: string;
  daily_brief: {
    enabled: boolean;
    time: string;
    timezone: string;
  };
}

interface Stock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
}

interface Alert {
  id: string;
  user_id: string;
  stock_symbol: string;
  severity: 'critical' | 'warning' | 'info';
  message: string;
  timestamp: string;
}

// 获取所有启用了每日简报的用户
async function getUsersWithDailyBriefEnabled(supabase: any): Promise<EmailPreference[]> {
  const { data, error } = await supabase
    .from('user_email_preferences')
    .select('*')
    .eq('enabled', true)
    .eq('daily_brief->>enabled', 'true');

  if (error) {
    console.error('获取用户偏好失败:', error);
    return [];
  }

  return data || [];
}

// 获取用户的自选股
async function getUserWatchlist(supabase: any, userId: string): Promise<Stock[]> {
  const { data, error } = await supabase
    .from('user_watchlist')
    .select('symbol, name, price, change, change_percent')
    .eq('user_id', userId);

  if (error) {
    console.error(`获取用户 ${userId} 自选股失败:`, error);
    return [];
  }

  return (data || []).map((item: any) => ({
    symbol: item.symbol,
    name: item.name,
    price: item.price,
    change: item.change,
    changePercent: item.change_percent,
  }));
}

// 获取用户今日的预警
async function getUserTodayAlerts(supabase: any, userId: string): Promise<Alert[]> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from('alerts')
    .select('*')
    .eq('user_id', userId)
    .gte('timestamp', today.toISOString());

  if (error) {
    console.error(`获取用户 ${userId} 预警失败:`, error);
    return [];
  }

  return (data || []).map((item: any) => ({
    id: item.id,
    user_id: item.user_id,
    stock_symbol: item.stock_symbol,
    severity: item.severity,
    message: item.message,
    timestamp: item.timestamp,
  }));
}

// 生成市场总结
function generateMarketSummary(stocks: Stock[]): string {
  if (stocks.length === 0) {
    return '今日暂无自选股数据。';
  }

  const upCount = stocks.filter(s => s.changePercent > 0).length;
  const downCount = stocks.filter(s => s.changePercent < 0).length;
  const flatCount = stocks.length - upCount - downCount;

  const avgChange = stocks.reduce((sum, s) => sum + s.changePercent, 0) / stocks.length;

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

// 调用 send-email Edge Function
async function sendEmail(
  userEmail: string,
  subject: string,
  type: 'daily_brief',
  stocks: Stock[],
  alerts: Alert[],
  marketSummary: string
): Promise<{ success: boolean; error?: string }> {
  const supabaseUrl = Deno.env.get('DAILY_BRIEF_SUPABASE_URL')!;
  const supabaseAnonKey = Deno.env.get('DAILY_BRIEF_ANON_KEY')!;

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
      stockSymbol: a.stock_symbol,
      message: a.message,
      severity: a.severity,
    })),
  };

  const today = new Date();

  const response = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: userEmail,
      subject: subject,
      type: 'daily_brief',
      priority: 'normal',
      data: {
        dailyBrief: {
          date: today,
          watchlistSummary,
          alerts: alertsSummary,
          marketSummary,
        },
      },
    }),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    return { success: false, error: data.error || '发送失败' };
  }

  return { success: true };
}

serve(async (req) => {
  // 处理 CORS 预检请求
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // 验证请求来源（cron job 会带有特定的 header）
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: '未授权' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    // 初始化 Supabase 客户端
    const supabaseUrl = Deno.env.get('DAILY_BRIEF_SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('DAILY_BRIEF_SERVICE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('开始执行每日简报任务...');

    // 获取所有启用了每日简报的用户
    const users = await getUsersWithDailyBriefEnabled(supabase);
    console.log(`找到 ${users.length} 个启用了每日简报的用户`);

    if (users.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: '没有启用的用户', sent: 0, failed: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let successCount = 0;
    let failedCount = 0;
    const results: any[] = [];

    // 为每个用户生成并发送每日简报
    for (const user of users) {
      try {
        console.log(`处理用户: ${user.user_id}, 邮箱: ${user.email}`);

        // 获取用户的自选股和预警
        const stocks = await getUserWatchlist(supabase, user.user_id);
        const alerts = await getUserTodayAlerts(supabase, user.user_id);
        const marketSummary = generateMarketSummary(stocks);

        // 生成邮件主题
        const today = new Date().toLocaleDateString('zh-CN', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          weekday: 'long',
        });
        const subject = `📊 每日市场简报 - ${today}`;

        // 发送邮件
        const result = await sendEmail(
          user.email,
          subject,
          'daily_brief',
          stocks,
          alerts,
          marketSummary
        );

        if (result.success) {
          successCount++;
          console.log(`✅ 用户 ${user.user_id} 邮件发送成功`);
          results.push({ userId: user.user_id, email: user.email, status: 'success' });
        } else {
          failedCount++;
          console.error(`❌ 用户 ${user.user_id} 邮件发送失败: ${result.error}`);
          results.push({ userId: user.user_id, email: user.email, status: 'failed', error: result.error });
        }

        // 添加延迟，避免请求过快
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        failedCount++;
        console.error(`❌ 处理用户 ${user.user_id} 时出错:`, error);
        results.push({ userId: user.user_id, email: user.email, status: 'error', error: error.message });
      }
    }

    console.log(`每日简报任务完成: 成功 ${successCount}, 失败 ${failedCount}`);

    return new Response(
      JSON.stringify({
        success: true,
        message: '每日简报发送完成',
        sent: successCount,
        failed: failedCount,
        results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('执行每日简报任务时出错:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
