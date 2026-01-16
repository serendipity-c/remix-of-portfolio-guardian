-- ============================================
-- 完整部署脚本 - 按正确顺序执行
-- ============================================

-- ============================================
-- 第 0 部分：创建必要的辅助函数
-- ============================================

-- 创建更新 updated_at 字段的触发器函数
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================
-- 第一部分：创建 user_profiles 表（如果不存在）
-- ============================================

CREATE TABLE IF NOT EXISTS public.user_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  email text NOT NULL,
  role text DEFAULT 'user' NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  last_login_at timestamp with time zone,
  UNIQUE(user_id)
);

-- 添加外键约束
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'user_profiles_user_id_fkey'
  ) THEN
    ALTER TABLE public.user_profiles
    ADD CONSTRAINT user_profiles_user_id_fkey
    FOREIGN KEY (user_id)
    REFERENCES auth.users(id)
    ON DELETE CASCADE;
  END IF;
END $$;

-- 添加角色约束
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'user_profiles_role_check'
  ) THEN
    ALTER TABLE public.user_profiles
    ADD CONSTRAINT user_profiles_role_check
    CHECK (role IN ('admin', 'user'));
  END IF;
END $$;

-- 启用 RLS
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- 删除旧策略
DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.user_profiles;

-- 创建策略
CREATE POLICY "Users can view own profile"
ON public.user_profiles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile"
ON public.user_profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles"
ON public.user_profiles FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
    AND up.role = 'admin'
  )
);

CREATE POLICY "Admins can update all profiles"
ON public.user_profiles FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_profiles up
    WHERE up.user_id = auth.uid()
    AND up.role = 'admin'
  )
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON public.user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON public.user_profiles(role);
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles(user_id);

-- 触发器
DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER update_user_profiles_updated_at
BEFORE UPDATE ON public.user_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- 第二部分：添加通知设置字段到 user_profiles
-- ============================================

ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS notifications_enabled boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS email_alerts_enabled boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS alert_frequency text DEFAULT 'important' CHECK (alert_frequency IN ('all', 'important', 'critical_only'));

-- ============================================
-- 第三部分：创建股票提醒表
-- ============================================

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

-- 索引
CREATE INDEX IF NOT EXISTS idx_stock_alerts_user_id ON public.stock_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_stock_alerts_created_at ON public.stock_alerts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stock_alerts_is_read ON public.stock_alerts(is_read);
CREATE INDEX IF NOT EXISTS idx_stock_alerts_user_unread ON public.stock_alerts(user_id, is_read) WHERE is_read = false;

-- ============================================
-- 第四部分：创建清理过期提醒的函数
-- ============================================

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

-- ============================================
-- 第五部分：创建获取未读提醒数量的函数
-- ============================================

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

-- ============================================
-- 第六部分：创建标记提醒为已读的函数
-- ============================================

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

-- ============================================
-- 第七部分：创建标记所有提醒为已读的函数
-- ============================================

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

-- ============================================
-- 第八部分：stock_alerts 表的 RLS 策略
-- ============================================

ALTER TABLE public.stock_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own alerts" ON public.stock_alerts;
DROP POLICY IF EXISTS "Users can insert own alerts" ON public.stock_alerts;
DROP POLICY IF EXISTS "Users can update own alerts" ON public.stock_alerts;
DROP POLICY IF EXISTS "Users can delete own alerts" ON public.stock_alerts;
DROP POLICY IF EXISTS "Allow service role insert alerts" ON public.stock_alerts;

CREATE POLICY "Users can view own alerts"
ON public.stock_alerts FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own alerts"
ON public.stock_alerts FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own alerts"
ON public.stock_alerts FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own alerts"
ON public.stock_alerts FOR DELETE
USING (auth.uid() = user_id);

CREATE POLICY "Allow service role insert alerts"
ON public.stock_alerts FOR INSERT
TO authenticated
WITH CHECK (true);

-- ============================================
-- 第九部分：创建监控日志表
-- ============================================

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

CREATE INDEX IF NOT EXISTS idx_monitor_logs_monitored_at ON public.monitor_logs(monitored_at DESC);

-- ============================================
-- 第十部分：创建记录监控日志的函数
-- ============================================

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

-- ============================================
-- 第十一部分：授权
-- ============================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.stock_alerts TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_unread_alert_count(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_alerts_read(uuid, uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_all_alerts_read(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_old_alerts() TO authenticated;
GRANT SELECT ON public.monitor_logs TO authenticated;

-- ============================================
-- 第十二部分：添加注释
-- ============================================

COMMENT ON TABLE public.stock_alerts IS '股票提醒表，存储 AI 分析生成的操作建议';
COMMENT ON TABLE public.monitor_logs IS '监控日志表，记录每次云端监控执行的详细信息';
COMMENT ON FUNCTION public.get_unread_alert_count(uuid) IS '获取用户未读提醒数量';
COMMENT ON FUNCTION public.mark_alerts_read(uuid, uuid[]) IS '标记指定提醒为已读';
COMMENT ON FUNCTION public.mark_all_alerts_read(uuid) IS '标记用户所有提醒为已读';
COMMENT ON FUNCTION public.cleanup_old_alerts() IS '清理过期的提醒';
COMMENT ON FUNCTION public.log_monitor_run(integer, integer, integer, integer, text, boolean) IS '记录监控运行日志';

-- ============================================
-- 完成！
-- ============================================

SELECT '✅ 数据库设置完成！' AS status;
