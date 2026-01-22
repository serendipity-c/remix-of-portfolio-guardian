# 📧 Resend 域名验证完整指南

## 🎯 目标：发送邮件到 QQ 邮箱 (2283161526@qq.com)

---

## 📋 步骤 1：在 Resend 添加并验证域名

### 1.1 访问 Resend Domains

打开：https://resend.com/domains

### 1.2 添加域名

1. 点击 **"Add Domain"** 按钮
2. 输入你的域名（例如：`yourdomain.com`）
3. 点击 **"Add"**

### 1.3 配置 DNS 记录

Resend 会给你 3 条 DNS 记录，例如：

```
记录 1:
类型: TXT
名称: _resend
值: resend.xxx.xxxxxxxxxxxx

记录 2:
类型: CNAME
名称: resend._domainkey
值: xxxxxxxxxxxxxx.dkim.resend.com

记录 3:
类型: CNAME
名称: xxxxxxxxxxxxxx._domainkey
值: xxxxxxxxxxxxxx.dkim.resend.com
```

### 1.4 到域名提供商添加 DNS 记录

根据你的域名提供商选择：

#### 如果是阿里云：
1. 登录 https://dns.console.aliyun.com
2. 找到你的域名
3. 点击"解析设置"
4. 添加上述 3 条记录

#### 如果是腾讯云：
1. 登录 https://console.cloud.tencent.com/cns
2. 找到你的域名
3. 点击"解析"
4. 添加记录

#### 如果是 Cloudflare：
1. 登录 https://dash.cloudflare.com
2. 选择你的域名
3. 点击"DNS" → "Records"
4. 添加上述 3 条记录

### 1.5 等待验证

- Resend 会自动检测 DNS 记录
- 通常需要 **几分钟到几小时**
- 刷新 Resend Domains 页面查看状态

---

## 📋 步骤 2：修改 Edge Function 的 from 地址

域名验证通过后，需要修改代码：

### 2.1 打开文件

```
C:\Users\86151\remix-of-portfolio-guardian\supabase\functions\send-email\index.ts
```

### 2.2 找到第 350 行

找到这段代码：

```typescript
from: 'onboarding@resend.dev',
```

### 2.3 修改为你的域名

```typescript
from: 'notification@yourdomain.com',  // 替换为你的域名
```

或者

```typescript
from: 'noreply@yourdomain.com',  // 替换为你的域名
```

---

## 📋 步骤 3：重新部署 Edge Function

### 方式 A：通过 Supabase Dashboard

1. 访问：https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/functions
2. 找到 `send-email` 或 `send-email1` 函数
3. 点击进入编辑
4. 复制修改后的代码
5. 粘贴并点击 **Deploy**

### 方式 B：使用命令行

```bash
cd C:\Users\86151\remix-of-portfolio-guardian
npx supabase functions deploy send-email --project-ref ayjxvejaztusajdntbkh
```

---

## 📋 步骤 4：配置环境变量

确保 Supabase Edge Functions 设置中有：

```
Name: RESEND_API_KEY
Value: re_Y2fueVbT_5JnH53cniPoFD5BDHE15mgLX
```

访问：https://supabase.com/dashboard/project/ayjxvejaztusajdntbkh/settings/functions

---

## 📋 步骤 5：测试邮件发送

### 5.1 确认配置清单

- [ ] 域名已在 Resend 验证通过（状态显示 "Verified"）
- [ ] Edge Function 的 from 地址已改为你的域名
- [ ] Edge Function 已重新部署
- [ ] RESEND_API_KEY 环境变量已配置

### 5.2 测试发送

使用测试工具或直接在应用中测试邮件发送功能。

---

## ❓ 常见问题

### Q1: DNS 验证需要多久？
**A:** 通常几分钟到 24 小时。大多数情况下 10-30 分钟完成。

### Q2: 我的域名在哪里？
**A:** 如果你购买过域名，在域名提供商（阿里云、腾讯云、GoDaddy 等）的管理后台查看。

### Q3: 可以用免费域名吗？
**A:** 可以，但不推荐。Freenom 等免费域名服务可能不被 Resend 接受。建议使用正规域名（约 $10-15/年）。

### Q4: 验证域名后还要改代码吗？
**A:** 是的，需要修改 `from: 'onboarding@resend.dev'` 为 `from: 'xxx@yourdomain.com'`

---

## 📞 需要帮助？

请告诉我：
1. **你的域名是什么？**（例如：example.com）
2. **域名在哪个提供商？**（阿里云、腾讯云、Cloudflare 等）
3. **当前 Resend 域名验证状态如何？**（是否已通过）

我会提供更具体的指导！
