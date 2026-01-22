/**
 * 创建邮件偏好表
 */

const SUPABASE_URL = 'https://ayjxvejaztusajdntbkh.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphem11c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQzMTE2OSwiZXhwIjoyMDg0MDA3MTY5fQ.vIQWqEXqLrIHr8wAwPPPDcyLJPdQ6z6H5DQZNFqJhVo';

const createTableSQL = `
-- Create user_email_preferences table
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

-- Create index
CREATE INDEX IF NOT EXISTS user_email_preferences_user_id_idx ON user_email_preferences(user_id);

-- Enable RLS
ALTER TABLE user_email_preferences ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY IF NOT EXISTS "Users can view own email preferences"
  ON user_email_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can insert own email preferences"
  ON user_email_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can update own email preferences"
  ON user_email_preferences FOR UPDATE
  USING (auth.uid() = user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_user_email_preferences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS update_user_email_preferences_updated_at ON user_email_preferences;
CREATE TRIGGER update_user_email_preferences_updated_at
  BEFORE UPDATE ON user_email_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_user_email_preferences_updated_at();
`;

console.log('🔧 创建邮件偏好表...\n');

async function createTable() {
  try {
    // 使用 Supabase REST API 执行 SQL
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/json',
        'apikey': SUPABASE_SERVICE_KEY,
      },
      body: JSON.stringify({
        sql: createTableSQL
      }),
    });

    if (response.ok) {
      console.log('✅ 邮件偏好表创建成功！\n');
      return true;
    } else {
      const error = await response.json();
      console.log('❌ 创建失败');
      console.log('错误信息:', error);
      console.log('\n请手动在 Supabase Dashboard 中执行以下 SQL:\n');
      console.log(createTableSQL);
      return false;
    }
  } catch (error) {
    console.log('❌ 发生错误:', error.message);
    console.log('\n请手动在 Supabase Dashboard 中执行以下 SQL:\n');
    console.log(createTableSQL);
    return false;
  }
}

async function checkTable() {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/user_email_preferences?select=*&limit=1`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/json',
        'apikey': SUPABASE_SERVICE_KEY,
      },
    });

    if (response.ok) {
      console.log('✅ 表已存在，无需创建\n');
      return true;
    } else if (response.status === 404) {
      console.log('📝 表不存在，开始创建...\n');
      return await createTable();
    } else {
      console.log('❌ 检查表时出错');
      return await createTable();
    }
  } catch (error) {
    console.log('⚠️  无法检查表，尝试创建...');
    return await createTable();
  }
}

checkTable().then(success => {
  if (success) {
    console.log('✅ 设置完成！');
    console.log('\n现在可以在应用中保存邮件设置了。');
  } else {
    console.log('\n📝 手动创建步骤:');
    console.log('1. 访问: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/sql');
    console.log('2. 点击 "New Query"');
    console.log('3. 粘贴上面显示的 SQL 语句');
    console.log('4. 点击 "Run" 执行\n');
  }
});
