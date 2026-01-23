// Simple test to check environment variables
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

serve(async (req) => {
  const data = {
    SUPABASE_URL: Deno.env.get('SUPABASE_URL') || 'NOT_SET',
    ANON_KEY: Deno.env.get('ANON_KEY') ? 'SET' : 'NOT_SET',
    SERVICE_ROLE_KEY: Deno.env.get('SERVICE_ROLE_KEY') ? 'SET' : 'NOT_SET',
    ALL_ENV_KEYS: Array.from(Deno.env.keys()).slice(0, 20), // Show first 20 env var names
  };

  return new Response(JSON.stringify(data, null, 2), {
    headers: { 'Content-Type': 'application/json' },
  });
});
