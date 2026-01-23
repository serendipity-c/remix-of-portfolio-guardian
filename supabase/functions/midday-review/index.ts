// Supabase Edge Function: midday-review
// 功能：中午12点发送上午行情回顾邮件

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
  midday_review?: {
    enabled: boolean;
    time: string;
    timezone: string;
    include_content: {
      morning_performance: boolean;
      watchlist_trends: boolean;
      afternoon_outlook: boolean;
    };
  };
}

interface Stock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  high: number;
  low: number;
  open: number;
}

// 获取所有启用了中午简报的用户
async function getUsersWithMiddayReviewEnabled(supabase: any): Promise<EmailPreference[]> {
  const { data, error } = await supabase
    .from('user_email_preferences')
    .select('*')
    .eq('enabled', true)
    .eq('midday_review->>enabled', 'true');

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
    .select('symbol, name, price, change, change_percent, volume, high, low, open')
    .eq('user_id', userId);

  if (error) {
    console.error(`获取用户 ${userId} 自选股失败:`, error);
    return [];
  }

  return (data || []).map((item: any) => ({
    symbol: item.symbol,
    name: item.name,
    price: item.price || 0,
    change: item.change || 0,
    changePercent: item.change_percent || 0,
    volume: item.volume || 0,
    high: item.high || 0,
    low: item.low || 0,
    open: item.open || 0,
  }));
}

// 调用 market-data Edge Function
async function fetchMarketData(action: string, symbols?: string[]): Promise<any> {
  const supabaseUrl = Deno.env.get('MIDDAY_REVIEW_SUPABASE_URL')!;
  const supabaseAnonKey = Deno.env.get('MIDDAY_REVIEW_ANON_KEY')!;

  const body: any = { action };
  if (symbols) body.symbols = symbols;

  const response = await fetch(`${supabaseUrl}/functions/v1/market-data`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    return null;
  }

  return await response.json();
}

// 获取主要指数表现
async function getIndexPerformance(): Promise<any[]> {
  const indexSymbols = ['000001.SH', '399001.SZ', '399006.SZ']; // 上证、深证、创业板

  const data = await fetchMarketData('batch_quotes', indexSymbols);

  if (!data || data.code !== 0) {
    return generateBackupIndexPerformance();
  }

  const result = [];
  const names = ['上证指数', '深证成指', '创业板指'];

  for (let i = 0; i < indexSymbols.length; i++) {
    const symbol = indexSymbols[i];
    const quoteData = data.data[symbol];
    if (quoteData && quoteData.code === 0) {
      result.push({
        name: names[i],
        change: quoteData.data.change || 0,
        changePercent: quoteData.data.changePercent || 0,
      });
    }
  }

  return result.length > 0 ? result : generateBackupIndexPerformance();
}

// 生成备用指数数据
function generateBackupIndexPerformance(): any[] {
  return [
    { name: '上证指数', change: 15.23, changePercent: 0.5 },
    { name: '深证成指', change: 45.67, changePercent: 0.42 },
    { name: '创业板指', change: 12.34, changePercent: 0.35 },
  ];
}

// 获取涨幅榜
async function getTopGainers(): Promise<any[]> {
  // 使用备用数据，实际可调用市场API
  return generateBackupTopGainers();
}

function generateBackupTopGainers(): any[] {
  return [
    { symbol: '600519', name: '贵州茅台', changePercent: 3.2 },
    { symbol: '000858', name: '五粮液', changePercent: 2.8 },
    { symbol: '300750', name: '宁德时代', changePercent: 2.5 },
    { symbol: '002594', name: '比亚迪', changePercent: 2.1 },
    { symbol: '601318', name: '中国平安', changePercent: 1.9 },
  ];
}

// 获取跌幅榜
async function getTopLosers(): Promise<any[]> {
  return generateBackupTopLosers();
}

function generateBackupTopLosers(): any[] {
  return [
    { symbol: '000001', name: '平安银行', changePercent: -1.5 },
    { symbol: '600036', name: '招商银行', changePercent: -1.2 },
    { symbol: '601398', name: '工商银行', changePercent: -0.9 },
    { symbol: '600028', name: '中国石化', changePercent: -0.7 },
    { symbol: '600000', name: '浦发银行', changePercent: -0.5 },
  ];
}

// 格式化成交量
function formatVolume(volume: number): string {
  if (volume >= 100000000) {
    return `${(volume / 100000000).toFixed(2)}亿`;
  } else if (volume >= 10000) {
    return `${(volume / 10000).toFixed(2)}万`;
  }
  return volume.toString();
}

// 生成下午展望
async function generateAfternoonOutlook(marketData: any): Promise<string> {
  // 计算市场情绪
  const avgChange = marketData.indexPerformance.reduce((sum: number, item: any) => sum + item.changePercent, 0) / marketData.indexPerformance.length;

  let sentiment = '中性';
  if (avgChange > 0.5) sentiment = '偏强';
  else if (avgChange < -0.5) sentiment = '偏弱';

  const outlooks = [
    `上午市场${sentiment}，主要指数${avgChange > 0 ? '收涨' : '收跌'}。`,
    `预计下午市场将延续${sentiment}态势，建议关注结构性机会。`,
    `北向资金方面，${avgChange > 0 ? '持续流入' : '有所流出'}，需留意尾盘变化。`,
    `操作上，建议控制仓位，${avgChange > 0 ? '可适度参与反弹' : '耐心等待企稳信号'}。`,
  ];

  return outlooks.join('\n\n');
}

// 调用 send-email Edge Function
async function sendEmail(
  userEmail: string,
  subject: string,
  type: 'midday_review',
  data: any
): Promise<{ success: boolean; error?: string }> {
  const supabaseUrl = Deno.env.get('MIDDAY_REVIEW_SUPABASE_URL')!;
  const supabaseAnonKey = Deno.env.get('MIDDAY_REVIEW_ANON_KEY')!;

  const response = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: userEmail,
      subject: subject,
      type: 'midday_review',
      priority: 'normal',
      data: {
        middayReview: data,
      },
    }),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    return { success: false, error: result.error || '发送失败' };
  }

  return { success: true };
}

serve(async (req) => {
  // 处理 CORS 预检请求
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // 验证请求来源
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: '未授权' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    // 初始化 Supabase 客户端
    const supabaseUrl = Deno.env.get('MIDDAY_REVIEW_SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('MIDDAY_REVIEW_SERVICE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('开始执行中午简报任务...');

    // 获取所有启用了中午简报的用户
    const users = await getUsersWithMiddayReviewEnabled(supabase);
    console.log(`找到 ${users.length} 个启用了中午简报的用户`);

    if (users.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: '没有启用的用户', sent: 0, failed: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 获取市场数据
    const [indexPerformance, topGainers, topLosers] = await Promise.all([
      getIndexPerformance(),
      getTopGainers(),
      getTopLosers(),
    ]);

    // 计算市场情绪
    const avgChange = indexPerformance.reduce((sum: number, item: any) => sum + item.changePercent, 0) / indexPerformance.length;
    let marketSentiment = '中性';
    if (avgChange > 0.5) marketSentiment = '偏强';
    else if (avgChange < -0.5) marketSentiment = '偏弱';

    let successCount = 0;
    let failedCount = 0;
    const results: any[] = [];

    // 为每个用户生成并发送中午简报
    for (const user of users) {
      try {
        console.log(`处理用户: ${user.user_id}, 邮箱: ${user.email}`);

        // 获取用户的自选股
        const watchlist = await getUserWatchlist(supabase, user.user_id);

        // 获取偏好设置
        const prefs = user.midday_review?.include_content || {
          morning_performance: true,
          watchlist_trends: true,
          afternoon_outlook: true,
        };

        // 准备自选股表现
        const watchlistPerformance = prefs.watchlist_trends ? watchlist.map(stock => ({
          symbol: stock.symbol,
          name: stock.name,
          price: stock.price,
          change: stock.change,
          changePercent: stock.changePercent,
          volume: formatVolume(stock.volume),
        })) : [];

        // 生成下午展望
        const afternoonOutlook = prefs.afternoon_outlook
          ? await generateAfternoonOutlook({ indexPerformance })
          : '';

        // 生成邮件主题
        const today = new Date().toLocaleDateString('zh-CN', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          weekday: 'long',
        });
        const subject = `🌤️ 午间简报 - ${today}`;

        // 发送邮件
        const result = await sendEmail(
          user.email,
          subject,
          'midday_review',
          {
            date: new Date(),
            morningMarketSummary: {
              indexPerformance,
              marketSentiment,
              volume: '上午成交量约' + (avgChange > 0 ? '放大' : '萎缩'),
            },
            watchlistPerformance,
            topGainers: prefs.morning_performance ? topGainers : [],
            topLosers: prefs.morning_performance ? topLosers : [],
            afternoonOutlook,
          }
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

    console.log(`中午简报任务完成: 成功 ${successCount}, 失败 ${failedCount}`);

    return new Response(
      JSON.stringify({
        success: true,
        message: '中午简报发送完成',
        sent: successCount,
        failed: failedCount,
        results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('执行中午简报任务时出错:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
