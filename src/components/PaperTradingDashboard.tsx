import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3, 
  FileText, 
  RefreshCw,
  CheckCircle,
  XCircle,
  MinusCircle,
  Plus,
  AlertTriangle
} from 'lucide-react';
import {
  getStrategyComparison,
  getLatestReports,
  generateEvaluationReport,
  getPaperAccounts,
  getAccountPositions,
  getAccountTrades,
  EvaluationReport,
  PaperAccount,
  PaperPosition,
  PaperTrade
} from '@/services/paperTradingService';
import { AddPositionDialog } from '@/components/AddPositionDialog';
import { cn } from '@/lib/utils';

// 格式化金额
function formatMoney(value: number): string {
  if (value >= 10000) {
    return `${(value / 10000).toFixed(2)}万`;
  }
  return value.toFixed(2);
}

// 格式化百分比
function formatPercent(value: number): string {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

// 策略名称映射
const STRATEGY_NAMES: Record<string, string> = {
  all_ai: '全AI建议组',
  critical_only: '仅红色警报组',
  buy_and_hold: '买入持有组'
};

export function PaperTradingDashboard() {
  const [isLoading, setIsLoading] = useState(true);
  const [accounts, setAccounts] = useState<PaperAccount[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<PaperAccount | null>(null);
  const [positions, setPositions] = useState<PaperPosition[]>([]);
  const [trades, setTrades] = useState<PaperTrade[]>([]);
  const [reports, setReports] = useState<EvaluationReport[]>([]);
  const [comparison, setComparison] = useState<{
    strategies: { name: string; type: string; value: number; returnPct: number }[];
    recommendations: { total: number; correct: number; incorrect: number; neutral: number };
  } | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [addPositionOpen, setAddPositionOpen] = useState(false);

  // 加载数据
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [accountsData, reportsData, comparisonData] = await Promise.all([
        getPaperAccounts(),
        getLatestReports(10),
        getStrategyComparison()
      ]);
      
      setAccounts(accountsData);
      setReports(reportsData);
      setComparison(comparisonData);
      
      if (accountsData.length > 0 && !selectedAccount) {
        setSelectedAccount(accountsData[0]);
      }
    } catch (error) {
      console.error('加载模拟盘数据失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // 加载账户详情
  const loadAccountDetails = async (account: PaperAccount) => {
    try {
      const [positionsData, tradesData] = await Promise.all([
        getAccountPositions(account.id),
        getAccountTrades(account.id, 20)
      ]);
      setPositions(positionsData);
      setTrades(tradesData);
    } catch (error) {
      console.error('加载账户详情失败:', error);
    }
  };

  // 生成报告
  const handleGenerateReport = async (type: 'daily' | 'weekly' | 'monthly') => {
    setIsGeneratingReport(true);
    try {
      const report = await generateEvaluationReport(type);
      if (report) {
        setReports(prev => [report, ...prev].slice(0, 10));
      }
    } catch (error) {
      console.error('生成报告失败:', error);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedAccount) {
      loadAccountDetails(selectedAccount);
    }
  }, [selectedAccount]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 标题和刷新按钮 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">模拟盘评估系统</h2>
          <p className="text-muted-foreground text-sm">内部策略验证 - 不向用户展示</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadData}>
          <RefreshCw className="h-4 w-4 mr-2" />
          刷新数据
        </Button>
      </div>

      {/* 策略对比概览 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {comparison?.strategies.map((strategy) => (
          <Card key={strategy.type} className={cn(
            "transition-all",
            strategy.returnPct > 0 ? "border-green-500/30" : strategy.returnPct < 0 ? "border-red-500/30" : ""
          )}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                {strategy.name}
                {strategy.type === 'all_ai' && <Badge variant="secondary">主策略</Badge>}
              </CardTitle>
              <CardDescription>
                {strategy.type === 'all_ai' ? '执行所有AI建议' : 
                 strategy.type === 'critical_only' ? '仅执行高置信度建议' : 
                 '不执行任何建议（基准）'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold">
                    {formatMoney(strategy.value)}
                  </p>
                  <p className="text-sm text-muted-foreground">账户价值</p>
                </div>
                <div className={cn(
                  "flex items-center gap-1 text-lg font-semibold",
                  strategy.returnPct > 0 ? "text-green-500" : strategy.returnPct < 0 ? "text-red-500" : ""
                )}>
                  {strategy.returnPct > 0 ? <TrendingUp className="h-5 w-5" /> : 
                   strategy.returnPct < 0 ? <TrendingDown className="h-5 w-5" /> : null}
                  {formatPercent(strategy.returnPct)}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* AI建议效果统计 */}
      {comparison?.recommendations && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              AI建议效果统计
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <p className="text-3xl font-bold">{comparison.recommendations.total}</p>
                <p className="text-sm text-muted-foreground">总建议数</p>
              </div>
              <div className="text-center p-4 bg-green-500/10 rounded-lg">
                <div className="flex items-center justify-center gap-1">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <p className="text-3xl font-bold text-green-500">{comparison.recommendations.correct}</p>
                </div>
                <p className="text-sm text-muted-foreground">正确建议</p>
              </div>
              <div className="text-center p-4 bg-red-500/10 rounded-lg">
                <div className="flex items-center justify-center gap-1">
                  <XCircle className="h-5 w-5 text-red-500" />
                  <p className="text-3xl font-bold text-red-500">{comparison.recommendations.incorrect}</p>
                </div>
                <p className="text-sm text-muted-foreground">错误建议</p>
              </div>
              <div className="text-center p-4 bg-yellow-500/10 rounded-lg">
                <div className="flex items-center justify-center gap-1">
                  <MinusCircle className="h-5 w-5 text-yellow-500" />
                  <p className="text-3xl font-bold text-yellow-500">{comparison.recommendations.neutral}</p>
                </div>
                <p className="text-sm text-muted-foreground">无效建议</p>
              </div>
            </div>
            
            {/* 准确率 */}
            {comparison.recommendations.total > 0 && (
              <div className="mt-4 p-4 bg-muted/30 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">建议准确率</span>
                  <span className="text-lg font-bold">
                    {((comparison.recommendations.correct / 
                      (comparison.recommendations.correct + comparison.recommendations.incorrect + comparison.recommendations.neutral || 1)) * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-green-500 transition-all"
                    style={{ 
                      width: `${(comparison.recommendations.correct / comparison.recommendations.total) * 100}%` 
                    }}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 详细标签页 */}
      <Tabs defaultValue="accounts" className="w-full">
        <TabsList>
          <TabsTrigger value="accounts">账户详情</TabsTrigger>
          <TabsTrigger value="reports">评估报告</TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="space-y-4">
          {/* 账户选择 */}
          <div className="flex gap-2">
            {accounts.map(account => (
              <Button
                key={account.id}
                variant={selectedAccount?.id === account.id ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedAccount(account)}
              >
                {STRATEGY_NAMES[account.strategy_type] || account.name}
              </Button>
            ))}
          </div>

          {selectedAccount && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* 持仓列表 */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div>
                    <CardTitle className="text-base">当前持仓</CardTitle>
                    <CardDescription>
                      可用资金: ¥{formatMoney(selectedAccount.current_capital)}
                    </CardDescription>
                  </div>
                  <Button 
                    size="sm" 
                    onClick={() => setAddPositionOpen(true)}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    添加
                  </Button>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-64">
                    {positions.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">暂无持仓</p>
                    ) : (
                      <div className="space-y-2">
                        {positions.map(position => (
                          <div key={position.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                            <div>
                              <p className="font-medium">{position.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {position.symbol} · {position.quantity}股
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-medium">¥{formatMoney(position.market_value || 0)}</p>
                              <p className={cn(
                                "text-sm",
                                (position.unrealized_pnl || 0) >= 0 ? "text-green-500" : "text-red-500"
                              )}>
                                {formatPercent(((position.unrealized_pnl || 0) / (position.avg_cost * position.quantity)) * 100)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>

              {/* 交易记录 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">最近交易</CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-64">
                    {trades.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">暂无交易记录</p>
                    ) : (
                      <div className="space-y-2">
                        {trades.map(trade => (
                          <div key={trade.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                            <div>
                              <div className="flex items-center gap-2">
                                <Badge variant={
                                  trade.action === 'buy' || trade.action === 'add' ? 'default' : 'destructive'
                                }>
                                  {trade.action === 'buy' ? '买入' : 
                                   trade.action === 'sell' ? '卖出' :
                                   trade.action === 'add' ? '加仓' : '减仓'}
                                </Badge>
                                <span className="font-medium">{trade.name}</span>
                              </div>
                              <p className="text-sm text-muted-foreground mt-1">
                                {trade.quantity}股 × ¥{trade.price.toFixed(2)}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-medium">¥{formatMoney(trade.total_amount)}</p>
                              <p className="text-xs text-muted-foreground">
                                {new Date(trade.executed_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          {/* 生成报告按钮 */}
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => handleGenerateReport('daily')}
              disabled={isGeneratingReport}
            >
              <FileText className="h-4 w-4 mr-2" />
              生成日报
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => handleGenerateReport('weekly')}
              disabled={isGeneratingReport}
            >
              <FileText className="h-4 w-4 mr-2" />
              生成周报
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => handleGenerateReport('monthly')}
              disabled={isGeneratingReport}
            >
              <FileText className="h-4 w-4 mr-2" />
              生成月报
            </Button>
          </div>

          {/* 报告列表 */}
          <Card>
            <CardContent className="pt-6">
              <ScrollArea className="h-96">
                {reports.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">暂无评估报告</p>
                ) : (
                  <div className="space-y-4">
                    {reports.map(report => (
                      <div key={report.id} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant="outline">
                            {report.report_type === 'daily' ? '日报' : 
                             report.report_type === 'weekly' ? '周报' : '月报'}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {report.period_start} ~ {report.period_end}
                          </span>
                        </div>
                        
                        <p className="font-medium mb-3">{report.summary}</p>
                        
                        <div className="grid grid-cols-3 gap-2 text-sm">
                          <div className={cn(
                            "p-2 rounded text-center",
                            report.all_ai_return >= report.buy_hold_return ? "bg-green-500/10" : "bg-red-500/10"
                          )}>
                            <p className="text-xs text-muted-foreground">全AI</p>
                            <p className="font-medium">{formatPercent(report.all_ai_return)}</p>
                          </div>
                          <div className={cn(
                            "p-2 rounded text-center",
                            report.critical_only_return >= report.buy_hold_return ? "bg-green-500/10" : "bg-red-500/10"
                          )}>
                            <p className="text-xs text-muted-foreground">仅红色</p>
                            <p className="font-medium">{formatPercent(report.critical_only_return)}</p>
                          </div>
                          <div className="p-2 rounded text-center bg-muted/50">
                            <p className="text-xs text-muted-foreground">买入持有</p>
                            <p className="font-medium">{formatPercent(report.buy_hold_return)}</p>
                          </div>
                        </div>

                        {/* 改进建议 */}
                        {Array.isArray(report.recommendations) && report.recommendations.length > 0 && (
                          <div className="mt-3 p-2 bg-yellow-500/10 rounded">
                            <div className="flex items-center gap-1 text-sm text-yellow-600 mb-1">
                              <AlertTriangle className="h-4 w-4" />
                              <span className="font-medium">改进建议</span>
                            </div>
                            <ul className="text-xs text-muted-foreground space-y-1">
                              {report.recommendations.map((rec: string, idx: number) => (
                                <li key={idx}>• {rec}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 添加持仓对话框 */}
      {selectedAccount && (
        <AddPositionDialog
          open={addPositionOpen}
          onOpenChange={setAddPositionOpen}
          accountId={selectedAccount.id}
          onPositionAdded={() => loadAccountDetails(selectedAccount)}
        />
      )}
    </div>
  );
}
