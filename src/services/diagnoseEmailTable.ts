/**
 * 邮件系统诊断工具
 * 用于诊断 user_email_preferences 表的问题
 */

import { supabase } from '@/integrations/supabase/client';

export interface DiagnosticResult {
  step: string;
  status: 'success' | 'error' | 'warning';
  message: string;
  details?: any;
}

export async function diagnoseEmailSystem(): Promise<DiagnosticResult[]> {
  const results: DiagnosticResult[] = [];

  // 1. 检查认证状态
  const { data: { session }, error: authError } = await supabase.auth.getSession();
  if (authError || !session) {
    results.push({
      step: '1. 检查用户认证',
      status: 'error',
      message: '用户未登录或认证失败',
      details: authError?.message
    });
    return results;
  }
  results.push({
    step: '1. 检查用户认证',
    status: 'success',
    message: `用户已登录: ${session.user.email}`,
    details: { userId: session.user.id }
  });

  // 2. 检查表是否存在（使用 RPC 调用）
  try {
    const { data: tables, error: tableError } = await supabase
      .rpc('get_tables_in_schema', { schema_name: 'public' });

    if (tableError) {
      // 如果 RPC 不存在，尝试直接查询表
      const { error: directError } = await supabase
        .from('user_email_preferences')
        .select('id')
        .limit(1);

      if (directError) {
        results.push({
          step: '2. 检查表是否存在',
          status: 'error',
          message: '表不存在或无法访问',
          details: directError
        });
      } else {
        results.push({
          step: '2. 检查表是否存在',
          status: 'success',
          message: '表存在且可访问'
        });
      }
    } else {
      const tableExists = tables?.some((t: any) => t.table_name === 'user_email_preferences');
      if (tableExists) {
        results.push({
          step: '2. 检查表是否存在',
          status: 'success',
          message: '表存在'
        });
      } else {
        results.push({
          step: '2. 检查表是否存在',
          status: 'error',
          message: '表不存在',
          details: { availableTables: tables }
        });
      }
    }
  } catch (e: any) {
    results.push({
      step: '2. 检查表是否存在',
      status: 'warning',
      message: '无法验证表状态',
      details: e.message
    });
  }

  // 3. 尝试读取用户数据
  try {
    const { data, error } = await supabase
      .from('user_email_preferences')
      .select('*')
      .eq('user_id', session.user.id)
      .maybeSingle(); // 使用 maybeSingle 而不是 single，因为可能没有数据

    if (error) {
      results.push({
        step: '3. 读取用户邮件偏好',
        status: 'error',
        message: '无法读取用户数据',
        details: error
      });

      // 检查是否是 RLS 策略问题
      if (error.code === '42501' || error.message.includes('policy')) {
        results.push({
          step: '3.1 RLS 策略检查',
          status: 'error',
          message: 'RLS 策略阻止了访问',
          details: '请在 Supabase Dashboard 中检查表的 RLS 策略'
        });
      }
    } else {
      results.push({
        step: '3. 读取用户邮件偏好',
        status: 'success',
        message: data ? '找到用户数据' : '用户数据为空（将使用默认值）',
        details: data ? { hasData: true } : { hasData: false }
      });
    }
  } catch (e: any) {
    results.push({
      step: '3. 读取用户邮件偏好',
      status: 'error',
      message: '读取数据时发生异常',
      details: e.message
    });
  }

  // 4. 尝试插入测试数据
  try {
    const testData = {
      user_id: session.user.id,
      enabled: false,
      email: session.user.email,
    };

    const { error: upsertError } = await supabase
      .from('user_email_preferences')
      .upsert(testData, { onConflict: 'user_id' });

    if (upsertError) {
      results.push({
        step: '4. 测试写入权限',
        status: 'error',
        message: '无法写入数据',
        details: upsertError
      });
    } else {
      results.push({
        step: '4. 测试写入权限',
        status: 'success',
        message: '写入权限正常'
      });
    }
  } catch (e: any) {
    results.push({
      step: '4. 测试写入权限',
      status: 'error',
      message: '写入数据时发生异常',
      details: e.message
    });
  }

  return results;
}

// 在浏览器控制台中运行的辅助函数
export function logDiagnosticResults(results: DiagnosticResult[]) {
  console.group('🔍 邮件系统诊断结果');
  results.forEach(result => {
    const icon = result.status === 'success' ? '✅' : result.status === 'error' ? '❌' : '⚠️';
    console.log(`${icon} ${result.step}: ${result.message}`);
    if (result.details) {
      console.log('   详情:', result.details);
    }
  });
  console.groupEnd();

  const hasErrors = results.some(r => r.status === 'error');
  if (hasErrors) {
    console.error('❌ 发现问题，请查看上面的错误信息');
  } else {
    console.log('✅ 所有检查通过！');
  }
}
