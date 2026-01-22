# 自选股功能修复指南

## 🔧 需要修复的问题

登录后无法看到自选股，自选股没有实时信息。

---

## 📋 修复步骤

### 步骤 1: 创建 `user_watchlist` 表

1. **打开 Supabase SQL Editor**
   - 访问: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/sql/new

2. **执行 SQL 脚本**
   - 打开文件: `create_user_watchlist_table.sql`
   - 复制全部内容
   - 粘贴到 SQL Editor
   - 点击 "Run" 执行

3. **验证表创建成功**
   执行以下SQL，应该返回表信息：
   ```sql
   SELECT * FROM public.user_watchlist LIMIT 1;
   ```

---

### 步骤 2: 部署 `market-data` Edge Function

#### 方法 A: 通过 Supabase Dashboard（推荐）

1. **打开 Edge Functions 页面**
   - 访问: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions

2. **创建新函数**
   - 点击 "New Function"
   - 函数名称: `market-data`
   - 验证方式: 选择 "Require verification"

3. **粘贴代码**
   - 打开文件: `supabase/functions/market-data/index.ts`
   - 复制全部内容
   - 粘贴到编辑器
   - 点击 "Deploy"

#### 方法 B: 使用 Supabase CLI（如果已安装）

```bash
cd "C:\Users\86151\remix-of-portfolio-guardian"
npx supabase functions deploy market-data --project-ref ayjxvejaztusajdntbkh --no-verify-jwt
```

---

### 步骤 3: 验证 Edge Function 部署成功

1. **打开 Edge Functions 页面**
   - 访问: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions

2. **检查函数列表**
   应该能看到 `market-data` 函数

3. **查看函数日志**
   - 点击 `market-data`
   - 查看 "Invocations" 标签
   - 确认没有错误

---

### 步骤 4: 测试自选股功能

1. **刷新应用页面**
   - 访问: http://localhost:8082/
   - 按 F5 刷新

2. **登录你的账户**
   - 使用 2283161526@qq.com 登录

3. **检查自选股显示**
   - 左侧应该显示自选股列表
   - 未登录时显示默认股票
   - 登录后显示你的自选股

4. **添加股票测试**
   - 点击 "添加股票"
   - 输入股票代码（如: 600519）
   - 确认添加成功

5. **检查实时行情**
   - 查看价格、涨跌幅是否显示
   - 点击刷新按钮测试更新

---

## 🔍 诊断工具

### 检查表是否存在

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name = 'user_watchlist';
```

**应该返回**: `user_watchlist`

### 检查你的自选股数据

```sql
SELECT * FROM public.user_watchlist
WHERE user_id = '你的用户ID'
ORDER BY sort_order;
```

**如何获取你的用户ID**:
1. 登录应用
2. 按 F12 打开控制台
3. 输入: `localStorage.getItem('sb-ayjxvejaztusajdntbkh-auth-token')`
4. 解析JWT获取user_id

### 测试 market-data Edge Function

```bash
curl -X POST 'https://ayjxvejaztusajdntbkh.supabase.co/functions/v1/market-data' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_ANON_KEY' \
  -d '{
    "action": "batch_quotes",
    "symbols": ["600519.SH", "000858.SZ"]
  }'
```

---

## ❓ 常见问题

### 问题1: "relation public.user_watchlist does not exist"

**原因**: 表未创建
**解决**: 执行步骤1创建表

### 问题2: "Failed to fetch" 或 "404 Not Found"

**原因**: Edge Function 未部署
**解决**: 执行步骤2部署函数

### 问题3: 登录后看不到自选股

**原因**: 数据库中没有数据，这是正常的
**解决**: 手动添加股票到自选股

### 问题4: 自选股没有实时价格

**原因**: market-data Edge Function 未部署或API调用失败
**解决**:
1. 检查 Edge Function 是否部署
2. 查看浏览器控制台错误信息
3. 检查网络请求

---

## 📝 完成后请告诉我

1. ✅ user_watchlist 表已创建
2. ✅ market-data Edge Function 已部署
3. ✅ 自选股功能正常工作
4. ❌ 遇到新问题（请描述）

根据你的反馈，我会继续协助！
