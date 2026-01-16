-- ============================================
-- 云端监控和通知系统
-- ============================================

-- 1. 创建股票提醒表
CREATE TABLE IF NOT EXISTS public.stock_alerts (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    stock_symbol text NOT NULL,
    stock_name text,
    severity text NOT NULL CHECK (severity IN ('critical', 'warning', 'info')),
    message text NOT NULL,
    action text,
    confidence integer,
    urgency text CHECK (urgency IN ('immediate', 'today', 'week', 'none')),
    is_read boolean DEFAULT false,
    read_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- 添加索引
CREATE INDEX IF NOT EXISTS idx_stock_alerts_user_id ON public.stock_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_stock_alerts_created_at ON public.stock_alerts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stock_alerts_is_read ON public.stock_alerts(is_read);
CREATE INDEX IF NOT EXISTS idx_stock_alerts_user_unread ON public.stock_alerts(user_id, is_read) WHERE is_read = false;

-- 2. 修改 user_profiles 表，添加通知设置
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS notifications_enabled boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS email_alerts_enabled boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS alert_frequency text DEFAULT 'important' CHECK (alert_frequency IN ('all', 'important', 'critical_only'));

-- 3. 创建清理过期提醒的函数（保留最近30天的已读提醒）
CREATE OR REPLACE FUNCTION public.cleanup_old_alerts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- 删除30天前的已读提醒
    DELETE FROM public.stock_alerts
    WHERE is_read = true
      AND read_at < now() - interval '30 days';

    -- 如果用户的未读提醒超过100条，删除最旧的
    DELETE FROM public.stock_alerts
    WHERE id IN (
        SELECT id
        FROM public.stock_alerts
        WHERE is_read = false
        GROUP BY user_id
        HAVING count(*) > 100
        ORDER BY created_at
    );
END;
$$;

-- 4. 创建获取用户未读提醒数量的函数
CREATE OR REPLACE FUNCTION public.get_unread_alert_count(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_count integer;
BEGIN
    SELECT count(*) INTO v_count
    FROM public.stock_alerts
    WHERE user_id = p_user_id
      AND is_read = false;

    RETURN v_count;
END;
$$;

-- 5. 创建标记提醒为已读的函数
CREATE OR REPLACE FUNCTION public.mark_alerts_read(p_user_id uuid, p_alert_ids uuid[])
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_count integer;
BEGIN
    UPDATE public.stock_alerts
    SET is_read = true,
        read_at = now()
    WHERE user_id = p_user_id
      AND id = ANY(p_alert_ids)
      AND is_read = false;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN v_count;
END;
$$;

-- 6. 创建标记所有提醒为已读的函数
CREATE OR REPLACE FUNCTION public.mark_all_alerts_read(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_count integer;
BEGIN
    UPDATE public.stock_alerts
    SET is_read = true,
        read_at = now()
    WHERE user_id = p_user_id
      AND is_read = false;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN v_count;
END;
$$;

-- 7. RLS 策略
ALTER TABLE public.stock_alerts ENABLE ROW LEVEL SECURITY;

-- 用户只能查看自己的提醒
CREATE POLICY "Users can view own alerts"
ON public.stock_alerts FOR SELECT
USING (auth.uid() = user_id);

-- 用户可以插入自己的提醒（供 Edge Function 使用）
CREATE POLICY "Users can insert own alerts"
ON public.stock_alerts FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- 用户可以更新自己的提醒
CREATE POLICY "Users can update own alerts"
ON public.stock_alerts FOR UPDATE
USING (auth.uid() = user_id);

-- 用户可以删除自己的提醒
CREATE POLICY "Users can delete own alerts"
ON public.stock_alerts FOR DELETE
USING (auth.uid() = user_id);

-- 允许 Edge Function（使用 service role）插入提醒
CREATE POLICY "Allow service role insert alerts"
ON public.stock_alerts FOR INSERT
TO authenticated
WITH CHECK (true);

-- 8. 创建监控日志表
CREATE TABLE IF NOT EXISTS public.monitor_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    monitored_at timestamp with time zone DEFAULT now() NOT NULL,
    users_monitored integer NOT NULL,
    alerts_generated integer NOT NULL,
    emails_sent integer DEFAULT 0,
    duration_ms integer,
    error_message text,
    is_trading_hours boolean NOT NULL
);

-- 添加索引
CREATE INDEX IF NOT EXISTS idx_monitor_logs_monitored_at ON public.monitor_logs(monitored_at DESC);

-- 9. 创建记录监控日志的函数
CREATE OR REPLACE FUNCTION public.log_monitor_run(
    p_users_monitored integer,
    p_alerts_generated integer,
    p_emails_sent integer DEFAULT 0,
    p_duration_ms integer DEFAULT null,
    p_error_message text DEFAULT null,
    p_is_trading_hours boolean DEFAULT true
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_log_id uuid;
BEGIN
    INSERT INTO public.monitor_logs (
        users_monitored,
        alerts_generated,
        emails_sent,
        duration_ms,
        error_message,
        is_trading_hours
    )
    VALUES (
        p_users_monitored,
        p_alerts_generated,
        p_emails_sent,
        p_duration_ms,
        p_error_message,
        p_is_trading_hours
    )
    RETURNING id INTO v_log_id;

    RETURN v_log_id;
END;
$$;

-- 10. 授权
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.stock_alerts TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_unread_alert_count(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_alerts_read(uuid, uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_all_alerts_read(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_old_alerts() TO authenticated;
GRANT SELECT ON public.monitor_logs TO authenticated;

-- 11. 创建定时清理任务（每天凌晨2点）
-- 注意：这需要 pg_cron 扩展，如果未启用需要先启用
-- SELECT cron.schedule('cleanup-alerts', '0 2 * * *', 'SELECT public.cleanup_old_alerts();');

COMMENT ON TABLE public.stock_alerts IS '股票提醒表，存储 AI 分析生成的操作建议';
COMMENT ON TABLE public.monitor_logs IS '监控日志表，记录每次云端监控执行的详细信息';
COMMENT ON FUNCTION public.get_unread_alert_count(uuid) IS '获取用户未读提醒数量';
COMMENT ON FUNCTION public.mark_alerts_read(uuid, uuid[]) IS '标记指定提醒为已读';
COMMENT ON FUNCTION public.mark_all_alerts_read(uuid) IS '标记用户所有提醒为已读';
COMMENT ON FUNCTION public.cleanup_old_alerts() IS '清理过期的提醒';
COMMENT ON FUNCTION public.log_monitor_run(integer, integer, integer, integer, text, boolean) IS '记录监控运行日志';
