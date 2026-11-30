import { apiFetch } from '../lib/apiClient';
import { isSupabaseActive, supabase } from '../lib/supabase';
import type { ConversationSummary, Profile } from '../types/chat';

export const conversationService = {
  async listConversations(currentUserId: string): Promise<ConversationSummary[]> {
    if (isSupabaseActive() && supabase) {
      const { data: memberships, error } = await supabase
        .from('conversation_members')
        .select('conversation_id, conversations(id, type, group_id, updated_at)')
        .eq('user_id', currentUserId);
      if (error) throw new Error(error.message);

      const summaries: ConversationSummary[] = [];
      for (const row of memberships ?? []) {
        const conv = (row as unknown as { conversations: { id: string; type: 'direct' | 'group'; group_id: string | null; updated_at: string } | null }).conversations;
        if (!conv) continue;
        const { data: members } = await supabase
          .from('conversation_members')
          .select('user_id, profiles(*)')
          .eq('conversation_id', conv.id);

        const memberProfiles = (members ?? [])
          .map((m) => (m as unknown as { profiles: Profile | null }).profiles)
          .filter((p): p is Profile => Boolean(p));

        const other = memberProfiles.find((p) => p.id !== currentUserId) ?? null;

        let groupData: ConversationSummary['group'] = null;
        if (conv.type === 'group' && conv.group_id) {
          const { data: grp } = await supabase.from('groups').select('*').eq('id', conv.group_id).maybeSingle();
          groupData = (grp as unknown as ConversationSummary['group']) ?? null;
        }

        const { data: lastMsgs } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: false })
          .limit(1);

        summaries.push({
          id: conv.id,
          type: conv.type,
          group_id: conv.group_id,
          title: conv.type === 'group' ? groupData?.name ?? 'Group' : other?.full_name ?? 'Contact',
          avatar_url: conv.type === 'group' ? groupData?.avatar_url ?? null : other?.avatar_url ?? null,
          other_user: conv.type === 'direct' ? other : null,
          group: groupData,
          member_count: memberProfiles.length,
          last_message: ((lastMsgs?.[0] as unknown) as ConversationSummary['last_message']) ?? null,
          unread_count: 0,
          is_muted: false,
          updated_at: conv.updated_at,
        });
      }
      return summaries;
    }

    const data = await apiFetch<{ conversations?: ConversationSummary[] }>('/api/conversations');
    return Array.isArray(data?.conversations) ? data.conversations : [];
  },

  async openOrCreateDirectConversation(
    currentUserId: string,
    targetUserId: string
  ): Promise<ConversationSummary> {
    if (isSupabaseActive() && supabase) {
      const existing = await this.listConversations(currentUserId);
      const found = existing.find((c) => c.type === 'direct' && c.other_user?.id === targetUserId);
      if (found) return found;

      const { data: created, error } = await supabase
        .from('conversations')
        .insert({ type: 'direct' } as never)
        .select()
        .single();
      if (error || !created) throw new Error(error?.message || 'Failed to create conversation');
      const convId = (created as { id: string }).id;

      await supabase.from('conversation_members').insert([
        { conversation_id: convId, user_id: currentUserId },
        { conversation_id: convId, user_id: targetUserId },
      ] as never);

      const updated = await this.listConversations(currentUserId);
      const match = updated.find((c) => c.id === convId);
      if (!match) throw new Error('Conversation created but could not be loaded');
      return match;
    }

    const data = await apiFetch<{ conversation: ConversationSummary }>('/api/conversations/direct', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    });
    return data.conversation;
  },

  async setMuted(conversationId: string, muted: boolean): Promise<void> {
    if (isSupabaseActive()) return;
    await apiFetch(`/api/conversations/${conversationId}/mute`, {
      method: 'POST',
      body: JSON.stringify({ muted }),
    });
  },

  async clearChat(conversationId: string): Promise<void> {
    if (isSupabaseActive()) return;
    await apiFetch(`/api/conversations/${conversationId}/clear`, { method: 'POST' });
  },
};
