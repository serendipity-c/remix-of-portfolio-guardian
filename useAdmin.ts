import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';
import type {
  UserProfile,
  UsageStats,
  UserDetail,
  SetAdminResponse,
} from '@/types/admin';

export function useAdmin() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // 检查用户是否为管理员
  const checkAdminStatus = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setIsAdmin(false);
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('role')
        .eq('user_id', user.id)
        .single();

      if (error) {
        // 如果用户记录不存在，可能是首次登录
        if (error.code === 'PGRST116') {
          // 检查是否是管理员邮箱
          if (user.email === '2283161526@qq.com') {
            // 创建管理员 profile
            const { error: insertError } = await supabase
              .from('user_profiles')
              .insert({
                user_id: user.id,
                email: user.email,
                role: 'admin',
                last_login_at: new Date().toISOString(),
              });

            if (!insertError) {
              setIsAdmin(true);
            }
          } else {
            // 创建普通用户 profile
            await supabase
              .from('user_profiles')
              .insert({
                user_id: user.id,
                email: user.email,
                role: 'user',
                last_login_at: new Date().toISOString(),
              });
          }
        } else {
          console.error('检查管理员状态失败:', error);
        }
        setIsAdmin(false);
      } else {
        setIsAdmin(data.role === 'admin');

        // 更新最后登录时间
        await supabase
          .from('user_profiles')
          .update({ last_login_at: new Date().toISOString() })
          .eq('user_id', user.id);
      }
    } catch (err) {
      console.error('检查管理员状态时出错:', err);
      setIsAdmin(false);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, user]);

  // 认证状态变化时检查管理员状态
  useEffect(() => {
    checkAdminStatus();
  }, [checkAdminStatus]);

  // 获取所有用户列表
  const getAllUsers = useCallback(async (): Promise<UserProfile[]> => {
    if (!isAdmin) {
      toast.error('权限不足', { description: '您没有管理员权限' });
      return [];
    }

    try {
      const { data, error } = await supabase.functions.invoke('admin-api', {
        body: {
          action: 'get_users',
        },
      });

      if (error) {
        toast.error('获取用户列表失败', { description: error.message });
        return [];
      }

      return data.users || [];
    } catch (err) {
      console.error('获取用户列表失败:', err);
      toast.error('获取用户列表失败', { description: '网络错误或服务不可用' });
      return [];
    }
  }, [isAdmin]);

  // 获取使用统计
  const getUsageStats = useCallback(async (): Promise<UsageStats | null> => {
    if (!isAdmin) {
      toast.error('权限不足', { description: '您没有管理员权限' });
      return null;
    }

    try {
      const { data, error } = await supabase.functions.invoke('admin-api', {
        body: {
          action: 'get_stats',
        },
      });

      if (error) {
        toast.error('获取统计数据失败', { description: error.message });
        return null;
      }

      return data;
    } catch (err) {
      console.error('获取统计数据失败:', err);
      toast.error('获取统计数据失败', { description: '网络错误或服务不可用' });
      return null;
    }
  }, [isAdmin]);

  // 获取用户详细信息
  const getUserDetails = useCallback(async (userId: string): Promise<UserDetail | null> => {
    if (!isAdmin) {
      toast.error('权限不足', { description: '您没有管理员权限' });
      return null;
    }

    try {
      const { data, error } = await supabase.functions.invoke('admin-api', {
        body: {
          action: 'get_user_details',
          userId,
        },
      });

      if (error) {
        toast.error('获取用户详情失败', { description: error.message });
        return null;
      }

      return data;
    } catch (err) {
      console.error('获取用户详情失败:', err);
      toast.error('获取用户详情失败', { description: '网络错误或服务不可用' });
      return null;
    }
  }, [isAdmin]);

  // 设置管理员角色
  const setAdminRole = useCallback(async (email: string): Promise<boolean> => {
    if (!isAdmin) {
      toast.error('权限不足', { description: '您没有管理员权限' });
      return false;
    }

    try {
      const { data, error } = await supabase.functions.invoke('admin-api', {
        body: {
          action: 'set_admin',
          email,
        },
      });

      if (error) {
        toast.error('设置管理员失败', { description: error.message });
        return false;
      }

      const response = data as SetAdminResponse;
      if (response.success) {
        toast.success('设置成功', { description: response.message });
        return true;
      }

      return false;
    } catch (err) {
      console.error('设置管理员失败:', err);
      toast.error('设置管理员失败', { description: '网络错误或服务不可用' });
      return false;
    }
  }, [isAdmin]);

  return {
    isAdmin,
    isLoading,
    getAllUsers,
    getUsageStats,
    getUserDetails,
    setAdminRole,
  };
}
