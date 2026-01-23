// Send test email to a specific address
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('MORNING_BRIEF_SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('MORNING_BRIEF_SERVICE_KEY')!;

  // Get test email from request body
  const { testEmail } = await req.json();

  // Send test morning-brief email
  const testEmailData = {
    to: testEmail,
    subject: '📅 测试邮件 - 早市简报',
    type: 'morning_brief',
    priority: 'normal',
    data: {
      morningBrief: {
        date: new Date(),
        previousTradingDay: new Date().toISOString().split('T')[0],
        companyNews: [
          {
            title: '测试公司新闻',
            summary: '这是一条测试公司新闻，用于验证邮件系统是否正常工作。',
            relatedStocks: ['600519'],
            importance: 'high'
          }
        ],
        industryNews: [
          {
            title: '测试行业新闻',
            summary: '这是一条测试行业新闻，用于验证邮件系统功能。',
            industry: '测试行业',
            importance: 'medium'
          }
        ],
        usMarketNews: [
          {
            title: '美股隔夜测试新闻',
            summary: '这是一条美股隔夜测试新闻。',
            impact: '测试影响说明'
          }
        ],
        aiPrediction: {
          overallTrend: 'neutral',
          keyLevels: '测试关键点位',
          sectors: ['测试板块1', '测试板块2'],
          riskFactors: ['测试风险因素'],
          summary: '这是一封测试邮件，用于验证三次每日邮件系统是否正常工作。所有功能已部署完成，等待启用用户后即可正常运行。'
        }
      }
    }
  };

  const response = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseServiceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(testEmailData),
  });

  const result = await response.json();

  return new Response(JSON.stringify({
    success: response.ok,
    emailSentTo: testEmail,
    sendEmailResponse: result
  }, null, 2), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
