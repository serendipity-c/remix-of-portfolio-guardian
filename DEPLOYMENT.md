# 部署和配置指南

## 步骤 1: 部署 ai-analysis Edge Function

### 方法1: 使用 Supabase CLI (推荐)

1. **登录 Supabase CLI**
   ```powershell
   npx supabase login
   ```
   这会打开浏览器让你授权。

2. **部署函数**
   ```powershell
   cd C:\Users\86151\remix-of-portfolio-guardian
   npx supabase functions deploy ai-analysis
   ```

### 方法2: 手动部署

1. 访问: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions
2. 点击 "Create a new function"
3. 函数名: `ai-analysis`
4. 复制 `supabase/functions/ai-analysis/index.ts` 的内容到编辑器
5. 点击 "Deploy"

## 步骤 2: 配置环境变量

1. **获取阿里云 API Key**
   - 访问: https://dashscope.console.aliyun.com/apiKey
   - 创建 API Key

2. **在 Supabase 中配置**
   - 访问: https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions/ai-analysis/secrets
   - 点击 "Add secret"
   - Name: `DASHSCOPE_API_KEY`
   - Value: 你的阿里云 API Key
   - 点击 "Encrypt secret"

## 步骤 3: 验证配置

运行测试脚本验证:
```powershell
.\test-ai-function.ps1
```

## 当前状态

- [x] 早上简报 (morning-brief) - 已部署
- [x] 午间回顾 (midday-review) - 已部署
- [x] 收盘总结 (eod-summary) - 已部署
- [x] 市场数据 (market-data) - 已部署
- [ ] AI分析 (ai-analysis) - 待部署

## 下一步

配置完成后，系统将自动发送包含:
- 真实新闻数据（上市公司、行业、美股）
- 真实行情数据（指数、自选股、板块）
- AI生成的市场预测和分析报告
