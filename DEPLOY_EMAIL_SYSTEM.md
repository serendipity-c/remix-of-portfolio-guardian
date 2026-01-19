# 邮件系统部署指南

## ✅ 已完成

1. ✅ 数据库表 `user_email_preferences` 已创建
2. ✅ 邮件服务代码已完成
3. ✅ Edge Function 代码已准备

## 📋 需要手动完成的步骤

### 步骤 1: 部署 Edge Function

#### 方法 A: 通过 Supabase Dashboard (推荐)

1. 打开 https://supabase.com/dashboard/project/optqvbbpyclpoogazhcx/functions
2. 点击 **"New Function"** 按钮
3. 函数名称输入: `send-email`
4. 将以下代码粘贴到编辑器中:

```typescript
// 文件路径: supabase/functions/send-email/index.ts
// 代码内容已在项目中准备好，请复制该文件内容
```

5. 点击 **"Deploy"** 按钮

#### 方法 B: 通过 Supabase CLI (需要 Access Token)

```bash
# 1. 获取你的 Access Token (格式: sbp_xxxxx...)
#    从: https://supabase.com/dashboard/account/access-tokens

# 2. 设置环境变量
export SUPABASE_ACCESS_TOKEN="你的_access_token"

# 3. 部署函数
C:\Users\86151\.supabase\supabase.exe functions deploy send-email
```

### 步骤 2: 配置环境变量

1. 在 Supabase Dashboard 中，进入 https://supabase.com/dashboard/project/optqvbbpyclpoogazhcx/functions/send-email
2. 点击 **"Function Configuration"** 或 **"Environment Variables"**
3. 添加以下环境变量:

```
RESEND_API_KEY = re_LzDgz9wj_NDGRsxrUwycRHBZ44g1VaTTo
```

4. 点击 **"Save"** 保存

### 步骤 3: 验证部署

1. 在 Supabase Dashboard 的 Functions 页面，应该能看到 `send-email` 函数
2. 点击函数名称，查看日志和状态
3. 确认环境变量已正确配置

## 🧪 测试邮件功能

部署完成后，你可以在应用中测试:

1. 登录应用
2. 进入 **设置** → **邮件通知设置**
3. 开启邮件通知并填写邮箱
4. 配置预警邮件、每日简报等选项
5. 保存设置

当有预警触发时，系统会自动发送邮件到你的邮箱。

## 📁 相关文件

- `src/services/emailService.ts` - 邮件服务核心逻辑
- `src/hooks/useEmailNotifications.ts` - 邮件通知 Hook
- `src/components/EmailPreferencesPanel.tsx` - 邮件设置面板
- `supabase/functions/send-email/index.ts` - Edge Function 代码
- `supabase/migrations/20260119000000_add_email_preferences.sql` - 数据库迁移脚本

## 🔍 故障排查

### 问题: 邮件发送失败

1. 检查 Supabase Dashboard 中的 Function Logs
2. 确认 RESEND_API_KEY 已正确配置
3. 验证 Resend 账户状态和配额

### 问题: 数据库错误

1. 确认表 `user_email_preferences` 已创建
2. 检查 RLS 策略是否正确
3. 在 Supabase Dashboard 的 SQL Editor 中运行查询

## 📞 需要帮助?

如果遇到问题，请检查:
1. Supabase Dashboard 中的 Function Logs
2. 浏览器控制台中的错误信息
3. Resend Dashboard 中的邮件发送记录
