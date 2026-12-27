import type {
  AdminRole,
  DietaryTag,
  GenerationSource,
  MenuThemePreset,
  QrEventType,
  QrFlowMode,
  QrPlacementSource,
  RestaurantThemeConfig,
  ReviewLanguage,
  ReviewStyle,
  SelectedMenuItemSnapshot,
} from "./domain";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      restaurants: {
        Row: {
          id: string;
          name: string;
          slug: string;
          logo_url: string | null;
          description: string | null;
          google_review_url: string;
          default_language: ReviewLanguage;
          public_enabled?: boolean;
          paused_at?: string | null;
          paused_by?: string | null;
          theme_preset?: MenuThemePreset;
          theme_config?: RestaurantThemeConfig | null;
          phone?: string | null;
          address?: string | null;
          timings?: string | null;
          highlights_badges?: string[] | null;
          footer_notes?: string[] | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          logo_url?: string | null;
          description?: string | null;
          google_review_url: string;
          default_language?: ReviewLanguage;
          public_enabled?: boolean;
          paused_at?: string | null;
          paused_by?: string | null;
          theme_preset?: MenuThemePreset;
          theme_config?: RestaurantThemeConfig | null;
          phone?: string | null;
          address?: string | null;
          timings?: string | null;
          highlights_badges?: string[] | null;
          footer_notes?: string[] | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          logo_url?: string | null;
          description?: string | null;
          google_review_url?: string;
          default_language?: ReviewLanguage;
          public_enabled?: boolean;
          paused_at?: string | null;
          paused_by?: string | null;
          theme_preset?: MenuThemePreset;
          theme_config?: RestaurantThemeConfig | null;
          phone?: string | null;
          address?: string | null;
          timings?: string | null;
          highlights_badges?: string[] | null;
          footer_notes?: string[] | null;
          created_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          user_id: string;
          restaurant_id: string;
          role: AdminRole;
          is_active?: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          restaurant_id: string;
          role?: AdminRole;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          restaurant_id?: string;
          role?: AdminRole;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      menu_categories: {
        Row: {
          id: string;
          restaurant_id: string;
          name: string;
          display_order: number;
        };
        Insert: {
          id?: string;
          restaurant_id: string;
          name: string;
          display_order?: number;
        };
        Update: {
          id?: string;
          restaurant_id?: string;
          name?: string;
          display_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "menu_categories_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      menu_items: {
        Row: {
          id: string;
          restaurant_id: string;
          category_id: string | null;
          name: string;
          description: string | null;
          price_label?: string | null;
          dietary_tag?: DietaryTag | null;
          is_popular?: boolean;
          image_url: string | null;
          is_active: boolean;
          display_order: number;
        };
        Insert: {
          id?: string;
          restaurant_id: string;
          category_id?: string | null;
          name: string;
          description?: string | null;
          price_label?: string | null;
          dietary_tag?: DietaryTag | null;
          is_popular?: boolean;
          image_url?: string | null;
          is_active?: boolean;
          display_order?: number;
        };
        Update: {
          id?: string;
          restaurant_id?: string;
          category_id?: string | null;
          name?: string;
          description?: string | null;
          price_label?: string | null;
          dietary_tag?: DietaryTag | null;
          is_popular?: boolean;
          image_url?: string | null;
          is_active?: boolean;
          display_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "menu_items_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "menu_items_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "menu_categories";
            referencedColumns: ["id"];
          },
        ];
      };
      review_sessions: {
        Row: {
          id: string;
          restaurant_id: string;
          selected_items: SelectedMenuItemSnapshot[];
          language: ReviewLanguage;
          created_at: string;
        };
        Insert: {
          id?: string;
          restaurant_id: string;
          selected_items?: SelectedMenuItemSnapshot[];
          language: ReviewLanguage;
          created_at?: string;
        };
        Update: {
          id?: string;
          restaurant_id?: string;
          selected_items?: SelectedMenuItemSnapshot[];
          language?: ReviewLanguage;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "review_sessions_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      review_drafts: {
        Row: {
          id: string;
          restaurant_id: string;
          session_id: string;
          draft_text: string;
          style: ReviewStyle;
          generation_source: GenerationSource;
          created_at: string;
        };
        Insert: {
          id?: string;
          restaurant_id: string;
          session_id: string;
          draft_text: string;
          style?: ReviewStyle;
          generation_source?: GenerationSource;
          created_at?: string;
        };
        Update: {
          id?: string;
          restaurant_id?: string;
          session_id?: string;
          draft_text?: string;
          style?: ReviewStyle;
          generation_source?: GenerationSource;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "review_drafts_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_drafts_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "review_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      qr_events: {
        Row: {
          id: string;
          restaurant_id: string;
          event_type: QrEventType;
          source?: QrPlacementSource;
          flow_mode?: QrFlowMode | null;
          client_event_id?: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          restaurant_id: string;
          event_type: QrEventType;
          source?: QrPlacementSource;
          flow_mode?: QrFlowMode | null;
          client_event_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          restaurant_id?: string;
          event_type?: QrEventType;
          source?: QrPlacementSource;
          flow_mode?: QrFlowMode | null;
          client_event_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "qr_events_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_user_restaurant_id: {
        Args: Record<string, never>;
        Returns: string | null;
      };
      current_user_role: {
        Args: Record<string, never>;
        Returns: string | null;
      };
      consume_rate_limit: {
        Args: {
          p_bucket_key: string;
          p_window_seconds: number;
          p_max_hits: number;
        };
        Returns: Array<{ allowed: boolean; current_count: number }>;
      };
      get_restaurant_analytics_summary: {
        Args: {
          p_start?: string | null;
          p_end?: string | null;
        };
        Returns: Json;
      };
      create_restaurant_for_current_user: {
        Args: {
          p_name: string;
          p_slug: string;
          p_google_review_url: string;
          p_default_language?: ReviewLanguage;
          p_description?: string | null;
        };
        Returns: Database["public"]["Tables"]["restaurants"]["Row"];
      };
    };
  };
};
