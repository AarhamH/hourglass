// Generated from supabase/migrations. Regenerate with:
//   supabase db reset && supabase gen types typescript --local > apps/web/lib/db/database.types.ts
// (Hand-written in the same shape because Docker/Supabase CLI were unavailable.)

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      orgs: {
        Row: {
          id: string
          created_at: string
          name: string
          slack_webhook_url: string | null
          default_base_fee_cents: number
          default_monthly_rate_percent: number
        }
        Insert: {
          id?: string
          created_at?: string
          name: string
          slack_webhook_url?: string | null
          default_base_fee_cents?: number
          default_monthly_rate_percent?: number
        }
        Update: {
          id?: string
          created_at?: string
          name?: string
          slack_webhook_url?: string | null
          default_base_fee_cents?: number
          default_monthly_rate_percent?: number
        }
        Relationships: []
      }
      members: {
        Row: {
          id: string
          created_at: string
          org_id: string
          user_id: string
          email: string
          role: string
        }
        Insert: {
          id?: string
          created_at?: string
          org_id: string
          user_id: string
          email: string
          role?: string
        }
        Update: {
          id?: string
          created_at?: string
          org_id?: string
          user_id?: string
          email?: string
          role?: string
        }
        Relationships: []
      }
      creators: {
        Row: {
          id: string
          created_at: string
          org_id: string
          name: string
          handle: string | null
          email: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          org_id: string
          name: string
          handle?: string | null
          email?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          org_id?: string
          name?: string
          handle?: string | null
          email?: string | null
        }
        Relationships: []
      }
      contracts: {
        Row: {
          id: string
          created_at: string
          org_id: string
          creator_id: string | null
          file_name: string
          storage_path: string
          extraction_status: string
          uploaded_by: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          org_id: string
          creator_id?: string | null
          file_name: string
          storage_path: string
          extraction_status?: string
          uploaded_by?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          org_id?: string
          creator_id?: string | null
          file_name?: string
          storage_path?: string
          extraction_status?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      assets: {
        Row: {
          id: string
          created_at: string
          org_id: string
          contract_id: string
          creator_id: string | null
          name: string
          video_path: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          org_id: string
          contract_id: string
          creator_id?: string | null
          name: string
          video_path?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          org_id?: string
          contract_id?: string
          creator_id?: string | null
          name?: string
          video_path?: string | null
        }
        Relationships: []
      }
      asset_hashes: {
        Row: {
          id: string
          created_at: string
          org_id: string
          asset_id: string
          frame_index: number
          hash: number
        }
        Insert: {
          id?: string
          created_at?: string
          org_id: string
          asset_id: string
          frame_index: number
          hash: number
        }
        Update: {
          id?: string
          created_at?: string
          org_id?: string
          asset_id?: string
          frame_index?: number
          hash?: number
        }
        Relationships: []
      }
      rights_terms: {
        Row: {
          id: string
          created_at: string
          org_id: string
          contract_id: string
          asset_id: string | null
          usage_type: string
          channels: string[]
          start_date: string | null
          end_date: string | null
          exclusivity: boolean
          exclusivity_scope: string | null
          fee_basis: string | null
          base_fee_cents: number | null
          monthly_rate_percent: number | null
          source_quote: string
          source_page: number
          confirmed_by: string | null
          confirmed_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          org_id: string
          contract_id: string
          asset_id?: string | null
          usage_type: string
          channels?: string[]
          start_date?: string | null
          end_date?: string | null
          exclusivity?: boolean
          exclusivity_scope?: string | null
          fee_basis?: string | null
          base_fee_cents?: number | null
          monthly_rate_percent?: number | null
          source_quote: string
          source_page: number
          confirmed_by?: string | null
          confirmed_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          org_id?: string
          contract_id?: string
          asset_id?: string | null
          usage_type?: string
          channels?: string[]
          start_date?: string | null
          end_date?: string | null
          exclusivity?: boolean
          exclusivity_scope?: string | null
          fee_basis?: string | null
          base_fee_cents?: number | null
          monthly_rate_percent?: number | null
          source_quote?: string
          source_page?: number
          confirmed_by?: string | null
          confirmed_at?: string | null
        }
        Relationships: []
      }
      alerts: {
        Row: {
          id: string
          created_at: string
          org_id: string
          rights_term_id: string
          kind: string
          sent_at: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          org_id: string
          rights_term_id: string
          kind: string
          sent_at?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          org_id?: string
          rights_term_id?: string
          kind?: string
          sent_at?: string | null
        }
        Relationships: []
      }
      creator_scans: {
        Row: {
          id: string
          created_at: string
          org_id: string
          created_by: string | null
          page_url: string
          ad_count: number
          claimable_count: number
          findings: Json
        }
        Insert: {
          id?: string
          created_at?: string
          org_id: string
          created_by?: string | null
          page_url: string
          ad_count: number
          claimable_count: number
          findings?: Json
        }
        Update: {
          id?: string
          created_at?: string
          org_id?: string
          created_by?: string | null
          page_url?: string
          ad_count?: number
          claimable_count?: number
          findings?: Json
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          id: string
          created_at: string
          org_id: string
          actor_id: string | null
          action: string
          entity_type: string
          entity_id: string | null
          before: Json | null
          after: Json | null
        }
        Insert: {
          id?: string
          created_at?: string
          org_id: string
          actor_id?: string | null
          action: string
          entity_type: string
          entity_id?: string | null
          before?: Json | null
          after?: Json | null
        }
        Update: {
          id?: string
          created_at?: string
          org_id?: string
          actor_id?: string | null
          action?: string
          entity_type?: string
          entity_id?: string | null
          before?: Json | null
          after?: Json | null
        }
        Relationships: []
      }
      ads: {
        Row: {
          id: string
          created_at: string
          org_id: string
          platform: string
          ad_id: string
          creative_id: string | null
          partnership_handle: string | null
          name: string | null
          status: string
          created_by: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          org_id: string
          platform?: string
          ad_id: string
          creative_id?: string | null
          partnership_handle?: string | null
          name?: string | null
          status?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          org_id?: string
          platform?: string
          ad_id?: string
          creative_id?: string | null
          partnership_handle?: string | null
          name?: string | null
          status?: string
          created_by?: string | null
        }
        Relationships: []
      }
      ad_asset_links: {
        Row: {
          id: string
          created_at: string
          org_id: string
          ad_id: string
          asset_id: string
          match_method: string
          confidence: number
          linked_by: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          org_id: string
          ad_id: string
          asset_id: string
          match_method: string
          confidence: number
          linked_by?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          org_id?: string
          ad_id?: string
          asset_id?: string
          match_method?: string
          confidence?: number
          linked_by?: string | null
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          org_id: string
          stripe_customer_id: string
          stripe_subscription_id: string | null
          plan: string
          status: string
          current_period_end: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          org_id: string
          stripe_customer_id: string
          stripe_subscription_id?: string | null
          plan: string
          status: string
          current_period_end?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          org_id?: string
          stripe_customer_id?: string
          stripe_subscription_id?: string | null
          plan?: string
          status?: string
          current_period_end?: string | null
        }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      enqueue_contract_extraction: {
        Args: { p_contract_id: string }
        Returns: number
      }
      enqueue_asset_hash: {
        Args: { p_asset_id: string; p_video_path: string }
        Returns: number
      }
      enqueue_audit_snapshot: {
        Args: { p_org_id: string }
        Returns: number
      }
      match_asset_hashes: {
        Args: { p_org_id: string; p_hashes: number[]; p_max_distance?: number }
        Returns: { asset_id: string; best_distance: number; matched_frames: number }[]
      }
      is_org_member: {
        Args: { p_org: string }
        Returns: boolean
      }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
