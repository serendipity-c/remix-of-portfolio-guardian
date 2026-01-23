// Send test email function
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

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
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  const { data: { user } } = await supabase.auth.admin.listUsers();

  // Get the first user
  const firstUser = user?.[0];
  if (!firstUser) {
    return new Response(JSON.stringify({ success: false, error: 'No users found' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const userEmail = firstUser.email;
  const userId = firstUser.id;

  // Enable morning-brief for this user temporarily
  await supabase
    .from('user_email_preferences')
    .upsert({
      user_id: userId,
      enabled: true,
      email: userEmail,
      morning_brief: {
        enabled: true,
        time: '09:00',
        timezone: 'Asia/Shanghai',
        include_content: {
          company_news: true,
          industry_news: true,
          us_market_news: true,
          ai_prediction: true
        }
      },
      midday_review: {
        enabled: true,
        time: '12:00',
        timezone: 'Asia/Shanghai',
        include_content: {
          morning_performance: true,
          watchlist_trends: true,
          afternoon_outlook: true
        }
      },
      eod_summary: {
        enabled: true,
        time: '16:30',
        timezone: 'Asia/Shanghai',
        include_content: {
          full_day_recap: true,
          watchlist_summary: true,
          top_gainers_losers: true,
          trading_volume_analysis: true,
          tomorrow_outlook: true
        }
      }
    },
    { onConflict: 'user_id' }
  );

  // Trigger morning-brief
  const morningResponse = await fetch(`${supabaseUrl}/functions/v1/morning-brief`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseServiceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });

  const morningResult = await morningResponse.json();

  return new Response(JSON.stringify({
    success: true,
    user: {
      id: userId,
      email: userEmail
    },
    morningBrief: morningResult
  }, null, 2), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
