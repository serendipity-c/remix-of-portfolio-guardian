-- Set default email preferences for new users
-- This ensures all users have email enabled by default upon registration

-- Update the user_email_preferences table to have default values
ALTER TABLE user_email_preferences
  ALTER COLUMN enabled SET DEFAULT true,
  ALTER COLUMN morning_brief SET DEFAULT '{"enabled":true,"time":"09:00","timezone":"Asia/Shanghai","include_content":{"company_news":true,"industry_news":true,"us_market_news":true,"ai_prediction":true}}'::jsonb,
  ALTER COLUMN midday_review SET DEFAULT '{"enabled":true,"time":"12:00","timezone":"Asia/Shanghai","include_content":{"morning_performance":true,"watchlist_trends":true,"afternoon_outlook":true}}'::jsonb,
  ALTER COLUMN eod_summary SET DEFAULT '{"enabled":true,"time":"16:30","timezone":"Asia/Shanghai","include_content":{"full_day_recap":true,"watchlist_summary":true,"top_gainers_losers":true,"trading_volume_analysis":true,"tomorrow_outlook":true}}'::jsonb,
  ALTER COLUMN alert_notifications SET DEFAULT '{"enabled":true,"minSeverity":"warning","stocks":[]}'::jsonb,
  ALTER COLUMN breaking_news SET DEFAULT '{"enabled":true,"categories":["macro_policy","industry_trend","company_fundamental"],"quiet_hours":{"enabled":true,"start":"23:00","end":"07:00"}}'::jsonb;

-- Add comment
COMMENT ON TABLE user_email_preferences IS 'User email preferences - all emails enabled by default for new users';
