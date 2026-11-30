import { apiFetch } from '../lib/apiClient';
import { isSupabaseActive, supabase } from '../lib/supabase';
import type { ConversationSummary, Message, MessageType } from '../types/chat';

export interface SendMessagePayload {
  type?: MessageType;
  content?: string | null;
  media_url?: string | null;
  media_type?: string | null;
  media_size?: number | null;
  voice_duration?: number | null;
  reply_to_id?: string | null;
}

export const messageService = {
  async getMessages(conversationId: string): Promise<{
    conversation: ConversationSummary;
    messages: Message[];
  }> {
    if (isSupabaseActive() && supabase) {
      const { data: rows, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });
      if (error) throw new Error(error.message);

      return {
        conversation: {
          id: conversationId,
          type: 'direct',
          group_id: null,
          title: 'Chat',
          avatar_url: null,
          other_user: null,
          group: null,
          member_count: 2,
          last_message: null,
          unread_count: 0,
          is_muted: false,
          updated_at: new Date().toISOString(),
        },
        messages: ((rows ?? []) as Message[]).map((m) => ({
          ...m,
          starred: Boolean(m.is_starred ?? m.starred),
        })),
      };
    }

    const res = await apiFetch<{ conversation: ConversationSummary; messages?: Message[] }>(
      `/api/conversations/${conversationId}/messages`
    );
    return {
      conversation: res.conversation,
      messages: Array.isArray(res?.messages) ? res.messages : [],
    };
  },

  async sendMessage(
    conversationId: string,
    senderId: string,
    payload: SendMessagePayload
  ): Promise<Message> {
    if (isSupabaseActive() && supabase) {
      const insertRow = {
        conversation_id: conversationId,
        sender_id: senderId,
        type: payload.type ?? 'text',
        content: payload.content ?? null,
        media_url: payload.media_url ?? null,
        media_type: payload.media_type ?? null,
        media_size: payload.media_size ?? null,
        voice_duration: payload.voice_duration ?? null,
        reply_to_id: payload.reply_to_id ?? null,
      };
      const { data, error } = await supabase
        .from('messages')
        .insert(insertRow as never)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Message;
    }

    const res = await apiFetch<{ message: Message }>(
      `/api/conversations/${conversationId}/messages`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.message;
  },

  async markConversationRead(conversationId: string, currentUserId: string): Promise<void> {
    if (isSupabaseActive() && supabase) {
      await supabase
        .from('message_status')
        .update({ read_at: new Date().toISOString() } as never)
        .eq('recipient_id', currentUserId)
        .is('read_at', null);
      return;
    }
    await apiFetch(`/api/conversations/${conversationId}/read`, { method: 'POST' });
  },

  async deleteMessage(messageId: string, scope: 'me' | 'everyone'): Promise<void> {
    if (isSupabaseActive() && supabase) {
      const updatePayload =
        scope === 'everyone'
          ? { is_deleted_for_all: true, content: null, media_url: null }
          : { deleted_for_sender: true };
      const { error } = await supabase
        .from('messages')
        .update(updatePayload as never)
        .eq('id', messageId);
      if (error) throw new Error(error.message);
      return;
    }

    await apiFetch(`/api/messages/${messageId}/delete`, {
      method: 'PATCH',
      body: JSON.stringify({ scope }),
    });
  },

  async toggleStarMessage(messageId: string, nextValue?: boolean): Promise<boolean> {
    if (isSupabaseActive() && supabase) {
      let target = nextValue;
      if (target === undefined) {
        const { data: existing } = await supabase
          .from('messages')
          .select('is_starred')
          .eq('id', messageId)
          .maybeSingle();
        target = !Boolean((existing as { is_starred?: boolean } | null)?.is_starred);
      }
      const { error } = await supabase
        .from('messages')
        .update({ is_starred: target } as never)
        .eq('id', messageId);
      if (error) throw new Error(error.message);
      return target;
    }
    const res = await apiFetch<{ starred: boolean }>(`/api/messages/${messageId}/star`, {
      method: 'PATCH',
    });
    return res.starred;
  },

  async listStarredMessages(): Promise<
    Array<{
      message: Message;
      conversationId: string;
      conversationTitle: string;
      conversationType: 'direct' | 'group';
    }>
  > {
    if (isSupabaseActive() && supabase) {
      const { data: rows, error } = await supabase
        .from('messages')
        .select('*, conversations(id, type, groups(name))')
        .eq('is_starred', true)
        .eq('is_deleted_for_all', false)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (rows ?? []).map((row) => {
        const r = row as Message & {
          conversations?: {
            id: string;
            type: 'direct' | 'group';
            groups?: { name: string } | null;
          } | null;
        };
        const convType = r.conversations?.type ?? 'direct';
        return {
          message: { ...r, starred: true },
          conversationId: r.conversation_id,
          conversationTitle: r.conversations?.groups?.name || 'Chat',
          conversationType: convType,
        };
      });
    }

    const res = await apiFetch<{
      items?: Array<{
        message: Message;
        conversationId: string;
        conversationTitle: string;
        conversationType: 'direct' | 'group';
      }>;
    }>('/api/messages/starred');
    return Array.isArray(res?.items) ? res.items : [];
  },

  async reactToMessage(messageId: string, emoji: string): Promise<Message | null> {
    if (isSupabaseActive()) return null;
    const res = await apiFetch<{ ok: boolean; message: Message }>(`/api/messages/${messageId}/react`, {
      method: 'PATCH',
      body: JSON.stringify({ emoji }),
    });
    return res.message;
  },

  async forwardMessage(sourceMessage: Message, targetConversationId: string, senderId: string): Promise<Message> {
    if (isSupabaseActive()) {
      return this.sendMessage(targetConversationId, senderId, {
        type: sourceMessage.type,
        content: sourceMessage.content,
        media_url: sourceMessage.media_url,
        media_type: sourceMessage.media_type,
        media_size: sourceMessage.media_size,
        voice_duration: sourceMessage.voice_duration,
      });
    }
    const res = await apiFetch<{ message: Message }>(`/api/messages/${sourceMessage.id}/forward`, {
      method: 'POST',
      body: JSON.stringify({ targetConversationId }),
    });
    return res.message;
  },
};
