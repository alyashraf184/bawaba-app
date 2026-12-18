export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      access_events: {
        Row: {
          compound_id: string;
          deny_reason: Database["public"]["Enums"]["deny_reason"] | null;
          gate_id: string;
          guard_id: string | null;
          id: string;
          method: Database["public"]["Enums"]["access_method"];
          pass_id: string | null;
          result: Database["public"]["Enums"]["access_result"];
          scanned_at: string;
          unit_id: string | null;
          vehicle_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          compound_id: string;
          deny_reason?: Database["public"]["Enums"]["deny_reason"] | null;
          gate_id: string;
          guard_id?: string | null;
          id?: string;
          method: Database["public"]["Enums"]["access_method"];
          pass_id?: string | null;
          result: Database["public"]["Enums"]["access_result"];
          scanned_at?: string;
          unit_id?: string | null;
          vehicle_id?: string | null;
        };
        Update: {
          compound_id?: string;
          deny_reason?: Database["public"]["Enums"]["deny_reason"] | null;
          gate_id?: string;
          guard_id?: string | null;
          id?: string;
          method?: Database["public"]["Enums"]["access_method"];
          pass_id?: string | null;
          result?: Database["public"]["Enums"]["access_result"];
          scanned_at?: string;
          unit_id?: string | null;
          vehicle_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "access_events_compound_id_fkey";
            columns: ["compound_id"];
            isOneToOne: false;
            referencedRelation: "compounds";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "access_events_gate_id_compound_id_fkey";
            columns: ["gate_id", "compound_id"];
            isOneToOne: false;
            referencedRelation: "gates";
            referencedColumns: ["id", "compound_id"];
          },
          {
            foreignKeyName: "access_events_guard_id_fkey";
            columns: ["guard_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "access_events_pass_id_compound_id_fkey";
            columns: ["pass_id", "compound_id"];
            isOneToOne: false;
            referencedRelation: "visitor_passes";
            referencedColumns: ["id", "compound_id"];
          },
          {
            foreignKeyName: "access_events_unit_id_compound_id_fkey";
            columns: ["unit_id", "compound_id"];
            isOneToOne: false;
            referencedRelation: "units";
            referencedColumns: ["id", "compound_id"];
          },
          {
            foreignKeyName: "access_events_vehicle_id_compound_id_fkey";
            columns: ["vehicle_id", "compound_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id", "compound_id"];
          },
        ];
      };
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          compound_id: string;
          created_at: string;
          id: number;
          metadata: NonNullable<Json>;
          target_id: string | null;
          target_type: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          compound_id: string;
          created_at?: string;
          id?: never;
          metadata?: NonNullable<Json>;
          target_id?: string | null;
          target_type: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          compound_id?: string;
          created_at?: string;
          id?: never;
          metadata?: NonNullable<Json>;
          target_id?: string | null;
          target_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "audit_log_compound_id_fkey";
            columns: ["compound_id"];
            isOneToOne: false;
            referencedRelation: "compounds";
            referencedColumns: ["id"];
          },
        ];
      };
      compounds: {
        Row: {
          created_at: string;
          id: string;
          max_pass_duration_days: number;
          name: string;
          retention_days: number;
          time_zone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          max_pass_duration_days?: number;
          name: string;
          retention_days?: number;
          time_zone?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          max_pass_duration_days?: number;
          name?: string;
          retention_days?: number;
          time_zone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      gate_devices: {
        Row: {
          api_key_hash: string;
          compound_id: string;
          created_at: string;
          gate_id: string;
          id: string;
          is_active: boolean;
          last_seen_at: string | null;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          api_key_hash: string;
          compound_id: string;
          created_at?: string;
          gate_id: string;
          id?: string;
          is_active?: boolean;
          last_seen_at?: string | null;
          name: string;
        };
        Update: {
          api_key_hash?: string;
          compound_id?: string;
          created_at?: string;
          gate_id?: string;
          id?: string;
          is_active?: boolean;
          last_seen_at?: string | null;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gate_devices_compound_id_fkey";
            columns: ["compound_id"];
            isOneToOne: false;
            referencedRelation: "compounds";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gate_devices_gate_id_compound_id_fkey";
            columns: ["gate_id", "compound_id"];
            isOneToOne: false;
            referencedRelation: "gates";
            referencedColumns: ["id", "compound_id"];
          },
        ];
      };
      gates: {
        Row: {
          compound_id: string;
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          compound_id: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          updated_at?: string;
        };
        Update: {
          compound_id?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gates_compound_id_fkey";
            columns: ["compound_id"];
            isOneToOne: false;
            referencedRelation: "compounds";
            referencedColumns: ["id"];
          },
        ];
      };
      guard_shifts: {
        Row: {
          compound_id: string;
          ended_at: string | null;
          gate_id: string;
          guard_id: string;
          id: string;
          started_at: string;
        };
        ComputedFields: never;
        Insert: {
          compound_id: string;
          ended_at?: string | null;
          gate_id: string;
          guard_id: string;
          id?: string;
          started_at?: string;
        };
        Update: {
          compound_id?: string;
          ended_at?: string | null;
          gate_id?: string;
          guard_id?: string;
          id?: string;
          started_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "guard_shifts_compound_id_fkey";
            columns: ["compound_id"];
            isOneToOne: false;
            referencedRelation: "compounds";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "guard_shifts_gate_id_compound_id_fkey";
            columns: ["gate_id", "compound_id"];
            isOneToOne: false;
            referencedRelation: "gates";
            referencedColumns: ["id", "compound_id"];
          },
          {
            foreignKeyName: "guard_shifts_guard_id_fkey";
            columns: ["guard_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          compound_id: string;
          created_at: string;
          full_name: string;
          id: string;
          phone: string | null;
          role: Database["public"]["Enums"]["user_role"];
          status: Database["public"]["Enums"]["profile_status"];
          unit_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          compound_id: string;
          created_at?: string;
          full_name: string;
          id: string;
          phone?: string | null;
          role: Database["public"]["Enums"]["user_role"];
          status?: Database["public"]["Enums"]["profile_status"];
          unit_id?: string | null;
          updated_at?: string;
        };
        Update: {
          compound_id?: string;
          created_at?: string;
          full_name?: string;
          id?: string;
          phone?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          status?: Database["public"]["Enums"]["profile_status"];
          unit_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_compound_id_fkey";
            columns: ["compound_id"];
            isOneToOne: false;
            referencedRelation: "compounds";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profiles_unit_id_compound_id_fkey";
            columns: ["unit_id", "compound_id"];
            isOneToOne: false;
            referencedRelation: "units";
            referencedColumns: ["id", "compound_id"];
          },
        ];
      };
      units: {
        Row: {
          compound_id: string;
          created_at: string;
          id: string;
          is_active: boolean;
          label: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          compound_id: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          label: string;
          updated_at?: string;
        };
        Update: {
          compound_id?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          label?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "units_compound_id_fkey";
            columns: ["compound_id"];
            isOneToOne: false;
            referencedRelation: "compounds";
            referencedColumns: ["id"];
          },
        ];
      };
      vehicles: {
        Row: {
          compound_id: string;
          created_at: string;
          id: string;
          is_active: boolean;
          plate_number: string;
          rfid_tag_id: string | null;
          unit_id: string;
        };
        ComputedFields: never;
        Insert: {
          compound_id: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          plate_number: string;
          rfid_tag_id?: string | null;
          unit_id: string;
        };
        Update: {
          compound_id?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          plate_number?: string;
          rfid_tag_id?: string | null;
          unit_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vehicles_compound_id_fkey";
            columns: ["compound_id"];
            isOneToOne: false;
            referencedRelation: "compounds";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vehicles_unit_id_compound_id_fkey";
            columns: ["unit_id", "compound_id"];
            isOneToOne: false;
            referencedRelation: "units";
            referencedColumns: ["id", "compound_id"];
          },
        ];
      };
      visitor_passes: {
        Row: {
          anonymized_at: string | null;
          compound_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          max_uses: number | null;
          note: string | null;
          pass_type: Database["public"]["Enums"]["pass_type"];
          revoked_at: string | null;
          revoked_by: string | null;
          short_code: string;
          status: Database["public"]["Enums"]["pass_status"];
          token_hash: string;
          unit_id: string;
          uses_count: number;
          valid_from: string;
          valid_until: string;
          visitor_name: string | null;
          visitor_phone: string | null;
        };
        ComputedFields: never;
        Insert: {
          anonymized_at?: string | null;
          compound_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          max_uses?: number | null;
          note?: string | null;
          pass_type: Database["public"]["Enums"]["pass_type"];
          revoked_at?: string | null;
          revoked_by?: string | null;
          short_code: string;
          status?: Database["public"]["Enums"]["pass_status"];
          token_hash: string;
          unit_id: string;
          uses_count?: number;
          valid_from: string;
          valid_until: string;
          visitor_name?: string | null;
          visitor_phone?: string | null;
        };
        Update: {
          anonymized_at?: string | null;
          compound_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          max_uses?: number | null;
          note?: string | null;
          pass_type?: Database["public"]["Enums"]["pass_type"];
          revoked_at?: string | null;
          revoked_by?: string | null;
          short_code?: string;
          status?: Database["public"]["Enums"]["pass_status"];
          token_hash?: string;
          unit_id?: string;
          uses_count?: number;
          valid_from?: string;
          valid_until?: string;
          visitor_name?: string | null;
          visitor_phone?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "visitor_passes_compound_id_fkey";
            columns: ["compound_id"];
            isOneToOne: false;
            referencedRelation: "compounds";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "visitor_passes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "visitor_passes_revoked_by_fkey";
            columns: ["revoked_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "visitor_passes_unit_id_compound_id_fkey";
            columns: ["unit_id", "compound_id"];
            isOneToOne: false;
            referencedRelation: "units";
            referencedColumns: ["id", "compound_id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_email_has_login: { Args: { p_email: string }; Returns: boolean };
      admin_invite_discardable: { Args: { p_user_id: string }; Returns: boolean };
      admin_list_people: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          invite_pending: boolean;
          last_sign_in_at: string;
          phone: string;
          role: Database["public"]["Enums"]["user_role"];
          status: Database["public"]["Enums"]["profile_status"];
          unit_id: string;
          unit_label: string;
        }[];
      };
      admin_prepare_invite_resend: { Args: { p_person_id: string }; Returns: string };
      create_pass: {
        Args: {
          p_max_uses?: number;
          p_note?: string;
          p_pass_type: Database["public"]["Enums"]["pass_type"];
          p_valid_from?: string;
          p_valid_until: string;
          p_visitor_name: string;
          p_visitor_phone?: string;
        };
        Returns: {
          pass_id: string;
          short_code: string;
          token: string;
        }[];
      };
      end_shift: { Args: Record<PropertyKey, never>; Returns: undefined };
      get_public_pass: {
        Args: { p_token: string };
        Returns: {
          compound_name: string;
          pass_type: Database["public"]["Enums"]["pass_type"];
          short_code: string;
          status: Database["public"]["Enums"]["pass_status"];
          valid_from: string;
          valid_until: string;
          visitor_name: string;
        }[];
      };
      reshare_pass: {
        Args: { p_pass_id: string };
        Returns: {
          short_code: string;
          token: string;
        }[];
      };
      revoke_pass: { Args: { p_pass_id: string }; Returns: undefined };
      sign_in_begin: { Args: { p_email: string; p_ip: string }; Returns: number };
      sign_in_succeeded: { Args: { p_email: string }; Returns: undefined };
      start_shift: { Args: { p_gate_id: string }; Returns: string };
      validate_pass: {
        Args: { p_code?: string; p_token?: string };
        Returns: {
          deny_reason: Database["public"]["Enums"]["deny_reason"];
          max_uses: number;
          pass_type: Database["public"]["Enums"]["pass_type"];
          result: Database["public"]["Enums"]["access_result"];
          unit_label: string;
          uses_count: number;
          valid_until: string;
          visitor_name: string;
        }[];
      };
    };
    Enums: {
      access_method: "qr" | "code" | "manual" | "rfid";
      access_result: "granted" | "denied";
      deny_reason:
        | "expired"
        | "revoked"
        | "used"
        | "not_yet_valid"
        | "unknown"
        | "rate_limited"
        | "host_inactive";
      pass_status: "active" | "revoked" | "used" | "expired";
      pass_type: "single" | "multi";
      profile_status: "active" | "disabled";
      user_role: "admin" | "resident" | "guard";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      access_method: ["qr", "code", "manual", "rfid"],
      access_result: ["granted", "denied"],
      deny_reason: [
        "expired",
        "revoked",
        "used",
        "not_yet_valid",
        "unknown",
        "rate_limited",
        "host_inactive",
      ],
      pass_status: ["active", "revoked", "used", "expired"],
      pass_type: ["single", "multi"],
      profile_status: ["active", "disabled"],
      user_role: ["admin", "resident", "guard"],
    },
  },
} as const;
