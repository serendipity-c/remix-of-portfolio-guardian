// 最简单的测试函数
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

serve(async (req) => {
  return new Response(JSON.stringify({
    message: "Hello from simple-test!",
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.url
  }, null, 2), {
    headers: { 'Content-Type': 'application/json' },
  });
});
