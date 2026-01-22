-- ============================================
-- Email Preferences Table Setup
-- 在 Supabase SQL Editor 中执行此脚本
-- ============================================

-- 1. 创建 user_email_preferences 表
CREATE TABLE IF NOT EXISTS user_email_preferences (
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

-- 2. 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS user_email_preferences_user_id_idx ON user_email_preferences(user_id);

-- 3. 启用行级安全策略 (RLS)
ALTER TABLE user_email_preferences ENABLE ROW LEVEL SECURITY;

-- 4. 删除已存在的策略（如果有的话）
DROP POLICY IF EXISTS "Users can view own email preferences" ON user_email_preferences;
DROP POLICY IF EXISTS "Users can insert own email preferences" ON user_email_preferences;
DROP POLICY IF EXISTS "Users can update own email preferences" ON user_email_preferences;

-- 5. 创建安全策略 - 用户只能访问自己的数据
CREATE POLICY "Users can view own email preferences"
  ON user_email_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own email preferences"
  ON user_email_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own email preferences"
  ON user_email_preferences FOR UPDATE
  USING (auth.uid() = user_id);

-- 6. 创建自动更新 updated_at 的函数
CREATE OR REPLACE FUNCTION update_user_email_preferences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 7. 删除已存在的触发器
DROP TRIGGER IF EXISTS update_user_email_preferences_updated_at ON user_email_preferences;

-- 8. 创建触发器
CREATE TRIGGER update_user_email_preferences_updated_at
  BEFORE UPDATE ON user_email_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_user_email_preferences_updated_at();

-- ============================================
-- 执行完成后，你应该看到 "Success" 消息
-- ============================================
