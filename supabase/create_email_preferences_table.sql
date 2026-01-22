-- ============================================
-- Email Preferences Table Setup
-- 在 Supabase Dashboard 的 SQL Editor 中执行此脚本
-- ============================================

-- 1. 创建扩展（如果尚未创建）
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. 创建邮件偏好表
CREATE TABLE IF NOT EXISTS public.user_email_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  enabled BOOLEAN DEFAULT false,
  email TEXT,
  alert_notifications JSONB DEFAULT '{"enabled":true,"minSeverity":"warning","stocks":[]}',
  daily_brief JSONB DEFAULT '{"enabled":false,"time":"17:00","timezone":"Asia/Shanghai","includeContent":{"watchlist":true,"alerts":true,"marketSummary":true,"technicalSignals":false}}',
  breaking_news JSONB DEFAULT '{"enabled":false,"quietHours":{"enabled":true,"start":"23:00","end":"07:00"},"categories":["macro_policy","industry_trend","company_fundamental"]}',
  frequency_limit JSONB DEFAULT '{"maxPerDay":20,"maxPerHour":5}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- 3. 创建索引
CREATE INDEX IF NOT EXISTS user_email_preferences_user_id_idx ON public.user_email_preferences(user_id);

-- 4. 启用 RLS (Row Level Security)
ALTER TABLE public.user_email_preferences ENABLE ROW LEVEL SECURITY;

-- 5. 删除旧策略（如果存在）
DROP POLICY IF EXISTS "Users can view own email preferences" ON public.user_email_preferences;
DROP POLICY IF EXISTS "Users can insert own email preferences" ON public.user_email_preferences;
DROP POLICY IF EXISTS "Users can update own email preferences" ON public.user_email_preferences;

-- 6. 创建 RLS 策略
CREATE POLICY "Users can view own email preferences"
  ON public.user_email_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own email preferences"
  ON public.user_email_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own email preferences"
  ON public.user_email_preferences FOR UPDATE
  USING (auth.uid() = user_id);

-- 7. 创建更新时间戳函数
CREATE OR REPLACE FUNCTION public.update_user_email_preferences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 8. 创建触发器
DROP TRIGGER IF EXISTS update_user_email_preferences_updated_at ON public.user_email_preferences;
CREATE TRIGGER update_user_email_preferences_updated_at
  BEFORE UPDATE ON public.user_email_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.update_user_email_preferences_updated_at();

-- 9. 授予权限
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.user_email_preferences TO authenticated;
GRANT SELECT ON public.user_email_preferences TO anon;

-- 完成
SELECT 'Email preferences table created successfully!' as status;
