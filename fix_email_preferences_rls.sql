-- ============================================
-- 修复 user_email_preferences 表权限
-- 解决邮件系统无法保存的问题
-- ============================================

-- 1. 删除已存在的策略（如果有）
DROP POLICY IF EXISTS "Users can view their own email preferences" ON public.user_email_preferences;
DROP POLICY IF EXISTS "Users can insert their own email preferences" ON public.user_email_preferences;
DROP POLICY IF EXISTS "Users can update their own email preferences" ON public.user_email_preferences;
DROP POLICY IF EXISTS "Users can delete their own email preferences" ON public.user_email_preferences;

-- 2. 创建新的安全策略
-- 用户可以查看自己的邮件偏好
CREATE POLICY "Users can view their own email preferences"
ON public.user_email_preferences FOR SELECT
USING (auth.uid() = user_id);

-- 用户可以插入自己的邮件偏好
CREATE POLICY "Users can insert their own email preferences"
ON public.user_email_preferences FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- 用户可以更新自己的邮件偏好
CREATE POLICY "Users can update their own email preferences"
ON public.user_email_preferences FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 用户可以删除自己的邮件偏好
CREATE POLICY "Users can delete their own email preferences"
ON public.user_email_preferences FOR DELETE
USING (auth.uid() = user_id);

-- 3. 确保授权正确
GRANT ALL ON public.user_email_preferences TO authenticated;
GRANT SELECT ON public.user_email_preferences TO anon;

-- 4. 验证
SELECT 'user_email_preferences 权限修复完成！' AS status;
