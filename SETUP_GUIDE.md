# 三次每日邮件系统 - 完整配置指南

## ✅ 已完成
- 三个 Edge Functions 已成功部署
  - `morning-brief` (早上9点)
  - `midday-review` (中午12点)
  - `eod-summary` (下午4点半)

## 📋 剩余配置步骤

### 1. 数据库迁移（必需）

在 Supabase SQL Editor 中执行：

**URL**: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/sql/new

**SQL 内容**:
```sql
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
```

### 2. 设置环境变量

#### 您项目的 API 密钥（已自动获取）：
- **SUPABASE_URL**: `https://ayjxvejaztusajdntbkh.supabase.co`
- **ANON_KEY**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0NDgwMTEsImV4cCI6MjA4NDAyNDAxMX0.8783n7KaHesJK9XpluSE6Euxru8lr8Va6PNKfNwlKf0`
- **SERVICE_ROLE_KEY**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE`

#### 为每个函数添加环境变量：

**方式A - 通过 Dashboard（推荐）**:

访问以下链接并为每个函数添加 3 个环境变量：

1. **morning-brief**: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/morning-brief/secrets
2. **midday-review**: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/midday-review/secrets
3. **eod-summary**: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/eod-summary/secrets

**为每个函数添加**：
| 名称 | 值 |
|------|-----|
| `SUPABASE_URL` | `https://ayjxvejaztusajdntbkh.supabase.co` |
| `ANON_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0NDgwMTEsImV4cCI6MjA4NDAyNDAxMX0.8783n7KaHesJK9XpluSE6Euxru8lr8Va6PNKfNwlKf0` |
| `SERVICE_ROLE_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE` |

### 3. 设置 Cron Jobs

为每个函数设置定时任务：

#### morning-brief
- **URL**: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/morning-brief/schedules
- **Cron 表达式**: `0 9 * * 1-5`
- **说明**: 工作日（周一到周五）早上 9:00

#### midday-review
- **URL**: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/midday-review/schedules
- **Cron 表达式**: `0 12 * * 1-5`
- **说明**: 工作日（周一到周五）中午 12:00

#### eod-summary
- **URL**: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/eod-summary/schedules
- **Cron 表达式**: `30 16 * * 1-5`
- **说明**: 工作日（周一到周五）下午 16:30

## 🧪 测试邮件发送

配置完成后，您可以手动触发邮件进行测试：

### 测试早上简报
```bash
curl -X POST "https://ayjxvejaztusajdntbkh.supabase.co/functions/v1/morning-brief" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE"
```

### 测试中午简报
```bash
curl -X POST "https://ayjxvejaztusajdntbkh.supabase.co/functions/v1/midday-review" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE"
```

### 测试收盘简报
```bash
curl -X POST "https://ayjxvejaztusajdntbkh.supabase.co/functions/v1/eod-summary" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5anh2ZWphenR1c2FqZG50YmtoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODQ0ODAxMSwiZXhwIjoyMDg0MDI0MDExfQ.2Ebe2Ft1gPEfyem0Qie9fGaQ8P3uhJvydGBFyCkvIgE"
```

## ✅ 完成检查清单

- [x] Edge Functions 部署完成
- [ ] 数据库迁移已执行
- [ ] 环境变量已设置（3个函数 × 3个变量 = 9个）
- [ ] Cron Jobs 已配置（3个）

## 📚 相关文档

详细文档请查看: `THREE_DAILY_EMAILS.md`
