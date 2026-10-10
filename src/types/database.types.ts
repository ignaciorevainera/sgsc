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
      audit_logs: {
        Row: {
          action: string
          changed_fields: string[] | null
          created_at: string
          id: string
          new_data: Json | null
          old_data: Json | null
          parent_entity_id: string | null
          parent_entity_type: string | null
          record_id: string
          table_name: string
          user_email: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changed_fields?: string[] | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          parent_entity_id?: string | null
          parent_entity_type?: string | null
          record_id: string
          table_name: string
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changed_fields?: string[] | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          parent_entity_id?: string | null
          parent_entity_type?: string | null
          record_id?: string
          table_name?: string
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      fields: {
        Row: {
          address: string | null
          city: string
          created_at: string | null
          google_maps_url: string | null
          id: string
          name: string
          phone: string | null
          surface: string | null
        }
        Insert: {
          address?: string | null
          city: string
          created_at?: string | null
          google_maps_url?: string | null
          id?: string
          name: string
          phone?: string | null
          surface?: string | null
        }
        Update: {
          address?: string | null
          city?: string
          created_at?: string | null
          google_maps_url?: string | null
          id?: string
          name?: string
          phone?: string | null
          surface?: string | null
        }
        Relationships: []
      }
      match_players: {
        Row: {
          id: string
          match_id: string
          player_id: string
          team: string
        }
        Insert: {
          id?: string
          match_id: string
          player_id: string
          team: string
        }
        Update: {
          id?: string
          match_id?: string
          player_id?: string
          team?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_players_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_players_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "view_match_outcomes"
            referencedColumns: ["match_id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "view_player_streaks"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "view_player_team_loyalty"
            referencedColumns: ["player_id"]
          },
        ]
      }
      matches: {
        Row: {
          created_at: string | null
          date: string
          field_id: string | null
          id: string
          notes: string | null
          result: string
          video_url: string | null
        }
        Insert: {
          created_at?: string | null
          date: string
          field_id?: string | null
          id?: string
          notes?: string | null
          result: string
          video_url?: string | null
        }
        Update: {
          created_at?: string | null
          date?: string
          field_id?: string | null
          id?: string
          notes?: string | null
          result?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "fields"
            referencedColumns: ["id"]
          },
        ]
      }
      players: {
        Row: {
          birth_date: string | null
          created_at: string | null
          first_name: string | null
          height: number | null
          id: string
          is_active: boolean | null
          is_guest: boolean | null
          last_name: string | null
          nickname: string | null
          preferred_foot: string | null
          username: string | null
        }
        Insert: {
          birth_date?: string | null
          created_at?: string | null
          first_name?: string | null
          height?: number | null
          id?: string
          is_active?: boolean | null
          is_guest?: boolean | null
          last_name?: string | null
          nickname?: string | null
          preferred_foot?: string | null
          username?: string | null
        }
        Update: {
          birth_date?: string | null
          created_at?: string | null
          first_name?: string | null
          height?: number | null
          id?: string
          is_active?: boolean | null
          is_guest?: boolean | null
          last_name?: string | null
          nickname?: string | null
          preferred_foot?: string | null
          username?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      view_field_dominance: {
        Row: {
          field_id: string | null
          home_field: boolean | null
          matches_at_field: number | null
          player_id: string | null
          win_rate: number | null
          wins: number | null
        }
        Relationships: [
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "view_player_streaks"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "view_player_team_loyalty"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "matches_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "fields"
            referencedColumns: ["id"]
          },
        ]
      }
      view_head_to_head: {
        Row: {
          a_win_rate: number | null
          a_wins: number | null
          b_wins: number | null
          draws: number | null
          last_5_outcomes: string[] | null
          matches_against: number | null
          matches_together: number | null
          player_a_id: string | null
          player_b_id: string | null
          shared_teams: number | null
        }
        Relationships: [
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_a_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_b_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_a_id"]
            isOneToOne: false
            referencedRelation: "view_player_streaks"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_b_id"]
            isOneToOne: false
            referencedRelation: "view_player_streaks"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_a_id"]
            isOneToOne: false
            referencedRelation: "view_player_team_loyalty"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_b_id"]
            isOneToOne: false
            referencedRelation: "view_player_team_loyalty"
            referencedColumns: ["player_id"]
          },
        ]
      }
      view_match_outcomes: {
        Row: {
          date: string | null
          match_id: string | null
          outcome: string | null
          player_id: string | null
          result: string | null
          team: string | null
        }
        Relationships: [
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "view_player_streaks"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "view_player_team_loyalty"
            referencedColumns: ["player_id"]
          },
        ]
      }
      view_player_stats_all_time: {
        Row: {
          attendance_pct: number | null
          draw_rate: number | null
          draws: number | null
          form_array: string[] | null
          is_guest: boolean | null
          loss_rate: number | null
          losses: number | null
          matches_played: number | null
          nickname: string | null
          player_id: string | null
          points: number | null
          win_pct: number | null
          win_rate: number | null
          wins: number | null
        }
        Relationships: [
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "view_player_streaks"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "view_player_team_loyalty"
            referencedColumns: ["player_id"]
          },
        ]
      }
      view_player_stats_yearly: {
        Row: {
          attendance_pct: number | null
          draw_rate: number | null
          draws: number | null
          effectiveness: number | null
          form_array: string[] | null
          is_guest: boolean | null
          loss_rate: number | null
          losses: number | null
          matches_played: number | null
          nickname: string | null
          player_id: string | null
          points: number | null
          win_pct: number | null
          win_rate: number | null
          wins: number | null
          year: number | null
        }
        Relationships: [
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "view_player_streaks"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "view_player_team_loyalty"
            referencedColumns: ["player_id"]
          },
        ]
      }
      view_player_streaks: {
        Row: {
          current_streak_length: number | null
          current_streak_type: string | null
          longest_loss_streak: number | null
          longest_win_streak: number | null
          player_id: string | null
        }
        Relationships: []
      }
      view_player_team_loyalty: {
        Row: {
          count: number | null
          nickname: string | null
          player_id: string | null
          team: string | null
        }
        Relationships: []
      }
      view_top_duos: {
        Row: {
          duo_nickname: string | null
          matches_played: number | null
          player1_id: string | null
          player1_nickname: string | null
          player2_id: string | null
          player2_nickname: string | null
          win_rate: number | null
          wins: number | null
        }
        Relationships: [
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player1_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player2_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player1_id"]
            isOneToOne: false
            referencedRelation: "view_player_streaks"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player2_id"]
            isOneToOne: false
            referencedRelation: "view_player_streaks"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player1_id"]
            isOneToOne: false
            referencedRelation: "view_player_team_loyalty"
            referencedColumns: ["player_id"]
          },
          {
            foreignKeyName: "match_players_player_id_fkey"
            columns: ["player2_id"]
            isOneToOne: false
            referencedRelation: "view_player_team_loyalty"
            referencedColumns: ["player_id"]
          },
        ]
      }
      view_totals_global: {
        Row: {
          total_matches: number | null
        }
        Relationships: []
      }
      view_totals_yearly: {
        Row: {
          total_matches: number | null
          year: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      create_complete_match: {
        Args: {
          p_dark_players: string[]
          p_date: string
          p_field_id: string
          p_light_players: string[]
          p_result: string
        }
        Returns: string
      }
      update_complete_match: {
        Args: {
          p_dark_players: string[]
          p_date: string
          p_field_id: string
          p_light_players: string[]
          p_match_id: string
          p_result: string
          p_video_url?: string
        }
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
