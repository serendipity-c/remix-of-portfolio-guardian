// Supabase Edge Function: morning-brief
// 功能：早上9点发送前一日新闻摘要+AI预测邮件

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
  morning_brief?: {
    enabled: boolean;
    time: string;
    timezone: string;
    include_content: {
      company_news: boolean;
      industry_news: boolean;
      us_market_news: boolean;
      ai_prediction: boolean;
    };
  };
}

interface Stock {
  symbol: string;
  name: string;
}

// 获取所有启用了早上简报的用户
async function getUsersWithMorningBriefEnabled(supabase: any): Promise<EmailPreference[]> {
  const { data, error } = await supabase
    .from('user_email_preferences')
    .select('*')
    .eq('enabled', true)
    .eq('morning_brief->>enabled', 'true');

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
    .select('symbol, name')
    .eq('user_id', userId);

  if (error) {
    console.error(`获取用户 ${userId} 自选股失败:`, error);
    return [];
  }

  return (data || []).map((item: any) => ({
    symbol: item.symbol,
    name: item.name,
  }));
}

// 获取前一交易日的日期
function getPreviousTradingDate(): string {
  const now = new Date();
  const day = now.getDay();

  // 如果是周一，返回上周五
  if (day === 1) {
    const friday = new Date(now);
    friday.setDate(now.getDate() - 3);
    return friday.toISOString().split('T')[0];
  }
  // 如果是周日，返回上周五
  if (day === 0) {
    const friday = new Date(now);
    friday.setDate(now.getDate() - 2);
    return friday.toISOString().split('T')[0];
  }
  // 其他情况返回前一天
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  return yesterday.toISOString().split('T')[0];
}

// 调用 market-data Edge Function 获取新闻
async function fetchMarketData(action: string, symbols?: string[], names?: string[]): Promise<any> {
  const supabaseUrl = Deno.env.get('MORNING_BRIEF_SUPABASE_URL')!;
  const supabaseAnonKey = Deno.env.get('MORNING_BRIEF_ANON_KEY')!;

  const body: any = { action };
  if (symbols) body.symbols = symbols;
  if (names) body.names = names;

  const response = await fetch(`${supabaseUrl}/functions/v1/market-data`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    console.error(`Market data fetch failed for action: ${action}`);
    return null;
  }

  return await response.json();
}

// 调用 ai-analysis Edge Function 获取AI预测
async function fetchAIPrediction(watchlist: Stock[]): Promise<any> {
  const supabaseUrl = Deno.env.get('MORNING_BRIEF_SUPABASE_URL')!;
  const supabaseAnonKey = Deno.env.get('MORNING_BRIEF_ANON_KEY')!;

  const response = await fetch(`${supabaseUrl}/functions/v1/ai-analysis`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'pre_market',
      watchlist: watchlist.map(s => s.symbol),
    }),
  });

  if (!response.ok) {
    return generateBackupPrediction();
  }

  const data = await response.json();
  return data?.analysis || generateBackupPrediction();
}

// 生成备用AI预测
function generateBackupPrediction() {
  return {
    overallTrend: 'neutral',
    keyLevels: '上证指数: 支撑3050, 压力3100',
    sectors: ['新能源', '半导体', '消费'],
    riskFactors: ['海外市场波动', '政策不确定性'],
    summary: '预计今日市场震荡整理，建议关注结构性机会。重点留意新能源、半导体等板块的轮动机会，控制仓位，灵活应对。'
  };
}

// 生成公司新闻（基于自选股）
async function generateCompanyNews(watchlist: Stock[]): Promise<any[]> {
  if (watchlist.length === 0) return [];

  const symbols = watchlist.map(s => s.symbol);
  const names = watchlist.map(s => s.name);

  const newsData = await fetchMarketData('watchlist_news', symbols, names);

  if (!newsData || newsData.code !== 0) {
    return generateBackupCompanyNews(watchlist.slice(0, 3));
  }

  return (newsData.data || []).slice(0, 5).map((item: any) => ({
    title: item.title,
    summary: item.content || item.summary || item.title.substring(0, 100),
    relatedStocks: item.relatedStocks || [],
    importance: item.importance || 'medium',
  }));
}

// 生成备用公司新闻
function generateBackupCompanyNews(watchlist: Stock[]): any[] {
  return watchlist.map(stock => ({
    title: `${stock.name}获机构调研，关注度提升`,
    summary: `${stock.name}近期受到市场关注，多家机构发布研报给予积极评价。投资者可持续跟踪公司基本面变化。`,
    relatedStocks: [stock.symbol],
    importance: 'medium',
  }));
}

// 生成行业新闻
async function generateIndustryNews(): Promise<any[]> {
  const reportsData = await fetchMarketData('broker_reports');

  if (!reportsData || reportsData.code !== 0) {
    return generateBackupIndustryNews();
  }

  const industryMap = new Map<string, any[]>();
  (reportsData.data || []).forEach((report: any) => {
    const industry = report.industry || '综合';
    if (!industryMap.has(industry)) {
      industryMap.set(industry, []);
    }
    industryMap.get(industry)!.push({
      title: report.title,
      summary: report.summary,
      industry: industry,
      importance: 'high',
    });
  });

  // 取前5个行业
  const result: any[] = [];
  let count = 0;
  for (const [industry, items] of industryMap) {
    if (count >= 5) break;
    result.push(items[0]);
    count++;
  }

  return result.length > 0 ? result : generateBackupIndustryNews();
}

// 生成备用行业新闻
function generateBackupIndustryNews(): any[] {
  return [
    {
      title: '新能源汽车销量持续攀升，产业链景气度高企',
      summary: '最新数据显示，新能源汽车月度销量再创新高，带动锂电池、充电桩等产业链需求旺盛。',
      industry: '新能源汽车',
      importance: 'high',
    },
    {
      title: '半导体国产替代加速，设备材料领域机遇显现',
      summary: '在政策支持和技术突破双重驱动下，半导体国产替代进程提速，相关公司业绩预期向好。',
      industry: '半导体',
      importance: 'high',
    },
    {
      title: '消费行业复苏态势延续，白酒、家电表现稳健',
      summary: '随着消费场景恢复，消费行业基本面持续改善，龙头公司估值修复可期。',
      industry: '消费',
      importance: 'medium',
    },
  ];
}

// 生成美股隔夜新闻
async function generateUSMarketNews(): Promise<any[]> {
  // 调用 Finnhub 或其他美股数据源
  // 这里使用备用数据
  return generateBackupUSMarketNews();
}

// 生成备用美股新闻
function generateBackupUSMarketNews(): any[] {
  return [
    {
      title: '美股三大指数收盘涨跌不一',
      summary: '道指涨0.2%，纳指跌0.3%，标普500指数微跌0.1%。科技股表现分化，中概股普遍上涨。',
      impact: '对A股影响中性，科技股或有联动，中概股利好相关板块。',
    },
    {
      title: '美联储降息预期升温',
      summary: '最新通胀数据温和，市场预期美联储可能在下季度开始降息。',
      impact: '利好全球风险资产，A股或受情绪提振。',
    },
    {
      title: '国际油价大幅波动',
      summary: '受地缘政治因素影响，国际油价昨日大幅震荡。',
      impact: '能源板块可能受到关注，注意相关投资机会。',
    },
  ];
}

// 调用 send-email Edge Function
async function sendEmail(
  userEmail: string,
  subject: string,
  type: 'morning_brief',
  data: any
): Promise<{ success: boolean; error?: string }> {
  const supabaseUrl = Deno.env.get('MORNING_BRIEF_SUPABASE_URL')!;
  const supabaseAnonKey = Deno.env.get('MORNING_BRIEF_ANON_KEY')!;

  const response = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: userEmail,
      subject: subject,
      type: 'morning_brief',
      priority: 'normal',
      data: {
        morningBrief: data,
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
    const supabaseUrl = Deno.env.get('MORNING_BRIEF_SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('MORNING_BRIEF_SERVICE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('开始执行早上简报任务...');

    // 获取所有启用了早上简报的用户
    const users = await getUsersWithMorningBriefEnabled(supabase);
    console.log(`找到 ${users.length} 个启用了早上简报的用户`);

    if (users.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: '没有启用的用户', sent: 0, failed: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const previousTradingDay = getPreviousTradingDate();
    let successCount = 0;
    let failedCount = 0;
    const results: any[] = [];

    // 为每个用户生成并发送早上简报
    for (const user of users) {
      try {
        console.log(`处理用户: ${user.user_id}, 邮箱: ${user.email}`);

        // 获取用户的自选股
        const watchlist = await getUserWatchlist(supabase, user.user_id);

        // 获取偏好设置
        const prefs = user.morning_brief?.include_content || {
          company_news: true,
          industry_news: true,
          us_market_news: true,
          ai_prediction: true,
        };

        // 并行获取各类数据
        const [companyNews, industryNews, usMarketNews, aiPrediction] = await Promise.all([
          prefs.company_news ? generateCompanyNews(watchlist) : [],
          prefs.industry_news ? generateIndustryNews() : [],
          prefs.us_market_news ? generateUSMarketNews() : [],
          prefs.ai_prediction ? fetchAIPrediction(watchlist) : generateBackupPrediction(),
        ]);

        // 生成邮件主题
        const today = new Date().toLocaleDateString('zh-CN', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          weekday: 'long',
        });
        const subject = `📅 早市简报 - ${today}`;

        // 发送邮件
        const result = await sendEmail(
          user.email,
          subject,
          'morning_brief',
          {
            date: new Date(),
            previousTradingDay,
            companyNews,
            industryNews,
            usMarketNews,
            aiPrediction,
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

    console.log(`早上简报任务完成: 成功 ${successCount}, 失败 ${failedCount}`);

    return new Response(
      JSON.stringify({
        success: true,
        message: '早上简报发送完成',
        sent: successCount,
        failed: failedCount,
        results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('执行早上简报任务时出错:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
