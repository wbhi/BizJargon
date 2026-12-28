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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      api_rate_limits: {
        Row: {
          bucket_key: string
          request_count: number
          updated_at: string
          window_seconds: number
          window_start: string
        }
        ComputedFields: never
        Insert: {
          bucket_key: string
          request_count?: number
          updated_at?: string
          window_seconds: number
          window_start?: string
        }
        Update: {
          bucket_key?: string
          request_count?: number
          updated_at?: string
          window_seconds?: number
          window_start?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          accent_hue: string
          accounting_standard: string | null
          beginner_takeaways: NonNullable<Json>
          business_model_label: string
          business_model_summary: string
          ceo: string
          cik: string | null
          country_code: string | null
          created_at: string
          currency: string
          currency_symbol: string
          data_origin: string
          description: string
          employees: string
          exchange: string | null
          fiscal_year_label: string
          founded: string
          funding_status: string
          funding_summary: string
          headquarters: string
          id: string
          industry: string
          isin: string | null
          jargon_links: NonNullable<Json>
          jurisdiction: string | null
          legal_name: string
          lei: string | null
          logo_url: string | null
          margins_note: string
          market_share_status: string
          market_share_summary: string
          money_steps: NonNullable<Json>
          monogram: string
          name: string
          one_liner: string
          ownership_type: string
          primary_exchange: string | null
          products: NonNullable<Json>
          quote_summary: string
          sector_key: string
          segments: NonNullable<Json>
          segments_note: string | null
          slug: string
          source_tier: string | null
          ticker: string | null
          unavailable_items: NonNullable<Json>
          updated_at: string
          verified_at: string
          verified_at_label: string
          website: string
        }
        ComputedFields: never
        Insert: {
          accent_hue?: string
          accounting_standard?: string | null
          beginner_takeaways?: NonNullable<Json>
          business_model_label: string
          business_model_summary: string
          ceo?: string
          cik?: string | null
          country_code?: string | null
          created_at?: string
          currency?: string
          currency_symbol?: string
          data_origin: string
          description?: string
          employees?: string
          exchange?: string | null
          fiscal_year_label: string
          founded?: string
          funding_status?: string
          funding_summary?: string
          headquarters?: string
          id?: string
          industry: string
          isin?: string | null
          jargon_links?: NonNullable<Json>
          jurisdiction?: string | null
          legal_name: string
          lei?: string | null
          logo_url?: string | null
          margins_note?: string
          market_share_status?: string
          market_share_summary?: string
          money_steps?: NonNullable<Json>
          monogram?: string
          name: string
          one_liner: string
          ownership_type: string
          primary_exchange?: string | null
          products?: NonNullable<Json>
          quote_summary?: string
          sector_key: string
          segments?: NonNullable<Json>
          segments_note?: string | null
          slug: string
          source_tier?: string | null
          ticker?: string | null
          unavailable_items?: NonNullable<Json>
          updated_at?: string
          verified_at?: string
          verified_at_label: string
          website?: string
        }
        Update: {
          accent_hue?: string
          accounting_standard?: string | null
          beginner_takeaways?: NonNullable<Json>
          business_model_label?: string
          business_model_summary?: string
          ceo?: string
          cik?: string | null
          country_code?: string | null
          created_at?: string
          currency?: string
          currency_symbol?: string
          data_origin?: string
          description?: string
          employees?: string
          exchange?: string | null
          fiscal_year_label?: string
          founded?: string
          funding_status?: string
          funding_summary?: string
          headquarters?: string
          id?: string
          industry?: string
          isin?: string | null
          jargon_links?: NonNullable<Json>
          jurisdiction?: string | null
          legal_name?: string
          lei?: string | null
          logo_url?: string | null
          margins_note?: string
          market_share_status?: string
          market_share_summary?: string
          money_steps?: NonNullable<Json>
          monogram?: string
          name?: string
          one_liner?: string
          ownership_type?: string
          primary_exchange?: string | null
          products?: NonNullable<Json>
          quote_summary?: string
          sector_key?: string
          segments?: NonNullable<Json>
          segments_note?: string | null
          slug?: string
          source_tier?: string | null
          ticker?: string | null
          unavailable_items?: NonNullable<Json>
          updated_at?: string
          verified_at?: string
          verified_at_label?: string
          website?: string
        }
        Relationships: []
      }
      company_aliases: {
        Row: {
          alias_normalized: string
          alias_type: string
          company_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          alias_normalized: string
          alias_type: string
          company_id: string
          created_at?: string
          id?: string
        }
        Update: {
          alias_normalized?: string
          alias_type?: string
          company_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_aliases_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_annual_series: {
        Row: {
          company_id: string
          created_at: string
          currency_code: string | null
          fiscal_year: number | null
          gross_profit: number | null
          id: string
          net_income: number | null
          operating_income: number | null
          period: string
          period_end: string | null
          revenue: number
          unit_scale: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          currency_code?: string | null
          fiscal_year?: number | null
          gross_profit?: number | null
          id?: string
          net_income?: number | null
          operating_income?: number | null
          period: string
          period_end?: string | null
          revenue: number
          unit_scale?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          currency_code?: string | null
          fiscal_year?: number | null
          gross_profit?: number | null
          id?: string
          net_income?: number | null
          operating_income?: number | null
          period?: string
          period_end?: string | null
          revenue?: number
          unit_scale?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_annual_series_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_financial_metrics: {
        Row: {
          change_direction: string | null
          change_label: string | null
          company_id: string
          created_at: string
          currency_code: string | null
          filed_date: string | null
          id: string
          label: string
          metric_group: string
          metric_key: string
          period: string
          period_end: string | null
          period_start: string | null
          plain_note: string
          provenance: string
          raw_number: number | null
          related_jargon_id: string | null
          sort_order: number
          source_key: string | null
          status: string
          unit: string | null
          unit_scale: string | null
          updated_at: string
          value_display: string
        }
        ComputedFields: never
        Insert: {
          change_direction?: string | null
          change_label?: string | null
          company_id: string
          created_at?: string
          currency_code?: string | null
          filed_date?: string | null
          id?: string
          label: string
          metric_group: string
          metric_key: string
          period: string
          period_end?: string | null
          period_start?: string | null
          plain_note: string
          provenance?: string
          raw_number?: number | null
          related_jargon_id?: string | null
          sort_order?: number
          source_key?: string | null
          status: string
          unit?: string | null
          unit_scale?: string | null
          updated_at?: string
          value_display: string
        }
        Update: {
          change_direction?: string | null
          change_label?: string | null
          company_id?: string
          created_at?: string
          currency_code?: string | null
          filed_date?: string | null
          id?: string
          label?: string
          metric_group?: string
          metric_key?: string
          period?: string
          period_end?: string | null
          period_start?: string | null
          plain_note?: string
          provenance?: string
          raw_number?: number | null
          related_jargon_id?: string | null
          sort_order?: number
          source_key?: string | null
          status?: string
          unit?: string | null
          unit_scale?: string | null
          updated_at?: string
          value_display?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_financial_metrics_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_sources: {
        Row: {
          company_id: string
          covers: string
          created_at: string
          id: string
          license_note: string | null
          period: string
          publisher: string
          sort_order: number
          source_key: string
          source_tier: string
          source_type: string
          status: string
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          covers: string
          created_at?: string
          id?: string
          license_note?: string | null
          period: string
          publisher: string
          sort_order?: number
          source_key: string
          source_tier?: string
          source_type: string
          status: string
          title: string
          url: string
        }
        Update: {
          company_id?: string
          covers?: string
          created_at?: string
          id?: string
          license_note?: string | null
          period?: string
          publisher?: string
          sort_order?: number
          source_key?: string
          source_tier?: string
          source_type?: string
          status?: string
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_sources_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      dossier_fetch_logs: {
        Row: {
          adapters_used: NonNullable<Json>
          cache_hit: boolean
          country_code: string | null
          created_at: string
          error_code: string | null
          id: string
          interpretation_mode: string | null
          latency_ms: number | null
          query_normalized: string
          rate_limited: boolean
          resolved_slug: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          adapters_used?: NonNullable<Json>
          cache_hit?: boolean
          country_code?: string | null
          created_at?: string
          error_code?: string | null
          id?: string
          interpretation_mode?: string | null
          latency_ms?: number | null
          query_normalized: string
          rate_limited?: boolean
          resolved_slug?: string | null
          status: string
        }
        Update: {
          adapters_used?: NonNullable<Json>
          cache_hit?: boolean
          country_code?: string | null
          created_at?: string
          error_code?: string | null
          id?: string
          interpretation_mode?: string | null
          latency_ms?: number | null
          query_normalized?: string
          rate_limited?: boolean
          resolved_slug?: string | null
          status?: string
        }
        Relationships: []
      }
      generated_dossiers: {
        Row: {
          cache_key: string
          checked_sources: NonNullable<Json>
          company_id: string | null
          created_at: string
          data_origin: string
          expires_at: string
          generated_at: string
          hit_count: number
          id: string
          interpretation_mode: string
          interpretation_model: string | null
          payload: NonNullable<Json>
          query_normalized: string
          source_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          checked_sources?: NonNullable<Json>
          company_id?: string | null
          created_at?: string
          data_origin: string
          expires_at: string
          generated_at?: string
          hit_count?: number
          id?: string
          interpretation_mode?: string
          interpretation_model?: string | null
          payload: NonNullable<Json>
          query_normalized: string
          source_count?: number
          updated_at?: string
        }
        Update: {
          cache_key?: string
          checked_sources?: NonNullable<Json>
          company_id?: string | null
          created_at?: string
          data_origin?: string
          expires_at?: string
          generated_at?: string
          hit_count?: number
          id?: string
          interpretation_mode?: string
          interpretation_model?: string | null
          payload?: NonNullable<Json>
          query_normalized?: string
          source_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "generated_dossiers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      saved_companies: {
        Row: {
          company_id: string
          created_at: string
          id: string
          notes: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          notes?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          notes?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_companies_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      search_history: {
        Row: {
          company_id: string | null
          created_at: string
          id: string
          normalized_query: string
          query: string
          resolved_company_slug: string | null
          result_status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          id?: string
          normalized_query: string
          query: string
          resolved_company_slug?: string | null
          result_status: string
          user_id: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          id?: string
          normalized_query?: string
          query?: string
          resolved_company_slug?: string | null
          result_status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "search_history_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          compact_numbers: boolean
          created_at: string
          default_tab: string
          email_digest: boolean
          preferred_currency: string
          show_estimates: boolean
          show_unavailable: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          compact_numbers?: boolean
          created_at?: string
          default_tab?: string
          email_digest?: boolean
          preferred_currency?: string
          show_estimates?: boolean
          show_unavailable?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          compact_numbers?: boolean
          created_at?: string
          default_tab?: string
          email_digest?: boolean
          preferred_currency?: string
          show_estimates?: boolean
          show_unavailable?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_rate_limit: {
        Args: {
          p_bucket_key: string
          p_limit: number
          p_window_seconds: number
        }
        Returns: boolean
      }
      cleanup_expired_cache: { Args: Record<PropertyKey, never>; Returns: Json }
      increment_dossier_hit: {
        Args: { p_dossier_id: string }
        Returns: undefined
      }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
