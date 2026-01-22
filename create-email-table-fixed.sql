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

-- Drop policies if they exist
DROP POLICY IF EXISTS "Users can view own email preferences" ON user_email_preferences;
DROP POLICY IF EXISTS "Users can insert own email preferences" ON user_email_preferences;
DROP POLICY IF EXISTS "Users can update own email preferences" ON user_email_preferences;

-- Create policies
CREATE POLICY "Users can view own email preferences"
  ON user_email_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own email preferences"
  ON user_email_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own email preferences"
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

-- Drop trigger if exists
DROP TRIGGER IF EXISTS update_user_email_preferences_updated_at ON user_email_preferences;

-- Create trigger
CREATE TRIGGER update_user_email_preferences_updated_at
  BEFORE UPDATE ON user_email_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_user_email_preferences_updated_at();
