/* Généré depuis le schéma Supabase (ne pas modifier à la main). */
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
      ai_analyses: {
        Row: {
          company_id: string
          created_at: string
          facts: Json | null
          id: string
          input_tokens: number | null
          kind: string
          model: string
          output: string
          output_tokens: number | null
          prompt: string | null
          prospect_id: string | null
          provider: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          facts?: Json | null
          id?: string
          input_tokens?: number | null
          kind: string
          model: string
          output: string
          output_tokens?: number | null
          prompt?: string | null
          prospect_id?: string | null
          provider: string
          user_id?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          facts?: Json | null
          id?: string
          input_tokens?: number | null
          kind?: string
          model?: string
          output?: string
          output_tokens?: number | null
          prompt?: string | null
          prospect_id?: string | null
          provider?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_analyses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_analyses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_analyses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_analyses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_analyses_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "ai_analyses_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "ai_analyses_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_analyses_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["prospect_id"]
          },
        ]
      }
      ai_messages: {
        Row: {
          body: string
          channel: string
          company_id: string
          created_at: string
          generator: string
          id: string
          length: string
          model: string | null
          objective: string
          parent_id: string | null
          prospect_id: string | null
          provider: string | null
          purpose: string
          sent_at: string | null
          service: string
          status: string
          subject: string | null
          tone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          channel: string
          company_id: string
          created_at?: string
          generator: string
          id?: string
          length: string
          model?: string | null
          objective: string
          parent_id?: string | null
          prospect_id?: string | null
          provider?: string | null
          purpose?: string
          sent_at?: string | null
          service: string
          status?: string
          subject?: string | null
          tone: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          body?: string
          channel?: string
          company_id?: string
          created_at?: string
          generator?: string
          id?: string
          length?: string
          model?: string | null
          objective?: string
          parent_id?: string | null
          prospect_id?: string | null
          provider?: string | null
          purpose?: string
          sent_at?: string | null
          service?: string
          status?: string
          subject?: string | null
          tone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_messages_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_messages_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_messages_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_messages_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "ai_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_messages_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "ai_messages_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "ai_messages_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_messages_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["prospect_id"]
          },
        ]
      }
      api_cache: {
        Row: {
          expires_at: string
          fetched_at: string
          key: string
          payload: NonNullable<Json>
          provider: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          fetched_at?: string
          key: string
          payload: NonNullable<Json>
          provider: string
        }
        Update: {
          expires_at?: string
          fetched_at?: string
          key?: string
          payload?: NonNullable<Json>
          provider?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          id: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: never
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: never
          user_id?: string | null
        }
        Relationships: []
      }
      companies: {
        Row: {
          address_line: string | null
          address_normalized: string
          admin_status: string
          brand_name: string | null
          category_label: string | null
          category_slug: string | null
          city: string | null
          city_code: string | null
          commercial_opposition: boolean
          created_at: string
          creation_date: string | null
          department_code: string | null
          email: string | null
          employee_range: string | null
          first_seen_at: string
          has_email: boolean
          has_phone: boolean
          id: string
          is_headquarters: boolean | null
          is_sole_trader: boolean | null
          last_audit_at: string | null
          last_enriched_at: string | null
          last_seen_at: string
          latitude: number | null
          legal_form_code: string | null
          legal_name: string | null
          longitude: number | null
          mobile_friendly: boolean | null
          naf_code: string | null
          naf_label: string | null
          name: string
          name_normalized: string
          osm_id: string | null
          osm_tags: string[]
          phone: string | null
          postal_code: string | null
          region_code: string | null
          score: number | null
          score_communication: number | null
          score_details: Json | null
          score_redesign: number | null
          score_seo: number | null
          score_site_creation: number | null
          score_social: number | null
          score_version: number | null
          scored_at: string | null
          siren: string | null
          siret: string | null
          social_count: number
          updated_at: string
          website_domain: string | null
          website_status: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          address_line?: string | null
          address_normalized?: string
          admin_status?: string
          brand_name?: string | null
          category_label?: string | null
          category_slug?: string | null
          city?: string | null
          city_code?: string | null
          commercial_opposition?: boolean
          created_at?: string
          creation_date?: string | null
          department_code?: string | null
          email?: string | null
          employee_range?: string | null
          first_seen_at?: string
          has_email?: boolean
          has_phone?: boolean
          id?: string
          is_headquarters?: boolean | null
          is_sole_trader?: boolean | null
          last_audit_at?: string | null
          last_enriched_at?: string | null
          last_seen_at?: string
          latitude?: number | null
          legal_form_code?: string | null
          legal_name?: string | null
          longitude?: number | null
          mobile_friendly?: boolean | null
          naf_code?: string | null
          naf_label?: string | null
          name: string
          name_normalized?: string
          osm_id?: string | null
          osm_tags?: string[]
          phone?: string | null
          postal_code?: string | null
          region_code?: string | null
          score?: number | null
          score_communication?: number | null
          score_details?: Json | null
          score_redesign?: number | null
          score_seo?: number | null
          score_site_creation?: number | null
          score_social?: number | null
          score_version?: number | null
          scored_at?: string | null
          siren?: string | null
          siret?: string | null
          social_count?: number
          updated_at?: string
          website_domain?: string | null
          website_status?: string
          website_url?: string | null
        }
        Update: {
          address_line?: string | null
          address_normalized?: string
          admin_status?: string
          brand_name?: string | null
          category_label?: string | null
          category_slug?: string | null
          city?: string | null
          city_code?: string | null
          commercial_opposition?: boolean
          created_at?: string
          creation_date?: string | null
          department_code?: string | null
          email?: string | null
          employee_range?: string | null
          first_seen_at?: string
          has_email?: boolean
          has_phone?: boolean
          id?: string
          is_headquarters?: boolean | null
          is_sole_trader?: boolean | null
          last_audit_at?: string | null
          last_enriched_at?: string | null
          last_seen_at?: string
          latitude?: number | null
          legal_form_code?: string | null
          legal_name?: string | null
          longitude?: number | null
          mobile_friendly?: boolean | null
          naf_code?: string | null
          naf_label?: string | null
          name?: string
          name_normalized?: string
          osm_id?: string | null
          osm_tags?: string[]
          phone?: string | null
          postal_code?: string | null
          region_code?: string | null
          score?: number | null
          score_communication?: number | null
          score_details?: Json | null
          score_redesign?: number | null
          score_seo?: number | null
          score_site_creation?: number | null
          score_social?: number | null
          score_version?: number | null
          scored_at?: string | null
          siren?: string | null
          siret?: string | null
          social_count?: number
          updated_at?: string
          website_domain?: string | null
          website_status?: string
          website_url?: string | null
        }
        Relationships: []
      }
      company_contacts: {
        Row: {
          company_id: string
          confidence: string
          first_seen_at: string
          id: string
          kind: string
          label: string | null
          last_verified_at: string
          source: string
          source_url: string | null
          status: string
          value: string
          value_normalized: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          confidence?: string
          first_seen_at?: string
          id?: string
          kind: string
          label?: string | null
          last_verified_at?: string
          source: string
          source_url?: string | null
          status?: string
          value: string
          value_normalized: string
        }
        Update: {
          company_id?: string
          confidence?: string
          first_seen_at?: string
          id?: string
          kind?: string
          label?: string | null
          last_verified_at?: string
          source?: string
          source_url?: string | null
          status?: string
          value?: string
          value_normalized?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      company_social_links: {
        Row: {
          company_id: string
          confidence: string
          first_seen_at: string
          handle: string | null
          id: string
          last_verified_at: string
          network: string
          source: string
          source_url: string | null
          status: string
          url: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          confidence?: string
          first_seen_at?: string
          handle?: string | null
          id?: string
          last_verified_at?: string
          network: string
          source: string
          source_url?: string | null
          status?: string
          url: string
        }
        Update: {
          company_id?: string
          confidence?: string
          first_seen_at?: string
          handle?: string | null
          id?: string
          last_verified_at?: string
          network?: string
          source?: string
          source_url?: string | null
          status?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_social_links_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_social_links_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_social_links_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_social_links_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      company_sources: {
        Row: {
          company_id: string
          external_id: string
          fetched_at: string
          id: string
          last_verified_at: string
          payload: Json | null
          provider: string
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          external_id: string
          fetched_at?: string
          id?: string
          last_verified_at?: string
          payload?: Json | null
          provider: string
          source_url?: string | null
        }
        Update: {
          company_id?: string
          external_id?: string
          fetched_at?: string
          id?: string
          last_verified_at?: string
          payload?: Json | null
          provider?: string
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_sources_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_sources_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_sources_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_sources_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      digital_audits: {
        Row: {
          analyzed_at: string
          cms: string | null
          company_id: string
          copyright_year: number | null
          created_by: string | null
          emails_found: number | null
          error_code: string | null
          error_message: string | null
          final_url: string | null
          h1_count: number | null
          has_contact_form: boolean | null
          has_local_info: boolean | null
          has_viewport: boolean | null
          http_status: number | null
          https: boolean | null
          id: string
          issues: NonNullable<Json>
          meta_description: string | null
          outcome: string
          page_bytes: number | null
          pages_analyzed: number
          phones_found: number | null
          positives: NonNullable<Json>
          response_ms: number | null
          social_links_found: number | null
          title: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          analyzed_at?: string
          cms?: string | null
          company_id: string
          copyright_year?: number | null
          created_by?: string | null
          emails_found?: number | null
          error_code?: string | null
          error_message?: string | null
          final_url?: string | null
          h1_count?: number | null
          has_contact_form?: boolean | null
          has_local_info?: boolean | null
          has_viewport?: boolean | null
          http_status?: number | null
          https?: boolean | null
          id?: string
          issues?: NonNullable<Json>
          meta_description?: string | null
          outcome: string
          page_bytes?: number | null
          pages_analyzed?: number
          phones_found?: number | null
          positives?: NonNullable<Json>
          response_ms?: number | null
          social_links_found?: number | null
          title?: string | null
          url: string
        }
        Update: {
          analyzed_at?: string
          cms?: string | null
          company_id?: string
          copyright_year?: number | null
          created_by?: string | null
          emails_found?: number | null
          error_code?: string | null
          error_message?: string | null
          final_url?: string | null
          h1_count?: number | null
          has_contact_form?: boolean | null
          has_local_info?: boolean | null
          has_viewport?: boolean | null
          http_status?: number | null
          https?: boolean | null
          id?: string
          issues?: NonNullable<Json>
          meta_description?: string | null
          outcome?: string
          page_bytes?: number | null
          pages_analyzed?: number
          phones_found?: number | null
          positives?: NonNullable<Json>
          response_ms?: number | null
          social_links_found?: number | null
          title?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "digital_audits_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_audits_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_audits_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_audits_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_up_tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          due_at: string
          id: string
          notes: string
          prospect_id: string
          sequence: number
          status: string
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          due_at: string
          id?: string
          notes?: string
          prospect_id: string
          sequence?: number
          status?: string
          title: string
          type: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          due_at?: string
          id?: string
          notes?: string
          prospect_id?: string
          sequence?: number
          status?: string
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_up_tasks_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "follow_up_tasks_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "follow_up_tasks_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_up_tasks_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["prospect_id"]
          },
        ]
      }
      merge_candidates: {
        Row: {
          candidate_id: string
          company_id: string
          created_at: string
          distance_m: number | null
          id: string
          reason: string
          resolved_at: string | null
          similarity: number | null
          status: string
        }
        ComputedFields: never
        Insert: {
          candidate_id: string
          company_id: string
          created_at?: string
          distance_m?: number | null
          id?: string
          reason: string
          resolved_at?: string | null
          similarity?: number | null
          status?: string
        }
        Update: {
          candidate_id?: string
          company_id?: string
          created_at?: string
          distance_m?: number | null
          id?: string
          reason?: string
          resolved_at?: string | null
          similarity?: number | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "merge_candidates_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merge_candidates_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merge_candidates_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merge_candidates_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merge_candidates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merge_candidates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merge_candidates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merge_candidates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_interactions: {
        Row: {
          ai_message_id: string | null
          created_at: string
          direction: string | null
          id: string
          next_action: string | null
          next_action_at: string | null
          note: string
          occurred_at: string
          outcome: string | null
          prospect_id: string
          summary: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_message_id?: string | null
          created_at?: string
          direction?: string | null
          id?: string
          next_action?: string | null
          next_action_at?: string | null
          note?: string
          occurred_at?: string
          outcome?: string | null
          prospect_id: string
          summary: string
          type: string
          user_id?: string
        }
        Update: {
          ai_message_id?: string | null
          created_at?: string
          direction?: string | null
          id?: string
          next_action?: string | null
          next_action_at?: string | null
          note?: string
          occurred_at?: string
          outcome?: string | null
          prospect_id?: string
          summary?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_interactions_ai_message_fk"
            columns: ["ai_message_id"]
            isOneToOne: false
            referencedRelation: "ai_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_interactions_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "prospect_interactions_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "prospect_interactions_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_interactions_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["prospect_id"]
          },
        ]
      }
      prospect_list_items: {
        Row: {
          added_at: string
          list_id: string
          prospect_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          list_id: string
          prospect_id: string
          user_id?: string
        }
        Update: {
          added_at?: string
          list_id?: string
          prospect_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "list_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "prospect_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_list_items_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "prospect_list_items_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "prospect_list_items_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_list_items_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["prospect_id"]
          },
        ]
      }
      prospect_lists: {
        Row: {
          color: string
          created_at: string
          description: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          description?: string
          id?: string
          name: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          color?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      prospect_status_history: {
        Row: {
          changed_at: string
          from_label: string | null
          from_status_id: string | null
          id: string
          prospect_id: string
          to_label: string | null
          to_status_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          from_label?: string | null
          from_status_id?: string | null
          id?: string
          prospect_id: string
          to_label?: string | null
          to_status_id?: string | null
          user_id?: string
        }
        Update: {
          changed_at?: string
          from_label?: string | null
          from_status_id?: string | null
          id?: string
          prospect_id?: string
          to_label?: string | null
          to_status_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_status_history_from_status_id_fkey"
            columns: ["from_status_id"]
            isOneToOne: false
            referencedRelation: "prospect_statuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_status_history_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "prospect_status_history_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "prospect_status_history_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_status_history_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["prospect_id"]
          },
          {
            foreignKeyName: "prospect_status_history_to_status_id_fkey"
            columns: ["to_status_id"]
            isOneToOne: false
            referencedRelation: "prospect_statuses"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_statuses: {
        Row: {
          color: string
          created_at: string
          id: string
          is_default: boolean
          key: string
          kind: string
          label: string
          position: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          is_default?: boolean
          key: string
          kind?: string
          label: string
          position?: number
          user_id?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          is_default?: boolean
          key?: string
          kind?: string
          label?: string
          position?: number
          user_id?: string
        }
        Relationships: []
      }
      prospects: {
        Row: {
          company_id: string
          contact_count: number
          created_at: string
          do_not_contact: boolean
          id: string
          is_favorite: boolean
          last_contact_at: string | null
          next_follow_up_at: string | null
          notes: string
          priority: number
          status_id: string | null
          target_service: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          contact_count?: number
          created_at?: string
          do_not_contact?: boolean
          id?: string
          is_favorite?: boolean
          last_contact_at?: string | null
          next_follow_up_at?: string | null
          notes?: string
          priority?: number
          status_id?: string | null
          target_service?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          company_id?: string
          contact_count?: number
          created_at?: string
          do_not_contact?: boolean
          id?: string
          is_favorite?: boolean
          last_contact_at?: string | null
          next_follow_up_at?: string | null
          notes?: string
          priority?: number
          status_id?: string | null
          target_service?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospects_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospects_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospects_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospects_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospects_status_id_fkey"
            columns: ["status_id"]
            isOneToOne: false
            referencedRelation: "prospect_statuses"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_health: {
        Row: {
          calls_day: string
          calls_today: number
          consecutive_failures: number
          last_error_at: string | null
          last_error_code: string | null
          last_error_message: string | null
          last_success_at: string | null
          provider: string
          quota_reset_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calls_day?: string
          calls_today?: number
          consecutive_failures?: number
          last_error_at?: string | null
          last_error_code?: string | null
          last_error_message?: string | null
          last_success_at?: string | null
          provider: string
          quota_reset_at?: string | null
          updated_at?: string
        }
        Update: {
          calls_day?: string
          calls_today?: number
          consecutive_failures?: number
          last_error_at?: string | null
          last_error_code?: string | null
          last_error_message?: string | null
          last_success_at?: string | null
          provider?: string
          quota_reset_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      saved_searches: {
        Row: {
          created_at: string
          id: string
          last_job_id: string | null
          last_run_at: string | null
          name: string
          params: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_job_id?: string | null
          last_run_at?: string | null
          name: string
          params: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_job_id?: string | null
          last_run_at?: string | null
          name?: string
          params?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      search_job_tasks: {
        Row: {
          attempts: number
          cursor: Json | null
          finished_at: string | null
          id: string
          job_id: string
          label: string
          last_error: string | null
          locked_until: string | null
          next_attempt_at: string
          params: NonNullable<Json>
          position: number
          provider: string
          requests_count: number
          results_count: number
          started_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          cursor?: Json | null
          finished_at?: string | null
          id?: string
          job_id: string
          label: string
          last_error?: string | null
          locked_until?: string | null
          next_attempt_at?: string
          params: NonNullable<Json>
          position?: number
          provider: string
          requests_count?: number
          results_count?: number
          started_at?: string | null
          status?: string
          user_id?: string
        }
        Update: {
          attempts?: number
          cursor?: Json | null
          finished_at?: string | null
          id?: string
          job_id?: string
          label?: string
          last_error?: string | null
          locked_until?: string | null
          next_attempt_at?: string
          params?: NonNullable<Json>
          position?: number
          provider?: string
          requests_count?: number
          results_count?: number
          started_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "search_job_tasks_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "search_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      search_jobs: {
        Row: {
          capped: boolean
          created_at: string
          done_tasks: number
          error_message: string | null
          failed_tasks: number
          finished_at: string | null
          id: string
          last_activity_at: string | null
          limits: string[]
          max_results: number
          name: string
          params: NonNullable<Json>
          provider_stats: NonNullable<Json>
          providers: string[]
          raw_count: number
          results_count: number
          saved_search_id: string | null
          started_at: string | null
          status: string
          summary: string
          total_tasks: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          capped?: boolean
          created_at?: string
          done_tasks?: number
          error_message?: string | null
          failed_tasks?: number
          finished_at?: string | null
          id?: string
          last_activity_at?: string | null
          limits?: string[]
          max_results?: number
          name: string
          params: NonNullable<Json>
          provider_stats?: NonNullable<Json>
          providers?: string[]
          raw_count?: number
          results_count?: number
          saved_search_id?: string | null
          started_at?: string | null
          status?: string
          summary?: string
          total_tasks?: number
          user_id?: string
        }
        Update: {
          capped?: boolean
          created_at?: string
          done_tasks?: number
          error_message?: string | null
          failed_tasks?: number
          finished_at?: string | null
          id?: string
          last_activity_at?: string | null
          limits?: string[]
          max_results?: number
          name?: string
          params?: NonNullable<Json>
          provider_stats?: NonNullable<Json>
          providers?: string[]
          raw_count?: number
          results_count?: number
          saved_search_id?: string | null
          started_at?: string | null
          status?: string
          summary?: string
          total_tasks?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "search_jobs_saved_search_id_fkey"
            columns: ["saved_search_id"]
            isOneToOne: false
            referencedRelation: "saved_searches"
            referencedColumns: ["id"]
          },
        ]
      }
      search_results: {
        Row: {
          company_id: string
          distance_km: number | null
          first_found_at: string
          job_id: string
          providers: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          distance_km?: number | null
          first_found_at?: string
          job_id: string
          providers?: string[]
          user_id?: string
        }
        Update: {
          company_id?: string
          distance_km?: number | null
          first_found_at?: string
          job_id?: string
          providers?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "search_results_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "search_results_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "company_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "search_results_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "list_item_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "search_results_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "search_result_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "search_results_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "search_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      suppression_list: {
        Row: {
          created_at: string
          id: string
          kind: string
          reason: string
          source: string
          user_id: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          reason?: string
          source?: string
          user_id?: string
          value: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          reason?: string
          source?: string
          user_id?: string
          value?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          agency_name: string
          created_at: string
          default_service: string
          default_tone: string
          followup_max_count: number
          retention_months: number
          sender_email: string
          sender_name: string
          sender_phone: string
          sender_role: string
          signature: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agency_name?: string
          created_at?: string
          default_service?: string
          default_tone?: string
          followup_max_count?: number
          retention_months?: number
          sender_email?: string
          sender_name?: string
          sender_phone?: string
          sender_role?: string
          signature?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          agency_name?: string
          created_at?: string
          default_service?: string
          default_tone?: string
          followup_max_count?: number
          retention_months?: number
          sender_email?: string
          sender_name?: string
          sender_phone?: string
          sender_role?: string
          signature?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      workspace_members: {
        Row: {
          created_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      company_overview: {
        Row: {
          address_line: string | null
          admin_status: string | null
          brand_name: string | null
          category_label: string | null
          category_slug: string | null
          city: string | null
          city_code: string | null
          commercial_opposition: boolean | null
          contact_count: number | null
          creation_date: string | null
          department_code: string | null
          do_not_contact: boolean | null
          email: string | null
          first_seen_at: string | null
          has_email: boolean | null
          has_phone: boolean | null
          id: string | null
          is_favorite: boolean | null
          is_headquarters: boolean | null
          is_sole_trader: boolean | null
          last_audit_at: string | null
          last_contact_at: string | null
          last_seen_at: string | null
          latitude: number | null
          legal_name: string | null
          longitude: number | null
          mobile_friendly: boolean | null
          naf_code: string | null
          naf_label: string | null
          name: string | null
          name_normalized: string | null
          next_follow_up_at: string | null
          osm_id: string | null
          phone: string | null
          postal_code: string | null
          priority: number | null
          prospect_id: string | null
          region_code: string | null
          saved_at: string | null
          score: number | null
          score_communication: number | null
          score_redesign: number | null
          score_seo: number | null
          score_site_creation: number | null
          score_social: number | null
          siren: string | null
          siret: string | null
          social_count: number | null
          status_color: string | null
          status_id: string | null
          status_key: string | null
          status_kind: string | null
          status_label: string | null
          updated_at: string | null
          website_domain: string | null
          website_status: string | null
          website_url: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "prospects_status_id_fkey"
            columns: ["status_id"]
            isOneToOne: false
            referencedRelation: "prospect_statuses"
            referencedColumns: ["id"]
          },
        ]
      }
      list_item_overview: {
        Row: {
          added_at: string | null
          address_line: string | null
          admin_status: string | null
          brand_name: string | null
          category_label: string | null
          category_slug: string | null
          city: string | null
          city_code: string | null
          commercial_opposition: boolean | null
          contact_count: number | null
          creation_date: string | null
          department_code: string | null
          do_not_contact: boolean | null
          email: string | null
          first_seen_at: string | null
          has_email: boolean | null
          has_phone: boolean | null
          id: string | null
          is_favorite: boolean | null
          is_headquarters: boolean | null
          is_sole_trader: boolean | null
          last_audit_at: string | null
          last_contact_at: string | null
          last_seen_at: string | null
          latitude: number | null
          legal_name: string | null
          list_id: string | null
          longitude: number | null
          mobile_friendly: boolean | null
          naf_code: string | null
          naf_label: string | null
          name: string | null
          name_normalized: string | null
          next_follow_up_at: string | null
          osm_id: string | null
          phone: string | null
          postal_code: string | null
          priority: number | null
          prospect_id: string | null
          region_code: string | null
          saved_at: string | null
          score: number | null
          score_communication: number | null
          score_redesign: number | null
          score_seo: number | null
          score_site_creation: number | null
          score_social: number | null
          siren: string | null
          siret: string | null
          social_count: number | null
          status_color: string | null
          status_id: string | null
          status_key: string | null
          status_kind: string | null
          status_label: string | null
          updated_at: string | null
          website_domain: string | null
          website_status: string | null
          website_url: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "prospect_list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "list_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "prospect_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospects_status_id_fkey"
            columns: ["status_id"]
            isOneToOne: false
            referencedRelation: "prospect_statuses"
            referencedColumns: ["id"]
          },
        ]
      }
      list_overview: {
        Row: {
          avg_score: number | null
          color: string | null
          contacted: number | null
          created_at: string | null
          description: string | null
          id: string | null
          last_added_at: string | null
          name: string | null
          total: number | null
          updated_at: string | null
          without_website: number | null
          won: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      search_result_overview: {
        Row: {
          address_line: string | null
          admin_status: string | null
          brand_name: string | null
          category_label: string | null
          category_slug: string | null
          city: string | null
          city_code: string | null
          commercial_opposition: boolean | null
          contact_count: number | null
          creation_date: string | null
          department_code: string | null
          distance_km: number | null
          do_not_contact: boolean | null
          email: string | null
          first_found_at: string | null
          first_seen_at: string | null
          has_email: boolean | null
          has_phone: boolean | null
          id: string | null
          is_favorite: boolean | null
          is_headquarters: boolean | null
          is_sole_trader: boolean | null
          job_id: string | null
          last_audit_at: string | null
          last_contact_at: string | null
          last_seen_at: string | null
          latitude: number | null
          legal_name: string | null
          longitude: number | null
          mobile_friendly: boolean | null
          naf_code: string | null
          naf_label: string | null
          name: string | null
          name_normalized: string | null
          next_follow_up_at: string | null
          osm_id: string | null
          phone: string | null
          postal_code: string | null
          priority: number | null
          prospect_id: string | null
          providers: string[] | null
          region_code: string | null
          saved_at: string | null
          score: number | null
          score_communication: number | null
          score_redesign: number | null
          score_seo: number | null
          score_site_creation: number | null
          score_social: number | null
          siren: string | null
          siret: string | null
          social_count: number | null
          status_color: string | null
          status_id: string | null
          status_key: string | null
          status_kind: string | null
          status_label: string | null
          updated_at: string | null
          website_domain: string | null
          website_status: string | null
          website_url: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "prospects_status_id_fkey"
            columns: ["status_id"]
            isOneToOne: false
            referencedRelation: "prospect_statuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "search_results_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "search_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      analytics_stats: { Args: { p_days?: number }; Returns: Json }
      add_search_results: {
        Args: { p_items: Json; p_job_id: string }
        Returns: number
      }
      apply_retention: { Args: Record<PropertyKey, never>; Returns: Json }
      bump_job_stats: {
        Args: { p_delta: Json; p_job_id: string; p_provider: string }
        Returns: undefined
      }
      claim_search_tasks: {
        Args: { p_job_id: string; p_limit?: number; p_lock_seconds?: number }
        Returns: {
          attempts: number
          cursor: Json | null
          finished_at: string | null
          id: string
          job_id: string
          label: string
          last_error: string | null
          locked_until: string | null
          next_attempt_at: string
          params: NonNullable<Json>
          position: number
          provider: string
          requests_count: number
          results_count: number
          started_at: string | null
          status: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "search_job_tasks"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      dashboard_stats: { Args: { p_days?: number }; Returns: Json }
      ensure_membership: { Args: Record<PropertyKey, never>; Returns: boolean }
      match_candidates: {
        Args: { p_items: Json }
        Returns: {
          address_normalized: string
          brand_name: string
          city_code: string
          id: string
          item: number
          latitude: number
          legal_name: string
          longitude: number
          name: string
          osm_id: string
          phone: string
          postal_code: string
          siret: string
          website_domain: string
        }[]
      }
      merge_companies: {
        Args: { p_source: string; p_target: string }
        Returns: string
      }
      purge_api_cache: { Args: Record<PropertyKey, never>; Returns: number }
      record_provider_call: {
        Args: {
          p_error_code?: string
          p_error_message?: string
          p_ok: boolean
          p_provider: string
          p_quota_reset_at?: string
        }
        Returns: undefined
      }
      refresh_search_job: {
        Args: { p_job_id: string }
        Returns: {
          capped: boolean
          created_at: string
          done_tasks: number
          error_message: string | null
          failed_tasks: number
          finished_at: string | null
          id: string
          last_activity_at: string | null
          limits: string[]
          max_results: number
          name: string
          params: NonNullable<Json>
          provider_stats: NonNullable<Json>
          providers: string[]
          raw_count: number
          results_count: number
          saved_search_id: string | null
          started_at: string | null
          status: string
          summary: string
          total_tasks: number
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "search_jobs"
          isOneToOne: true
          isSetofReturn: false
        }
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
