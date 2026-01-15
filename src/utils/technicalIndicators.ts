import { TechnicalIndicators } from '@/types/stock';

interface PriceData {
  close: number;
  high: number;
  low: number;
  volume: number;
}

// 计算指数移动平均线 (EMA)
export function calculateEMA(prices: number[], period: number): number[] {
  const ema: number[] = [];
  const multiplier = 2 / (period + 1);
  
  // 第一个值使用简单平均
  let sum = 0;
  for (let i = 0; i < period && i < prices.length; i++) {
    sum += prices[i];
  }
  ema[period - 1] = sum / period;
  
  // 计算后续 EMA
  for (let i = period; i < prices.length; i++) {
    ema[i] = (prices[i] - ema[i - 1]) * multiplier + ema[i - 1];
  }
  
  return ema;
}

// 计算 MACD
export function calculateMACD(
  closePrices: number[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): { macd: number; signal: number; histogram: number; crossover?: 'bullish' | 'bearish' } {
  if (closePrices.length < slowPeriod + signalPeriod) {
    return { macd: 0, signal: 0, histogram: 0 };
  }
  
  const fastEMA = calculateEMA(closePrices, fastPeriod);
  const slowEMA = calculateEMA(closePrices, slowPeriod);
  
  // 计算 MACD 线
  const macdLine: number[] = [];
  for (let i = slowPeriod - 1; i < closePrices.length; i++) {
    macdLine.push(fastEMA[i] - slowEMA[i]);
  }
  
  // 计算信号线
  const signalLine = calculateEMA(macdLine, signalPeriod);
  
  const currentMacd = macdLine[macdLine.length - 1];
  const currentSignal = signalLine[signalLine.length - 1];
  const histogram = currentMacd - currentSignal;
  
  // 检测交叉
  let crossover: 'bullish' | 'bearish' | undefined;
  if (macdLine.length >= 2 && signalLine.length >= 2) {
    const prevMacd = macdLine[macdLine.length - 2];
    const prevSignal = signalLine[signalLine.length - 2];
    
    if (prevMacd <= prevSignal && currentMacd > currentSignal) {
      crossover = 'bullish'; // 金叉
    } else if (prevMacd >= prevSignal && currentMacd < currentSignal) {
      crossover = 'bearish'; // 死叉
    }
  }
  
  return { macd: currentMacd, signal: currentSignal, histogram, crossover };
}

// 计算 RSI
export function calculateRSI(
  closePrices: number[],
  period: number = 14
): { value: number; status: 'overbought' | 'oversold' | 'neutral' } {
  if (closePrices.length < period + 1) {
    return { value: 50, status: 'neutral' };
  }
  
  let gains = 0;
  let losses = 0;
  
  // 计算初始平均涨跌
  for (let i = 1; i <= period; i++) {
    const change = closePrices[i] - closePrices[i - 1];
    if (change > 0) {
      gains += change;
    } else {
      losses -= change;
    }
  }
  
  let avgGain = gains / period;
  let avgLoss = losses / period;
  
  // 平滑计算后续值
  for (let i = period + 1; i < closePrices.length; i++) {
    const change = closePrices[i] - closePrices[i - 1];
    if (change > 0) {
      avgGain = (avgGain * (period - 1) + change) / period;
      avgLoss = (avgLoss * (period - 1)) / period;
    } else {
      avgGain = (avgGain * (period - 1)) / period;
      avgLoss = (avgLoss * (period - 1) - change) / period;
    }
  }
  
  const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  const rsi = 100 - 100 / (1 + rs);
  
  let status: 'overbought' | 'oversold' | 'neutral' = 'neutral';
  if (rsi >= 70) status = 'overbought';
  else if (rsi <= 30) status = 'oversold';
  
  return { value: rsi, status };
}

// 识别支撑和阻力位
export function findSupportResistance(
  priceData: PriceData[],
  lookbackPeriod: number = 20
): { support: number[]; resistance: number[] } {
  if (priceData.length < lookbackPeriod) {
    return { support: [], resistance: [] };
  }
  
  const recentData = priceData.slice(-lookbackPeriod);
  const highs = recentData.map(d => d.high);
  const lows = recentData.map(d => d.low);
  
  // 找出局部高点作为阻力位
  const resistance: number[] = [];
  for (let i = 2; i < highs.length - 2; i++) {
    if (highs[i] > highs[i - 1] && 
        highs[i] > highs[i - 2] && 
        highs[i] > highs[i + 1] && 
        highs[i] > highs[i + 2]) {
      resistance.push(highs[i]);
    }
  }
  
  // 找出局部低点作为支撑位
  const support: number[] = [];
  for (let i = 2; i < lows.length - 2; i++) {
    if (lows[i] < lows[i - 1] && 
        lows[i] < lows[i - 2] && 
        lows[i] < lows[i + 1] && 
        lows[i] < lows[i + 2]) {
      support.push(lows[i]);
    }
  }
  
  // 去重并排序
  const uniqueResistance = [...new Set(resistance)].sort((a, b) => b - a).slice(0, 3);
  const uniqueSupport = [...new Set(support)].sort((a, b) => a - b).slice(0, 3);
  
  return { support: uniqueSupport, resistance: uniqueResistance };
}

// 检测突破
export function detectBreakout(
  currentPrice: number,
  previousClose: number,
  supportResistance: { support: number[]; resistance: number[] },
  threshold: number = 0.01 // 1% 突破阈值
): { type: 'support' | 'resistance'; level: number; direction: 'up' | 'down' } | null {
  const { support, resistance } = supportResistance;
  
  // 检测突破阻力位
  for (const level of resistance) {
    if (previousClose < level && currentPrice > level * (1 + threshold)) {
      return { type: 'resistance', level, direction: 'up' };
    }
  }
  
  // 检测跌破支撑位
  for (const level of support) {
    if (previousClose > level && currentPrice < level * (1 - threshold)) {
      return { type: 'support', level, direction: 'down' };
    }
  }
  
  return null;
}

// 生成完整技术信号
export function generateTechnicalSignals(
  priceData: PriceData[],
  currentPrice: number,
  previousClose: number,
  rsiLevels: { overbought: number; oversold: number } = { overbought: 70, oversold: 30 }
): TechnicalIndicators {
  const closePrices = priceData.map(d => d.close);
  
  // MACD
  const macd = calculateMACD(closePrices);
  
  // RSI
  const rsiResult = calculateRSI(closePrices);
  const rsi = {
    value: rsiResult.value,
    status: rsiResult.value >= rsiLevels.overbought 
      ? 'overbought' as const
      : rsiResult.value <= rsiLevels.oversold 
        ? 'oversold' as const 
        : 'neutral' as const
  };
  
  // 支撑阻力
  const supportResistance = findSupportResistance(priceData);
  
  // 突破检测
  const breakout = detectBreakout(currentPrice, previousClose, supportResistance);
  
  return {
    macd,
    rsi,
    supportResistance,
    breakout: breakout ? breakout : undefined
  };
}

// 评估技术信号强度
export function evaluateTechnicalSignalStrength(
  indicators: TechnicalIndicators
): { strength: number; signals: string[] } {
  let strength = 0;
  const signals: string[] = [];
  
  // MACD 信号
  if (indicators.macd.crossover === 'bullish') {
    strength += 0.3;
    signals.push('MACD金叉');
  } else if (indicators.macd.crossover === 'bearish') {
    strength += 0.3;
    signals.push('MACD死叉');
  }
  
  // RSI 信号
  if (indicators.rsi.status === 'overbought') {
    strength += 0.2;
    signals.push('RSI超买');
  } else if (indicators.rsi.status === 'oversold') {
    strength += 0.2;
    signals.push('RSI超卖');
  }
  
  // 突破信号
  if (indicators.breakout) {
    strength += 0.4;
    if (indicators.breakout.type === 'resistance') {
      signals.push(`突破阻力位 ${indicators.breakout.level.toFixed(2)}`);
    } else {
      signals.push(`跌破支撑位 ${indicators.breakout.level.toFixed(2)}`);
    }
  }
  
  return { strength: Math.min(strength, 1), signals };
}
