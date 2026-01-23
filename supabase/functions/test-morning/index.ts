// 简化版 morning-brief 测试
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

  const results = {
    timestamp: new Date().toISOString(),
    steps: []
  };

  try {
    // Step 1: Get users with morning brief enabled
    const supabaseUrl = Deno.env.get('MORNING_BRIEF_SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('MORNING_BRIEF_SERVICE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    results.steps.push({ step: 1, action: 'Created Supabase client', status: 'OK' });

    // Step 2: Query users
    const { data: users, error } = await supabase
      .from('user_email_preferences')
      .select('user_id, enabled, email')
      .eq('enabled', true)
      .eq('morning_brief->>enabled', 'true')
      .limit(5);

    if (error) {
      results.steps.push({ step: 2, action: 'Query users', status: 'ERROR', error: error.message, code: error.code });
    } else {
      results.steps.push({ step: 2, action: 'Query users', status: 'OK', count: users?.length || 0 });
    }

    // Step 3: Test market-data function
    try {
      const marketDataResponse = await fetch(`${supabaseUrl}/functions/v1/market-data`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseServiceKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'batch_quotes', symbols: ['000001.SH'] }),
      });

      if (marketDataResponse.ok) {
        results.steps.push({ step: 3, action: 'Call market-data function', status: 'OK' });
      } else {
        const errorText = await marketDataResponse.text();
        results.steps.push({ step: 3, action: 'Call market-data function', status: 'ERROR', httpStatus: marketDataResponse.status, error: errorText });
      }
    } catch (fetchError) {
      results.steps.push({ step: 3, action: 'Call market-data function', status: 'ERROR', error: fetchError.message });
    }

    // Step 4: Test send-email function
    try {
      const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseServiceKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: 'test@example.com',
          subject: 'Test',
          type: 'alert',
          priority: 'low',
          data: {
            alert: {
              stockSymbol: 'TEST',
              stockName: 'Test',
              alertType: 'price_surge',
              severity: 'info',
              message: 'Test message',
              timestamp: new Date().toISOString()
            }
          }
        }),
      });

      if (emailResponse.ok) {
        results.steps.push({ step: 4, action: 'Call send-email function', status: 'OK' });
      } else {
        const errorText = await emailResponse.text();
        results.steps.push({ step: 4, action: 'Call send-email function', status: 'ERROR', httpStatus: emailResponse.status, error: errorText });
      }
    } catch (fetchError) {
      results.steps.push({ step: 4, action: 'Call send-email function', status: 'ERROR', error: fetchError.message });
    }

  } catch (error) {
    results.steps.push({ step: 'ERROR', action: 'Overall', status: 'ERROR', error: error.message, stack: error.stack });
  }

  return new Response(JSON.stringify(results, null, 2), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
