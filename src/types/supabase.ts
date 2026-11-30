export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type LanguageCode = 'en' | 'ur';
export type ThemeMode = 'light' | 'dark' | 'system';
export type VisibilityScope = 'everyone' | 'contacts' | 'nobody';
export type ProfileVisibilityScope = 'everyone' | 'contacts';
export type ConversationType = 'direct' | 'group';
export type MessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'location'
  | 'sticker'
  | 'system';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          phone: string | null;
          email: string | null;
          full_name: string;
          avatar_url: string | null;
          about: string;
          language: LanguageCode;
          theme: ThemeMode;
          last_seen_visibility: VisibilityScope;
          avatar_visibility: ProfileVisibilityScope;
          about_visibility: ProfileVisibilityScope;
          read_receipts_enabled: boolean;
          is_online: boolean;
          last_seen_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          phone?: string | null;
          email?: string | null;
          full_name: string;
          avatar_url?: string | null;
          about?: string;
          language?: LanguageCode;
          theme?: ThemeMode;
          last_seen_visibility?: VisibilityScope;
          avatar_visibility?: ProfileVisibilityScope;
          about_visibility?: ProfileVisibilityScope;
          read_receipts_enabled?: boolean;
          is_online?: boolean;
          last_seen_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
      };
      conversations: {
        Row: {
          id: string;
          type: ConversationType;
          group_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          type: ConversationType;
          group_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['conversations']['Insert']>;
      };
      conversation_members: {
        Row: {
          id: string;
          conversation_id: string;
          user_id: string;
          joined_at: string;
          last_read_at: string | null;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          user_id: string;
          joined_at?: string;
          last_read_at?: string | null;
        };
        Update: Partial<Database['public']['Tables']['conversation_members']['Insert']>;
      };
      groups: {
        Row: {
          id: string;
          name: string;
          avatar_url: string | null;
          description: string | null;
          invite_token?: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          avatar_url?: string | null;
          description?: string | null;
          invite_token?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['groups']['Insert']>;
      };
      group_members: {
        Row: {
          id: string;
          group_id: string;
          user_id: string;
          is_admin: boolean;
          joined_at: string;
          invited_by: string | null;
        };
        Insert: {
          id?: string;
          group_id: string;
          user_id: string;
          is_admin?: boolean;
          joined_at?: string;
          invited_by?: string | null;
        };
        Update: Partial<Database['public']['Tables']['group_members']['Insert']>;
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string;
          type: MessageType;
          content: string | null;
          media_url: string | null;
          media_type: string | null;
          media_size: number | null;
          voice_duration: number | null;
          reply_to_id: string | null;
          is_deleted_for_all: boolean;
          deleted_for_sender: boolean;
          is_starred?: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_id: string;
          type: MessageType;
          content?: string | null;
          media_url?: string | null;
          media_type?: string | null;
          media_size?: number | null;
          voice_duration?: number | null;
          reply_to_id?: string | null;
          is_deleted_for_all?: boolean;
          deleted_for_sender?: boolean;
          is_starred?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['messages']['Insert']>;
      };
      message_status: {
        Row: {
          id: string;
          message_id: string;
          recipient_id: string;
          delivered_at: string | null;
          read_at: string | null;
        };
        Insert: {
          id?: string;
          message_id: string;
          recipient_id: string;
          delivered_at?: string | null;
          read_at?: string | null;
        };
        Update: Partial<Database['public']['Tables']['message_status']['Insert']>;
      };
      blocked_users: {
        Row: {
          id: string;
          blocker_id: string;
          blocked_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          blocker_id: string;
          blocked_id: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['blocked_users']['Insert']>;
      };
      media_files: {
        Row: {
          id: string;
          uploader_id: string;
          conversation_id: string;
          storage_path: string;
          url: string;
          file_name: string;
          file_type: string;
          file_size: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          uploader_id: string;
          conversation_id: string;
          storage_path: string;
          url: string;
          file_name: string;
          file_type: string;
          file_size: number;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['media_files']['Insert']>;
      };
    };
  };
}
