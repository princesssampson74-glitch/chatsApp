import type {
  ConversationType,
  Database,
  LanguageCode,
  MessageType,
  ProfileVisibilityScope,
  ThemeMode,
  VisibilityScope,
} from './supabase.ts';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type MessageRow = Database['public']['Tables']['messages']['Row'];
export type MessageStatusRow = Database['public']['Tables']['message_status']['Row'];
export type GroupRow = Database['public']['Tables']['groups']['Row'];
export type GroupMemberRow = Database['public']['Tables']['group_members']['Row'];
export type BlockedUserRow = Database['public']['Tables']['blocked_users']['Row'];

export type TickState = 'sent' | 'delivered' | 'read';

export interface LocationPayload {
  lat?: number;
  lng?: number;
  name: string;
  address?: string;
  url?: string;
}

export type ChatWallpaperId = 'default' | 'cream' | 'mint' | 'midnight';

export interface Message extends MessageRow {
  sender?: Pick<Profile, 'id' | 'full_name' | 'avatar_url'>;
  statuses?: MessageStatusRow[];
  reply_to?: Pick<MessageRow, 'id' | 'sender_id' | 'type' | 'content'> & {
    sender_name?: string;
  };
  starred?: boolean;
  deleted_for_user?: boolean;
  reactions?: Record<string, string[]>;
}

export interface ConversationSummary {
  id: string;
  type: ConversationType;
  group_id: string | null;
  title: string;
  avatar_url: string | null;
  other_user: Profile | null;
  group: GroupRow | null;
  member_count: number;
  last_message: Message | null;
  unread_count: number;
  is_muted: boolean;
  updated_at: string;
}

export interface GroupMemberDetail extends GroupMemberRow {
  profile: Profile;
}

export interface GroupDetail extends GroupRow {
  conversation_id: string;
  members: GroupMemberDetail[];
}

export interface NotificationSettingsState {
  messagesEnabled: boolean;
  messagesSound: boolean;
  messagesVibrate: boolean;
  groupsEnabled: boolean;
  groupsSound: boolean;
  groupsVibrate: boolean;
  callRingtone: 'CHATS Chime' | 'Verdant Chime' | 'Soft Bell' | 'Classic Pulse' | 'Silent';
}

export interface PendingMediaItem {
  id: string;
  file: File;
  previewUrl: string;
  type: Extract<MessageType, 'image' | 'video' | 'document'>;
  name: string;
  size: number;
  mimeType: string;
  caption: string;
}

export type ChatFilterTab = 'all' | 'unread' | 'groups';

export type {
  ConversationType,
  LanguageCode,
  MessageType,
  ProfileVisibilityScope,
  ThemeMode,
  VisibilityScope,
};
