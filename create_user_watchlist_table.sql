-- ============================================
-- 自选股功能修复脚本
-- 在 Supabase SQL Editor 中执行此脚本
-- ============================================

-- 1. 创建 user_watchlist 表
CREATE TABLE IF NOT EXISTS public.user_watchlist (
  id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
  user_id uuid NOT NULL,
  symbol text NOT NULL,
  name text NOT NULL,
  added_at timestamp with time zone DEFAULT now() NOT NULL,
  sort_order integer DEFAULT 0,
  UNIQUE(user_id, symbol)
);

-- 2. 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_user_watchlist_user_id ON public.user_watchlist(user_id);
CREATE INDEX IF NOT EXISTS idx_user_watchlist_symbol ON public.user_watchlist(symbol);

-- 3. 启用行级安全策略 (RLS)
ALTER TABLE public.user_watchlist ENABLE ROW LEVEL SECURITY;

-- 4. 删除已存在的策略（如果有）
DROP POLICY IF EXISTS "Users can view their own watchlist" ON public.user_watchlist;
DROP POLICY IF EXISTS "Users can add to their own watchlist" ON public.user_watchlist;
DROP POLICY IF EXISTS "Users can delete from their own watchlist" ON public.user_watchlist;
DROP POLICY IF EXISTS "Users can update their own watchlist" ON public.user_watchlist;

-- 5. 创建安全策略
-- 用户可以查看自己的自选股
CREATE POLICY "Users can view their own watchlist"
ON public.user_watchlist FOR SELECT
USING (auth.uid() = user_id);

-- 用户可以添加自选股
CREATE POLICY "Users can add to their own watchlist"
ON public.user_watchlist FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- 用户可以删除自选股
CREATE POLICY "Users can delete from their own watchlist"
ON public.user_watchlist FOR DELETE
USING (auth.uid() = user_id);

-- 用户可以更新自选股
CREATE POLICY "Users can update their own watchlist"
ON public.user_watchlist FOR UPDATE
USING (auth.uid() = user_id);

-- 6. 添加外键约束（如果auth.users表存在）
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'user_watchlist_user_id_fkey'
  ) THEN
    ALTER TABLE public.user_watchlist DROP CONSTRAINT user_watchlist_user_id_fkey;
  END IF;

  ALTER TABLE public.user_watchlist
  ADD CONSTRAINT user_watchlist_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES auth.users(id)
  ON DELETE CASCADE;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Foreign key constraint already exists or cannot be created';
END $$;

-- 7. 授权
GRANT ALL ON public.user_watchlist TO authenticated;
GRANT SELECT ON public.user_watchlist TO anon;

-- ============================================
-- 验证表是否创建成功
-- ============================================

SELECT
  'user_watchlist 表创建成功！' AS status,
  COUNT(*) AS row_count
FROM public.user_watchlist;
