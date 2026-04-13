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
      lookup_values: {
        Row: {
          category: string
          created_at: string
          id: string
          is_active: boolean
          label: string
          metadata: Json | null
          sort_order: number
          value: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          is_active?: boolean
          label: string
          metadata?: Json | null
          sort_order?: number
          value: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          metadata?: Json | null
          sort_order?: number
          value?: string
        }
        Relationships: []
      }
      org_structure: {
        Row: {
          created_at: string
          cto: string | null
          deputy_ceo: string | null
          finance_manager: string | null
          id: string
          is_active: boolean
          legal_advisor: string | null
          manager: string | null
          name: string
          parent_id: string | null
        }
        Insert: {
          created_at?: string
          cto?: string | null
          deputy_ceo?: string | null
          finance_manager?: string | null
          id?: string
          is_active?: boolean
          legal_advisor?: string | null
          manager?: string | null
          name: string
          parent_id?: string | null
        }
        Update: {
          created_at?: string
          cto?: string | null
          deputy_ceo?: string | null
          finance_manager?: string | null
          id?: string
          is_active?: boolean
          legal_advisor?: string | null
          manager?: string | null
          name?: string
          parent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "org_structure_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "org_structure"
            referencedColumns: ["id"]
          },
        ]
      }
      system_users: {
        Row: {
          created_at: string
          email: string
          id: string
          is_active: boolean
          last_login: string | null
          org_unit_id: string | null
          password: string
          permission_users: string
          permission_values: string
          permission_workplan: string
          user_code: string
          username: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_active?: boolean
          last_login?: string | null
          org_unit_id?: string | null
          password: string
          permission_users?: string
          permission_values?: string
          permission_workplan?: string
          user_code: string
          username: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_active?: boolean
          last_login?: string | null
          org_unit_id?: string | null
          password?: string
          permission_users?: string
          permission_values?: string
          permission_workplan?: string
          user_code?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_users_org_unit_id_fkey"
            columns: ["org_unit_id"]
            isOneToOne: false
            referencedRelation: "org_structure"
            referencedColumns: ["id"]
          },
        ]
      }
      tender_attachments: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          file_size: number | null
          file_type: string | null
          id: string
          tender_id: string
        }
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          file_size?: number | null
          file_type?: string | null
          id?: string
          tender_id: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          file_size?: number | null
          file_type?: string | null
          id?: string
          tender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tender_attachments_tender_id_fkey"
            columns: ["tender_id"]
            isOneToOne: false
            referencedRelation: "tenders"
            referencedColumns: ["id"]
          },
        ]
      }
      tender_prerequisites: {
        Row: {
          clause_reference: string | null
          created_at: string
          description: string
          id: string
          prerequisite_type: string
          sort_order: number
          tender_id: string
        }
        Insert: {
          clause_reference?: string | null
          created_at?: string
          description: string
          id?: string
          prerequisite_type?: string
          sort_order?: number
          tender_id: string
        }
        Update: {
          clause_reference?: string | null
          created_at?: string
          description?: string
          id?: string
          prerequisite_type?: string
          sort_order?: number
          tender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tender_prerequisites_tender_id_fkey"
            columns: ["tender_id"]
            isOneToOne: false
            referencedRelation: "tenders"
            referencedColumns: ["id"]
          },
        ]
      }
      tenders: {
        Row: {
          additional_team: string | null
          ai_summary: string | null
          business_line: string | null
          cfo: string | null
          clarification_date: string | null
          closing_notes: string | null
          cloud_service_type: string | null
          cloud_services: string | null
          cloud_type: string | null
          cost_score: number | null
          created_at: string
          created_by: string | null
          cto: string | null
          customer_name: string | null
          customer_sector: string | null
          deal_type: string | null
          deputy_ceo: string | null
          division: string | null
          division_manager: string | null
          drb1_summary: string | null
          drb2_summary: string | null
          drb3_summary: string | null
          duration_months: number | null
          economist: string | null
          estimated_scope: number | null
          finance_person: string | null
          gonogo: string | null
          id: string
          legal_advisor: string | null
          level: number | null
          line_manager: string | null
          managed_by_bc: string | null
          opportunity_manager: string | null
          other_units: string | null
          preparation_close_date: string | null
          preparation_cost: number | null
          proposal_manager: string | null
          quality_score: number | null
          received_date: string | null
          solution_architect: string | null
          status: string
          status_done_date: string | null
          status_drb1_date: string | null
          status_drb2_date: string | null
          status_drb3_date: string | null
          status_new_date: string | null
          submission_date: string | null
          tender_coordinator: string | null
          tender_name: string | null
          tender_type: string | null
          updated_at: string
          win_probability: number | null
          win_type: string | null
        }
        Insert: {
          additional_team?: string | null
          ai_summary?: string | null
          business_line?: string | null
          cfo?: string | null
          clarification_date?: string | null
          closing_notes?: string | null
          cloud_service_type?: string | null
          cloud_services?: string | null
          cloud_type?: string | null
          cost_score?: number | null
          created_at?: string
          created_by?: string | null
          cto?: string | null
          customer_name?: string | null
          customer_sector?: string | null
          deal_type?: string | null
          deputy_ceo?: string | null
          division?: string | null
          division_manager?: string | null
          drb1_summary?: string | null
          drb2_summary?: string | null
          drb3_summary?: string | null
          duration_months?: number | null
          economist?: string | null
          estimated_scope?: number | null
          finance_person?: string | null
          gonogo?: string | null
          id?: string
          legal_advisor?: string | null
          level?: number | null
          line_manager?: string | null
          managed_by_bc?: string | null
          opportunity_manager?: string | null
          other_units?: string | null
          preparation_close_date?: string | null
          preparation_cost?: number | null
          proposal_manager?: string | null
          quality_score?: number | null
          received_date?: string | null
          solution_architect?: string | null
          status?: string
          status_done_date?: string | null
          status_drb1_date?: string | null
          status_drb2_date?: string | null
          status_drb3_date?: string | null
          status_new_date?: string | null
          submission_date?: string | null
          tender_coordinator?: string | null
          tender_name?: string | null
          tender_type?: string | null
          updated_at?: string
          win_probability?: number | null
          win_type?: string | null
        }
        Update: {
          additional_team?: string | null
          ai_summary?: string | null
          business_line?: string | null
          cfo?: string | null
          clarification_date?: string | null
          closing_notes?: string | null
          cloud_service_type?: string | null
          cloud_services?: string | null
          cloud_type?: string | null
          cost_score?: number | null
          created_at?: string
          created_by?: string | null
          cto?: string | null
          customer_name?: string | null
          customer_sector?: string | null
          deal_type?: string | null
          deputy_ceo?: string | null
          division?: string | null
          division_manager?: string | null
          drb1_summary?: string | null
          drb2_summary?: string | null
          drb3_summary?: string | null
          duration_months?: number | null
          economist?: string | null
          estimated_scope?: number | null
          finance_person?: string | null
          gonogo?: string | null
          id?: string
          legal_advisor?: string | null
          level?: number | null
          line_manager?: string | null
          managed_by_bc?: string | null
          opportunity_manager?: string | null
          other_units?: string | null
          preparation_close_date?: string | null
          preparation_cost?: number | null
          proposal_manager?: string | null
          quality_score?: number | null
          received_date?: string | null
          solution_architect?: string | null
          status?: string
          status_done_date?: string | null
          status_drb1_date?: string | null
          status_drb2_date?: string | null
          status_drb3_date?: string | null
          status_new_date?: string | null
          submission_date?: string | null
          tender_coordinator?: string | null
          tender_name?: string | null
          tender_type?: string | null
          updated_at?: string
          win_probability?: number | null
          win_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "system_users"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_codes: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          id: string
          used: boolean
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          expires_at: string
          id?: string
          used?: boolean
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          used?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_codes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "system_users"
            referencedColumns: ["id"]
          },
        ]
      }
      work_plan_tasks: {
        Row: {
          assigned_to: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          sort_order: number
          status: string
          tender_id: string
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          sort_order?: number
          status?: string
          tender_id: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          sort_order?: number
          status?: string
          tender_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_plan_tasks_tender_id_fkey"
            columns: ["tender_id"]
            isOneToOne: false
            referencedRelation: "tenders"
            referencedColumns: ["id"]
          },
        ]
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
