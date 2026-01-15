// 请求队列管理器 - 用于限制并发请求数量，避免 Tushare IP 超限

type QueueTask<T> = {
  fn: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (error: Error) => void;
};

class RequestQueue {
  private queue: QueueTask<any>[] = [];
  private running = 0;
  private maxConcurrent: number;
  private delayMs: number;

  constructor(maxConcurrent = 1, delayMs = 300) {
    this.maxConcurrent = maxConcurrent;
    this.delayMs = delayMs;
  }

  async add<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push({ fn, resolve, reject });
      this.process();
    });
  }

  private async process() {
    if (this.running >= this.maxConcurrent || this.queue.length === 0) {
      return;
    }

    this.running++;
    const task = this.queue.shift()!;

    try {
      const result = await task.fn();
      task.resolve(result);
    } catch (error) {
      task.reject(error as Error);
    } finally {
      // 请求间隔延迟
      await new Promise(r => setTimeout(r, this.delayMs));
      this.running--;
      this.process();
    }
  }

  // 清空队列
  clear() {
    this.queue = [];
  }

  // 获取队列状态
  getStatus() {
    return {
      pending: this.queue.length,
      running: this.running,
    };
  }
}

// 创建专用于 Tushare API 的请求队列实例
export const tushareQueue = new RequestQueue(1, 300);

// 带重试的请求包装器
export async function fetchWithRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelay = 1000
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      const errorMessage = lastError.message || '';
      
      // 如果是 IP 超限错误，增加等待时间后重试
      if (errorMessage.includes('40204') || errorMessage.includes('IP')) {
        const delay = baseDelay * Math.pow(2, attempt);
        console.log(`Tushare IP limit hit, waiting ${delay}ms before retry ${attempt + 1}/${maxRetries}`);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }
      
      // 其他错误直接抛出
      throw lastError;
    }
  }

  throw lastError || new Error('Max retries exceeded');
}

// 简单的内存缓存
const cache = new Map<string, { data: any; timestamp: number }>();
const DEFAULT_CACHE_TTL = 5 * 60 * 1000; // 5分钟

export function getCachedData<T>(key: string): T | null {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < DEFAULT_CACHE_TTL) {
    return cached.data as T;
  }
  return null;
}

export function setCachedData<T>(key: string, data: T, ttl = DEFAULT_CACHE_TTL): void {
  cache.set(key, { data, timestamp: Date.now() });
  
  // 自动清理过期缓存
  setTimeout(() => {
    const entry = cache.get(key);
    if (entry && Date.now() - entry.timestamp >= ttl) {
      cache.delete(key);
    }
  }, ttl + 1000);
}

export function clearCache(): void {
  cache.clear();
}
