// Diagnostic test function
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const results = {
    step1_env_vars: {},
    step2_supabase_client: {},
    step3_database_query: {},
    step4_send_email: {},
  };

  try {
    // Step 1: Check environment variables
    results.step1_env_vars = {
      MORNING_BRIEF_SUPABASE_URL: Deno.env.get('MORNING_BRIEF_SUPABASE_URL') ? 'SET' : 'NOT_SET',
      MORNING_BRIEF_ANON_KEY: Deno.env.get('MORNING_BRIEF_ANON_KEY') ? 'SET' : 'NOT_SET',
      MORNING_BRIEF_SERVICE_KEY: Deno.env.get('MORNING_BRIEF_SERVICE_KEY') ? 'SET' : 'NOT_SET',
      status: 'PASS'
    };

    // Step 2: Try to create Supabase client
    const supabaseUrl = Deno.env.get('MORNING_BRIEF_SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('MORNING_BRIEF_ANON_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    results.step2_supabase_client = { status: 'PASS', message: 'Client created successfully' };

    // Step 3: Try database query
    const { data, error } = await supabase
      .from('user_email_preferences')
      .select('user_id, enabled')
      .limit(1);

    if (error) {
      results.step3_database_query = {
        status: 'FAIL',
        error: error.message,
        code: error.code,
        hint: error.hint
      };
    } else {
      results.step3_database_query = {
        status: 'PASS',
        message: 'Query successful',
        rowCount: data?.length || 0
      };
    }

    // Step 4: Try to call send-email function
    const supabaseServiceKey = Deno.env.get('MORNING_BRIEF_SERVICE_KEY')!;

    try {
      const testResponse = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseServiceKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: 'test@example.com',
          subject: 'Test Email',
          type: 'alert',
          priority: 'low',
          data: {
            alert: {
              stockSymbol: 'TEST',
              stockName: 'Test Stock',
              alertType: 'price_surge',
              severity: 'info',
              message: 'Test message',
              timestamp: new Date().toISOString()
            }
          }
        }),
      });

      if (testResponse.ok) {
        results.step4_send_email = { status: 'PASS', message: 'send-email function accessible' };
      } else {
        const errorText = await testResponse.text();
        results.step4_send_email = {
          status: 'FAIL',
          httpStatus: testResponse.status,
          error: errorText
        };
      }
    } catch (fetchError) {
      results.step4_send_email = {
        status: 'FAIL',
        error: fetchError.message
      };
    }

  } catch (error) {
    return new Response(JSON.stringify({
      error: error.message,
      stack: error.stack
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500
    });
  }

  return new Response(JSON.stringify(results, null, 2), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
