import { supabase } from "@/integrations/supabase/client";
import { Stock } from "@/types/stock";
import { AIDecisionResult, StockDecision } from "./aiDecisionService";

// 获取当前用户ID
async function getCurrentUserId(): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id ?? null;
}

// 策略类型
export type StrategyType = 'all_ai' | 'critical_only' | 'buy_and_hold';

// 模拟账户
export interface PaperAccount {
  id: string;
  name: string;
  description: string;
  initial_capital: number;
  current_capital: number;
  strategy_type: StrategyType;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// 模拟持仓
export interface PaperPosition {
  id: string;
  account_id: string;
  symbol: string;
  name: string;
  quantity: number;
  avg_cost: number;
  current_price: number;
  market_value: number;
  unrealized_pnl: number;
}

// 模拟交易
export interface PaperTrade {
  id: string;
  account_id: string;
  symbol: string;
  name: string;
  action: 'buy' | 'sell' | 'reduce' | 'add';
  quantity: number;
  price: number;
  total_amount: number;
  ai_recommendation_id?: string;
  ai_confidence?: number;
  ai_reason?: string;
  trade_date: string;
  executed_at: string;
}

// AI建议记录
export interface AIRecommendation {
  id: string;
  symbol: string;
  name: string;
  action: string;
  confidence: number;
  reason?: string;
  urgency?: string;
  key_factors?: string[];
  price_at_recommendation: number;
  price_after_1d?: number;
  price_after_3d?: number;
  price_after_7d?: number;
  outcome?: 'correct' | 'incorrect' | 'neutral' | 'pending';
  created_at: string;
}

// 策略指标
export interface StrategyMetrics {
  id: string;
  account_id: string;
  metric_date: string;
  total_return_pct: number;
  daily_return_pct: number;
  max_drawdown_pct: number;
  sharpe_ratio: number;
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  correct_alerts: number;
  incorrect_alerts: number;
  neutral_alerts: number;
  avg_daily_alerts: number;
  critical_alert_ratio: number;
  warning_alert_ratio: number;
  info_alert_ratio: number;
  portfolio_value: number;
}

// 评估报告
export interface EvaluationReport {
  id: string;
  report_type: 'daily' | 'weekly' | 'monthly';
  period_start: string;
  period_end: string;
  summary: string;
  best_performing_strategy: string;
  worst_performing_strategy: string;
  key_findings: any;
  recommendations: any;
  all_ai_return: number;
  critical_only_return: number;
  buy_hold_return: number;
  created_at: string;
}

// 交易规则配置
const TRADING_CONFIG = {
  DEFAULT_POSITION_RATIO: 0.1, // 默认仓位比例 10%
  REDUCE_RATIO: 0.5, // 减仓比例 50%
  MIN_TRADE_AMOUNT: 1000, // 最小交易金额
  T_PLUS_N: 1, // T+1交易制度
  LIMIT_UP_DOWN: 0.1, // 涨跌停限制 10%
  LOT_SIZE: 100, // 每手100股
};

// 获取所有模拟账户
export async function getPaperAccounts(): Promise<PaperAccount[]> {
  const { data, error } = await supabase
    .from('paper_trading_accounts')
    .select('*')
    .eq('is_active', true);
  
  if (error) {
    console.error('获取模拟账户失败:', error);
    return [];
  }
  
  return data as PaperAccount[];
}

// 获取账户持仓
export async function getAccountPositions(accountId: string): Promise<PaperPosition[]> {
  const { data, error } = await supabase
    .from('paper_positions')
    .select('*')
    .eq('account_id', accountId);
  
  if (error) {
    console.error('获取持仓失败:', error);
    return [];
  }
  
  return data as PaperPosition[];
}

// 获取账户交易记录
export async function getAccountTrades(accountId: string, limit = 50): Promise<PaperTrade[]> {
  const { data, error } = await supabase
    .from('paper_trades')
    .select('*')
    .eq('account_id', accountId)
    .order('executed_at', { ascending: false })
    .limit(limit);
  
  if (error) {
    console.error('获取交易记录失败:', error);
    return [];
  }
  
  return data as PaperTrade[];
}

// 记录AI建议
export async function recordAIRecommendation(
  decision: StockDecision,
  currentPrice: number
): Promise<string | null> {
  const { data, error } = await supabase
    .from('ai_recommendations')
    .insert({
      symbol: decision.symbol,
      name: decision.name,
      action: decision.action,
      confidence: decision.confidence,
      reason: decision.reason,
      urgency: decision.urgency,
      key_factors: decision.keyFactors,
      price_at_recommendation: currentPrice,
      outcome: 'pending'
    })
    .select('id')
    .single();
  
  if (error) {
    console.error('记录AI建议失败:', error);
    return null;
  }
  
  return data.id;
}

// 判断是否应该执行交易
function shouldExecuteTrade(
  strategyType: StrategyType,
  decision: StockDecision
): boolean {
  if (strategyType === 'buy_and_hold') {
    return false; // 买入持有组不执行任何交易
  }
  
  if (strategyType === 'critical_only') {
    // 仅执行高置信度（>=80）且紧急的建议
    return decision.confidence >= 80 && decision.urgency === 'immediate';
  }
  
  // all_ai: 执行所有非观望建议
  return decision.action !== 'hold' && decision.action !== 'watch';
}

// 计算交易数量
function calculateTradeQuantity(
  action: string,
  price: number,
  availableCapital: number,
  _strategyType: StrategyType,
  existingPosition?: PaperPosition
): number {
  const lotSize = TRADING_CONFIG.LOT_SIZE;
  
  if (action === 'buy' || action === 'add') {
    // 买入：使用默认仓位比例
    const amount = availableCapital * TRADING_CONFIG.DEFAULT_POSITION_RATIO;
    return Math.floor(amount / price / lotSize) * lotSize; // 取整到每手
  }
  
  if (action === 'sell' && existingPosition) {
    // 卖出：清仓
    return existingPosition.quantity;
  }
  
  if (action === 'reduce' && existingPosition) {
    // 减仓：减少一半
    const reduceQty = Math.floor(existingPosition.quantity * TRADING_CONFIG.REDUCE_RATIO / lotSize) * lotSize;
    return Math.max(reduceQty, lotSize);
  }
  
  return 0;
}

// 执行模拟交易
export async function executePaperTrade(
  account: PaperAccount,
  decision: StockDecision,
  currentPrice: number,
  recommendationId?: string
): Promise<boolean> {
  if (!shouldExecuteTrade(account.strategy_type, decision)) {
    return false;
  }
  
  // 获取现有持仓
  const positions = await getAccountPositions(account.id);
  const existingPosition = positions.find(p => p.symbol === decision.symbol);
  
  // 计算交易数量
  const quantity = calculateTradeQuantity(
    decision.action,
    currentPrice,
    account.current_capital,
    account.strategy_type,
    existingPosition
  );
  
  if (quantity === 0) {
    return false;
  }
  
  const totalAmount = quantity * currentPrice;
  
  // 检查资金是否足够（买入/加仓）
  if ((decision.action === 'buy' || decision.action === 'add') && totalAmount > account.current_capital) {
    console.log('资金不足，跳过交易');
    return false;
  }
  
  // 记录交易
  const tradeAction = decision.action === 'watch' || decision.action === 'hold' 
    ? 'buy' 
    : decision.action as 'buy' | 'sell' | 'reduce' | 'add';
  
  const userId = await getCurrentUserId();
  
  const { error: tradeError } = await supabase
    .from('paper_trades')
    .insert({
      account_id: account.id,
      symbol: decision.symbol,
      name: decision.name,
      action: tradeAction,
      quantity,
      price: currentPrice,
      total_amount: totalAmount,
      ai_recommendation_id: recommendationId,
      ai_confidence: decision.confidence,
      ai_reason: decision.reason,
      user_id: userId
    });
  
  if (tradeError) {
    console.error('记录交易失败:', tradeError);
    return false;
  }
  
  // 更新持仓
  if (decision.action === 'buy' || decision.action === 'add') {
    if (existingPosition) {
      // 加仓：更新平均成本
      const newQuantity = existingPosition.quantity + quantity;
      const newAvgCost = (existingPosition.avg_cost * existingPosition.quantity + currentPrice * quantity) / newQuantity;
      
      await supabase
        .from('paper_positions')
        .update({
          quantity: newQuantity,
          avg_cost: newAvgCost,
          current_price: currentPrice,
          market_value: newQuantity * currentPrice,
          unrealized_pnl: (currentPrice - newAvgCost) * newQuantity
        })
        .eq('id', existingPosition.id);
    } else {
      // 新建持仓
      const userId = await getCurrentUserId();
      await supabase
        .from('paper_positions')
        .insert({
          account_id: account.id,
          symbol: decision.symbol,
          name: decision.name,
          quantity,
          avg_cost: currentPrice,
          current_price: currentPrice,
          market_value: quantity * currentPrice,
          unrealized_pnl: 0,
          user_id: userId
        });
    }
    
    // 扣减资金
    await supabase
      .from('paper_trading_accounts')
      .update({ current_capital: account.current_capital - totalAmount })
      .eq('id', account.id);
      
  } else if (decision.action === 'sell' || decision.action === 'reduce') {
    if (existingPosition) {
      const newQuantity = existingPosition.quantity - quantity;
      
      if (newQuantity <= 0) {
        // 清仓
        await supabase
          .from('paper_positions')
          .delete()
          .eq('id', existingPosition.id);
      } else {
        // 减仓
        await supabase
          .from('paper_positions')
          .update({
            quantity: newQuantity,
            current_price: currentPrice,
            market_value: newQuantity * currentPrice,
            unrealized_pnl: (currentPrice - existingPosition.avg_cost) * newQuantity
          })
          .eq('id', existingPosition.id);
      }
      
      // 增加资金
      await supabase
        .from('paper_trading_accounts')
        .update({ current_capital: account.current_capital + totalAmount })
        .eq('id', account.id);
    }
  }
  
  return true;
}

// 处理AI决策结果
export async function processAIDecisions(
  decisions: AIDecisionResult,
  stocks: Stock[]
): Promise<void> {
  const accounts = await getPaperAccounts();
  
  for (const decision of decisions.decisions) {
    // 找到对应股票的当前价格
    const stock = stocks.find(s => s.symbol === decision.symbol);
    if (!stock) continue;
    
    // 记录AI建议
    const recommendationId = await recordAIRecommendation(decision, stock.price);
    
    // 为每个策略组执行交易
    for (const account of accounts) {
      await executePaperTrade(account, decision, stock.price, recommendationId || undefined);
    }
  }
}

// 更新持仓价格
export async function updatePositionPrices(stocks: Stock[]): Promise<void> {
  const accounts = await getPaperAccounts();
  
  for (const account of accounts) {
    const positions = await getAccountPositions(account.id);
    
    for (const position of positions) {
      const stock = stocks.find(s => s.symbol === position.symbol);
      
      // 如果在当前股票列表中找到，使用最新价格
      // 如果没找到，保持原有价格（如果原有价格为0或无效，使用成本价）
      let currentPrice = position.current_price;
      if (stock && stock.price > 0) {
        currentPrice = stock.price;
      } else if (currentPrice <= 0) {
        // 如果当前价格无效，使用成本价作为估算
        currentPrice = position.avg_cost;
      }
      
      // 只有当价格有变化时才更新
      if (currentPrice !== position.current_price || position.market_value === 0) {
        await supabase
          .from('paper_positions')
          .update({
            current_price: currentPrice,
            market_value: position.quantity * currentPrice,
            unrealized_pnl: (currentPrice - position.avg_cost) * position.quantity
          })
          .eq('id', position.id);
      }
    }
  }
}

// 计算账户总价值
export async function calculateAccountValue(accountId: string): Promise<number> {
  const { data: account } = await supabase
    .from('paper_trading_accounts')
    .select('current_capital')
    .eq('id', accountId)
    .maybeSingle();
  
  const positions = await getAccountPositions(accountId);
  
  // 计算持仓价值时，如果market_value为0或无效，使用成本价计算
  const positionValue = positions.reduce((sum, p) => {
    if (p.market_value && p.market_value > 0) {
      return sum + p.market_value;
    }
    // 如果市值无效，使用成本价*数量作为估算
    return sum + (p.avg_cost * p.quantity);
  }, 0);
  
  return (account?.current_capital || 0) + positionValue;
}

// 记录每日指标
export async function recordDailyMetrics(): Promise<void> {
  const accounts = await getPaperAccounts();
  const today = new Date().toISOString().split('T')[0];
  
  for (const account of accounts) {
    const portfolioValue = await calculateAccountValue(account.id);
    const totalReturn = ((portfolioValue - account.initial_capital) / account.initial_capital) * 100;
    
    // 获取交易统计
    const { data: trades } = await supabase
      .from('paper_trades')
      .select('*')
      .eq('account_id', account.id);
    
    const { data: recommendations } = await supabase
      .from('ai_recommendations')
      .select('outcome')
      .neq('outcome', 'pending');
    
    const correctAlerts = recommendations?.filter(r => r.outcome === 'correct').length || 0;
    const incorrectAlerts = recommendations?.filter(r => r.outcome === 'incorrect').length || 0;
    const neutralAlerts = recommendations?.filter(r => r.outcome === 'neutral').length || 0;
    
    const userId = await getCurrentUserId();
    
    await supabase
      .from('strategy_metrics')
      .upsert({
        account_id: account.id,
        metric_date: today,
        total_return_pct: totalReturn,
        total_trades: trades?.length || 0,
        correct_alerts: correctAlerts,
        incorrect_alerts: incorrectAlerts,
        neutral_alerts: neutralAlerts,
        portfolio_value: portfolioValue,
        user_id: userId
      }, {
        onConflict: 'account_id,metric_date'
      });
  }
}

// 更新AI建议结果
export async function updateRecommendationOutcomes(stocks: Stock[]): Promise<void> {
  // 获取待评估的建议（1天前、3天前、7天前的）
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  
  const { data: recommendations } = await supabase
    .from('ai_recommendations')
    .select('*')
    .eq('outcome', 'pending')
    .lt('created_at', oneDayAgo.toISOString());
  
  if (!recommendations) return;
  
  for (const rec of recommendations) {
    const stock = stocks.find(s => s.symbol === rec.symbol);
    if (!stock) continue;
    
    const createdAt = new Date(rec.created_at);
    const daysSinceRecommendation = Math.floor((now.getTime() - createdAt.getTime()) / (24 * 60 * 60 * 1000));
    
    const updates: Record<string, any> = {};
    
    // 更新价格跟踪
    if (daysSinceRecommendation >= 1 && !rec.price_after_1d) {
      updates.price_after_1d = stock.price;
    }
    if (daysSinceRecommendation >= 3 && !rec.price_after_3d) {
      updates.price_after_3d = stock.price;
    }
    if (daysSinceRecommendation >= 7 && !rec.price_after_7d) {
      updates.price_after_7d = stock.price;
    }
    
    // 7天后评估结果
    if (daysSinceRecommendation >= 7) {
      const priceChange = (stock.price - rec.price_at_recommendation) / rec.price_at_recommendation;
      
      let outcome: 'correct' | 'incorrect' | 'neutral';
      
      if (rec.action === 'buy' || rec.action === 'add') {
        outcome = priceChange > 0.02 ? 'correct' : priceChange < -0.02 ? 'incorrect' : 'neutral';
      } else if (rec.action === 'sell' || rec.action === 'reduce') {
        outcome = priceChange < -0.02 ? 'correct' : priceChange > 0.02 ? 'incorrect' : 'neutral';
      } else {
        outcome = Math.abs(priceChange) < 0.02 ? 'correct' : 'neutral';
      }
      
      updates.outcome = outcome;
    }
    
    if (Object.keys(updates).length > 0) {
      await supabase
        .from('ai_recommendations')
        .update(updates)
        .eq('id', rec.id);
    }
  }
}

// 生成评估报告
export async function generateEvaluationReport(
  reportType: 'daily' | 'weekly' | 'monthly'
): Promise<EvaluationReport | null> {
  const now = new Date();
  let periodStart: Date;
  
  switch (reportType) {
    case 'daily':
      periodStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      break;
    case 'weekly':
      periodStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case 'monthly':
      periodStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
  }
  
  const accounts = await getPaperAccounts();
  const accountReturns: Record<string, number> = {};
  
  for (const account of accounts) {
    const value = await calculateAccountValue(account.id);
    const returnPct = ((value - account.initial_capital) / account.initial_capital) * 100;
    accountReturns[account.strategy_type] = returnPct;
  }
  
  // 找出最佳和最差策略
  const sortedStrategies = Object.entries(accountReturns).sort((a, b) => b[1] - a[1]);
  const bestStrategy = sortedStrategies[0]?.[0] || 'unknown';
  const worstStrategy = sortedStrategies[sortedStrategies.length - 1]?.[0] || 'unknown';
  
  // 获取建议统计
  const { data: recommendations } = await supabase
    .from('ai_recommendations')
    .select('action, outcome')
    .gte('created_at', periodStart.toISOString())
    .neq('outcome', 'pending');
  
  const actionStats: Record<string, { correct: number; incorrect: number; neutral: number }> = {};
  
  recommendations?.forEach(rec => {
    if (!actionStats[rec.action]) {
      actionStats[rec.action] = { correct: 0, incorrect: 0, neutral: 0 };
    }
    if (rec.outcome) {
      actionStats[rec.action][rec.outcome as 'correct' | 'incorrect' | 'neutral']++;
    }
  });
  
  // 生成关键发现
  const keyFindings = {
    totalRecommendations: recommendations?.length || 0,
    actionBreakdown: actionStats,
    bestPerformingAction: Object.entries(actionStats)
      .sort((a, b) => (b[1].correct / (b[1].correct + b[1].incorrect + b[1].neutral || 1)) - 
                       (a[1].correct / (a[1].correct + a[1].incorrect + a[1].neutral || 1)))[0]?.[0] || 'none',
  };
  
  // 生成改进建议
  const improvementRecommendations = [];
  
  if (accountReturns['all_ai'] < accountReturns['buy_hold']) {
    improvementRecommendations.push('AI建议整体表现不如买入持有，需要优化决策逻辑');
  }
  
  if (accountReturns['critical_only'] > accountReturns['all_ai']) {
    improvementRecommendations.push('仅执行高置信度建议效果更好，考虑提高建议触发阈值');
  }
  
  // 检查过度打扰
  const avgDailyAlerts = (recommendations?.length || 0) / ((now.getTime() - periodStart.getTime()) / (24 * 60 * 60 * 1000));
  if (avgDailyAlerts > 10) {
    improvementRecommendations.push(`平均每日${avgDailyAlerts.toFixed(1)}条建议，存在过度打扰风险`);
  }
  
  const summary = `${reportType === 'daily' ? '日' : reportType === 'weekly' ? '周' : '月'}度评估：` +
    `全AI策略收益${accountReturns['all_ai']?.toFixed(2) || 0}%，` +
    `仅红色警报${accountReturns['critical_only']?.toFixed(2) || 0}%，` +
    `买入持有${accountReturns['buy_hold']?.toFixed(2) || 0}%。` +
    `${bestStrategy === 'all_ai' ? 'AI策略优于基准' : bestStrategy === 'critical_only' ? '精选策略表现最佳' : '买入持有表现最佳'}`;
  
  const { data: report, error } = await supabase
    .from('evaluation_reports')
    .insert({
      report_type: reportType,
      period_start: periodStart.toISOString().split('T')[0],
      period_end: now.toISOString().split('T')[0],
      summary,
      best_performing_strategy: bestStrategy,
      worst_performing_strategy: worstStrategy,
      key_findings: keyFindings,
      recommendations: improvementRecommendations,
      all_ai_return: accountReturns['all_ai'] || 0,
      critical_only_return: accountReturns['critical_only'] || 0,
      buy_hold_return: accountReturns['buy_hold'] || 0
    })
    .select()
    .single();
  
  if (error) {
    console.error('生成报告失败:', error);
    return null;
  }
  
  return report as EvaluationReport;
}

// 获取最新报告
export async function getLatestReports(limit = 10): Promise<EvaluationReport[]> {
  const { data, error } = await supabase
    .from('evaluation_reports')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  
  if (error) {
    console.error('获取报告失败:', error);
    return [];
  }
  
  return data as EvaluationReport[];
}

// 获取策略对比数据
export async function getStrategyComparison(): Promise<{
  strategies: { name: string; type: StrategyType; value: number; returnPct: number }[];
  recommendations: { total: number; correct: number; incorrect: number; neutral: number };
}> {
  const accounts = await getPaperAccounts();
  const strategies = [];
  
  for (const account of accounts) {
    const value = await calculateAccountValue(account.id);
    const returnPct = ((value - account.initial_capital) / account.initial_capital) * 100;
    
    strategies.push({
      name: account.name,
      type: account.strategy_type,
      value,
      returnPct
    });
  }
  
  const { data: recommendations } = await supabase
    .from('ai_recommendations')
    .select('outcome');
  
  const recommendationStats = {
    total: recommendations?.length || 0,
    correct: recommendations?.filter(r => r.outcome === 'correct').length || 0,
    incorrect: recommendations?.filter(r => r.outcome === 'incorrect').length || 0,
    neutral: recommendations?.filter(r => r.outcome === 'neutral').length || 0
  };
  
  return { strategies, recommendations: recommendationStats };
}
