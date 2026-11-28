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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      meta_secrets: {
        Row: {
          access_token: string | null
          app_secret: string | null
          id: number
          updated_at: string
        }
        Insert: {
          access_token?: string | null
          app_secret?: string | null
          id?: number
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          app_secret?: string | null
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      meta_settings: {
        Row: {
          ad_account_id: string | null
          credentials_ok: boolean
          id: number
          last_error: string | null
          last_validated_at: string | null
          last_webhook_at: string | null
          phone_display: string | null
          phone_number_id: string | null
          subscribed: boolean
          updated_at: string
          verify_token: string | null
          waba_id: string | null
          waba_name: string | null
          webhook_verified_at: string | null
        }
        Insert: {
          ad_account_id?: string | null
          credentials_ok?: boolean
          id?: number
          last_error?: string | null
          last_validated_at?: string | null
          last_webhook_at?: string | null
          phone_display?: string | null
          phone_number_id?: string | null
          subscribed?: boolean
          updated_at?: string
          verify_token?: string | null
          waba_id?: string | null
          waba_name?: string | null
          webhook_verified_at?: string | null
        }
        Update: {
          ad_account_id?: string | null
          credentials_ok?: boolean
          id?: number
          last_error?: string | null
          last_validated_at?: string | null
          last_webhook_at?: string | null
          phone_display?: string | null
          phone_number_id?: string | null
          subscribed?: boolean
          updated_at?: string
          verify_token?: string | null
          waba_id?: string | null
          waba_name?: string | null
          webhook_verified_at?: string | null
        }
        Relationships: []
      }
      wa_contacts: {
        Row: {
          created_at: string
          last_inbound_at: string | null
          last_message_at: string | null
          last_preview: string | null
          name: string | null
          referral: Json | null
          unread: number
          wa_id: string
        }
        Insert: {
          created_at?: string
          last_inbound_at?: string | null
          last_message_at?: string | null
          last_preview?: string | null
          name?: string | null
          referral?: Json | null
          unread?: number
          wa_id: string
        }
        Update: {
          created_at?: string
          last_inbound_at?: string | null
          last_message_at?: string | null
          last_preview?: string | null
          name?: string | null
          referral?: Json | null
          unread?: number
          wa_id?: string
        }
        Relationships: []
      }
      wa_messages: {
        Row: {
          body: string | null
          contact_name: string | null
          created_at: string
          direction: string
          error: string | null
          id: string
          msg_type: string
          referral: Json | null
          sent_at: string
          status: string | null
          wa_id: string
          wamid: string | null
        }
        Insert: {
          body?: string | null
          contact_name?: string | null
          created_at?: string
          direction: string
          error?: string | null
          id?: string
          msg_type?: string
          referral?: Json | null
          sent_at?: string
          status?: string | null
          wa_id: string
          wamid?: string | null
        }
        Update: {
          body?: string | null
          contact_name?: string | null
          created_at?: string
          direction?: string
          error?: string | null
          id?: string
          msg_type?: string
          referral?: Json | null
          sent_at?: string
          status?: string | null
          wa_id?: string
          wamid?: string | null
        }
        Relationships: []
      }
      webhook_events: {
        Row: {
          accepted: boolean
          id: string
          payload: Json | null
          reason: string | null
          received_at: string
        }
        Insert: {
          accepted: boolean
          id?: string
          payload?: Json | null
          reason?: string | null
          received_at?: string
        }
        Update: {
          accepted?: boolean
          id?: string
          payload?: Json | null
          reason?: string | null
          received_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_owner: { Args: never; Returns: boolean }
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
