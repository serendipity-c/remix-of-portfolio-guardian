import { supabase } from '@/integrations/supabase/client';
import { Stock, Alert } from '@/types/stock';
import { fetchInstitutionalDataBatch, analyzeInstitutionalData } from './institutionalDataService';
import { fetchRelatedNews } from './stockDataService';

// AI决策建议类型
export type DecisionAction = 'buy' | 'add' | 'hold' | 'reduce' | 'sell' | 'watch';

// 单只股票的AI决策建议
export interface StockDecision {
  symbol: string;
  name: string;
  action: DecisionAction;
  confidence: number; // 0-100
  reason: string; // 一句话原因
  urgency: 'immediate' | 'today' | 'week' | 'none';
  keyFactors: string[]; // 关键影响因素
}

// AI综合决策结果
export interface AIDecisionResult {
  timestamp: Date;
  marketOverview: string; // 一句话市场总结
  portfolioAdvice: string; // 一句话投资组合建议
  decisions: StockDecision[];
  urgentAlerts: {
    message: string;
    action: string;
    severity: 'critical' | 'warning';
  }[];
}

// 获取决策动作的中文描述
export function getActionLabel(action: DecisionAction): string {
  const labels: Record<DecisionAction, string> = {
    buy: '买入',
    add: '加仓',
    hold: '持有',
    reduce: '减仓',
    sell: '卖出',
    watch: '观望',
  };
  return labels[action];
}

// 获取决策动作的颜色
export function getActionColor(action: DecisionAction): string {
  const colors: Record<DecisionAction, string> = {
    buy: 'text-gain bg-gain/10',
    add: 'text-gain bg-gain/10',
    hold: 'text-muted-foreground bg-muted/50',
    reduce: 'text-warning bg-warning/10',
    sell: 'text-loss bg-loss/10',
    watch: 'text-info bg-info/10',
  };
  return colors[action];
}

// 收集所有信息源数据
async function collectMarketData(stocks: Stock[]) {
  const symbols = stocks.map(s => s.symbol);
  
  // 并行获取所有数据
  const [institutionalData, newsData] = await Promise.all([
    fetchInstitutionalDataBatch(symbols),
    fetchRelatedNews(symbols),
  ]);

  // 分析每只股票的机构动态
  const institutionalAnalysis = symbols.map(symbol => {
    const stock = stocks.find(s => s.symbol === symbol);
    return analyzeInstitutionalData(
      symbol,
      institutionalData.shareholderTrades.get(symbol) || [],
      institutionalData.blockTrades.get(symbol) || [],
      institutionalData.marginDetails.get(symbol) || [],
      stock?.price
    );
  });

  return {
    stocks,
    news: newsData,
    institutionalAnalysis,
    shareholderTrades: institutionalData.shareholderTrades,
    blockTrades: institutionalData.blockTrades,
    marginData: institutionalData.marginDetails,
  };
}

// 调用AI生成决策建议
export async function generateAIDecisions(stocks: Stock[]): Promise<AIDecisionResult> {
  try {
    // 收集所有市场数据
    const marketData = await collectMarketData(stocks);
    
    // 构建简化的数据摘要供AI分析
    const dataSummary = {
      stocks: stocks.map(s => ({
        symbol: s.symbol,
        name: s.name,
        price: s.price,
        changePercent: s.changePercent,
        volume: s.volume,
      })),
      institutionalSummary: marketData.institutionalAnalysis.map(a => ({
        symbol: a.symbol,
        sentiment: a.overallSentiment,
        alertLevel: a.alertLevel,
        shareholderActivity: a.shareholderActivity.summary,
        blockTradeActivity: a.blockTradeActivity.summary,
        marginActivity: a.marginActivity.summary,
      })),
      recentNews: marketData.news.slice(0, 10).map(n => ({
        title: n.title,
        importance: n.importance,
        relatedStocks: n.relatedStocks,
      })),
    };

    // 调用AI分析函数
    const { data, error } = await supabase.functions.invoke('ai-decision', {
      body: { data: dataSummary }
    });

    if (error) {
      console.error('AI decision error:', error);
      return generateLocalDecisions(stocks, marketData);
    }

    if (data?.decisions) {
      return {
        timestamp: new Date(),
        marketOverview: data.marketOverview || '市场运行平稳',
        portfolioAdvice: data.portfolioAdvice || '建议保持现有持仓',
        decisions: data.decisions,
        urgentAlerts: data.urgentAlerts || [],
      };
    }

    return generateLocalDecisions(stocks, marketData);
  } catch (error) {
    console.error('AI decision error:', error);
    return generateLocalDecisions(stocks, await collectMarketData(stocks));
  }
}

// 本地决策生成（AI失败时的备选方案）
function generateLocalDecisions(stocks: Stock[], marketData: any): AIDecisionResult {
  const decisions: StockDecision[] = stocks.map(stock => {
    const analysis = marketData.institutionalAnalysis.find(
      (a: any) => a.symbol === stock.symbol
    );
    
    // 基于简单规则生成建议
    let action: DecisionAction = 'hold';
    let confidence = 60;
    let reason = '暂无明显信号，建议持有观察';
    let urgency: StockDecision['urgency'] = 'none';
    const keyFactors: string[] = [];

    // 价格变动分析
    if (stock.changePercent > 5) {
      action = 'reduce';
      confidence = 70;
      reason = '涨幅较大，可考虑适当减仓锁定收益';
      urgency = 'today';
      keyFactors.push('涨幅较大');
    } else if (stock.changePercent < -5) {
      action = 'watch';
      confidence = 65;
      reason = '跌幅较大，观望等待企稳';
      urgency = 'today';
      keyFactors.push('跌幅较大');
    }

    // 机构动态分析
    if (analysis) {
      if (analysis.overallSentiment === 'bullish') {
        const currentAction = action as DecisionAction;
        if (currentAction === 'hold') {
          action = 'add';
          confidence = 65;
          reason = '机构资金流入，可适当加仓';
        }
        keyFactors.push('机构看多');
      } else if (analysis.overallSentiment === 'bearish') {
        const currentAction = action as DecisionAction;
        if (currentAction === 'hold' || currentAction === 'add') {
          action = 'reduce';
          confidence = 70;
          reason = '机构资金流出，建议减仓观望';
        }
        keyFactors.push('机构看空');
      }

      if (analysis.shareholderActivity.netDirection === 'decrease') {
        keyFactors.push('股东减持');
        if (analysis.shareholderActivity.totalChangeRatio < -1) {
          action = 'sell';
          confidence = 80;
          reason = '重要股东大幅减持，建议尽快卖出';
          urgency = 'immediate';
        }
      }
    }

    return {
      symbol: stock.symbol,
      name: stock.name,
      action,
      confidence,
      reason,
      urgency,
      keyFactors: keyFactors.length > 0 ? keyFactors : ['市场正常波动'],
    };
  });

  // 生成紧急警报
  const urgentAlerts = decisions
    .filter(d => d.urgency === 'immediate')
    .map(d => ({
      message: `${d.name}：${d.reason}`,
      action: `建议${getActionLabel(d.action)}`,
      severity: 'critical' as const,
    }));

  // 计算市场概况
  const upCount = stocks.filter(s => s.changePercent > 0).length;
  const downCount = stocks.filter(s => s.changePercent < 0).length;
  const avgChange = stocks.reduce((sum, s) => sum + s.changePercent, 0) / stocks.length;

  let marketOverview = '持仓整体表现平稳';
  if (avgChange > 2) {
    marketOverview = `持仓整体上涨，${upCount}只飘红`;
  } else if (avgChange < -2) {
    marketOverview = `持仓整体下跌，${downCount}只飘绿`;
  }

  // 投资组合建议
  let portfolioAdvice = '建议保持现有仓位配置';
  const sellActions: DecisionAction[] = ['sell', 'reduce'];
  const buyActions: DecisionAction[] = ['buy', 'add'];
  const sellCount = decisions.filter(d => sellActions.includes(d.action)).length;
  const buyCount = decisions.filter(d => buyActions.includes(d.action)).length;
  
  if (sellCount > buyCount && sellCount > 0) {
    portfolioAdvice = `建议适当降低仓位，${sellCount}只股票需要关注风险`;
  } else if (buyCount > sellCount && buyCount > 0) {
    portfolioAdvice = `市场机会较好，可考虑加仓${buyCount}只股票`;
  }

  return {
    timestamp: new Date(),
    marketOverview,
    portfolioAdvice,
    decisions,
    urgentAlerts,
  };
}

// 将AI决策转换为Alert
export function decisionsToAlerts(result: AIDecisionResult): Alert[] {
  const alerts: Alert[] = [];

  // 紧急警报 -> Critical alerts
  result.urgentAlerts.forEach((ua, index) => {
    alerts.push({
      id: `urgent-${index}-${Date.now()}`,
      stockSymbol: '',
      message: ua.message,
      type: 'news',
      severity: ua.severity,
      timestamp: result.timestamp,
      read: false,
      actionable: true,
      suggestedAction: ua.action,
    });
  });

  // 需要操作的股票 -> Warning alerts
  result.decisions
    .filter(d => d.action === 'sell' || d.action === 'buy' || d.urgency === 'today')
    .forEach(d => {
      alerts.push({
        id: `decision-${d.symbol}-${Date.now()}`,
        stockSymbol: d.symbol,
        message: `${d.name}：${d.reason}`,
        type: 'strategy',
        severity: d.action === 'sell' ? 'critical' : 'warning',
        timestamp: result.timestamp,
        read: false,
        actionable: true,
        suggestedAction: `建议${getActionLabel(d.action)}`,
      });
    });

  return alerts;
}
