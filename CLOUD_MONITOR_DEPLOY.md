# 云端监控系统部署指南

## 功能说明

云端监控系统让您的投资监控在服务器后台持续运行，即使关闭电脑也不会停止。

### 核心功能

- ✅ **24/7 自动监控** - 服务器定时运行，无需打开浏览器
- ✅ **AI 智能分析** - 自动分析自选股并生成操作建议
- ✅ **邮件通知** - 重要提醒自动发送到邮箱
- ✅ **提醒中心** - 所有提醒存储在数据库，随时查看
- ✅ **智能去重** - 避免重复提醒相同内容

---

## 部署步骤

### 第一步：应用数据库迁移

```bash
# 进入项目目录
cd C:\Users\86151\remix-of-portfolio-guardian

# 应用数据库迁移
npx supabase db push
```

这将创建以下表和功能：
- `stock_alerts` - 提醒存储表
- `monitor_logs` - 监控日志表
- 通知相关函数和 RLS 策略

### 第二步：部署 Edge Functions

```bash
# 部署云端监控服务
npx supabase functions deploy scheduled-monitor --no-verify-jwt

# 部署邮件通知服务（可选）
npx supabase functions deploy send-notification --no-verify-jwt
```

### 第三步：配置定时任务

#### 方式 1: 使用 pg_cron（推荐）

1. 登录 [Supabase Dashboard](https://supabase.com/dashboard)
2. 选择您的项目
3. 进入 **Database** → **Extensions**
4. 搜索并启用 **pg_cron** 扩展
5. 在 SQL Editor 中执行：

```sql
-- 每隔15分钟执行一次监控
SELECT cron.schedule(
  'stock-monitor-15min',
  '*/15 * * * *',
  $$
  SELECT
    net.http_post(
      url := (SELECT current_setting('app.supabase_url') || '/functions/v1/scheduled-monitor'),
      headers := '{"Content-Type": "application/json", "Authorization": "Bearer " || current_setting('app.service_role_key')}'::jsonb,
      body := '{}'::jsonb
    );
  $$
);
```

#### 方式 2: 使用 GitHub Actions（免费）

1. 在项目中创建 `.github/workflows/stock-monitor.yml`:

```yaml
name: Stock Monitor

on:
  schedule:
    # 每15分钟执行一次（UTC时间）
    - cron: '*/15 * * * *'
  workflow_dispatch: # 允许手动触发

jobs:
  monitor:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger Stock Monitor
        run: |
          curl -X POST '${{ secrets.SUPABASE_URL }}/rest/v1/rpc/trigger_stock_monitor' \
            -H 'apikey: ${{ secrets.SUPABASE_ANON_KEY }}' \
            -H 'Authorization: Bearer ${{ secrets.SUPABASE_ANON_KEY }}'
```

2. 在 GitHub 仓库设置中添加 Secrets：
   - `SUPABASE_URL`: 您的 Supabase 项目 URL
   - `SUPABASE_ANON_KEY`: Supabase匿名密钥

#### 方式 3: 使用其他定时服务

| 服务 | 免费额度 | 配置难度 |
|------|---------|---------|
| **EasyCron** | 每月 1000 次 | ⭐ 简单 |
| **Cron-job.org** | 无限制 | ⭐ 简单 |
| **Vercel Cron** | 每月 100 次 | ⭐⭐ 中等 |

配置示例：
```
URL: https://your-project.supabase.co/rest/v1/rpc/trigger_stock_monitor
Method: POST
Headers:
  Authorization: Bearer YOUR_ANON_KEY
  apikey: YOUR_ANON_KEY
  Content-Type: application/json
```

---

## 配置邮件通知（可选）

### 使用 Resend 发送邮件

1. 注册 [Resend](https://resend.com/) 账号
2. 获取 API Key
3. 在 Supabase Dashboard 中设置：
   - 进入 **Settings** → **Edge Functions**
   - 添加环境变量：`RESEND_API_KEY = your_api_key`

### 验证邮件功能

```bash
# 测试邮件发送
curl -X POST 'https://your-project.supabase.co/functions/v1/send-notification' \
  -H 'Authorization: Bearer YOUR_ANON_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "emailRequest": {
      "to": "your@email.com",
      "subject": "测试邮件",
      "text": "这是一封测试邮件"
    }
  }'
```

---

## 使用说明

### 查看云端提醒

前端需要添加读取 `stock_alerts` 表的功能：

```typescript
// 获取未读提醒
const { data: alerts } = await supabase
  .from('stock_alerts')
  .select('*')
  .eq('is_read', false)
  .order('created_at', { ascending: false })
  .limit(50);

// 获取未读数量
const { count } = await supabase
  .from('stock_alerts')
  .select('*', { count: 'exact', head: true })
  .eq('is_read', false);

// 标记为已读
await supabase.rpc('mark_alerts_read', {
  p_user_id: userId,
  p_alert_ids: ['alert-id-1', 'alert-id-2']
});
```

### 调整通知设置

在用户设置中添加：

```typescript
// 更新通知偏好
await supabase
  .from('user_profiles')
  .update({
    notifications_enabled: true,      // 总开关
    email_alerts_enabled: true,        // 邮件通知
    alert_frequency: 'important'       // all/important/critical_only
  })
  .eq('user_id', userId);
```

### 查看监控日志

```sql
-- 查看最近的监控记录
SELECT * FROM monitor_logs
ORDER BY monitored_at DESC
LIMIT 20;

-- 查看今天的统计
SELECT
  COUNT(*) as total_runs,
  SUM(users_monitored) as total_users,
  SUM(alerts_generated) as total_alerts
FROM monitor_logs
WHERE DATE(monitored_at) = CURRENT_DATE;
```

---

## 监控和故障排查

### 检查定时任务状态

```sql
-- 查看 pg_cron 任务
SELECT * FROM cron.job;

-- 查看最近执行记录
SELECT * FROM monitor_logs
ORDER BY monitored_at DESC
LIMIT 10;
```

### 常见问题

#### 1. 定时任务没有运行

**检查 pg_cron 是否启用：**
```sql
SELECT * FROM pg_extension WHERE extname = 'pg_cron';
```

如果返回空，需要在 Supabase Dashboard 中启用 pg_cron 扩展。

#### 2. 邮件没有收到

**检查 Resend 配置：**
- 确认 `RESEND_API_KEY` 已设置
- 检查 Resend Dashboard 的发送日志
- 验证收件人邮箱地址

**检查用户通知设置：**
```sql
SELECT user_id, email, notifications_enabled, email_alerts_enabled
FROM user_profiles
WHERE user_id = 'your-user-id';
```

#### 3. 提醒数量为 0

**检查自选股：**
```sql
SELECT COUNT(*) FROM user_watchlist WHERE user_id = 'your-user-id';
```

**检查监控日志：**
```sql
SELECT * FROM monitor_logs ORDER BY monitored_at DESC LIMIT 1;
```

---

## 成本估算

### Supabase 免费计划

- ✅ Edge Functions: 500,000 GB-秒/月
- ✅ 数据库存储: 500 MB
- ✅ 数据库传输: 5 GB/月

### 预估用量（每15分钟运行一次）

| 项目 | 用量 | 说明 |
|------|------|------|
| Edge Function 调用 | ~2,900次/月 | 24小时 × 4次/小时 × 30天 |
| 执行时间 | ~30秒/次 | 取决于用户数量 |
| 总计 | ~86,500 GB-秒/月 | **在免费额度内** |

### 邮件费用（Resend）

- 免费: 3,000封/月
- 付费: $20/月起（50,000封/月）

---

## 安全建议

1. **使用 service_role_key**
   - Edge Functions 内部使用 service_role_key 绕过 RLS
   - 确保不在前端暴露此密钥

2. **限制 API 调用频率**
   - 已在代码中实现最小30秒间隔
   - 非交易时段自动降低频率

3. **定期清理数据**
   - 已配置自动清理30天前的已读提醒
   - 未读提醒最多保留100条/用户

---

## 下一步优化

- [ ] 添加微信/钉钉/企业微信通知
- [ ] 实现短信提醒（紧急情况）
- [ ] 添加自定义提醒规则
- [ ] 生成每日/每周监控报告
- [ ] Webhook 推送到第三方服务

---

**部署完成后，您的投资监控将实现真正的"云端托管"！** 🚀

如有问题，请查看：
- Supabase 文档: https://supabase.com/docs
- pg_cron 文档: https://github.com/citusdata/pg_cron
- Resend 文档: https://resend.com/docs
