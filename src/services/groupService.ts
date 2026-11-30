import { apiFetch } from '../lib/apiClient';
import { isSupabaseActive, supabase } from '../lib/supabase';
import type { ConversationSummary, GroupDetail, GroupRow, Profile } from '../types/chat';

export const groupService = {
  async createGroup(payload: {
    name: string;
    description?: string;
    avatar_url?: string | null;
    memberIds: string[];
    creatorId: string;
  }): Promise<{ group: GroupDetail; conversation: ConversationSummary }> {
    if (isSupabaseActive() && supabase) {
      const { data: grp, error: grpErr } = await supabase
        .from('groups')
        .insert({
          name: payload.name,
          description: payload.description ?? null,
          avatar_url: payload.avatar_url ?? null,
          created_by: payload.creatorId,
        } as never)
        .select()
        .single();
      if (grpErr || !grp) throw new Error(grpErr?.message || 'Failed to create group');
      const groupRow = grp as GroupRow;

      const allIds = Array.from(new Set([payload.creatorId, ...payload.memberIds]));
      await supabase.from('group_members').insert(
        allIds.map((uid) => ({
          group_id: groupRow.id,
          user_id: uid,
          is_admin: uid === payload.creatorId,
          invited_by: payload.creatorId,
        })) as never
      );

      const { data: conv, error: convErr } = await supabase
        .from('conversations')
        .insert({ type: 'group', group_id: groupRow.id } as never)
        .select()
        .single();
      if (convErr || !conv) throw new Error(convErr?.message || 'Failed to create group conversation');
      const convId = (conv as { id: string }).id;

      await supabase.from('conversation_members').insert(
        allIds.map((uid) => ({ conversation_id: convId, user_id: uid })) as never
      );

      const detail = await this.getGroupDetail(groupRow.id);
      return {
        group: detail,
        conversation: {
          id: convId,
          type: 'group',
          group_id: groupRow.id,
          title: groupRow.name,
          avatar_url: groupRow.avatar_url,
          other_user: null,
          group: groupRow,
          member_count: allIds.length,
          last_message: null,
          unread_count: 0,
          is_muted: false,
          updated_at: groupRow.updated_at,
        },
      };
    }

    return apiFetch<{ group: GroupDetail; conversation: ConversationSummary }>('/api/groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getGroupDetail(groupOrConversationId: string): Promise<GroupDetail> {
    if (isSupabaseActive() && supabase) {
      const { data: grp, error } = await supabase
        .from('groups')
        .select('*')
        .eq('id', groupOrConversationId)
        .single();
      if (error) throw new Error(error.message);

      const { data: conv } = await supabase
        .from('conversations')
        .select('id')
        .eq('group_id', groupOrConversationId)
        .single();

      const { data: members } = await supabase
        .from('group_members')
        .select('*, profiles(*)')
        .eq('group_id', groupOrConversationId);

      return {
        ...(grp as GroupRow),
        conversation_id: (conv as { id: string } | null)?.id ?? '',
        members: (members ?? []).map((m) => {
          const typed = m as unknown as GroupDetail['members'][number] & { profiles: Profile };
          return { ...typed, profile: typed.profiles };
        }),
      };
    }

    const res = await apiFetch<{ group?: GroupDetail }>(`/api/groups/${groupOrConversationId}`);
    if (!res?.group) throw new Error('Group not found');
    return res.group;
  },

  async updateGroup(
    groupId: string,
    updates: Partial<Pick<GroupRow, 'name' | 'description' | 'avatar_url'>>
  ): Promise<GroupRow> {
    if (isSupabaseActive() && supabase) {
      const { data, error } = await supabase
        .from('groups')
        .update(updates as never)
        .eq('id', groupId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as GroupRow;
    }

    const res = await apiFetch<{ group: GroupRow }>(`/api/groups/${groupId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return res.group;
  },

  async addMembers(groupId: string, userIds: string[]): Promise<void> {
    if (isSupabaseActive() && supabase) {
      const { error } = await supabase
        .from('group_members')
        .insert(userIds.map((uid) => ({ group_id: groupId, user_id: uid })) as never);
      if (error) throw new Error(error.message);
      return;
    }
    await apiFetch(`/api/groups/${groupId}/members`, {
      method: 'POST',
      body: JSON.stringify({ userIds }),
    });
  },

  async setMemberAdmin(groupId: string, userId: string, isAdmin: boolean): Promise<void> {
    if (isSupabaseActive() && supabase) {
      const { error } = await supabase
        .from('group_members')
        .update({ is_admin: isAdmin } as never)
        .eq('group_id', groupId)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
      return;
    }
    await apiFetch(`/api/groups/${groupId}/members/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_admin: isAdmin }),
    });
  },

  async removeOrExitMember(groupId: string, userId: string): Promise<void> {
    if (isSupabaseActive() && supabase) {
      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', userId);
      if (error) throw new Error(error.message);
      return;
    }
    await apiFetch(`/api/groups/${groupId}/members/${userId}`, {
      method: 'DELETE',
    });
  },

  async getOrCreateInviteToken(groupId: string): Promise<string> {
    if (isSupabaseActive() && supabase) {
      const { data: existing, error } = await supabase
        .from('groups')
        .select('id, invite_token')
        .eq('id', groupId)
        .single();
      if (error) throw new Error(error.message);
      const current = (existing as { id: string; invite_token?: string | null }).invite_token;
      if (current) return current;

      const generated = `${groupId.slice(0, 8)}-${Math.random().toString(36).slice(2, 10)}`;
      const { error: upErr } = await supabase
        .from('groups')
        .update({ invite_token: generated } as never)
        .eq('id', groupId);
      if (upErr) throw new Error(upErr.message);
      return generated;
    }

    const res = await apiFetch<{ invite_token: string }>(`/api/groups/${groupId}/invite-token`, {
      method: 'POST',
    });
    return res.invite_token;
  },

  async getGroupByInviteToken(token: string): Promise<{
    id: string;
    name: string;
    avatar_url: string | null;
    description: string | null;
    memberCount: number;
    conversation_id: string;
    invite_token: string | null;
  }> {
    if (isSupabaseActive() && supabase) {
      const { data: grp, error } = await supabase
        .from('groups')
        .select('id, name, avatar_url, description, invite_token')
        .eq('invite_token', token)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!grp) throw new Error('Invite link is invalid or expired');
      const typedGrp = grp as {
        id: string;
        name: string;
        avatar_url: string | null;
        description: string | null;
        invite_token: string | null;
      };
      const { count } = await supabase
        .from('group_members')
        .select('id', { count: 'exact', head: true })
        .eq('group_id', typedGrp.id);
      const { data: conv } = await supabase
        .from('conversations')
        .select('id')
        .eq('group_id', typedGrp.id)
        .maybeSingle();
      return {
        ...typedGrp,
        memberCount: count ?? 1,
        conversation_id: (conv as { id: string } | null)?.id ?? '',
      };
    }

    const res = await apiFetch<{
      group?: {
        id: string;
        name: string;
        avatar_url: string | null;
        description: string | null;
        memberCount: number;
        conversation_id: string;
        invite_token: string | null;
      };
    }>(`/api/groups/invite/${encodeURIComponent(token)}`);
    if (!res?.group) throw new Error('Invite link is invalid or expired');
    return res.group;
  },

  async joinGroupByInviteToken(
    token: string,
    userId: string
  ): Promise<{ conversationId: string; groupId: string }> {
    if (isSupabaseActive() && supabase) {
      const info = await this.getGroupByInviteToken(token);
      const { data: existingMember } = await supabase
        .from('group_members')
        .select('id')
        .eq('group_id', info.id)
        .eq('user_id', userId)
        .maybeSingle();

      if (!existingMember) {
        const { error: gmErr } = await supabase
          .from('group_members')
          .insert({ group_id: info.id, user_id: userId, is_admin: false } as never);
        if (gmErr) throw new Error(gmErr.message);

        if (info.conversation_id) {
          await supabase
            .from('conversation_members')
            .upsert({ conversation_id: info.conversation_id, user_id: userId } as never);
        }
      }
      return { conversationId: info.conversation_id, groupId: info.id };
    }

    return apiFetch<{ conversationId: string; groupId: string }>(
      `/api/groups/invite/${encodeURIComponent(token)}/join`,
      { method: 'POST' }
    );
  },
};
