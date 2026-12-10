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
      import_receipts: {
        Row: {
          actor_id: string
          created_at: string
          excluded: number
          filename: string
          id: string
          imported: number
          source_rows: NonNullable<Json>
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          excluded: number
          filename: string
          id?: string
          imported: number
          source_rows: NonNullable<Json>
          workspace_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          excluded?: number
          filename?: string
          id?: string
          imported?: number
          source_rows?: NonNullable<Json>
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_receipts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      obligation_changes: {
        Row: {
          after_record: NonNullable<Json>
          author_id: string | null
          before_record: NonNullable<Json>
          created_at: string
          id: string
          obligation_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          after_record: NonNullable<Json>
          author_id?: string | null
          before_record: NonNullable<Json>
          created_at?: string
          id?: string
          obligation_id: string
          workspace_id: string
        }
        Update: {
          after_record?: NonNullable<Json>
          author_id?: string | null
          before_record?: NonNullable<Json>
          created_at?: string
          id?: string
          obligation_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "obligation_changes_workspace_id_obligation_id_fkey"
            columns: ["workspace_id", "obligation_id"]
            isOneToOne: false
            referencedRelation: "obligation_register"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "obligation_changes_workspace_id_obligation_id_fkey"
            columns: ["workspace_id", "obligation_id"]
            isOneToOne: false
            referencedRelation: "obligations"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      obligation_evidence: {
        Row: {
          created_at: string
          created_by: string
          filename: string | null
          id: string
          label: string
          locator: string
          object_path: string | null
          obligation_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          filename?: string | null
          id?: string
          label: string
          locator: string
          object_path?: string | null
          obligation_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          filename?: string | null
          id?: string
          label?: string
          locator?: string
          object_path?: string | null
          obligation_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "obligation_evidence_workspace_id_obligation_id_fkey"
            columns: ["workspace_id", "obligation_id"]
            isOneToOne: false
            referencedRelation: "obligation_register"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "obligation_evidence_workspace_id_obligation_id_fkey"
            columns: ["workspace_id", "obligation_id"]
            isOneToOne: false
            referencedRelation: "obligations"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      obligation_reviews: {
        Row: {
          author_id: string
          created_at: string
          id: string
          note: string
          obligation_id: string
          status: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          created_at?: string
          id?: string
          note: string
          obligation_id: string
          status: string
          workspace_id: string
        }
        Update: {
          author_id?: string
          created_at?: string
          id?: string
          note?: string
          obligation_id?: string
          status?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "obligation_reviews_workspace_id_obligation_id_fkey"
            columns: ["workspace_id", "obligation_id"]
            isOneToOne: false
            referencedRelation: "obligation_register"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "obligation_reviews_workspace_id_obligation_id_fkey"
            columns: ["workspace_id", "obligation_id"]
            isOneToOne: false
            referencedRelation: "obligations"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      obligations: {
        Row: {
          approved_amount: number
          asset: string
          created_at: string
          currency: string
          fiscal_year: number
          id: string
          offset_amount: number | null
          outstanding: number | null
          paid_amount: number | null
          partner: string
          reference: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          approved_amount: number
          asset: string
          created_at?: string
          currency: string
          fiscal_year: number
          id?: string
          offset_amount?: number | null
          outstanding?: never
          paid_amount?: number | null
          partner: string
          reference: string
          workspace_id: string
        }
        Update: {
          approved_amount?: number
          asset?: string
          created_at?: string
          currency?: string
          fiscal_year?: number
          id?: string
          offset_amount?: number | null
          outstanding?: never
          paid_amount?: number | null
          partner?: string
          reference?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "obligations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      recovery_items: {
        Row: {
          asset: string
          created_at: string
          currency: string
          description: string
          estimated_amount: number | null
          id: string
          reference: string
          stage: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          asset: string
          created_at?: string
          currency: string
          description: string
          estimated_amount?: number | null
          id?: string
          reference: string
          stage: string
          workspace_id: string
        }
        Update: {
          asset?: string
          created_at?: string
          currency?: string
          description?: string
          estimated_amount?: number | null
          id?: string
          reference?: string
          stage?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recovery_items_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      well_events: {
        Row: {
          author_id: string
          correction_of: string | null
          created_at: string
          description: string
          event_date: string
          id: string
          source_locator: string
          well_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          correction_of?: string | null
          created_at?: string
          description: string
          event_date: string
          id?: string
          source_locator: string
          well_id: string
          workspace_id: string
        }
        Update: {
          author_id?: string
          correction_of?: string | null
          created_at?: string
          description?: string
          event_date?: string
          id?: string
          source_locator?: string
          well_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "well_events_workspace_id_well_id_correction_of_fkey"
            columns: ["workspace_id", "well_id", "correction_of"]
            isOneToOne: false
            referencedRelation: "well_events"
            referencedColumns: ["workspace_id", "well_id", "id"]
          },
          {
            foreignKeyName: "well_events_workspace_id_well_id_fkey"
            columns: ["workspace_id", "well_id"]
            isOneToOne: false
            referencedRelation: "wells"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      wells: {
        Row: {
          created_at: string
          field: string
          id: string
          lifecycle: string
          reference: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field: string
          id?: string
          lifecycle: string
          reference: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          field?: string
          id?: string
          lifecycle?: string
          reference?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wells_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          role: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          role?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      funding_totals: {
        Row: {
          approved_total: number | null
          complete_count: number | null
          currency: string | null
          fiscal_year: number | null
          known_outstanding: number | null
          obligation_count: number | null
          pending_review: number | null
          recorded_paid: number | null
          workspace_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "obligations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      obligation_register: {
        Row: {
          approved_amount: number | null
          asset: string | null
          created_at: string | null
          currency: string | null
          fiscal_year: number | null
          id: string | null
          offset_amount: number | null
          outstanding: number | null
          paid_amount: number | null
          partner: string | null
          reference: string | null
          review_state: string | null
          workspace_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "obligations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      commit_obligation_import: {
        Args: { p_filename: string; p_rows: Json; p_workspace: string }
        Returns: string
      }
      create_decomledger_workspace: {
        Args: { p_name: string }
        Returns: string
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
