import { useState } from 'react';
import { Target, RefreshCw, TrendingUp, AlertTriangle, CheckCircle, Settings2, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Stock, StrategyConfig } from '@/types/stock';

interface StrategyPanelProps {
  stocks: Stock[];
}

export function StrategyPanel({ stocks }: StrategyPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [strategies, setStrategies] = useState<StrategyConfig[]>([
    {
      id: '1',
      name: '趋势跟踪策略',
      description: '基于均线突破的趋势跟踪策略',
      rules: [
        { type: 'buy', condition: '股价突破20日均线', value: 20, enabled: true },
        { type: 'sell', condition: '股价跌破20日均线', value: 20, enabled: true },
        { type: 'stop_loss', condition: '亏损超过', value: 8, enabled: true },
        { type: 'take_profit', condition: '盈利超过', value: 20, enabled: true },
      ],
      performance: {
        totalReturn: 15.6,
        winRate: 62.5,
        maxDrawdown: -12.3,
        sharpeRatio: 1.45,
      },
    },
    {
      id: '2',
      name: '价值投资策略',
      description: '基于估值指标的价值投资策略',
      rules: [
        { type: 'buy', condition: 'PE低于行业平均', value: 15, enabled: true },
        { type: 'sell', condition: 'PE高于行业平均50%', value: 50, enabled: true },
        { type: 'stop_loss', condition: '亏损超过', value: 15, enabled: false },
        { type: 'take_profit', condition: '盈利超过', value: 50, enabled: true },
      ],
      performance: {
        totalReturn: 28.3,
        winRate: 55.0,
        maxDrawdown: -18.5,
        sharpeRatio: 1.12,
      },
    },
  ]);

  const [showAddRule, setShowAddRule] = useState(false);
  const [newRule, setNewRule] = useState({
    type: 'buy' as 'buy' | 'sell' | 'stop_loss' | 'take_profit',
    condition: '',
    value: 0,
  });

  const generateStrategyOptimization = async () => {
    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('ai-analysis', {
        body: {
          type: 'strategy_optimize',
          data: {
            stocks: stocks.map(s => ({
              symbol: s.symbol,
              name: s.name,
              price: s.price,
              change: s.changePercent,
              volume: s.volume,
            })),
            strategies: strategies.map(s => ({
              name: s.name,
              rules: s.rules,
              performance: s.performance,
            })),
          }
        }
      });

      if (error) throw error;
      setAiAnalysis(data.analysis);
      toast.success('策略优化建议已生成');
    } catch (error) {
      console.error('Strategy optimization error:', error);
      toast.error('生成优化建议失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleRule = (strategyId: string, ruleIndex: number) => {
    setStrategies(prev => prev.map(s => {
      if (s.id === strategyId) {
        const newRules = [...s.rules];
        newRules[ruleIndex] = { ...newRules[ruleIndex], enabled: !newRules[ruleIndex].enabled };
        return { ...s, rules: newRules };
      }
      return s;
    }));
    toast.success('规则已更新');
  };

  const addRuleToStrategy = (strategyId: string) => {
    if (!newRule.condition) {
      toast.error('请输入规则条件');
      return;
    }
    setStrategies(prev => prev.map(s => {
      if (s.id === strategyId) {
        return {
          ...s,
          rules: [...s.rules, { ...newRule, enabled: true }],
        };
      }
      return s;
    }));
    setNewRule({ type: 'buy', condition: '', value: 0 });
    setShowAddRule(false);
    toast.success('新规则已添加');
  };

  const deleteRule = (strategyId: string, ruleIndex: number) => {
    setStrategies(prev => prev.map(s => {
      if (s.id === strategyId) {
        const newRules = s.rules.filter((_, i) => i !== ruleIndex);
        return { ...s, rules: newRules };
      }
      return s;
    }));
    toast.success('规则已删除');
  };

  const getRuleTypeColor = (type: string) => {
    switch (type) {
      case 'buy': return 'bg-gain/20 text-gain border-gain';
      case 'sell': return 'bg-loss/20 text-loss border-loss';
      case 'stop_loss': return 'bg-loss/20 text-loss border-loss';
      case 'take_profit': return 'bg-gain/20 text-gain border-gain';
      default: return '';
    }
  };

  const getRuleTypeLabel = (type: string) => {
    switch (type) {
      case 'buy': return '买入';
      case 'sell': return '卖出';
      case 'stop_loss': return '止损';
      case 'take_profit': return '止盈';
      default: return type;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold">策略优化</h2>
        </div>
        <Button 
          onClick={generateStrategyOptimization} 
          disabled={isLoading}
          size="sm"
          className="gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          {isLoading ? '分析中...' : 'AI优化建议'}
        </Button>
      </div>

      <ScrollArea className="h-[500px] pr-4">
        <div className="space-y-4">
          {strategies.map((strategy) => (
            <Card key={strategy.id} className="glass-card p-4">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold">{strategy.name}</h3>
                  <p className="text-sm text-muted-foreground">{strategy.description}</p>
                </div>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <Settings2 className="w-4 h-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>编辑策略 - {strategy.name}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 mt-4">
                      <div className="space-y-2">
                        <Label>策略规则</Label>
                        {strategy.rules.map((rule, index) => (
                          <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-card/50">
                            <div className="flex items-center gap-2">
                              <Switch 
                                checked={rule.enabled} 
                                onCheckedChange={() => toggleRule(strategy.id, index)}
                              />
                              <Badge variant="outline" className={getRuleTypeColor(rule.type)}>
                                {getRuleTypeLabel(rule.type)}
                              </Badge>
                              <span className="text-sm">{rule.condition}</span>
                              <span className="text-sm font-mono">{rule.value}%</span>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => deleteRule(strategy.id, index)}
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </div>
                        ))}
                      </div>

                      <div className="border-t pt-4">
                        <Label className="mb-2 block">添加新规则</Label>
                        <div className="grid grid-cols-3 gap-2">
                          <Select 
                            value={newRule.type} 
                            onValueChange={(v) => setNewRule(prev => ({ ...prev, type: v as any }))}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="buy">买入</SelectItem>
                              <SelectItem value="sell">卖出</SelectItem>
                              <SelectItem value="stop_loss">止损</SelectItem>
                              <SelectItem value="take_profit">止盈</SelectItem>
                            </SelectContent>
                          </Select>
                          <Input
                            placeholder="条件描述"
                            value={newRule.condition}
                            onChange={(e) => setNewRule(prev => ({ ...prev, condition: e.target.value }))}
                          />
                          <div className="flex gap-2">
                            <Input
                              type="number"
                              placeholder="阈值%"
                              value={newRule.value || ''}
                              onChange={(e) => setNewRule(prev => ({ ...prev, value: Number(e.target.value) }))}
                            />
                            <Button onClick={() => addRuleToStrategy(strategy.id)}>
                              <Plus className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              {/* 策略绩效 */}
              <div className="grid grid-cols-4 gap-3 mb-4">
                <div className="text-center p-2 rounded-lg bg-card/50">
                  <div className={`text-lg font-bold ${strategy.performance.totalReturn >= 0 ? 'text-gain' : 'text-loss'}`}>
                    {strategy.performance.totalReturn >= 0 ? '+' : ''}{strategy.performance.totalReturn}%
                  </div>
                  <div className="text-xs text-muted-foreground">总收益</div>
                </div>
                <div className="text-center p-2 rounded-lg bg-card/50">
                  <div className="text-lg font-bold">{strategy.performance.winRate}%</div>
                  <div className="text-xs text-muted-foreground">胜率</div>
                </div>
                <div className="text-center p-2 rounded-lg bg-card/50">
                  <div className="text-lg font-bold text-loss">{strategy.performance.maxDrawdown}%</div>
                  <div className="text-xs text-muted-foreground">最大回撤</div>
                </div>
                <div className="text-center p-2 rounded-lg bg-card/50">
                  <div className="text-lg font-bold">{strategy.performance.sharpeRatio}</div>
                  <div className="text-xs text-muted-foreground">夏普比率</div>
                </div>
              </div>

              {/* 规则列表 */}
              <div className="space-y-2">
                <div className="text-xs text-muted-foreground mb-2">当前规则</div>
                {strategy.rules.map((rule, index) => (
                  <div 
                    key={index} 
                    className={`flex items-center justify-between p-2 rounded-lg ${rule.enabled ? 'bg-card/50' : 'bg-card/20 opacity-50'}`}
                  >
                    <div className="flex items-center gap-2">
                      {rule.enabled ? (
                        <CheckCircle className="w-4 h-4 text-gain" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-muted-foreground" />
                      )}
                      <Badge variant="outline" className={getRuleTypeColor(rule.type)}>
                        {getRuleTypeLabel(rule.type)}
                      </Badge>
                      <span className="text-sm">{rule.condition}</span>
                    </div>
                    <span className="font-mono text-sm">{rule.value}%</span>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </ScrollArea>

      {aiAnalysis && (
        <Card className="glass-card p-4 border-l-4 border-primary">
          <h3 className="text-sm font-medium mb-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            AI 策略优化建议
          </h3>
          <div className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
            {aiAnalysis}
          </div>
        </Card>
      )}
    </div>
  );
}
