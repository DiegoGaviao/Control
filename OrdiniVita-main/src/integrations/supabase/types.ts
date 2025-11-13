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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_notification_settings: {
        Row: {
          created_at: string
          days_before: number | null
          email_template: string | null
          enabled: boolean
          id: string
          notification_type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          days_before?: number | null
          email_template?: string | null
          enabled?: boolean
          id?: string
          notification_type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          days_before?: number | null
          email_template?: string | null
          enabled?: boolean
          id?: string
          notification_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_usage_logs: {
        Row: {
          analysis_type: string
          id: string
          therapist_id: string
          used_at: string | null
        }
        Insert: {
          analysis_type?: string
          id?: string
          therapist_id: string
          used_at?: string | null
        }
        Update: {
          analysis_type?: string
          id?: string
          therapist_id?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_logs_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      clinical_notes: {
        Row: {
          content: string
          created_at: string | null
          id: string
          is_private: boolean | null
          note_type: string | null
          patient_id: string
          session_id: string | null
          therapist_id: string
          title: string | null
          updated_at: string | null
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          is_private?: boolean | null
          note_type?: string | null
          patient_id: string
          session_id?: string | null
          therapist_id: string
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          is_private?: boolean | null
          note_type?: string | null
          patient_id?: string
          session_id?: string | null
          therapist_id?: string
          title?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clinical_notes_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinical_notes_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          content: string | null
          created_at: string | null
          document_type: string
          file_url: string | null
          id: string
          patient_id: string | null
          signed_at: string | null
          therapist_id: string
          title: string
          updated_at: string | null
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          document_type: string
          file_url?: string | null
          id?: string
          patient_id?: string | null
          signed_at?: string | null
          therapist_id: string
          title: string
          updated_at?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string | null
          document_type?: string
          file_url?: string | null
          id?: string
          patient_id?: string | null
          signed_at?: string | null
          therapist_id?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      invitations: {
        Row: {
          accepted_at: string | null
          created_at: string | null
          created_by_user_id: string
          email: string
          expires_at: string
          id: string
          plan_id: string | null
          therapist_id: string | null
          token: string
          updated_at: string | null
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string | null
          created_by_user_id: string
          email: string
          expires_at?: string
          id?: string
          plan_id?: string | null
          therapist_id?: string | null
          token: string
          updated_at?: string | null
        }
        Update: {
          accepted_at?: string | null
          created_at?: string | null
          created_by_user_id?: string
          email?: string
          expires_at?: string
          id?: string
          plan_id?: string | null
          therapist_id?: string | null
          token?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invitations_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_log: {
        Row: {
          channel: string
          created_at: string | null
          error_message: string | null
          id: string
          notification_type: string
          patient_id: string | null
          sent_at: string | null
          session_id: string | null
          status: string | null
          therapist_id: string
        }
        Insert: {
          channel: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          notification_type: string
          patient_id?: string | null
          sent_at?: string | null
          session_id?: string | null
          status?: string | null
          therapist_id: string
        }
        Update: {
          channel?: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          notification_type?: string
          patient_id?: string | null
          sent_at?: string | null
          session_id?: string | null
          status?: string | null
          therapist_id?: string
        }
        Relationships: []
      }
      packages: {
        Row: {
          active: boolean | null
          created_at: string | null
          id: string
          name: string
          patient_id: string
          sessions_used: number | null
          therapist_id: string
          total_amount: number
          total_sessions: number
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          created_at?: string | null
          id?: string
          name: string
          patient_id: string
          sessions_used?: number | null
          therapist_id: string
          total_amount: number
          total_sessions: number
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          id?: string
          name?: string
          patient_id?: string
          sessions_used?: number | null
          therapist_id?: string
          total_amount?: number
          total_sessions?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "packages_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      partial_payments: {
        Row: {
          amount: number
          created_at: string | null
          id: string
          notes: string | null
          payment_date: string
          payment_id: string
          payment_method: string | null
          payment_proof_url: string | null
          updated_at: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          id?: string
          notes?: string | null
          payment_date?: string
          payment_id: string
          payment_method?: string | null
          payment_proof_url?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          id?: string
          notes?: string | null
          payment_date?: string
          payment_id?: string
          payment_method?: string | null
          payment_proof_url?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partial_payments_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          active: boolean | null
          created_at: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          therapist_id: string
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          created_at?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          therapist_id: string
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          therapist_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patients_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_gateway_config: {
        Row: {
          created_at: string | null
          default_gateway: string | null
          id: string
          manual_pix_enabled: boolean | null
          mercadopago_access_token: string | null
          mercadopago_enabled: boolean | null
          pix_key: string | null
          pix_key_type: string | null
          stripe_enabled: boolean | null
          stripe_secret_key: string | null
          therapist_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          default_gateway?: string | null
          id?: string
          manual_pix_enabled?: boolean | null
          mercadopago_access_token?: string | null
          mercadopago_enabled?: boolean | null
          pix_key?: string | null
          pix_key_type?: string | null
          stripe_enabled?: boolean | null
          stripe_secret_key?: string | null
          therapist_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          default_gateway?: string | null
          id?: string
          manual_pix_enabled?: boolean | null
          mercadopago_access_token?: string | null
          mercadopago_enabled?: boolean | null
          pix_key?: string | null
          pix_key_type?: string | null
          stripe_enabled?: boolean | null
          stripe_secret_key?: string | null
          therapist_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_gateway_config_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: true
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          confirmed_at: string | null
          created_at: string | null
          expected_at: string
          external_id: string | null
          external_payload: Json | null
          external_reference: string | null
          id: string
          is_renewal: boolean | null
          notes: string | null
          package_id: string | null
          paid_amount: number | null
          patient_id: string
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          payment_proof_url: string | null
          previous_package_id: string | null
          session_id: string | null
          status: Database["public"]["Enums"]["payment_status"] | null
          therapist_id: string
          updated_at: string | null
        }
        Insert: {
          amount: number
          confirmed_at?: string | null
          created_at?: string | null
          expected_at: string
          external_id?: string | null
          external_payload?: Json | null
          external_reference?: string | null
          id?: string
          is_renewal?: boolean | null
          notes?: string | null
          package_id?: string | null
          paid_amount?: number | null
          patient_id: string
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          payment_proof_url?: string | null
          previous_package_id?: string | null
          session_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"] | null
          therapist_id: string
          updated_at?: string | null
        }
        Update: {
          amount?: number
          confirmed_at?: string | null
          created_at?: string | null
          expected_at?: string
          external_id?: string | null
          external_payload?: Json | null
          external_reference?: string | null
          id?: string
          is_renewal?: boolean | null
          notes?: string | null
          package_id?: string | null
          paid_amount?: number | null
          patient_id?: string
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          payment_proof_url?: string | null
          previous_package_id?: string | null
          session_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"] | null
          therapist_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_previous_package_id_fkey"
            columns: ["previous_package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          active: boolean
          ai_approaches: number | null
          ai_enabled: boolean | null
          ai_monthly_limit: number | null
          api_access: boolean | null
          billing_cycle: string
          created_at: string | null
          custom_domain: boolean | null
          description: string | null
          features: Json | null
          id: string
          is_free: boolean
          max_ai_chat: boolean | null
          max_patients: number | null
          max_sessions_per_month: number | null
          name: string
          price: number
          priority_support: boolean | null
          updated_at: string | null
          white_label: boolean | null
        }
        Insert: {
          active?: boolean
          ai_approaches?: number | null
          ai_enabled?: boolean | null
          ai_monthly_limit?: number | null
          api_access?: boolean | null
          billing_cycle: string
          created_at?: string | null
          custom_domain?: boolean | null
          description?: string | null
          features?: Json | null
          id?: string
          is_free?: boolean
          max_ai_chat?: boolean | null
          max_patients?: number | null
          max_sessions_per_month?: number | null
          name: string
          price?: number
          priority_support?: boolean | null
          updated_at?: string | null
          white_label?: boolean | null
        }
        Update: {
          active?: boolean
          ai_approaches?: number | null
          ai_enabled?: boolean | null
          ai_monthly_limit?: number | null
          api_access?: boolean | null
          billing_cycle?: string
          created_at?: string | null
          custom_domain?: boolean | null
          description?: string | null
          features?: Json | null
          id?: string
          is_free?: boolean
          max_ai_chat?: boolean | null
          max_patients?: number | null
          max_sessions_per_month?: number | null
          name?: string
          price?: number
          priority_support?: boolean | null
          updated_at?: string | null
          white_label?: boolean | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string | null
          id: string
          onboarding_completed: boolean | null
          therapist_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          onboarding_completed?: boolean | null
          therapist_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          onboarding_completed?: boolean | null
          therapist_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: true
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      reminder_settings: {
        Row: {
          created_at: string | null
          custom_message: string | null
          email_enabled: boolean | null
          hours_before: number | null
          id: string
          therapist_id: string
          updated_at: string | null
          whatsapp_enabled: boolean | null
        }
        Insert: {
          created_at?: string | null
          custom_message?: string | null
          email_enabled?: boolean | null
          hours_before?: number | null
          id?: string
          therapist_id: string
          updated_at?: string | null
          whatsapp_enabled?: boolean | null
        }
        Update: {
          created_at?: string | null
          custom_message?: string | null
          email_enabled?: boolean | null
          hours_before?: number | null
          id?: string
          therapist_id?: string
          updated_at?: string | null
          whatsapp_enabled?: boolean | null
        }
        Relationships: []
      }
      sessions: {
        Row: {
          amount: number
          created_at: string | null
          duration_minutes: number | null
          id: string
          notes: string | null
          package_id: string | null
          patient_id: string
          scheduled_at: string
          session_number: number | null
          status: Database["public"]["Enums"]["session_status"] | null
          therapist_id: string
          updated_at: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          duration_minutes?: number | null
          id?: string
          notes?: string | null
          package_id?: string | null
          patient_id: string
          scheduled_at: string
          session_number?: number | null
          status?: Database["public"]["Enums"]["session_status"] | null
          therapist_id: string
          updated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          duration_minutes?: number | null
          id?: string
          notes?: string | null
          package_id?: string | null
          patient_id?: string
          scheduled_at?: string
          session_number?: number | null
          status?: Database["public"]["Enums"]["session_status"] | null
          therapist_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          amount: number | null
          canceled_at: string | null
          created_at: string | null
          grace_period_ends_at: string | null
          id: string
          next_billing_at: string | null
          payment_method: string | null
          plan_id: string | null
          plan_name: string | null
          provider_sub_id: string | null
          status: Database["public"]["Enums"]["subscription_status"] | null
          therapist_id: string
          updated_at: string | null
        }
        Insert: {
          amount?: number | null
          canceled_at?: string | null
          created_at?: string | null
          grace_period_ends_at?: string | null
          id?: string
          next_billing_at?: string | null
          payment_method?: string | null
          plan_id?: string | null
          plan_name?: string | null
          provider_sub_id?: string | null
          status?: Database["public"]["Enums"]["subscription_status"] | null
          therapist_id: string
          updated_at?: string | null
        }
        Update: {
          amount?: number | null
          canceled_at?: string | null
          created_at?: string | null
          grace_period_ends_at?: string | null
          id?: string
          next_billing_at?: string | null
          payment_method?: string | null
          plan_id?: string | null
          plan_name?: string | null
          provider_sub_id?: string | null
          status?: Database["public"]["Enums"]["subscription_status"] | null
          therapist_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          key: string
          updated_at: string | null
          value: Json
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          key: string
          updated_at?: string | null
          value: Json
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          value?: Json
        }
        Relationships: []
      }
      therapist_audit_log: {
        Row: {
          action: string
          changed_by_user_id: string
          changes: Json
          created_at: string
          id: string
          new_values: Json | null
          old_values: Json | null
          therapist_id: string
        }
        Insert: {
          action: string
          changed_by_user_id: string
          changes: Json
          created_at?: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          therapist_id: string
        }
        Update: {
          action?: string
          changed_by_user_id?: string
          changes?: Json
          created_at?: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          therapist_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "therapist_audit_log_therapist_id_fkey"
            columns: ["therapist_id"]
            isOneToOne: false
            referencedRelation: "therapists"
            referencedColumns: ["id"]
          },
        ]
      }
      therapist_goals: {
        Row: {
          created_at: string | null
          id: string
          month: string
          new_patients_goal: number | null
          revenue_goal: number | null
          sessions_goal: number | null
          therapist_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          month: string
          new_patients_goal?: number | null
          revenue_goal?: number | null
          sessions_goal?: number | null
          therapist_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          month?: string
          new_patients_goal?: number | null
          revenue_goal?: number | null
          sessions_goal?: number | null
          therapist_id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      therapists: {
        Row: {
          active: boolean | null
          bio: string | null
          clinic_address: string | null
          clinic_name: string | null
          created_at: string | null
          currency: string | null
          email: string
          email_payment_template: string | null
          email_reminder_template: string | null
          id: string
          mp_access_token: string | null
          mp_sandbox: boolean
          mp_webhook_secret: string | null
          name: string
          phone: string | null
          pix_key: string | null
          profile_slug: string | null
          public_profile_enabled: boolean | null
          specialties: string[] | null
          timezone: string | null
          trial_ends_at: string | null
          trial_started_at: string | null
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          bio?: string | null
          clinic_address?: string | null
          clinic_name?: string | null
          created_at?: string | null
          currency?: string | null
          email: string
          email_payment_template?: string | null
          email_reminder_template?: string | null
          id?: string
          mp_access_token?: string | null
          mp_sandbox?: boolean
          mp_webhook_secret?: string | null
          name: string
          phone?: string | null
          pix_key?: string | null
          profile_slug?: string | null
          public_profile_enabled?: boolean | null
          specialties?: string[] | null
          timezone?: string | null
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          bio?: string | null
          clinic_address?: string | null
          clinic_name?: string | null
          created_at?: string | null
          currency?: string | null
          email?: string
          email_payment_template?: string | null
          email_reminder_template?: string | null
          id?: string
          mp_access_token?: string | null
          mp_sandbox?: boolean
          mp_webhook_secret?: string | null
          name?: string
          phone?: string | null
          pix_key?: string | null
          profile_slug?: string | null
          public_profile_enabled?: boolean | null
          specialties?: string[] | null
          timezone?: string | null
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_trial_end: { Args: { start_date: string }; Returns: string }
      check_ai_analysis_limit: {
        Args: { p_plan_type: string; p_therapist_id: string }
        Returns: Json
      }
      generate_profile_slug: {
        Args: { therapist_name: string }
        Returns: string
      }
      get_user_therapist_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_superuser: { Args: { user_id: string }; Returns: boolean }
      log_ai_usage: {
        Args: { p_analysis_type?: string; p_therapist_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "superuser" | "therapist"
      payment_method: "pix" | "credit_card" | "debit_card" | "cash" | "transfer"
      payment_status: "expected" | "confirmed" | "canceled" | "partial"
      session_status: "scheduled" | "done" | "no_show" | "canceled"
      subscription_status: "active" | "past_due" | "canceled" | "trialing"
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
    Enums: {
      app_role: ["superuser", "therapist"],
      payment_method: ["pix", "credit_card", "debit_card", "cash", "transfer"],
      payment_status: ["expected", "confirmed", "canceled", "partial"],
      session_status: ["scheduled", "done", "no_show", "canceled"],
      subscription_status: ["active", "past_due", "canceled", "trialing"],
    },
  },
} as const
