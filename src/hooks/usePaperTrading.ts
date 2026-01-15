import { useState, useEffect, useCallback, useRef } from 'react';
import { Stock } from '@/types/stock';
import { AIDecisionResult } from '@/services/aiDecisionService';
import {
  processAIDecisions,
  updatePositionPrices,
  updateRecommendationOutcomes,
  recordDailyMetrics,
  generateEvaluationReport,
  getStrategyComparison,
  getLatestReports,
  EvaluationReport
} from '@/services/paperTradingService';

interface UsePaperTradingOptions {
  stocks: Stock[];
  enabled?: boolean;
  metricsInterval?: number; // 指标记录间隔（毫秒）
}

interface UsePaperTradingReturn {
  isProcessing: boolean;
  lastProcessedAt: Date | null;
  strategyComparison: {
    strategies: { name: string; type: string; value: number; returnPct: number }[];
    recommendations: { total: number; correct: number; incorrect: number; neutral: number };
  } | null;
  latestReports: EvaluationReport[];
  processDecisions: (decisions: AIDecisionResult) => Promise<void>;
  generateReport: (type: 'daily' | 'weekly' | 'monthly') => Promise<EvaluationReport | null>;
  refreshComparison: () => Promise<void>;
}

export function usePaperTrading({
  stocks,
  enabled = true,
  metricsInterval = 60 * 60 * 1000 // 默认每小时记录一次
}: UsePaperTradingOptions): UsePaperTradingReturn {
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastProcessedAt, setLastProcessedAt] = useState<Date | null>(null);
  const [strategyComparison, setStrategyComparison] = useState<UsePaperTradingReturn['strategyComparison']>(null);
  const [latestReports, setLatestReports] = useState<EvaluationReport[]>([]);
  
  const metricsIntervalRef = useRef<NodeJS.Timeout>();
  const priceUpdateRef = useRef<NodeJS.Timeout>();

  // 处理AI决策
  const processDecisions = useCallback(async (decisions: AIDecisionResult) => {
    if (!enabled) return;
    
    setIsProcessing(true);
    try {
      await processAIDecisions(decisions, stocks);
      setLastProcessedAt(new Date());
      
      // 处理后刷新对比数据
      const comparison = await getStrategyComparison();
      setStrategyComparison(comparison);
    } catch (error) {
      console.error('处理AI决策失败:', error);
    } finally {
      setIsProcessing(false);
    }
  }, [enabled, stocks]);

  // 生成评估报告
  const generateReport = useCallback(async (type: 'daily' | 'weekly' | 'monthly') => {
    try {
      const report = await generateEvaluationReport(type);
      if (report) {
        setLatestReports(prev => [report, ...prev].slice(0, 10));
      }
      return report;
    } catch (error) {
      console.error('生成报告失败:', error);
      return null;
    }
  }, []);

  // 刷新策略对比数据
  const refreshComparison = useCallback(async () => {
    try {
      const comparison = await getStrategyComparison();
      setStrategyComparison(comparison);
    } catch (error) {
      console.error('刷新对比数据失败:', error);
    }
  }, []);

  // 定期更新持仓价格
  useEffect(() => {
    if (!enabled || stocks.length === 0) return;

    const updatePrices = async () => {
      try {
        await updatePositionPrices(stocks);
        await updateRecommendationOutcomes(stocks);
      } catch (error) {
        console.error('更新价格失败:', error);
      }
    };

    // 立即执行一次
    updatePrices();

    // 每5分钟更新一次价格
    priceUpdateRef.current = setInterval(updatePrices, 5 * 60 * 1000);

    return () => {
      if (priceUpdateRef.current) {
        clearInterval(priceUpdateRef.current);
      }
    };
  }, [enabled, stocks]);

  // 定期记录指标
  useEffect(() => {
    if (!enabled) return;

    const recordMetrics = async () => {
      try {
        await recordDailyMetrics();
      } catch (error) {
        console.error('记录指标失败:', error);
      }
    };

    // 立即执行一次
    recordMetrics();

    // 定期记录
    metricsIntervalRef.current = setInterval(recordMetrics, metricsInterval);

    return () => {
      if (metricsIntervalRef.current) {
        clearInterval(metricsIntervalRef.current);
      }
    };
  }, [enabled, metricsInterval]);

  // 初始化加载
  useEffect(() => {
    if (!enabled) return;

    const init = async () => {
      try {
        const [comparison, reports] = await Promise.all([
          getStrategyComparison(),
          getLatestReports(10)
        ]);
        setStrategyComparison(comparison);
        setLatestReports(reports);
      } catch (error) {
        console.error('初始化模拟盘数据失败:', error);
      }
    };

    init();
  }, [enabled]);

  return {
    isProcessing,
    lastProcessedAt,
    strategyComparison,
    latestReports,
    processDecisions,
    generateReport,
    refreshComparison
  };
}
