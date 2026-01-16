# 云端监控快速部署指南

## 📋 部署清单

- [x] 代码已准备完成
- [ ] 数据库迁移
- [ ] Edge Functions 部署
- [ ] 环境变量配置
- [ ] 定时任务配置

---

## 第一步：数据库迁移（2分钟）

### 方式 1: 通过 Supabase Dashboard（推荐）

1. 打开 [Supabase Dashboard](https://supabase.com/dashboard/project/optqvbbpyclpoogazhcx)
2. 左侧菜单点击 **SQL Editor**
3. 新建查询，依次执行以下文件内容：

**文件 1:** `supabase/migrations/20250116100000_add_cloud_monitor.sql`
**文件 2:** `supabase/migrations/20250116110000_add_cron_jobs.sql`

### 方式 2: 使用命令行（需要 Access Token）

```bash
# 1. 登录 Supabase（首次需要）
npx supabase login

# 2. 推送数据库迁移
cd C:\Users\86151\remix-of-portfolio-guardian
npx supabase db push --project-ref optqvbbpyclpoogazhcx
```

---

## 第二步：部署 Edge Functions（3分钟）

### 使用 Supabase CLI

```bash
cd C:\Users\86151\remix-of-portfolio-guardian

# 部署定时监控服务
npx supabase functions deploy scheduled-monitor --project-ref optqvbbpyclpoogazhcx --no-verify-jwt

# 部署邮件通知服务
npx supabase functions deploy send-notification --project-ref optqvbbpyclpoogazhcx --no-verify-jwt
```

### 或通过 Supabase Dashboard

1. 打开 [Edge Functions](https://supabase.com/dashboard/project/optqvbbpyclpoogazhcx/functions)
2. 点击 **New Function**
3. Function name: `scheduled-monitor`
4. 将 `supabase/functions/scheduled-monitor/index.ts` 的内容粘贴进去
5. 点击 **Deploy**
6. 重复以上步骤部署 `send-notification`

---

## 第三步：配置环境变量（1分钟）

### 方式 1: 使用命令行

```bash
# 设置 Resend API Key
npx supabase secrets set RESEND_API_KEY=re_Y2fueVbT_5JnH53cniPoFD5BDHE15mgLX --project-ref optqvbbpyclpoogazhcx
```

### 方式 2: 通过 Supabase Dashboard

1. 打开 [Edge Functions Settings](https://supabase.com/dashboard/project/optqvbbpyclpoogazhcx/settings/functions)
2. 找到 **Environment Variables**
3. 添加：
   - Name: `RESEND_API_KEY`
   - Value: `re_Y2fueVbT_5JnH53cniPoFD5BDHE15mgLX`
4. 点击 **Save**

---

## 第四步：配置定时任务（2分钟）

### 方式 1: 使用 pg_cron（推荐，如果支持）

1. 打开 [Database Extensions](https://supabase.com/dashboard/project/optqvbbpyclpoogazhcx/database/extensions)
2. 搜索并启用 **pg_cron**
3. 在 SQL Editor 中执行：

```sql
-- 每隔15分钟执行监控
SELECT cron.schedule(
  'stock-monitor-15min',
  '*/15 * * * *',
  $$
  SELECT
    net.http_post(
      url := 'https://optqvbbpyclpoogazhcx.supabase.co/functions/v1/scheduled-monitor',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.service_role_key')
      ),
      body := jsonb_build_object()
    );
  $$
);
```

### 方式 2: 使用 GitHub Actions（备用）

创建 `.github/workflows/stock-monitor.yml`:

```yaml
name: Stock Monitor

on:
  schedule:
    - cron: '*/15 * * * *'
  workflow_dispatch:

jobs:
  monitor:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger Stock Monitor
        run: |
          curl -X POST 'https://optqvbbpyclpoogazhcx.supabase.co/rest/v1/rpc/trigger_stock_monitor' \
            -H 'apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wdHF2YmJweWNscG9vZ2F6aGN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0MzExNjksImV4cCI6MjA4NDAwNzE2OX0.O34F9QfJ_7Jly-7eWWE_KPkvo0LEzLesmPVs9dTPu04' \
            -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wdHF2YmJweWNscG9vZ2F6aGN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0MzExNjksImV4cCI6MjA4NDAwNzE2OX0.O34F9QfJ_7Jly-7eWWE_KPkvo0LEzLesmPVs9dTPu04'
```

---

## 第五步：验证部署（1分钟）

### 测试 Edge Function

```bash
# 测试 scheduled-monitor
curl -X POST 'https://optqvbbpyclpoogazhcx.supabase.co/functions/v1/scheduled-monitor' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wdHF2YmJweWNscG9vZ2F6aGN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0MzExNjksImV4cCI6MjA4NDAwNzE2OX0.O34F9QfJ_7Jly-7eWWE_KPkvo0LEzLesmPVs9dTPu04'
```

### 测试邮件通知

```bash
# 测试 send-notification
curl -X POST 'https://optqvbbpyclpoogazhcx.supabase.co/functions/v1/send-notification' \
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9wdHF2YmJweWNscG9vZ2F6aGN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0MzExNjksImV4cCI6MjA4NDAwNzE2OX0.O34F9QfJ_7Jly-7eWWE_KPkvo0LEzLesmPVs9dTPu04' \
  -H 'Content-Type: application/json' \
  -d '{
    "emailRequest": {
      "to": "your@email.com",
      "subject": "测试邮件",
      "text": "云端监控系统已部署成功！"
    }
  }'
```

---

## 🎉 完成！

部署完成后，您的投资监控将：

✅ 每15分钟自动运行（无需打开电脑）
✅ AI分析您的自选股
✅ 重要建议发送到邮箱
✅ 所有提醒存储在云端

---

## 🔍 故障排查

### 问题：Edge Function 部署失败

```bash
# 确保已登录
npx supabase login

# 检查项目链接
npx supabase status
```

### 问题：定时任务不运行

1. 确认 pg_cron 扩展已启用
2. 检查定时任务：
   ```sql
   SELECT * FROM cron.job;
   ```
3. 查看监控日志：
   ```sql
   SELECT * FROM monitor_logs ORDER BY monitored_at DESC LIMIT 10;
   ```

### 问题：邮件没有收到

1. 确认 RESEND_API_KEY 已设置
2. 检查 Resend Dashboard: https://resend.com/dashboard
3. 确认用户的通知设置已启用

---

## 📞 需要帮助？

- 查看详细文档: `CLOUD_MONITOR_DEPLOY.md`
- Supabase 文档: https://supabase.com/docs
- Resend 文档: https://resend.com/docs

**项目 URL**: https://optqvbbpyclpoogazhcx.supabase.co
