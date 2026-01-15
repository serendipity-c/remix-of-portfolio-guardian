import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Users,
  BarChart3,
  TrendingUp,
  Activity,
  Shield,
  Search,
  Calendar,
  RefreshCw,
} from 'lucide-react';
import { useAdmin } from '@/hooks/useAdmin';
import { UserProfile, UsageStats, DailyStats } from '@/types/admin';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

interface AdminPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AdminPanel({ open, onOpenChange }: AdminPanelProps) {
  const { isAdmin, getAllUsers, getUsageStats } = useAdmin();
  const [activeTab, setActiveTab] = useState('overview');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // 加载数据
  const loadData = async () => {
    if (!isAdmin) return;

    setIsLoading(true);
    try {
      const [usersData, statsData] = await Promise.all([getAllUsers(), getUsageStats()]);
      setUsers(usersData);
      setStats(statsData);
    } catch (error) {
      console.error('加载数据失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // 对话框打开时加载数据
  useEffect(() => {
    if (open && isAdmin) {
      loadData();
    }
  }, [open, isAdmin]);

  // 过滤用户
  const filteredUsers = users.filter(
    (user) =>
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isAdmin) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            管理员面板
          </DialogTitle>
          <DialogDescription>管理用户和查看应用使用情况</DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">概览</TabsTrigger>
            <TabsTrigger value="users">用户管理</TabsTrigger>
            <TabsTrigger value="stats">使用统计</TabsTrigger>
          </TabsList>

          {/* 概览 Tab */}
          <TabsContent value="overview" className="mt-4">
            <ScrollArea className="h-[calc(90vh-180px)]">
              <div className="space-y-4 pr-4">
                {isLoading ? (
                  <OverviewSkeleton />
                ) : stats ? (
                  <>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                      <StatsCard
                        title="总用户数"
                        value={stats.total_users}
                        icon={Users}
                        description="注册用户总数"
                      />
                      <StatsCard
                        title="活跃用户"
                        value={stats.active_users}
                        icon={Activity}
                        description="最近7天活跃"
                      />
                      <StatsCard
                        title="新增用户"
                        value={stats.new_users}
                        icon={TrendingUp}
                        description="最近30天新增"
                      />
                      <StatsCard
                        title="自选股总数"
                        value={stats.total_watchlists}
                        icon={BarChart3}
                        description="所有用户自选股"
                      />
                    </div>

                    <Card>
                      <CardHeader>
                        <CardTitle>快速操作</CardTitle>
                        <CardDescription>常用管理功能</CardDescription>
                      </CardHeader>
                      <CardContent className="flex gap-2">
                        <Button onClick={loadData} variant="outline" size="sm">
                          <RefreshCw className="w-4 h-4 mr-2" />
                          刷新数据
                        </Button>
                        <Button onClick={() => setActiveTab('users')} variant="outline" size="sm">
                          <Users className="w-4 h-4 mr-2" />
                          查看用户
                        </Button>
                        <Button onClick={() => setActiveTab('stats')} variant="outline" size="sm">
                          <BarChart3 className="w-4 h-4 mr-2" />
                          查看统计
                        </Button>
                      </CardContent>
                    </Card>
                  </>
                ) : null}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* 用户管理 Tab */}
          <TabsContent value="users" className="mt-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="搜索用户邮箱或角色..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8"
                  />
                </div>
                <Button onClick={loadData} variant="outline" size="sm">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  刷新
                </Button>
              </div>

              <ScrollArea className="h-[calc(90vh-240px)]">
                {isLoading ? (
                  <UserTableSkeleton />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>邮箱</TableHead>
                        <TableHead>角色</TableHead>
                        <TableHead>自选股数</TableHead>
                        <TableHead>注册时间</TableHead>
                        <TableHead>最后登录</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredUsers.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-muted-foreground">
                            {searchQuery ? '未找到匹配的用户' : '暂无用户数据'}
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredUsers.map((user) => (
                          <TableRow key={user.id}>
                            <TableCell className="font-medium">{user.email}</TableCell>
                            <TableCell>
                              <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                                {user.role === 'admin' ? '管理员' : '用户'}
                              </Badge>
                            </TableCell>
                            <TableCell>{user.watchlist_count || 0}</TableCell>
                            <TableCell>
                              {format(new Date(user.created_at), 'yyyy-MM-dd', { locale: zhCN })}
                            </TableCell>
                            <TableCell>
                              {user.last_login_at
                                ? format(new Date(user.last_login_at), 'yyyy-MM-dd HH:mm', {
                                    locale: zhCN,
                                  })
                                : '从未登录'}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                )}
              </ScrollArea>
            </div>
          </TabsContent>

          {/* 使用统计 Tab */}
          <TabsContent value="stats" className="mt-4">
            <ScrollArea className="h-[calc(90vh-180px)]">
              <div className="space-y-4 pr-4">
                {isLoading ? (
                  <StatsSkeleton />
                ) : stats ? (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      <Card>
                        <CardHeader>
                          <CardTitle>用户统计</CardTitle>
                          <CardDescription>当前用户概况</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">总用户数</span>
                            <span className="font-bold">{stats.total_users}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">活跃用户（7天）</span>
                            <span className="font-bold">{stats.active_users}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">新增用户（30天）</span>
                            <span className="font-bold">{stats.new_users}</span>
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle>内容统计</CardTitle>
                          <CardDescription>平台内容概况</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">自选股总数</span>
                            <span className="font-bold">{stats.total_watchlists}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">人均自选股</span>
                            <span className="font-bold">
                              {stats.total_users > 0
                                ? (stats.total_watchlists / stats.total_users).toFixed(1)
                                : '0'}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    <Card>
                      <CardHeader>
                        <CardTitle>每日统计</CardTitle>
                        <CardDescription>最近30天的使用趋势</CardDescription>
                      </CardHeader>
                      <CardContent>
                        {stats.daily_stats.length === 0 ? (
                          <p className="text-sm text-muted-foreground text-center py-4">暂无历史数据</p>
                        ) : (
                          <ScrollArea className="h-[300px]">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>日期</TableHead>
                                  <TableHead>总用户</TableHead>
                                  <TableHead>活跃用户</TableHead>
                                  <TableHead>新增用户</TableHead>
                                  <TableHead>自选股</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {stats.daily_stats.map((day: DailyStats) => (
                                  <TableRow key={day.id}>
                                    <TableCell>
                                      <div className="flex items-center gap-2">
                                        <Calendar className="w-4 h-4 text-muted-foreground" />
                                        {format(new Date(day.date), 'yyyy-MM-dd', { locale: zhCN })}
                                      </div>
                                    </TableCell>
                                    <TableCell>{day.total_users}</TableCell>
                                    <TableCell>{day.active_users}</TableCell>
                                    <TableCell>{day.new_users}</TableCell>
                                    <TableCell>{day.total_watchlists}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </ScrollArea>
                        )}
                      </CardContent>
                    </Card>
                  </>
                ) : null}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

// 统计卡片组件
interface StatsCardProps {
  title: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

function StatsCard({ title, value, icon: Icon, description }: StatsCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value.toLocaleString()}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

// 骨架屏组件
function OverviewSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-4" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-8 w-20 mb-2" />
            <Skeleton className="h-3 w-32" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function UserTableSkeleton() {
  return (
    <div className="space-y-2">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex gap-4">
          <Skeleton className="h-12 flex-1" />
          <Skeleton className="h-12 w-20" />
          <Skeleton className="h-12 w-20" />
          <Skeleton className="h-12 w-24" />
          <Skeleton className="h-12 w-32" />
        </div>
      ))}
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-24 mb-2" />
          <Skeleton className="h-4 w-32" />
        </CardHeader>
        <CardContent className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex justify-between">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-12" />
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-24 mb-2" />
          <Skeleton className="h-4 w-32" />
        </CardHeader>
        <CardContent className="space-y-2">
          {[1, 2].map((i) => (
            <div key={i} className="flex justify-between">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-12" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
