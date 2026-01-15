// 管理员 API Edge Function
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// 验证用户是否为管理员
async function verifyAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('user_id', userId)
    .single()

  if (error || !data) {
    return false
  }

  return data.role === 'admin'
}

// 获取所有用户列表
async function getAllUsers(supabaseAdmin: any) {
  const { data: profiles, error } = await supabaseAdmin
    .from('user_profiles')
    .select('id, user_id, email, role, created_at, updated_at, last_login_at')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to fetch users: ${error.message}`)
  }

  // 获取每个用户的自选股数量
  const usersWithStats = await Promise.all(
    (profiles || []).map(async (profile: any) => {
      const { count } = await supabaseAdmin
        .from('watchlists')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', profile.user_id)

      return {
        ...profile,
        watchlist_count: count || 0,
      }
    })
  )

  return usersWithStats
}

// 获取使用统计
async function getUsageStats(supabaseAdmin: any) {
  // 获取总用户数
  const { count: totalUsers } = await supabaseAdmin
    .from('user_profiles')
    .select('*', { count: 'exact', head: true })

  // 获取最近7天活跃用户数
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  const { count: activeUsers } = await supabaseAdmin
    .from('user_profiles')
    .select('*', { count: 'exact', head: true })
    .gte('last_login_at', sevenDaysAgo.toISOString())

  // 获取最近30天新增用户数
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

  const { count: newUsers } = await supabaseAdmin
    .from('user_profiles')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', thirtyDaysAgo.toISOString())

  // 获取自选股总数
  const { count: totalWatchlists } = await supabaseAdmin
    .from('watchlists')
    .select('*', { count: 'exact', head: true })

  // 获取每日统计（最近30天）
  const { data: dailyStats } = await supabaseAdmin
    .from('app_usage_stats')
    .select('*')
    .gte('date', thirtyDaysAgo.toISOString().split('T')[0])
    .order('date', { ascending: true })

  return {
    total_users: totalUsers || 0,
    active_users: activeUsers || 0,
    new_users: newUsers || 0,
    total_watchlists: totalWatchlists || 0,
    daily_stats: dailyStats || [],
  }
}

// 获取用户详细信息
async function getUserDetails(supabaseAdmin: any, userId: string) {
  // 获取用户基本信息
  const { data: profile, error } = await supabaseAdmin
    .from('user_profiles')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error) {
    throw new Error(`User not found: ${error.message}`)
  }

  // 获取用户的自选股
  const { data: watchlists } = await supabaseAdmin
    .from('watchlists')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  // 获取用户的交易记录
  const { data: trades } = await supabaseAdmin
    .from('trades')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false })
    .limit(20)

  return {
    profile,
    watchlists: watchlists || [],
    trades: trades || [],
    watchlist_count: watchlists?.length || 0,
    total_trades: trades?.length || 0,
  }
}

// 设置管理员角色（仅限首次设置或已有管理员权限）
async function setAdminRole(
  supabase: any,
  supabaseAdmin: any,
  requesterUserId: string,
  targetEmail: string
) {
  // 验证请求者是否为管理员
  const isAdmin = await verifyAdmin(supabase, requesterUserId)
  if (!isAdmin) {
    throw new Error('Permission denied: Admin privileges required')
  }

  // 查找目标用户
  const { data: targetProfile, error: findError } = await supabaseAdmin
    .from('user_profiles')
    .select('user_id, email, role')
    .eq('email', targetEmail)
    .single()

  if (findError || !targetProfile) {
    throw new Error('Target user not found')
  }

  // 更新角色为管理员
  const { error: updateError } = await supabaseAdmin
    .from('user_profiles')
    .update({ role: 'admin' })
    .eq('user_id', targetProfile.user_id)

  if (updateError) {
    throw new Error(`Failed to update role: ${updateError.message}`)
  }

  return {
    success: true,
    message: `User ${targetEmail} has been set as admin`,
    user_id: targetProfile.user_id,
    email: targetEmail,
  }
}

serve(async (req) => {
  // 处理 CORS 预检请求
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // 获取请求头
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('Missing authorization header')
    }

    // 创建 Supabase 客户端（用于权限验证）
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const supabase = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!)
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // 验证用户身份
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    )

    if (authError || !user) {
      throw new Error('Invalid authentication token')
    }

    // 解析请求 URL
    const url = new URL(req.url)
    const path = url.pathname.replace('/functions/v1/admin-api', '')
    const pathSegments = path.split('/').filter(Boolean)

    // 处理不同的请求
    if (pathSegments[0] === 'users' && req.method === 'GET') {
      // 获取所有用户或单个用户详情
      if (pathSegments[1]) {
        // 获取单个用户详情
        const userDetails = await getUserDetails(supabaseAdmin, pathSegments[1])
        return new Response(JSON.stringify(userDetails), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      } else {
        // 获取所有用户
        const users = await getAllUsers(supabaseAdmin)
        return new Response(JSON.stringify({ users }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
    } else if (pathSegments[0] === 'stats' && req.method === 'GET') {
      // 获取使用统计
      const stats = await getUsageStats(supabaseAdmin)
      return new Response(JSON.stringify(stats), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    } else if (pathSegments[0] === 'set-admin' && req.method === 'POST') {
      // 设置管理员角色
      const { email } = await req.json()
      if (!email) {
        throw new Error('Email is required')
      }
      const result = await setAdminRole(supabase, supabaseAdmin, user.id, email)
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    } else {
      throw new Error('Invalid endpoint')
    }
  } catch (error) {
    console.error('Admin API error:', error)
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: error instanceof Error && error.message.includes('Permission denied') ? 403 : 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
