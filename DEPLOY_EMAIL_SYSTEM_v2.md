# 获取正确的 Supabase Access Token

## 步骤

1. **打开 Supabase 账户设置**（注意是账户设置，不是项目设置）
   - 访问：https://supabase.com/dashboard/account/access-tokens

2. **生成 Access Token**
   - 点击 "Generate new token" 按钮
   - 给 token 起个名字，比如 "Portfolio Guardian CLI"
   - 点击 "Generate"

3. **复制 Token**
   - 正确的 token 格式应该是：`sbp_` 开头
   - 例如：`sbp_0102abcd1234efgh5678ijkl9012mnop3456qrst7890uvwx`

4. **使用 Token 部署**

   ```bash
   # 设置环境变量
   export SUPABASE_ACCESS_TOKEN="你的_sbp_token"

   # 部署函数
   C:\Users\86151\.supabase\supabase.exe functions deploy send-email --project-ref optqvbbpyclpoogazhcx
   ```

## 如果还是不行

请提供以下信息：
1. Dashboard 中的具体错误信息（截图或文字）
2. 或者尝试手动部署的详细步骤

## 数据库表已创建

好消息是数据库表已经成功创建，Edge Function 代码也已准备好，只需要完成部署即可。
