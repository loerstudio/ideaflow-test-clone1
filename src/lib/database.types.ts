// AUTO-GENERATED via mcp__supabase__generate_typescript_types
// DO NOT EDIT BY HAND. Rigenera con:
//   - MCP: mcp__supabase__generate_typescript_types
//   - CLI: supabase gen types typescript --project-id omopmpyqgnfhjrggxsgg

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      appointment_slots: {
        Row: {
          created_at: string
          datetime: string
          duration_minutes: number
          id: string
          location: string | null
          notes: string | null
          proposed_by_id: string
          status: Database["public"]["Enums"]["slot_status"]
          workspace_id: string
        }
        Insert: {
          created_at?: string
          datetime: string
          duration_minutes?: number
          id?: string
          location?: string | null
          notes?: string | null
          proposed_by_id: string
          status?: Database["public"]["Enums"]["slot_status"]
          workspace_id: string
        }
        Update: {
          created_at?: string
          datetime?: string
          duration_minutes?: number
          id?: string
          location?: string | null
          notes?: string | null
          proposed_by_id?: string
          status?: Database["public"]["Enums"]["slot_status"]
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_slots_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          created_at: string
          deleted_at: string | null
          duration_seconds: number | null
          exif_stripped: boolean
          file_size_bytes: number
          height: number | null
          id: string
          kind: Database["public"]["Enums"]["media_kind"]
          mime_type: string
          processing_error: string | null
          processing_status: Database["public"]["Enums"]["media_proc_status"]
          retention_until: string | null
          storage_path: string
          thumbnail_path: string | null
          updated_at: string
          uploaded_by_id: string
          width: number | null
          workspace_id: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          duration_seconds?: number | null
          exif_stripped?: boolean
          file_size_bytes: number
          height?: number | null
          id?: string
          kind: Database["public"]["Enums"]["media_kind"]
          mime_type: string
          processing_error?: string | null
          processing_status?: Database["public"]["Enums"]["media_proc_status"]
          retention_until?: string | null
          storage_path: string
          thumbnail_path?: string | null
          updated_at?: string
          uploaded_by_id: string
          width?: number | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          duration_seconds?: number | null
          exif_stripped?: boolean
          file_size_bytes?: number
          height?: number | null
          id?: string
          kind?: Database["public"]["Enums"]["media_kind"]
          mime_type?: string
          processing_error?: string | null
          processing_status?: Database["public"]["Enums"]["media_proc_status"]
          retention_until?: string | null
          storage_path?: string
          thumbnail_path?: string | null
          updated_at?: string
          uploaded_by_id?: string
          width?: number | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      media_processing_jobs: {
        Row: {
          attempts: number
          completed_at: string | null
          created_at: string
          id: string
          job_type: Database["public"]["Enums"]["media_job_type"]
          last_error: string | null
          max_attempts: number
          media_id: string
          payload: Json | null
          result: Json | null
          scheduled_at: string
          started_at: string | null
          status: Database["public"]["Enums"]["media_job_status"]
        }
        Insert: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          job_type: Database["public"]["Enums"]["media_job_type"]
          last_error?: string | null
          max_attempts?: number
          media_id: string
          payload?: Json | null
          result?: Json | null
          scheduled_at?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["media_job_status"]
        }
        Update: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          job_type?: Database["public"]["Enums"]["media_job_type"]
          last_error?: string | null
          max_attempts?: number
          media_id?: string
          payload?: Json | null
          result?: Json | null
          scheduled_at?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["media_job_status"]
        }
        Relationships: [
          {
            foreignKeyName: "media_processing_jobs_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
          workspace_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
          workspace_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          body: string | null
          created_at: string
          id: string
          link: string | null
          metadata: Json | null
          read_at: string | null
          recipient_id: string
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          workspace_id: string | null
        }
        Insert: {
          actor_id?: string | null
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          metadata?: Json | null
          read_at?: string | null
          recipient_id: string
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          workspace_id?: string | null
        }
        Update: {
          actor_id?: string | null
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          metadata?: Json | null
          read_at?: string | null
          recipient_id?: string
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      post_approvals: {
        Row: {
          client_id: string
          comment: string | null
          created_at: string
          id: string
          post_id: string
          status: string
          updated_at: string
        }
        Insert: {
          client_id: string
          comment?: string | null
          created_at?: string
          id?: string
          post_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          post_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_approvals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_approvals_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_version_media: {
        Row: {
          created_at: string
          media_id: string
          post_version_id: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          media_id: string
          post_version_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          media_id?: string
          post_version_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "post_version_media_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_version_media_post_version_id_fkey"
            columns: ["post_version_id"]
            isOneToOne: false
            referencedRelation: "post_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      post_versions: {
        Row: {
          caption: string
          hashtags: string[]
          id: string
          media_urls: string[]
          platform: string
          post_id: string
          updated_at: string
        }
        Insert: {
          caption?: string
          hashtags?: string[]
          id?: string
          media_urls?: string[]
          platform: string
          post_id: string
          updated_at?: string
        }
        Update: {
          caption?: string
          hashtags?: string[]
          id?: string
          media_urls?: string[]
          platform?: string
          post_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_versions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          approved_at: string | null
          created_at: string
          id: string
          publish_error: string | null
          published_at: string | null
          scheduled_at: string | null
          status: string
          submitted_at: string | null
          title: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          approved_at?: string | null
          created_at?: string
          id?: string
          publish_error?: string | null
          published_at?: string | null
          scheduled_at?: string | null
          status?: string
          submitted_at?: string | null
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          id?: string
          publish_error?: string | null
          published_at?: string | null
          scheduled_at?: string | null
          status?: string
          submitted_at?: string | null
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          created_at: string
          email: string
          id: string
          role: string
        }
        Insert: {
          created_at?: string
          email: string
          id: string
          role: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          role?: string
        }
        Relationships: []
      }
      video_ideas: {
        Row: {
          client_id: string
          created_at: string
          deadline: string | null
          description: string
          freelancer_note: string | null
          id: string
          platform: string | null
          status: Database["public"]["Enums"]["idea_status"]
          title: string
          workspace_id: string
        }
        Insert: {
          client_id: string
          created_at?: string
          deadline?: string | null
          description: string
          freelancer_note?: string | null
          id?: string
          platform?: string | null
          status?: Database["public"]["Enums"]["idea_status"]
          title: string
          workspace_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          deadline?: string | null
          description?: string
          freelancer_note?: string | null
          id?: string
          platform?: string | null
          status?: Database["public"]["Enums"]["idea_status"]
          title?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_ideas_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_invitations: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by_id: string
          token: string
          used_at: string | null
          used_by_id: string | null
          workspace_id: string
        }
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by_id: string
          token: string
          used_at?: string | null
          used_by_id?: string | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by_id?: string
          token?: string
          used_at?: string | null
          used_by_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_invitations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          client_id: string
          joined_at: string
          workspace_id: string
        }
        Insert: {
          client_id: string
          joined_at?: string
          workspace_id: string
        }
        Update: {
          client_id?: string
          joined_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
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
          freelancer_id: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          freelancer_id: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          freelancer_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspaces_freelancer_id_fkey"
            columns: ["freelancer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: { Args: { p_token: string }; Returns: string }
      find_user_by_email: {
        Args: { p_email: string }
        Returns: {
          id: string
          role: string
        }[]
      }
      is_workspace_owner: { Args: { workspace_uuid: string }; Returns: boolean }
      list_available_clients: {
        Args: { p_workspace_id: string }
        Returns: {
          created_at: string
          email: string
          id: string
        }[]
      }
      media_workspace_from_path: { Args: { p: string }; Returns: string }
      preview_invitation: {
        Args: { p_token: string }
        Returns: {
          email: string
          expires_at: string
          used: boolean
          workspace_id: string
          workspace_name: string
        }[]
      }
    }
    Enums: {
      idea_status: "pending" | "approved" | "rejected"
      media_job_status: "pending" | "running" | "done" | "failed"
      media_job_type: "compress" | "thumbnail" | "exif_strip" | "probe"
      media_kind: "image" | "video"
      media_proc_status: "pending" | "processing" | "ready" | "failed"
      notification_type:
        | "post_submitted"
        | "post_approved"
        | "post_changes_requested"
        | "post_rejected"
        | "idea_submitted"
        | "idea_approved"
        | "idea_rejected"
      slot_status: "proposed" | "confirmed" | "cancelled"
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
      idea_status: ["pending", "approved", "rejected"],
      media_job_status: ["pending", "running", "done", "failed"],
      media_job_type: ["compress", "thumbnail", "exif_strip", "probe"],
      media_kind: ["image", "video"],
      media_proc_status: ["pending", "processing", "ready", "failed"],
      notification_type: [
        "post_submitted",
        "post_approved",
        "post_changes_requested",
        "post_rejected",
        "idea_submitted",
        "idea_approved",
        "idea_rejected",
      ],
      slot_status: ["proposed", "confirmed", "cancelled"],
    },
  },
} as const
