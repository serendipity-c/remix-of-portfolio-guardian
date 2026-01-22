# Portfolio Guardian 诊断清单

## 🔍 步骤 1: 检查浏览器控制台错误

1. 打开 http://localhost:8082/
2. 按 F12 打开开发者工具
3. 切换到 "Console" 标签
4. 刷新页面
5. **记录所有红色错误信息**

---

## 🗄️ 步骤 2: 检查数据库表

在 Supabase SQL Editor 中依次执行：

```sql
-- 1. 检查所有表
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
```

**应该存在的表：**
- ✅ user_profiles
- ✅ user_email_preferences
- ✅ stock_alerts
- ✅ monitor_logs
- ✅ user_watchlist

**如果缺少任何表，请告诉我哪个表缺失**

---

## 🔧 步骤 3: 检查 Edge Functions

访问: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions

**应该部署的 Edge Functions：**
- market-data
- send-email
- admin-api

**如果未部署，请告诉我**

---

## 🌐 步骤 4: 检查网络请求

1. 打开浏览器开发者工具 (F12)
2. 切换到 "Network" 标签
3. 刷新页面
4. 查找失败请求（红色状态）

**检查这些请求：**
- 到 `ayjxvejaztusajdntbkh.supabase.co` 的请求
- `/rest/v1/` 开头的 API 请求
- `/functions/v1/` 开头的 Function 请求

---

## 📝 步骤 5: 测试具体功能

### 测试登录
- [ ] 打开登录对话框
- [ ] 输入邮箱和密码
- [ ] 点击登录
- **结果：** 成功/失败？错误信息？

### 测试自选股
- [ ] 查看默认股票是否显示
- [ ] 尝试添加股票
- **结果：** 成功/失败？错误信息？

### 测试邮件设置
- [ ] 打开邮件偏好设置
- [ ] 输入邮箱地址
- [ ] 保存设置
- **结果：** 成功/失败？错误信息？

### 测试管理员面板
- [ ] 点击用户菜单
- [ ] 选择"管理员面板"
- **结果：** 能否打开？是否显示数据？

---

## ❓ 常见问题

### 问题1: "Cannot find module"
**解决方案:** 重启开发服务器

### 问题2: "404 Not Found"
**可能原因:** 表不存在
**解决方案:** 运行 SQL 创建表

### 问题3: "403 Forbidden"
**可能原因:** RLS 策略问题
**解决方案:** 检查 RLS 策略配置

### 问题4: Edge Function 调用失败
**可能原因:** Function 未部署
**解决方案:** 部署对应的 Edge Function

---

## 📋 请提供以下信息：

1. **浏览器控制台的错误截图或文字**
2. **缺少哪些数据库表**（如果有）
3. **哪些 Edge Functions 未部署**（如果有）
4. **具体哪个功能无法使用**

根据你提供的信息，我会针对性地修复问题！
