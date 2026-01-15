import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Plus, RefreshCw, Trash2, TrendingUp, TrendingDown, Loader2, Edit2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { AddPositionDialog } from './AddPositionDialog';
import { EditPositionDialog } from './EditPositionDialog';
import { formatTsCode } from '@/services/stockDataService';

interface Position {
  id: string;
  symbol: string;
  name: string;
  quantity: number;
  avg_cost: number;
  current_price: number | null;
  market_value: number | null;
  unrealized_pnl: number | null;
  account_id: string;
}

interface UserPortfolioPanelProps {
  onViewStock?: (symbol: string) => void;
}

export function UserPortfolioPanel({ onViewStock }: UserPortfolioPanelProps) {
  const [positions, setPositions] = useState<Position[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingPosition, setEditingPosition] = useState<Position | null>(null);
  const [defaultAccountId, setDefaultAccountId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // 获取用户和默认账户
  const initializeUser = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setIsLoading(false);
      return;
    }
    setUserId(user.id);

    // 获取或创建默认账户
    const { data: accounts } = await supabase
      .from('paper_trading_accounts')
      .select('id')
      .eq('user_id', user.id)
      .eq('strategy_type', 'user_portfolio')
      .limit(1);

    if (accounts && accounts.length > 0) {
      setDefaultAccountId(accounts[0].id);
    } else {
      // 创建默认用户持仓账户
      const { data: newAccount, error } = await supabase
        .from('paper_trading_accounts')
        .insert({
          user_id: user.id,
          name: '我的持仓',
          description: '用户自定义持仓组合',
          strategy_type: 'user_portfolio',
          initial_capital: 0,
          current_capital: 0,
        })
        .select('id')
        .single();

      if (!error && newAccount) {
        setDefaultAccountId(newAccount.id);
      }
    }
  }, []);

  // 加载持仓数据
  const loadPositions = useCallback(async () => {
    if (!userId) return;

    try {
      const { data, error } = await supabase
        .from('paper_positions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setPositions(data);
      }
    } catch (err) {
      console.error('加载持仓失败:', err);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  // 刷新实时价格
  const refreshPrices = async () => {
    if (positions.length === 0) return;
    
    setIsRefreshing(true);
    try {
      const symbols = positions.map(p => formatTsCode(p.symbol));
      const { data, error } = await supabase.functions.invoke('market-data', {
        body: {
          action: 'batch_quotes',
          symbols,
        }
      });

      if (!error && data?.code === 0 && data?.data) {
        const updates = positions.map(position => {
          const tsCode = formatTsCode(position.symbol);
          const quote = data.data[tsCode];
          if (quote?.code === 0 && quote?.data) {
            const currentPrice = quote.data.price || quote.data.close || position.current_price;
            const marketValue = position.quantity * (currentPrice || 0);
            const unrealizedPnl = marketValue - (position.quantity * position.avg_cost);
            return {
              ...position,
              current_price: currentPrice,
              market_value: marketValue,
              unrealized_pnl: unrealizedPnl,
            };
          }
          return position;
        });

        setPositions(updates);

        // 批量更新数据库
        for (const pos of updates) {
          await supabase
            .from('paper_positions')
            .update({
              current_price: pos.current_price,
              market_value: pos.market_value,
              unrealized_pnl: pos.unrealized_pnl,
              updated_at: new Date().toISOString(),
            })
            .eq('id', pos.id);
        }
      }
    } catch (err) {
      console.error('刷新价格失败:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // 删除持仓
  const handleDeletePosition = async (positionId: string) => {
    try {
      const { error } = await supabase
        .from('paper_positions')
        .delete()
        .eq('id', positionId);

      if (!error) {
        setPositions(prev => prev.filter(p => p.id !== positionId));
      }
    } catch (err) {
      console.error('删除持仓失败:', err);
    }
  };

  useEffect(() => {
    initializeUser();
  }, [initializeUser]);

  useEffect(() => {
    if (userId) {
      loadPositions();
    }
  }, [userId, loadPositions]);

  // 计算汇总
  const totalMarketValue = positions.reduce((sum, p) => sum + (p.market_value || 0), 0);
  const totalPnl = positions.reduce((sum, p) => sum + (p.unrealized_pnl || 0), 0);
  const totalCost = positions.reduce((sum, p) => sum + (p.quantity * p.avg_cost), 0);
  const totalPnlPercent = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0;

  if (!userId) {
    return (
      <Card className="glass-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-medium">我的持仓</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            请先登录以管理您的持仓
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-medium">我的持仓</CardTitle>
          <div className="flex items-center gap-1">
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-7 w-7"
              onClick={refreshPrices}
              disabled={isRefreshing || positions.length === 0}
            >
              <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-7 w-7"
              onClick={() => setShowAddDialog(true)}
              disabled={!defaultAccountId}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* 汇总信息 */}
        {positions.length > 0 && (
          <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-muted/30">
            <div>
              <p className="text-xs text-muted-foreground">总市值</p>
              <p className="text-sm font-mono-numbers font-medium">
                ¥{totalMarketValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">浮动盈亏</p>
              <p className={cn(
                "text-sm font-mono-numbers font-medium",
                totalPnl > 0 ? "text-gain" : totalPnl < 0 ? "text-loss" : ""
              )}>
                {totalPnl >= 0 ? '+' : ''}{totalPnl.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                <span className="text-xs ml-1">
                  ({totalPnlPercent >= 0 ? '+' : ''}{totalPnlPercent.toFixed(2)}%)
                </span>
              </p>
            </div>
          </div>
        )}

        {/* 持仓列表 */}
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : positions.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-sm text-muted-foreground mb-3">暂无持仓</p>
            <Button 
              size="sm" 
              onClick={() => setShowAddDialog(true)}
              disabled={!defaultAccountId}
            >
              <Plus className="h-4 w-4 mr-1" />
              添加持仓
            </Button>
          </div>
        ) : (
          <ScrollArea className="max-h-[300px]">
            <div className="space-y-2">
              {positions.map((position) => {
                const pnl = position.unrealized_pnl || 0;
                const pnlPercent = position.avg_cost > 0 
                  ? ((position.current_price || position.avg_cost) - position.avg_cost) / position.avg_cost * 100 
                  : 0;

                return (
                  <div 
                    key={position.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors cursor-pointer group"
                    onClick={() => onViewStock?.(position.symbol)}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm truncate">{position.name}</span>
                        <Badge variant="outline" className="text-[10px] px-1 py-0">
                          {position.symbol}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        <span>{position.quantity}股</span>
                        <span>成本 ¥{position.avg_cost.toFixed(2)}</span>
                        {position.current_price && (
                          <span>现价 ¥{position.current_price.toFixed(2)}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <div className={cn(
                          "flex items-center text-sm font-mono-numbers",
                          pnl > 0 ? "text-gain" : pnl < 0 ? "text-loss" : ""
                        )}>
                          {pnl > 0 ? <TrendingUp className="h-3 w-3 mr-0.5" /> : 
                           pnl < 0 ? <TrendingDown className="h-3 w-3 mr-0.5" /> : null}
                          {pnlPercent >= 0 ? '+' : ''}{pnlPercent.toFixed(2)}%
                        </div>
                        <p className={cn(
                          "text-xs font-mono-numbers",
                          pnl > 0 ? "text-gain" : pnl < 0 ? "text-loss" : "text-muted-foreground"
                        )}>
                          {pnl >= 0 ? '+' : ''}¥{pnl.toFixed(2)}
                        </p>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingPosition(position);
                          }}
                        >
                          <Edit2 className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-destructive hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeletePosition(position.id);
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>

      {/* 添加持仓对话框 */}
      {defaultAccountId && (
        <AddPositionDialog
          open={showAddDialog}
          onOpenChange={setShowAddDialog}
          accountId={defaultAccountId}
          onPositionAdded={loadPositions}
        />
      )}

      {/* 编辑持仓对话框 */}
      {editingPosition && (
        <EditPositionDialog
          open={!!editingPosition}
          onOpenChange={(open) => !open && setEditingPosition(null)}
          position={editingPosition}
          onPositionUpdated={loadPositions}
        />
      )}
    </Card>
  );
}
