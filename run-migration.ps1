$env:SUPABASE_ACCESS_TOKEN = "sbp_800f512c0447fc5d678b158681a8483b75993caa"
Set-Location "C:\Users\86151\remix-of-portfolio-guardian"

$sql = @"
ALTER TABLE user_email_preferences
ADD COLUMN IF NOT EXISTS morning_brief JSONB DEFAULT '{"enabled":false,"time":"09:00","timezone":"Asia/Shanghai","include_content":{"company_news":true,"industry_news":true,"us_market_news":true,"ai_prediction":true}}'::jsonb,
ADD COLUMN IF NOT EXISTS midday_review JSONB DEFAULT '{"enabled":false,"time":"12:00","timezone":"Asia/Shanghai","include_content":{"morning_performance":true,"watchlist_trends":true,"afternoon_outlook":true}}'::jsonb,
ADD COLUMN IF NOT EXISTS eod_summary JSONB DEFAULT '{"enabled":false,"time":"16:30","timezone":"Asia/Shanghai","include_content":{"full_day_recap":true,"watchlist_summary":true,"top_gainers_losers":true,"trading_volume_analysis":true,"tomorrow_outlook":true}}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_user_email_preferences_morning_brief
ON user_email_preferences USING GIN (morning_brief jsonb_path_ops);

CREATE INDEX IF NOT EXISTS idx_user_email_preferences_midday_review
ON user_email_preferences USING GIN (midday_review jsonb_path_ops);

CREATE INDEX IF NOT EXISTS idx_user_email_preferences_eod_summary
ON user_email_preferences USING GIN (eod_summary jsonb_path_ops);

COMMENT ON COLUMN user_email_preferences.morning_brief IS '早上9点邮件配置：新闻摘要+预测';
COMMENT ON COLUMN user_email_preferences.midday_review IS '中午12点邮件配置：上午行情回顾';
COMMENT ON COLUMN user_email_preferences.eod_summary IS '下午4点半邮件配置：全天复盘';
"@

$sql | & "C:\Users\86151\.supabase\supabase.exe" db remote execute --linked
