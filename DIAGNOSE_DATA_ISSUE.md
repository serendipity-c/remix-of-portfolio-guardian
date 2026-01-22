# 数据显示问题诊断指南

## 🔍 问题现象
- 价格无法显示
- 没有任何数据
- 资讯信息看不到

---

## 📋 诊断步骤

### 步骤 1: 测试 Edge Function（优先）

1. 测试页面已打开：`test_market_data.html`
2. 依次点击所有测试按钮
3. 查看哪些测试通过，哪些失败
4. **告诉我测试结果**

---

### 步骤 2: 检查浏览器控制台错误

1. 打开应用：http://localhost:8082/
2. 按 **F12** 打开开发者工具
3. 切换到 **Console** 标签
4. 刷新页面（F5）
5. **查找红色错误信息**

**常见错误：**

#### 错误 A: `Failed to fetch`
```
含义：Edge Function 调用失败
可能原因：
1. Edge Function 未部署
2. Edge Function URL 错误
3. 网络问题
```

#### 错误 B: `relation public.user_watchlist does not exist`
```
含义：数据库表不存在
解决：执行 SQL 创建表
```

#### 错误 C: `404 Not Found`
```
含义：Edge Function 不存在
解决：重新部署 market-data Function
```

#### 错误 D: `permission denied`
```
含义：RLS 策略问题
解决：检查表权限设置
```

---

### 步骤 3: 检查 Network 请求

1. 在开发者工具中，切换到 **Network** 标签
2. 刷新页面
3. 查找 `market-data` 请求
4. 点击查看详细信息：

**检查项：**
- ✅ Status Code: 应该是 200（不是 404 或 500）
- ✅ Response: 应该有 JSON 数据
- ❌ 如果看到 404：Edge Function 未部署
- ❌ 如果看到 500：Edge Function 代码错误

---

### 步骤 4: 验证数据库表

1. 打开 Supabase SQL Editor
2. 执行：

```sql
-- 检查表是否存在
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name = 'user_watchlist';
```

**应该返回：** `user_watchlist`

```sql
-- 检查你的自选股数据
SELECT * FROM public.user_watchlist;
```

**如果表存在但无数据**：这是正常的，你需要手动添加股票

---

## 🛠️ 解决方案

### 方案 1: Edge Function 部署问题

如果测试页面显示失败：

1. 访问：https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions
2. 检查 `market-data` 函数是否在列表中
3. 如果不在，重新部署
4. 如果在，点击查看日志

**重新部署步骤：**
1. 点击 "New Function"
2. Function name: `market-data`
3. Verification: "Require verification"
4. 复制 `supabase/functions/market-data/index.ts` 的所有内容
5. 粘贴并点击 "Deploy"

---

### 方案 2: 数据库表问题

如果控制台显示 "relation does not exist"：

1. 打开 SQL Editor
2. 复制 `create_user_watchlist_table.sql` 的所有内容
3. 粘贴并点击 "Run"
4. 看到 "user_watchlist 表创建成功！"

---

### 方案 3: 代码配置问题

检查 `.env` 文件：

```bash
VITE_SUPABASE_URL="https://ayjxvejaztusajdntbkh.supabase.co"
VITE_SUPABASE_PROJECT_ID="ayjxvejaztusajdntbkh"
```

确保这些配置正确。

---

## 📞 请提供以下信息：

1. **测试页面结果**：
   - ✅ 批量行情测试：通过/失败
   - ✅ 财经快讯测试：通过/失败
   - ✅ 券商研报测试：通过/失败
   - ✅ 市场信号测试：通过/失败

2. **浏览器控制台错误**：
   - 复制所有红色错误信息

3. **Network 请求状态**：
   - market-data 请求的状态码（200/404/500）

根据你提供的信息，我会针对性地修复问题！
