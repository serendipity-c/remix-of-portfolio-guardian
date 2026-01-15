import { useState, useEffect, useCallback, useRef } from 'react';
import { Stock, Alert } from '@/types/stock';
import { 
  generateAIDecisions, 
  AIDecisionResult, 
  decisionsToAlerts,
  getActionLabel 
} from '@/services/aiDecisionService';
import { processAIDecisions, updatePositionPrices } from '@/services/paperTradingService';
import { toast } from 'sonner';

interface UseAIMonitorOptions {
  stocks: Stock[];
  enabled: boolean;
  scanInterval?: number; // 扫描间隔（分钟），默认15分钟
  onNewAlerts?: (alerts: Alert[]) => void;
}

interface UseAIMonitorReturn {
  isScanning: boolean;
  lastScanTime: Date | null;
  lastResult: AIDecisionResult | null;
  nextScanIn: number; // 距离下次扫描的秒数
  manualScan: () => Promise<void>;
  actionableCount: number; // 需要操作的建议数量
  isTradingHours: boolean; // 是否在交易时段
}

// 最小请求间隔（秒）
const MIN_REQUEST_INTERVAL = 30;

// 判断是否在交易时段（工作日 9:15-15:30）
function isTradingTime(): boolean {
  const now = new Date();
  const day = now.getDay();
  
  // 周末不交易
  if (day === 0 || day === 6) return false;
  
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const timeInMinutes = hours * 60 + minutes;
  
  // 交易时段：9:15-11:30, 13:00-15:30（含集合竞价和盘后时间）
  const morningStart = 9 * 60 + 15;  // 9:15
  const morningEnd = 11 * 60 + 30;   // 11:30
  const afternoonStart = 13 * 60;     // 13:00
  const afternoonEnd = 15 * 60 + 30;  // 15:30
  
  return (timeInMinutes >= morningStart && timeInMinutes <= morningEnd) ||
         (timeInMinutes >= afternoonStart && timeInMinutes <= afternoonEnd);
}

// 计算股票数据变化幅度
function calculateDataChange(currentStocks: Stock[], previousStocks: Stock[]): number {
  if (previousStocks.length === 0) return 100; // 首次扫描
  
  let totalChange = 0;
  let count = 0;
  
  currentStocks.forEach(current => {
    const previous = previousStocks.find(p => p.symbol === current.symbol);
    if (previous && previous.price > 0) {
      const priceChange = Math.abs((current.price - previous.price) / previous.price * 100);
      totalChange += priceChange;
      count++;
    }
  });
  
  return count > 0 ? totalChange / count : 0;
}

export function useAIMonitor({
  stocks,
  enabled,
  scanInterval = 15, // 默认15分钟
  onNewAlerts,
}: UseAIMonitorOptions): UseAIMonitorReturn {
  const [isScanning, setIsScanning] = useState(false);
  const [lastScanTime, setLastScanTime] = useState<Date | null>(null);
  const [lastResult, setLastResult] = useState<AIDecisionResult | null>(null);
  const [nextScanIn, setNextScanIn] = useState(scanInterval * 60);
  const [isTradingHours, setIsTradingHours] = useState(isTradingTime());
  
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastAlertsRef = useRef<Set<string>>(new Set());
  const lastRequestTimeRef = useRef<number>(0);
  const previousStocksRef = useRef<Stock[]>([]);

  // 检查是否满足扫描条件
  const shouldScan = useCallback((): { canScan: boolean; reason?: string } => {
    const now = Date.now();
    
    // 检查最小请求间隔
    if (now - lastRequestTimeRef.current < MIN_REQUEST_INTERVAL * 1000) {
      return { canScan: false, reason: '请求过于频繁' };
    }
    
    // 非交易时段降低扫描频率（只在有显著变化时才扫描）
    if (!isTradingTime()) {
      const dataChange = calculateDataChange(stocks, previousStocksRef.current);
      if (dataChange < 1) { // 变化小于1%不扫描
        return { canScan: false, reason: '非交易时段且数据无显著变化' };
      }
    }
    
    return { canScan: true };
  }, [stocks]);

  // 执行AI扫描
  const performScan = useCallback(async (forceSccan = false) => {
    if (stocks.length === 0 || isScanning) return;

    // 检查是否应该扫描
    if (!forceSccan) {
      const { canScan, reason } = shouldScan();
      if (!canScan) {
        console.log(`跳过AI扫描: ${reason}`);
        return;
      }
    }

    setIsScanning(true);
    lastRequestTimeRef.current = Date.now();
    
    try {
      const result = await generateAIDecisions(stocks);
      setLastResult(result);
      setLastScanTime(new Date());
      setNextScanIn(scanInterval * 60);
      
      // 保存当前股票数据用于下次比较
      previousStocksRef.current = [...stocks];
      
      // 🔄 将AI决策发送到模拟盘系统（内部评估用）
      try {
        await processAIDecisions(result, stocks);
        await updatePositionPrices(stocks);
      } catch (paperError) {
        console.error('模拟盘处理失败:', paperError);
        // 不影响主流程
      }

      // 筛选需要操作的建议（非持有）
      const actionableDecisions = result.decisions.filter(
        d => d.action !== 'hold' && d.action !== 'watch'
      );

      // 生成新的提醒
      if (actionableDecisions.length > 0 || result.urgentAlerts.length > 0) {
        const newAlerts = decisionsToAlerts(result);
        
        // 过滤掉已经发送过的提醒（基于消息内容去重）
        const uniqueAlerts = newAlerts.filter(alert => {
          const alertKey = `${alert.stockSymbol}-${alert.message}`;
          if (lastAlertsRef.current.has(alertKey)) {
            return false;
          }
          lastAlertsRef.current.add(alertKey);
          return true;
        });

        if (uniqueAlerts.length > 0) {
          onNewAlerts?.(uniqueAlerts);
          
          // 根据紧急程度发送不同的toast
          const criticalAlerts = uniqueAlerts.filter(a => a.severity === 'critical');
          const warningAlerts = uniqueAlerts.filter(a => a.severity === 'warning');
          
          if (criticalAlerts.length > 0) {
            toast.error(`⚠️ ${criticalAlerts.length} 条紧急操作建议`, {
              description: criticalAlerts[0].message,
              duration: 10000,
            });
          } else if (warningAlerts.length > 0) {
            toast.warning(`📊 ${warningAlerts.length} 条操作建议`, {
              description: warningAlerts[0].message,
              duration: 8000,
            });
          }
        }
      }

      // 清理过期的提醒记录（保留最近100条）
      if (lastAlertsRef.current.size > 100) {
        const entries = Array.from(lastAlertsRef.current);
        lastAlertsRef.current = new Set(entries.slice(-50));
      }

    } catch (error) {
      console.error('AI scan error:', error);
      toast.error('AI扫描失败', { description: '将在下次周期重试' });
    } finally {
      setIsScanning(false);
    }
  }, [stocks, scanInterval, onNewAlerts, isScanning, shouldScan]);

  // 手动扫描（强制执行，忽略条件检查）
  const manualScan = useCallback(async () => {
    setNextScanIn(scanInterval * 60);
    await performScan(true);
  }, [performScan, scanInterval]);

  // 更新交易时段状态
  useEffect(() => {
    const checkTradingHours = setInterval(() => {
      setIsTradingHours(isTradingTime());
    }, 60000); // 每分钟检查一次
    
    return () => clearInterval(checkTradingHours);
  }, []);

  // 定时扫描
  useEffect(() => {
    if (!enabled || stocks.length === 0) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
      return;
    }

    // 首次扫描（延迟5秒，等待数据加载完成）
    const initialScan = setTimeout(() => {
      performScan();
    }, 5000);

    // 根据交易时段调整扫描间隔
    const getActualInterval = () => {
      if (isTradingTime()) {
        return scanInterval * 60 * 1000; // 交易时段使用设定间隔
      }
      return scanInterval * 60 * 1000 * 3; // 非交易时段间隔延长3倍
    };

    // 设置定时扫描
    intervalRef.current = setInterval(() => {
      performScan();
    }, getActualInterval());

    // 设置倒计时
    countdownRef.current = setInterval(() => {
      setNextScanIn(prev => Math.max(0, prev - 1));
    }, 1000);

    return () => {
      clearTimeout(initialScan);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
      }
    };
  }, [enabled, stocks.length, scanInterval, performScan]);

  // 智能触发：当市场数据变化显著时触发扫描
  useEffect(() => {
    if (!enabled || stocks.length === 0 || isScanning) return;
    
    const dataChange = calculateDataChange(stocks, previousStocksRef.current);
    
    // 价格变化超过2%且在交易时段，触发智能扫描
    if (dataChange >= 2 && isTradingTime()) {
      const timeSinceLastScan = Date.now() - lastRequestTimeRef.current;
      if (timeSinceLastScan > MIN_REQUEST_INTERVAL * 1000) {
        console.log(`智能触发AI扫描: 数据变化${dataChange.toFixed(2)}%`);
        performScan();
      }
    }
  }, [stocks, enabled, isScanning, performScan]);

  // 计算需要操作的建议数量
  const actionableCount = lastResult?.decisions.filter(
    d => d.action !== 'hold' && d.action !== 'watch'
  ).length ?? 0;

  return {
    isScanning,
    lastScanTime,
    lastResult,
    nextScanIn,
    manualScan,
    actionableCount,
    isTradingHours,
  };
}
