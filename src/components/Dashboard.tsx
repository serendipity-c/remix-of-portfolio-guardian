import { useState, useEffect } from 'react';
import { Stock, Alert } from '@/types/stock';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AIDecisionCard } from './AIDecisionCard';
import { UserPortfolioPanel } from './UserPortfolioPanel';
import { ExportStockListButton } from './ExportStockListButton';

interface DashboardProps {
  stocks: Stock[];
  alerts: Alert[];
  onViewAlerts: () => void;
  onViewStock: (symbol: string) => void;
}

export function Dashboard({ stocks, alerts, onViewAlerts, onViewStock }: DashboardProps) {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // 计算总资产和盈亏 (模拟数据，实际应从用户持仓计算)
  const totalAssets = stocks.reduce((sum, s) => sum + (s.price * 100), 0);
  const todayPnL = stocks.reduce((sum, s) => sum + (s.change * 100), 0);
  const todayPnLPercent = totalAssets > 0 ? (todayPnL / (totalAssets - todayPnL)) * 100 : 0;

  // 持仓状态统计
  const upStocks = stocks.filter(s => s.changePercent > 0);
  const downStocks = stocks.filter(s => s.changePercent < 0);
  const flatStocks = stocks.filter(s => s.changePercent === 0);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 2,
    }).format(value);
  };

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 9) return '早安';
    if (hour < 12) return '上午好';
    if (hour < 14) return '中午好';
    if (hour < 18) return '下午好';
    return '晚上好';
  };

  return (
    <div className="space-y-6">
      {/* 问候语和时间 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{getGreeting()}</h1>
          <p className="text-muted-foreground text-sm">
            {currentTime.toLocaleDateString('zh-CN', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ExportStockListButton />
          <div className="text-right">
            <p className="text-3xl font-mono-numbers text-foreground">
              {currentTime.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        </div>
      </div>

      {/* 核心仪表盘 - 简洁版 */}
      <div className="grid grid-cols-2 gap-3">
        {/* 今日盈亏 */}
        <div className="glass-card rounded-xl p-4">
          <p className="text-muted-foreground text-xs mb-1">今日盈亏</p>
          <p className={cn(
            "text-xl font-mono-numbers font-bold",
            todayPnL > 0 ? "text-gain" : todayPnL < 0 ? "text-loss" : "text-foreground"
          )}>
            {todayPnL >= 0 ? '+' : ''}{todayPnLPercent.toFixed(2)}%
          </p>
        </div>

        {/* 持仓状态 */}
        <div className="glass-card rounded-xl p-4">
          <p className="text-muted-foreground text-xs mb-1">涨/跌/平</p>
          <div className="flex items-center gap-2">
            <span className="text-lg font-mono-numbers font-bold text-gain">{upStocks.length}</span>
            <span className="text-muted-foreground">/</span>
            <span className="text-lg font-mono-numbers font-bold text-loss">{downStocks.length}</span>
            <span className="text-muted-foreground">/</span>
            <span className="text-lg font-mono-numbers font-bold text-muted-foreground">{flatStocks.length}</span>
          </div>
        </div>
      </div>

      {/* 用户持仓管理 */}
      <UserPortfolioPanel onViewStock={onViewStock} />

      {/* AI智能决策卡片 - 核心功能，占据主要空间 */}
      <AIDecisionCard stocks={stocks} onViewStock={onViewStock} />
    </div>
  );
}
