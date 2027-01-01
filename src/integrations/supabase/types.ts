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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      claim_submissions: {
        Row: {
          ai_response: Json | null
          claim: string
          contact_email: string | null
          created_at: string
          id: string
          source_url: string | null
          status: Database["public"]["Enums"]["submission_status"]
          type: Database["public"]["Enums"]["submission_type"]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ai_response?: Json | null
          claim: string
          contact_email?: string | null
          created_at?: string
          id?: string
          source_url?: string | null
          status?: Database["public"]["Enums"]["submission_status"]
          type?: Database["public"]["Enums"]["submission_type"]
          user_id?: string | null
        }
        Update: {
          ai_response?: Json | null
          claim?: string
          contact_email?: string | null
          created_at?: string
          id?: string
          source_url?: string | null
          status?: Database["public"]["Enums"]["submission_status"]
          type?: Database["public"]["Enums"]["submission_type"]
          user_id?: string | null
        }
        Relationships: []
      }
      fact_check_audit_logs: {
        Row: {
          action: string
          actor: string | null
          actor_email: string | null
          created_at: string
          fact_check_id: string | null
          id: string
          image_fact_check_id: string | null
          metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          actor_email?: string | null
          created_at?: string
          fact_check_id?: string | null
          id?: string
          image_fact_check_id?: string | null
          metadata?: NonNullable<Json>
        }
        Update: {
          action?: string
          actor?: string | null
          actor_email?: string | null
          created_at?: string
          fact_check_id?: string | null
          id?: string
          image_fact_check_id?: string | null
          metadata?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "fact_check_audit_logs_fact_check_id_fkey"
            columns: ["fact_check_id"]
            isOneToOne: false
            referencedRelation: "fact_checks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fact_check_audit_logs_image_fact_check_id_fkey"
            columns: ["image_fact_check_id"]
            isOneToOne: false
            referencedRelation: "image_fact_checks"
            referencedColumns: ["id"]
          },
        ]
      }
      fact_check_cache: {
        Row: {
          claim: string
          claim_hash: string
          created_at: string
          id: string
          response: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          claim: string
          claim_hash: string
          created_at?: string
          id?: string
          response: NonNullable<Json>
        }
        Update: {
          claim?: string
          claim_hash?: string
          created_at?: string
          id?: string
          response?: NonNullable<Json>
        }
        Relationships: []
      }
      fact_checks: {
        Row: {
          author_id: string | null
          author_name: string | null
          body: string | null
          category: string | null
          claim: string
          confidence: number
          created_at: string
          evidence_reasoning: string | null
          featured: boolean
          gallery: NonNullable<Json>
          id: string
          image_url: string | null
          important_context: string | null
          keywords: string | null
          language: string
          meta_description: string | null
          published: boolean
          scheduled_at: string | null
          search_tsv: unknown
          seo_title: string | null
          slug: string
          sources: NonNullable<Json>
          summary: string | null
          tags: string[]
          title: string
          updated_at: string
          verdict: Database["public"]["Enums"]["verdict"]
          views: number
          what_claim_says: string | null
          what_we_found: string | null
          why_this_verdict: string | null
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          author_name?: string | null
          body?: string | null
          category?: string | null
          claim: string
          confidence?: number
          created_at?: string
          evidence_reasoning?: string | null
          featured?: boolean
          gallery?: NonNullable<Json>
          id?: string
          image_url?: string | null
          important_context?: string | null
          keywords?: string | null
          language?: string
          meta_description?: string | null
          published?: boolean
          scheduled_at?: string | null
          search_tsv?: unknown
          seo_title?: string | null
          slug?: string
          sources?: NonNullable<Json>
          summary?: string | null
          tags?: string[]
          title: string
          updated_at?: string
          verdict?: Database["public"]["Enums"]["verdict"]
          views?: number
          what_claim_says?: string | null
          what_we_found?: string | null
          why_this_verdict?: string | null
        }
        Update: {
          author_id?: string | null
          author_name?: string | null
          body?: string | null
          category?: string | null
          claim?: string
          confidence?: number
          created_at?: string
          evidence_reasoning?: string | null
          featured?: boolean
          gallery?: NonNullable<Json>
          id?: string
          image_url?: string | null
          important_context?: string | null
          keywords?: string | null
          language?: string
          meta_description?: string | null
          published?: boolean
          scheduled_at?: string | null
          search_tsv?: unknown
          seo_title?: string | null
          slug?: string
          sources?: NonNullable<Json>
          summary?: string | null
          tags?: string[]
          title?: string
          updated_at?: string
          verdict?: Database["public"]["Enums"]["verdict"]
          views?: number
          what_claim_says?: string | null
          what_we_found?: string | null
          why_this_verdict?: string | null
        }
        Relationships: []
      }
      forensic_scan_cases: {
        Row: {
          ai_explanation: string | null
          ai_probability: number | null
          analysis_status: string
          analysis_timestamp: string | null
          authentic_probability: number | null
          case_id: string
          claim: string | null
          confidence_level: string | null
          created_at: string
          file_hash: string | null
          file_name: string | null
          file_size: number | null
          id: string
          image_path: string | null
          image_url: string | null
          integrity_score: number | null
          manipulation_probability: number | null
          metadata: NonNullable<Json>
          model: string | null
          model_version: string | null
          provider: string | null
          provider_response_id: string | null
          reviewed_at: string | null
          reviewer_notes: string | null
          reviewer_verdict: string | null
          status: string
          technical_findings: NonNullable<Json>
          user_context: string | null
          user_id: string | null
          verdict: string | null
          verification_goal: string | null
        }
        ComputedFields: never
        Insert: {
          ai_explanation?: string | null
          ai_probability?: number | null
          analysis_status?: string
          analysis_timestamp?: string | null
          authentic_probability?: number | null
          case_id: string
          claim?: string | null
          confidence_level?: string | null
          created_at?: string
          file_hash?: string | null
          file_name?: string | null
          file_size?: number | null
          id?: string
          image_path?: string | null
          image_url?: string | null
          integrity_score?: number | null
          manipulation_probability?: number | null
          metadata?: NonNullable<Json>
          model?: string | null
          model_version?: string | null
          provider?: string | null
          provider_response_id?: string | null
          reviewed_at?: string | null
          reviewer_notes?: string | null
          reviewer_verdict?: string | null
          status?: string
          technical_findings?: NonNullable<Json>
          user_context?: string | null
          user_id?: string | null
          verdict?: string | null
          verification_goal?: string | null
        }
        Update: {
          ai_explanation?: string | null
          ai_probability?: number | null
          analysis_status?: string
          analysis_timestamp?: string | null
          authentic_probability?: number | null
          case_id?: string
          claim?: string | null
          confidence_level?: string | null
          created_at?: string
          file_hash?: string | null
          file_name?: string | null
          file_size?: number | null
          id?: string
          image_path?: string | null
          image_url?: string | null
          integrity_score?: number | null
          manipulation_probability?: number | null
          metadata?: NonNullable<Json>
          model?: string | null
          model_version?: string | null
          provider?: string | null
          provider_response_id?: string | null
          reviewed_at?: string | null
          reviewer_notes?: string | null
          reviewer_verdict?: string | null
          status?: string
          technical_findings?: NonNullable<Json>
          user_context?: string | null
          user_id?: string | null
          verdict?: string | null
          verification_goal?: string | null
        }
        Relationships: []
      }
      image_evidence: {
        Row: {
          contradicts_claim: boolean
          created_at: string
          id: string
          image_fact_check_id: string
          published_at: string | null
          relevance_score: number
          source_title: string | null
          source_type: string | null
          source_url: string
          summary: string | null
          supports_claim: boolean
        }
        ComputedFields: never
        Insert: {
          contradicts_claim?: boolean
          created_at?: string
          id?: string
          image_fact_check_id: string
          published_at?: string | null
          relevance_score?: number
          source_title?: string | null
          source_type?: string | null
          source_url: string
          summary?: string | null
          supports_claim?: boolean
        }
        Update: {
          contradicts_claim?: boolean
          created_at?: string
          id?: string
          image_fact_check_id?: string
          published_at?: string | null
          relevance_score?: number
          source_title?: string | null
          source_type?: string | null
          source_url?: string
          summary?: string | null
          supports_claim?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "image_evidence_image_fact_check_id_fkey"
            columns: ["image_fact_check_id"]
            isOneToOne: false
            referencedRelation: "image_fact_checks"
            referencedColumns: ["id"]
          },
        ]
      }
      image_fact_checks: {
        Row: {
          ai_verdict: string | null
          analysis_status: string
          case_id: string
          claim_date: string | null
          claim_location: string | null
          claim_type: string | null
          confidence: number
          created_at: string
          db_matches: NonNullable<Json>
          draft_body: string | null
          draft_category: string | null
          draft_summary: string | null
          draft_tags: string[]
          draft_title: string | null
          evidence_count: number
          extracted_claim: string | null
          fact_check_id: string | null
          file_name: string | null
          file_size: number | null
          id: string
          image_analysis: NonNullable<Json>
          image_hash: string | null
          image_metadata: NonNullable<Json>
          image_path: string | null
          image_url: string | null
          meta_description: string | null
          mime_type: string | null
          model: string | null
          ocr_entities: NonNullable<Json>
          ocr_language: string | null
          ocr_text: string | null
          perceptual_hash: string | null
          provider: string | null
          published_at: string | null
          reasoning_summary: string | null
          reviewed_at: string | null
          reviewer_id: string | null
          reviewer_notes: string | null
          secondary_claims: NonNullable<Json>
          seo_title: string | null
          social_copy: string | null
          source_analysis: NonNullable<Json>
          status: string
          thumbnail_url: string | null
          updated_at: string
          user_context: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ai_verdict?: string | null
          analysis_status?: string
          case_id: string
          claim_date?: string | null
          claim_location?: string | null
          claim_type?: string | null
          confidence?: number
          created_at?: string
          db_matches?: NonNullable<Json>
          draft_body?: string | null
          draft_category?: string | null
          draft_summary?: string | null
          draft_tags?: string[]
          draft_title?: string | null
          evidence_count?: number
          extracted_claim?: string | null
          fact_check_id?: string | null
          file_name?: string | null
          file_size?: number | null
          id?: string
          image_analysis?: NonNullable<Json>
          image_hash?: string | null
          image_metadata?: NonNullable<Json>
          image_path?: string | null
          image_url?: string | null
          meta_description?: string | null
          mime_type?: string | null
          model?: string | null
          ocr_entities?: NonNullable<Json>
          ocr_language?: string | null
          ocr_text?: string | null
          perceptual_hash?: string | null
          provider?: string | null
          published_at?: string | null
          reasoning_summary?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          reviewer_notes?: string | null
          secondary_claims?: NonNullable<Json>
          seo_title?: string | null
          social_copy?: string | null
          source_analysis?: NonNullable<Json>
          status?: string
          thumbnail_url?: string | null
          updated_at?: string
          user_context?: string | null
          user_id?: string | null
        }
        Update: {
          ai_verdict?: string | null
          analysis_status?: string
          case_id?: string
          claim_date?: string | null
          claim_location?: string | null
          claim_type?: string | null
          confidence?: number
          created_at?: string
          db_matches?: NonNullable<Json>
          draft_body?: string | null
          draft_category?: string | null
          draft_summary?: string | null
          draft_tags?: string[]
          draft_title?: string | null
          evidence_count?: number
          extracted_claim?: string | null
          fact_check_id?: string | null
          file_name?: string | null
          file_size?: number | null
          id?: string
          image_analysis?: NonNullable<Json>
          image_hash?: string | null
          image_metadata?: NonNullable<Json>
          image_path?: string | null
          image_url?: string | null
          meta_description?: string | null
          mime_type?: string | null
          model?: string | null
          ocr_entities?: NonNullable<Json>
          ocr_language?: string | null
          ocr_text?: string | null
          perceptual_hash?: string | null
          provider?: string | null
          published_at?: string | null
          reasoning_summary?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          reviewer_notes?: string | null
          secondary_claims?: NonNullable<Json>
          seo_title?: string | null
          social_copy?: string | null
          source_analysis?: NonNullable<Json>
          status?: string
          thumbnail_url?: string | null
          updated_at?: string
          user_context?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "image_fact_checks_fact_check_id_fkey"
            columns: ["fact_check_id"]
            isOneToOne: false
            referencedRelation: "fact_checks"
            referencedColumns: ["id"]
          },
        ]
      }
      import_runs: {
        Row: {
          created_at: string
          dupe_mode: string
          error_message: string | null
          failed: number
          failed_rows: NonNullable<Json>
          failures: NonNullable<Json>
          file_hash: string | null
          file_name: string
          file_type: string | null
          finished_at: string | null
          id: string
          imported: number
          progress: number
          skipped: number
          started_at: string
          status: Database["public"]["Enums"]["import_status"]
          total_rows: number
          updated: number
          updated_at: string
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dupe_mode?: string
          error_message?: string | null
          failed?: number
          failed_rows?: NonNullable<Json>
          failures?: NonNullable<Json>
          file_hash?: string | null
          file_name: string
          file_type?: string | null
          finished_at?: string | null
          id?: string
          imported?: number
          progress?: number
          skipped?: number
          started_at?: string
          status?: Database["public"]["Enums"]["import_status"]
          total_rows?: number
          updated?: number
          updated_at?: string
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          dupe_mode?: string
          error_message?: string | null
          failed?: number
          failed_rows?: NonNullable<Json>
          failures?: NonNullable<Json>
          file_hash?: string | null
          file_name?: string
          file_type?: string | null
          finished_at?: string | null
          id?: string
          imported?: number
          progress?: number
          skipped?: number
          started_at?: string
          status?: Database["public"]["Enums"]["import_status"]
          total_rows?: number
          updated?: number
          updated_at?: string
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      media: {
        Row: {
          alt_text: string | null
          created_at: string
          filename: string
          height: number | null
          id: string
          mime_type: string | null
          path: string
          size_bytes: number | null
          updated_at: string
          uploaded_by: string | null
          url: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          filename: string
          height?: number | null
          id?: string
          mime_type?: string | null
          path: string
          size_bytes?: number | null
          updated_at?: string
          uploaded_by?: string | null
          url: string
          width?: number | null
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          filename?: string
          height?: number | null
          id?: string
          mime_type?: string | null
          path?: string
          size_bytes?: number | null
          updated_at?: string
          uploaded_by?: string | null
          url?: string
          width?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      review_requests: {
        Row: {
          admin_notes: string | null
          created_at: string
          fact_check_id: string
          id: string
          proof_links: string[]
          status: Database["public"]["Enums"]["review_request_status"]
          updated_at: string
          user_email: string | null
          user_id: string | null
          user_reason: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          created_at?: string
          fact_check_id: string
          id?: string
          proof_links?: string[]
          status?: Database["public"]["Enums"]["review_request_status"]
          updated_at?: string
          user_email?: string | null
          user_id?: string | null
          user_reason: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          fact_check_id?: string
          id?: string
          proof_links?: string[]
          status?: Database["public"]["Enums"]["review_request_status"]
          updated_at?: string
          user_email?: string | null
          user_id?: string | null
          user_reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_requests_fact_check_id_fkey"
            columns: ["fact_check_id"]
            isOneToOne: false
            referencedRelation: "fact_checks"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      volunteer_applications: {
        Row: {
          created_at: string
          email: string
          expertise: string[]
          full_name: string
          id: string
          location: string | null
          motivation: string
          other_expertise: string | null
          phone: string | null
          portfolio_url: string | null
          status: Database["public"]["Enums"]["volunteer_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expertise?: string[]
          full_name: string
          id?: string
          location?: string | null
          motivation: string
          other_expertise?: string | null
          phone?: string | null
          portfolio_url?: string | null
          status?: Database["public"]["Enums"]["volunteer_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          expertise?: string[]
          full_name?: string
          id?: string
          location?: string | null
          motivation?: string
          other_expertise?: string | null
          phone?: string | null
          portfolio_url?: string | null
          status?: Database["public"]["Enums"]["volunteer_status"]
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_requests: {
        Row: {
          claim: string
          confidence: number | null
          created_at: string
          error_message: string | null
          fact_check_id: string | null
          from_number: string
          id: string
          message_type: string
          profile_name: string | null
          sources: NonNullable<Json>
          status: string
          summary: string | null
          updated_at: string
          verdict: string | null
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          claim: string
          confidence?: number | null
          created_at?: string
          error_message?: string | null
          fact_check_id?: string | null
          from_number: string
          id?: string
          message_type?: string
          profile_name?: string | null
          sources?: NonNullable<Json>
          status?: string
          summary?: string | null
          updated_at?: string
          verdict?: string | null
          wa_message_id?: string | null
        }
        Update: {
          claim?: string
          confidence?: number | null
          created_at?: string
          error_message?: string | null
          fact_check_id?: string | null
          from_number?: string
          id?: string
          message_type?: string
          profile_name?: string | null
          sources?: NonNullable<Json>
          status?: string
          summary?: string | null
          updated_at?: string
          verdict?: string | null
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_requests_fact_check_id_fkey"
            columns: ["fact_check_id"]
            isOneToOne: false
            referencedRelation: "fact_checks"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      slugify: { Args: { _txt: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "editor" | "user"
      import_status: "running" | "completed" | "failed" | "cancelled"
      review_request_status: "PENDING" | "IN_REVIEW" | "RESOLVED" | "DISMISSED"
      submission_status: "pending" | "reviewing" | "published" | "rejected"
      submission_type: "search" | "forensic"
      verdict: "true" | "false" | "misleading" | "unverified" | "partially_true"
      volunteer_status: "pending" | "reviewing" | "approved" | "declined"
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
    Enums: {
      app_role: ["admin", "editor", "user"],
      import_status: ["running", "completed", "failed", "cancelled"],
      review_request_status: ["PENDING", "IN_REVIEW", "RESOLVED", "DISMISSED"],
      submission_status: ["pending", "reviewing", "published", "rejected"],
      submission_type: ["search", "forensic"],
      verdict: ["true", "false", "misleading", "unverified", "partially_true"],
      volunteer_status: ["pending", "reviewing", "approved", "declined"],
    },
  },
} as const
