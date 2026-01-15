# 管理员系统部署指南

## 1. 应用数据库迁移

```bash
# 进入项目目录
cd C:\Users\86151\remix-of-portfolio-guardian

# 应用数据库迁移（创建 user_profiles 和 app_usage_stats 表）
npx supabase db push
```

## 2. 部署 Edge Function

```bash
# 部署 admin-api Edge Function
npx supabase functions deploy admin-api
```

## 3. 验证部署

### 3.1 检查数据库表
登录 Supabase Dashboard，验证以下表已创建：
- `user_profiles` - 用户扩展信息表
- `app_usage_stats` - 应用使用统计表

### 3.2 检查 RLS 策略
确认以下策略已正确设置：
- 用户只能查看自己的 profile
- 管理员可以查看所有 profiles
- 管理员可以查看和更新统计数据

### 3.3 测试管理员功能
1. 使用 `2283161526@qq.com` 登录
2. 首次登录时会自动创建 admin profile
3. 在用户菜单中应该能看到"管理员面板"选项
4. 打开管理员面板，验证可以查看用户列表和统计数据

## 4. 功能说明

### 管理员面板功能：
- **概览**: 显示关键指标卡片（总用户数、活跃用户、新增用户、自选股总数）
- **用户管理**: 显示所有用户列表，支持搜索
- **使用统计**: 显示详细的用户和使用统计数据

### 自动初始化：
- 用户 `2283161526@qq.com` 首次登录时自动设为管理员
- 其他用户首次登录时自动创建 user profile，角色为 'user'
- 每次登录时自动更新 `last_login_at` 时间戳

## 5. API 端点

部署成功后，Edge Function 将提供以下端点：

- `GET /functions/v1/admin-api/users` - 获取所有用户列表
- `GET /functions/v1/admin-api/users/:id` - 获取用户详细信息
- `GET /functions/v1/admin-api/stats` - 获取使用统计
- `POST /functions/v1/admin-api/set-admin` - 设置管理员角色

## 6. 安全注意事项

⚠️ **重要**:
- Edge Function 使用 service role 密钥，可以绕过 RLS
- 所有请求都会验证请求者的管理员权限
- 管理员 API 只能被已认证的管理员用户调用

## 7. 故障排查

### 如果管理员面板没有显示：
1. 检查 `user_profiles` 表中是否有当前用户的记录
2. 确认该用户的 `role` 字段值为 'admin'
3. 检查浏览器控制台是否有错误信息

### 如果 API 调用失败：
1. 确认 Edge Function 已成功部署
2. 检查 Supabase Dashboard 中的 Function Logs
3. 验证环境变量配置正确

## 8. 后续优化建议

1. **定期统计任务**: 创建定时任务每日统计活跃用户和新增用户
2. **用户详情**: 实现单个用户的详细信息查看
3. **批量操作**: 添加批量管理用户的功能
4. **数据导出**: 添加导出用户数据和统计报表的功能
