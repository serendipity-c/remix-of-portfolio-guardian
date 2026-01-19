/**
 * 消息推送面板 - 核心组件
 * 
 * 功能优先级：
 * 1️⃣ 消息推送（最高优先级）
 * 2️⃣ 信息筛选与压缩
 * 3️⃣ AI 影响解读
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Bell,
  Newspaper,
  Zap,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { DailyMarketBrief, FilterStats } from './DailyMarketBrief';
import { BreakingPushManager, BreakingIndicator } from './BreakingPush';
import {
  PushMessage,
  BreakingPush as BreakingPushType,
  getDailyPushStats,
  tripleFilter,
  CATEGORY_LABELS,
} from '@/services/messagePushService';
import { Stock } from '@/types/stock';
import { useEmailNotifications } from '@/hooks/useEmailNotifications';

interface MessagePushPanelProps {
  className?: string;
  watchlistStocks?: Stock[];
}

export function MessagePushPanel({ className, watchlistStocks = [] }: MessagePushPanelProps) {
  const [activeTab, setActiveTab] = useState('daily');
  const [breakingPushes, setBreakingPushes] = useState<BreakingPushType[]>([]);
  const [filterStats, setFilterStats] = useState<FilterStats>({
    total: 0,
    passed: 0,
    filtered: 0,
    byReason: {
      importance: 0,
      certainty: 0,
      forwardLooking: 0,
    },
    bySentiment: {
      bullish: 0,
      bearish: 0,
      neutral: 0,
    },
  });

  const { sendBreakingNews } = useEmailNotifications();
  const stats = getDailyPushStats();
  const watchlistSymbols = watchlistStocks.map((s) => s.symbol);
  const watchlistNames = watchlistStocks.map((s) => s.name);

  const handleDismissBreaking = (id: string) => {
    setBreakingPushes((prev) => prev.filter((p) => p.id !== id));
  };

  // 处理突发新闻邮件发送
  const handleBreakingNewsEmail = async (push: BreakingPushType) => {
    try {
      await sendBreakingNews(push.message);
    } catch (error) {
      console.error('发送突发新闻邮件失败:', error);
    }
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* 突发推送管理 */}
      <BreakingPushManager
        pushes={breakingPushes}
        onDismiss={handleDismissBreaking}
        onEmailSent={handleBreakingNewsEmail}
      />

      {/* 主面板 */}
      <Card className="glass-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bell className="w-5 h-5 text-primary" />
              智能推送
            </CardTitle>
            <div className="flex items-center gap-2">
              {watchlistStocks.length > 0 && (
                <Badge variant="outline" className="text-xs">
                  关注 {watchlistStocks.length} 只
                </Badge>
              )}
              {breakingPushes.length > 0 && (
                <BreakingIndicator count={breakingPushes.length} onClick={() => {}} />
              )}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            仅推送与自选股相关的重要信息
          </p>
        </CardHeader>

        <CardContent className="pt-0">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="daily" className="gap-1">
                <Newspaper className="w-4 h-4" />
                每日要点
              </TabsTrigger>
              <TabsTrigger value="filter" className="gap-1">
                <Filter className="w-4 h-4" />
                筛选统计
              </TabsTrigger>
            </TabsList>

            <TabsContent value="daily" className="mt-0">
              <DailyMarketBrief watchlistStocks={watchlistStocks} onStatsChange={setFilterStats} />
            </TabsContent>

            <TabsContent value="filter" className="mt-0">
              <FilterStatsPanel stats={filterStats} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

// 筛选统计面板
function FilterStatsPanel({ stats }: { stats: FilterStats }) {
  const dailyStats = getDailyPushStats();

  return (
    <div className="space-y-4">
      {/* 统计卡片 */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 rounded-lg bg-secondary/30 text-center">
          <div className="text-2xl font-bold text-foreground">{stats.total}</div>
          <div className="text-xs text-muted-foreground">今日信息</div>
        </div>
        <div className="p-3 rounded-lg bg-gain/10 text-center">
          <div className="text-2xl font-bold text-gain">{stats.passed}</div>
          <div className="text-xs text-muted-foreground">通过筛选</div>
        </div>
        <div className="p-3 rounded-lg bg-muted/30 text-center">
          <div className="text-2xl font-bold text-muted-foreground">{stats.filtered}</div>
          <div className="text-xs text-muted-foreground">已过滤</div>
        </div>
      </div>

      {/* 情绪分布 */}
      <Card className="bg-secondary/20">
        <CardHeader className="py-3">
          <CardTitle className="text-sm">消息情绪分布</CardTitle>
        </CardHeader>
        <CardContent className="py-0 pb-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 rounded bg-gain/10">
              <div className="text-lg font-bold text-gain">{stats.bySentiment.bullish}</div>
              <div className="text-xs text-muted-foreground">利好</div>
            </div>
            <div className="p-2 rounded bg-loss/10">
              <div className="text-lg font-bold text-loss">{stats.bySentiment.bearish}</div>
              <div className="text-xs text-muted-foreground">利空</div>
            </div>
            <div className="p-2 rounded bg-muted/30">
              <div className="text-lg font-bold text-muted-foreground">{stats.bySentiment.neutral}</div>
              <div className="text-xs text-muted-foreground">中性</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 筛选原因分布 */}
      <Card className="bg-secondary/20">
        <CardHeader className="py-3">
          <CardTitle className="text-sm">过滤原因分布</CardTitle>
        </CardHeader>
        <CardContent className="py-0 pb-3">
          <div className="space-y-3">
            <FilterReasonBar 
              label="不满足重要性"
              count={stats.byReason.importance}
              total={stats.filtered}
              color="bg-red-500/60"
            />
            <FilterReasonBar 
              label="不满足确定性"
              count={stats.byReason.certainty}
              total={stats.filtered}
              color="bg-amber-500/60"
            />
            <FilterReasonBar 
              label="不满足前瞻性"
              count={stats.byReason.forwardLooking}
              total={stats.filtered}
              color="bg-blue-500/60"
            />
          </div>
        </CardContent>
      </Card>

      {/* 筛选标准说明 */}
      <div className="p-4 rounded-lg bg-info/10 border border-info/20">
        <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-info" />
          三重筛选标准
        </h4>
        <ul className="text-xs text-muted-foreground space-y-1.5">
          <li className="flex items-start gap-2">
            <span className="text-primary">①</span>
            <span><strong>重要性</strong>：宏观政策/行业趋势/基本面/资金面</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">②</span>
            <span><strong>确定性</strong>：官方政策/公司公告/财报/多源验证新闻</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">③</span>
            <span><strong>前瞻性</strong>：可能改变市场对未来盈利/空间/风险的预期</span>
          </li>
        </ul>
      </div>

      {/* 禁止推送说明 */}
      <div className="p-4 rounded-lg bg-loss/10 border border-loss/20">
        <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-loss" />
          禁止推送
        </h4>
        <ul className="text-xs text-muted-foreground space-y-1">
          <li>• 盘中噪音、情绪性解读</li>
          <li>• 单一大V主观观点</li>
          <li>• 未验证传闻</li>
          <li>• 事后分析（为什么涨/跌）</li>
        </ul>
      </div>
    </div>
  );
}

// 过滤原因进度条
function FilterReasonBar({ 
  label, 
  count, 
  total, 
  color 
}: { 
  label: string; 
  count: number; 
  total: number; 
  color: string;
}) {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-foreground">{count}条</span>
      </div>
      <div className="h-2 rounded-full bg-secondary/50 overflow-hidden">
        <div 
          className={cn("h-full rounded-full transition-all", color)}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
