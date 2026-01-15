export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_recommendations: {
        Row: {
          action: string
          confidence: number
          created_at: string
          id: string
          key_factors: Json | null
          name: string
          outcome: string | null
          price_after_1d: number | null
          price_after_3d: number | null
          price_after_7d: number | null
          price_at_recommendation: number
          reason: string | null
          symbol: string
          urgency: string | null
        }
        Insert: {
          action: string
          confidence: number
          created_at?: string
          id?: string
          key_factors?: Json | null
          name: string
          outcome?: string | null
          price_after_1d?: number | null
          price_after_3d?: number | null
          price_after_7d?: number | null
          price_at_recommendation: number
          reason?: string | null
          symbol: string
          urgency?: string | null
        }
        Update: {
          action?: string
          confidence?: number
          created_at?: string
          id?: string
          key_factors?: Json | null
          name?: string
          outcome?: string | null
          price_after_1d?: number | null
          price_after_3d?: number | null
          price_after_7d?: number | null
          price_at_recommendation?: number
          reason?: string | null
          symbol?: string
          urgency?: string | null
        }
        Relationships: []
      }
      evaluation_reports: {
        Row: {
          all_ai_return: number | null
          best_performing_strategy: string | null
          buy_hold_return: number | null
          created_at: string
          critical_only_return: number | null
          id: string
          key_findings: Json | null
          period_end: string
          period_start: string
          recommendations: Json | null
          report_type: string
          summary: string | null
          worst_performing_strategy: string | null
        }
        Insert: {
          all_ai_return?: number | null
          best_performing_strategy?: string | null
          buy_hold_return?: number | null
          created_at?: string
          critical_only_return?: number | null
          id?: string
          key_findings?: Json | null
          period_end: string
          period_start: string
          recommendations?: Json | null
          report_type: string
          summary?: string | null
          worst_performing_strategy?: string | null
        }
        Update: {
          all_ai_return?: number | null
          best_performing_strategy?: string | null
          buy_hold_return?: number | null
          created_at?: string
          critical_only_return?: number | null
          id?: string
          key_findings?: Json | null
          period_end?: string
          period_start?: string
          recommendations?: Json | null
          report_type?: string
          summary?: string | null
          worst_performing_strategy?: string | null
        }
        Relationships: []
      }
      paper_positions: {
        Row: {
          account_id: string
          avg_cost: number
          created_at: string
          current_price: number | null
          id: string
          market_value: number | null
          name: string
          quantity: number
          symbol: string
          unrealized_pnl: number | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          account_id: string
          avg_cost: number
          created_at?: string
          current_price?: number | null
          id?: string
          market_value?: number | null
          name: string
          quantity?: number
          symbol: string
          unrealized_pnl?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          account_id?: string
          avg_cost?: number
          created_at?: string
          current_price?: number | null
          id?: string
          market_value?: number | null
          name?: string
          quantity?: number
          symbol?: string
          unrealized_pnl?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "paper_positions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "paper_trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      paper_trades: {
        Row: {
          account_id: string
          action: string
          ai_confidence: number | null
          ai_reason: string | null
          ai_recommendation_id: string | null
          executed_at: string
          id: string
          name: string
          price: number
          quantity: number
          symbol: string
          total_amount: number
          trade_date: string
          user_id: string | null
        }
        Insert: {
          account_id: string
          action: string
          ai_confidence?: number | null
          ai_reason?: string | null
          ai_recommendation_id?: string | null
          executed_at?: string
          id?: string
          name: string
          price: number
          quantity: number
          symbol: string
          total_amount: number
          trade_date?: string
          user_id?: string | null
        }
        Update: {
          account_id?: string
          action?: string
          ai_confidence?: number | null
          ai_reason?: string | null
          ai_recommendation_id?: string | null
          executed_at?: string
          id?: string
          name?: string
          price?: number
          quantity?: number
          symbol?: string
          total_amount?: number
          trade_date?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "paper_trades_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "paper_trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      paper_trading_accounts: {
        Row: {
          created_at: string
          current_capital: number
          description: string | null
          id: string
          initial_capital: number
          is_active: boolean
          name: string
          strategy_type: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          current_capital?: number
          description?: string | null
          id?: string
          initial_capital?: number
          is_active?: boolean
          name: string
          strategy_type: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          current_capital?: number
          description?: string | null
          id?: string
          initial_capital?: number
          is_active?: boolean
          name?: string
          strategy_type?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      strategy_metrics: {
        Row: {
          account_id: string
          avg_daily_alerts: number | null
          correct_alerts: number | null
          created_at: string
          critical_alert_ratio: number | null
          daily_return_pct: number | null
          id: string
          incorrect_alerts: number | null
          info_alert_ratio: number | null
          losing_trades: number | null
          max_drawdown_pct: number | null
          metric_date: string
          neutral_alerts: number | null
          portfolio_value: number | null
          sharpe_ratio: number | null
          total_return_pct: number | null
          total_trades: number | null
          user_id: string | null
          warning_alert_ratio: number | null
          winning_trades: number | null
        }
        Insert: {
          account_id: string
          avg_daily_alerts?: number | null
          correct_alerts?: number | null
          created_at?: string
          critical_alert_ratio?: number | null
          daily_return_pct?: number | null
          id?: string
          incorrect_alerts?: number | null
          info_alert_ratio?: number | null
          losing_trades?: number | null
          max_drawdown_pct?: number | null
          metric_date?: string
          neutral_alerts?: number | null
          portfolio_value?: number | null
          sharpe_ratio?: number | null
          total_return_pct?: number | null
          total_trades?: number | null
          user_id?: string | null
          warning_alert_ratio?: number | null
          winning_trades?: number | null
        }
        Update: {
          account_id?: string
          avg_daily_alerts?: number | null
          correct_alerts?: number | null
          created_at?: string
          critical_alert_ratio?: number | null
          daily_return_pct?: number | null
          id?: string
          incorrect_alerts?: number | null
          info_alert_ratio?: number | null
          losing_trades?: number | null
          max_drawdown_pct?: number | null
          metric_date?: string
          neutral_alerts?: number | null
          portfolio_value?: number | null
          sharpe_ratio?: number | null
          total_return_pct?: number | null
          total_trades?: number | null
          user_id?: string | null
          warning_alert_ratio?: number | null
          winning_trades?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "strategy_metrics_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "paper_trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_watchlist: {
        Row: {
          added_at: string
          id: string
          name: string
          sort_order: number | null
          symbol: string
          user_id: string
        }
        Insert: {
          added_at?: string
          id?: string
          name: string
          sort_order?: number | null
          symbol: string
          user_id: string
        }
        Update: {
          added_at?: string
          id?: string
          name?: string
          sort_order?: number | null
          symbol?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
