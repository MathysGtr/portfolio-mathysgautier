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
      articles: {
        Row: {
          access: string
          coauthor: string | null
          created_at: string
          date: string
          excerpt: string | null
          favorite: boolean
          href: string | null
          id: string
          image_alt: string | null
          image_credit: string | null
          image_height: number | null
          image_url: string | null
          image_width: number | null
          is_published: boolean
          media_type: string
          outlet: string
          section: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access: string
          coauthor?: string | null
          created_at?: string
          date: string
          excerpt?: string | null
          favorite?: boolean
          href?: string | null
          id?: string
          image_alt?: string | null
          image_credit?: string | null
          image_height?: number | null
          image_url?: string | null
          image_width?: number | null
          is_published?: boolean
          media_type?: string
          outlet: string
          section?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          access?: string
          coauthor?: string | null
          created_at?: string
          date?: string
          excerpt?: string | null
          favorite?: boolean
          href?: string | null
          id?: string
          image_alt?: string | null
          image_credit?: string | null
          image_height?: number | null
          image_url?: string | null
          image_width?: number | null
          is_published?: boolean
          media_type?: string
          outlet?: string
          section?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          deadline: string | null
          email: string | null
          id: string
          message: string
          name: string
          outlet: string | null
          phone: string | null
          read_at: string | null
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deadline?: string | null
          email?: string | null
          id?: string
          message: string
          name: string
          outlet?: string | null
          phone?: string | null
          read_at?: string | null
          subject: string
        }
        Update: {
          created_at?: string
          deadline?: string | null
          email?: string | null
          id?: string
          message?: string
          name?: string
          outlet?: string | null
          phone?: string | null
          read_at?: string | null
          subject?: string
        }
        Relationships: []
      }
      content_views: {
        Row: {
          content_id: string
          content_type: string
          id: string
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_type?: string
          id?: string
          viewed_at?: string
        }
        Update: {
          content_id?: string
          content_type?: string
          id?: string
          viewed_at?: string
        }
        Relationships: []
      }
      dataviz_projects: {
        Row: {
          charts: NonNullable<Json>
          created_at: string
          date_label: string | null
          description: string | null
          display_order: number | null
          id: string
          is_published: boolean
          publication_type: string | null
          title: string
          tools: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          charts?: NonNullable<Json>
          created_at?: string
          date_label?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_published?: boolean
          publication_type?: string | null
          title: string
          tools?: string[]
          updated_at?: string
        }
        Update: {
          charts?: NonNullable<Json>
          created_at?: string
          date_label?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_published?: boolean
          publication_type?: string | null
          title?: string
          tools?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      highlights: {
        Row: {
          content_id: string
          content_type: string
          created_at: string
          description: string | null
          display_order: number
          id: string
          image_alt: string | null
          image_credit: string | null
          image_height: number | null
          image_url: string | null
          image_width: number | null
          is_published: boolean
          project_presentation: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_type: string
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_alt?: string | null
          image_credit?: string | null
          image_height?: number | null
          image_url?: string | null
          image_width?: number | null
          is_published?: boolean
          project_presentation?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_alt?: string | null
          image_credit?: string | null
          image_height?: number | null
          image_url?: string | null
          image_width?: number | null
          is_published?: boolean
          project_presentation?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      instagram_posts: {
        Row: {
          created_at: string
          date: string
          display_order: number | null
          excerpt: string | null
          id: string
          is_published: boolean
          outlet: string | null
          reel_url: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          display_order?: number | null
          excerpt?: string | null
          id?: string
          is_published?: boolean
          outlet?: string | null
          reel_url: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          display_order?: number | null
          excerpt?: string | null
          id?: string
          is_published?: boolean
          outlet?: string | null
          reel_url?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      media_outlets: {
        Row: {
          content_type: string[]
          created_at: string
          eyebrow: string
          id: string
          is_published: boolean
          period: string
          place: string | null
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content_type?: string[]
          created_at?: string
          eyebrow: string
          id?: string
          is_published?: boolean
          period: string
          place?: string | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          content_type?: string[]
          created_at?: string
          eyebrow?: string
          id?: string
          is_published?: boolean
          period?: string
          place?: string | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      parcours_categories: {
        Row: {
          created_at: string
          display_order: number
          id: string
          label: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          label: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          label?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      parcours_entries: {
        Row: {
          bullets: NonNullable<Json>
          category: string
          city: string | null
          created_at: string
          display_order: number
          duration: string | null
          href: string | null
          id: string
          is_published: boolean
          logo_alt: string | null
          logo_url: string | null
          period: string
          place: string
          role: string
          type: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bullets?: NonNullable<Json>
          category: string
          city?: string | null
          created_at?: string
          display_order?: number
          duration?: string | null
          href?: string | null
          id?: string
          is_published?: boolean
          logo_alt?: string | null
          logo_url?: string | null
          period: string
          place: string
          role: string
          type?: string | null
          updated_at?: string
        }
        Update: {
          bullets?: NonNullable<Json>
          category?: string
          city?: string | null
          created_at?: string
          display_order?: number
          duration?: string | null
          href?: string | null
          id?: string
          is_published?: boolean
          logo_alt?: string | null
          logo_url?: string | null
          period?: string
          place?: string
          role?: string
          type?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      parcours_facts: {
        Row: {
          category: string
          created_at: string
          display_order: number
          id: string
          is_published: boolean
          label: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          display_order?: number
          id?: string
          is_published?: boolean
          label: string
          updated_at?: string
          value: string
        }
        Update: {
          category?: string
          created_at?: string
          display_order?: number
          id?: string
          is_published?: boolean
          label?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      podcast_episodes: {
        Row: {
          apple_url: string | null
          created_at: string
          date: string
          display_order: number | null
          duration: string | null
          episode_label: string
          excerpt: string | null
          favorite: boolean
          id: string
          is_published: boolean
          outlet: string | null
          spotify_url: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apple_url?: string | null
          created_at?: string
          date: string
          display_order?: number | null
          duration?: string | null
          episode_label: string
          excerpt?: string | null
          favorite?: boolean
          id?: string
          is_published?: boolean
          outlet?: string | null
          spotify_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          apple_url?: string | null
          created_at?: string
          date?: string
          display_order?: number | null
          duration?: string | null
          episode_label?: string
          excerpt?: string | null
          favorite?: boolean
          id?: string
          is_published?: boolean
          outlet?: string | null
          spotify_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      projets: {
        Row: {
          chart: Json | null
          charts: NonNullable<Json>
          created_at: string
          date_label: string | null
          description: string | null
          display_order: number | null
          id: string
          instagram_url: string | null
          is_published: boolean
          publication_type: string | null
          theme: string | null
          title: string
          tools: string[]
          updated_at: string
          visualization_type: string
        }
        ComputedFields: never
        Insert: {
          chart?: Json | null
          charts?: NonNullable<Json>
          created_at?: string
          date_label?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          instagram_url?: string | null
          is_published?: boolean
          publication_type?: string | null
          theme?: string | null
          title: string
          tools?: string[]
          updated_at?: string
          visualization_type?: string
        }
        Update: {
          chart?: Json | null
          charts?: NonNullable<Json>
          created_at?: string
          date_label?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          instagram_url?: string | null
          is_published?: boolean
          publication_type?: string | null
          theme?: string | null
          title?: string
          tools?: string[]
          updated_at?: string
          visualization_type?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          bucket: string
          hits: number
          window_start: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          hits?: number
          window_start: string
        }
        Update: {
          bucket?: string
          hits?: number
          window_start?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      consume_rate_limit: {
        Args: { _bucket: string; _limit: number; _window_seconds: number }
        Returns: boolean
      }
      editorial_session_is_active: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_public_media: { Args: { media_name: string }; Returns: boolean }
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
