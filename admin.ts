// 管理员系统类型定义

export interface UserProfile {
  id: string;
  user_id: string;
  email: string;
  role: 'admin' | 'user';
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
  watchlist_count?: number;
}

export interface UsageStats {
  total_users: number;
  active_users: number;
  new_users: number;
  total_watchlists: number;
  daily_stats: DailyStats[];
}

export interface DailyStats {
  id: string;
  date: string;
  total_users: number;
  active_users: number;
  new_users: number;
  total_watchlists: number;
  created_at: string;
}

export interface UserDetail {
  profile: UserProfile;
  watchlists: WatchlistItem[];
  trades: TradeItem[];
  watchlist_count: number;
  total_trades: number;
}

export interface WatchlistItem {
  id: string;
  user_id: string;
  symbol: string;
  name: string;
  market: string;
  created_at: string;
}

export interface TradeItem {
  id: string;
  user_id: string;
  symbol: string;
  type: 'buy' | 'sell';
  shares: number;
  price: number;
  date: string;
  created_at: string;
}

export interface SetAdminResponse {
  success: boolean;
  message: string;
  user_id: string;
  email: string;
}

export interface AdminApiError {
  error: string;
}
