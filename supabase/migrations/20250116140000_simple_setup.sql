-- ============================================
-- 简化版部署 SQL - 分步执行
-- ============================================

-- 步骤 1: 创建辅助函数
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS '
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
';

-- 步骤 2: 创建 user_profiles 表
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  email text NOT NULL,
  role text DEFAULT 'user' NOT NULL CHECK (role IN ('admin', 'user')),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  last_login_at timestamp with time zone,
  UNIQUE(user_id)
);

-- 步骤 3: 添加外键
ALTER TABLE public.user_profiles
DROP CONSTRAINT IF EXISTS user_profiles_user_id_fkey;

ALTER TABLE public.user_profiles
ADD CONSTRAINT user_profiles_user_id_fkey
FOREIGN KEY (user_id)
REFERENCES auth.users(id)
ON DELETE CASCADE;

-- 步骤 4: 启用 RLS
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- 步骤 5: 删除旧策略
DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.user_profiles;

-- 步骤 6: 创建新策略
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

-- 步骤 7: 创建索引
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON public.user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON public.user_profiles(role);
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles(user_id);

-- 步骤 8: 创建触发器
DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER update_user_profiles_updated_at
BEFORE UPDATE ON public.user_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- 步骤 9: 添加通知设置字段
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS notifications_enabled boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS email_alerts_enabled boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS alert_frequency text DEFAULT 'important' CHECK (alert_frequency IN ('all', 'important', 'critical_only'));

-- 步骤 10: 创建股票提醒表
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

-- 步骤 11: 创建索引
CREATE INDEX IF NOT EXISTS idx_stock_alerts_user_id ON public.stock_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_stock_alerts_created_at ON public.stock_alerts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stock_alerts_is_read ON public.stock_alerts(is_read);
CREATE INDEX IF NOT EXISTS idx_stock_alerts_user_unread ON public.stock_alerts(user_id, is_read) WHERE is_read = false;

-- 步骤 12: 创建清理函数
CREATE OR REPLACE FUNCTION public.cleanup_old_alerts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS '
BEGIN
    DELETE FROM public.stock_alerts
    WHERE is_read = true
      AND read_at < now() - interval ''30 days'';
END;
';

-- 步骤 13: 创建获取未读数量函数
CREATE OR REPLACE FUNCTION public.get_unread_alert_count(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS '
DECLARE
    v_count integer;
BEGIN
    SELECT count(*) INTO v_count
    FROM public.stock_alerts
    WHERE user_id = p_user_id
      AND is_read = false;
    RETURN v_count;
END;
';

-- 步骤 14: 创建标记已读函数
CREATE OR REPLACE FUNCTION public.mark_alerts_read(p_user_id uuid, p_alert_ids uuid[])
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS '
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
';

-- 步骤 15: 创建标记全部已读函数
CREATE OR REPLACE FUNCTION public.mark_all_alerts_read(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS '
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
';

-- 步骤 16: 启用 stock_alerts RLS
ALTER TABLE public.stock_alerts ENABLE ROW LEVEL SECURITY;

-- 步骤 17: 删除旧策略
DROP POLICY IF EXISTS "Users can view own alerts" ON public.stock_alerts;
DROP POLICY IF EXISTS "Users can insert own alerts" ON public.stock_alerts;
DROP POLICY IF EXISTS "Users can update own alerts" ON public.stock_alerts;
DROP POLICY IF EXISTS "Users can delete own alerts" ON public.stock_alerts;
DROP POLICY IF EXISTS "Allow service role insert alerts" ON public.stock_alerts;

-- 步骤 18: 创建策略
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

-- 步骤 19: 创建监控日志表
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

-- 步骤 20: 创建日志函数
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
AS '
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
';

-- 步骤 21: 授权
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.stock_alerts TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_unread_alert_count(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_alerts_read(uuid, uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_all_alerts_read(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_old_alerts() TO authenticated;
GRANT SELECT ON public.monitor_logs TO authenticated;

-- 完成
SELECT '✅ 所有步骤完成！' AS status;
