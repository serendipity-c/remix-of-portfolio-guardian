// Simple test - just check env vars and database
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

serve(async (req) => {
  const results = {
    timestamp: new Date().toISOString(),
    tests: []
  };

  // Test 1: Check environment variables
  const envTest = {
    name: 'Environment Variables',
    MORNING_BRIEF_SUPABASE_URL: Deno.env.get('MORNING_BRIEF_SUPABASE_URL')?.substring(0, 50) + '...' || 'NOT_SET',
    MORNING_BRIEF_ANON_KEY: Deno.env.get('MORNING_BRIEF_ANON_KEY') ? 'SET (length: ' + Deno.env.get('MORNING_BRIEF_ANON_KEY')!.length + ')' : 'NOT_SET',
    MORNING_BRIEF_SERVICE_KEY: Deno.env.get('MORNING_BRIEF_SERVICE_KEY') ? 'SET (length: ' + Deno.env.get('MORNING_BRIEF_SERVICE_KEY')!.length + ')' : 'NOT_SET',
  };
  results.tests.push(envTest);

  // Test 2: Create Supabase client
  try {
    const supabaseUrl = Deno.env.get('MORNING_BRIEF_SUPABASE_URL');
    const supabaseKey = Deno.env.get('MORNING_BRIEF_ANON_KEY');

    if (!supabaseUrl || !supabaseKey) {
      results.tests.push({ name: 'Supabase Client', status: 'FAIL', error: 'Missing env vars' });
    } else {
      const supabase = createClient(supabaseUrl, supabaseKey);
      results.tests.push({ name: 'Supabase Client', status: 'OK', url: supabaseUrl });

      // Test 3: Simple database query
      try {
        const { data, error } = await supabase
          .from('user_email_preferences')
          .select('count')
          .limit(1);

        if (error) {
          results.tests.push({ name: 'Database Query', status: 'FAIL', error: error.message, code: error.code });
        } else {
          results.tests.push({ name: 'Database Query', status: 'OK', result: 'Query executed' });
        }
      } catch (dbError) {
        results.tests.push({ name: 'Database Query', status: 'ERROR', error: dbError.message });
      }
    }
  } catch (clientError) {
    results.tests.push({ name: 'Supabase Client', status: 'ERROR', error: clientError.message });
  }

  // Test 4: Check specific env vars
  const specificEnvs = {
    'MORNING_BRIEF_SUPABASE_URL': Deno.env.get('MORNING_BRIEF_SUPABASE_URL') ? 'SET' : 'NOT_SET',
    'MORNING_BRIEF_ANON_KEY': Deno.env.get('MORNING_BRIEF_ANON_KEY') ? 'SET' : 'NOT_SET',
    'MORNING_BRIEF_SERVICE_KEY': Deno.env.get('MORNING_BRIEF_SERVICE_KEY') ? 'SET' : 'NOT_SET',
  };
  results.tests.push({ name: 'Environment Check', vars: specificEnvs });

  return new Response(JSON.stringify(results, null, 2), {
    headers: { 'Content-Type': 'application/json' },
  });
});
