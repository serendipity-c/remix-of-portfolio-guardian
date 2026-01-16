-- ============================================
-- 定时任务配置（需要 pg_cron 扩展）
-- ============================================

-- 启用 pg_cron 扩展
CREATE EXTENSION IF NOT EXISTS pg_cron SCHEMA public;

-- 注意：这些任务需要 Supabase 项目支持 pg_cron
-- 某些 Supabase 计划可能不支持 pg_cron，这种情况下需要使用外部 cron 服务

-- 1. 云端监控任务 - 每隔15分钟执行一次
-- 触发 scheduled-monitor Edge Function
SELECT cron.schedule(
  'stock-monitor-15min',
  '*/15 * * * *',
  $$
  SELECT
    net.http_post(
      url := (SELECT current_setting('app.supabase_url') || '/functions/v1/scheduled-monitor'),
      headers := '{"Content-Type": "application/json", "Authorization": "Bearer " || current_setting('app.service_role_key')}'::jsonb,
      body := '{}'::jsonb
    );
  $$
);

-- 2. 清理过期提醒 - 每天凌晨2点执行
SELECT cron.schedule(
  'cleanup-old-alerts',
  '0 2 * * *',
  $$SELECT public.cleanup_old_alerts();$$
);

-- 3. 生成每日监控报告 - 每天晚上10点执行
-- 可以添加生成日报表的函数
-- SELECT cron.schedule(
--   'daily-monitor-report',
--   '0 22 * * *',
--   $$SELECT public.generate_daily_report();$$
-- );

-- 查看所有定时任务
-- SELECT * FROM cron.job;

-- 删除任务（如果需要）
-- SELECT cron.unschedule('stock-monitor-15min');
-- SELECT cron.unschedule('cleanup-old-alerts');

COMMENT ON FUNCTION cron.schedule IS 'pg_cron 定时任务调度函数';

-- ============================================
-- 备用方案：使用 pg_net 手动触发
-- ============================================

-- 如果 pg_cron 不可用，可以启用 pg_net 扩展并使用以下方法
-- 需要在 Supabase Dashboard 中手动启用 pg_net 扩展

-- CREATE EXTENSION IF NOT EXISTS pg_net SCHEMA public;

-- 创建手动触发函数
CREATE OR REPLACE FUNCTION public.trigger_stock_monitor()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_supabase_url text;
  v_service_role_key text;
  v_result jsonb;
BEGIN
  -- 获取配置
  v_supabase_url := current_setting('app.supabase_url', true);
  v_service_role_key := current_setting('app.service_role_key', true);

  IF v_supabase_url IS NULL OR v_service_role_key IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Missing configuration'
    );
  END IF;

  -- 调用 Edge Function
  SELECT content INTO v_result
  FROM net.http_post(
    url := v_supabase_url || '/functions/v1/scheduled-monitor',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_service_role_key
    ),
    body := jsonb_build_object()
  );

  RETURN v_result;
END;
$$;

-- 授权
GRANT EXECUTE ON FUNCTION public.trigger_stock_monitor() TO authenticated;

COMMENT ON FUNCTION public.trigger_stock_monitor() IS '手动触发股票监控任务的函数';

-- ============================================
-- 使用说明
-- ============================================

-- 方式1：使用 pg_cron（推荐，如果支持）
-- 1. 在 Supabase Dashboard -> Database -> Extensions 中启用 pg_cron
-- 2. 执行上面的 cron.schedule() 语句
-- 3. 监控将自动按计划运行

-- 方式2：使用外部 cron 服务（GitHub Actions / Vercel Cron）
-- 1. 部署 Edge Functions
-- 2. 在外部服务配置定时任务，调用 trigger_stock_monitor() 函数
-- 3. 示例 curl 命令：
--    curl -X POST 'https://your-project.supabase.co/rest/v1/rpc/trigger_stock_monitor' \
--      -H 'apikey: YOUR_ANON_KEY' \
--      -H 'Authorization: Bearer YOUR_ANON_KEY'

-- 方式3：手动触发
-- 直接调用 trigger_stock_monitor() 函数
-- SELECT public.trigger_stock_monitor();
