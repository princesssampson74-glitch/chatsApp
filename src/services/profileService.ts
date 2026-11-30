import { apiFetch } from '../lib/apiClient';
import { isSupabaseActive, supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import type { Profile } from '../types/chat';

export const profileService = {
  async listContacts(currentUserId: string): Promise<Profile[]> {
    if (isSupabaseActive() && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', currentUserId)
        .order('full_name', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []) as Profile[];
    }
    const data = await apiFetch<{ profiles?: Profile[] }>('/api/profiles');
    return Array.isArray(data?.profiles) ? data.profiles : [];
  },

  async getProfile(userId: string): Promise<Profile> {
    if (isSupabaseActive() && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (error) throw new Error(error.message);
      return data as Profile;
    }
    const data = await apiFetch<{ profile?: Profile }>(`/api/profiles/${userId}`);
    if (!data?.profile) throw new Error('Contact not found');
    return data.profile;
  },

  async updateMyProfile(userId: string, updates: Partial<Profile>): Promise<Profile> {
    if (isSupabaseActive() && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .update(updates as never)
        .eq('id', userId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      const updated = data as Profile;
      useAuthStore.getState().setProfile(updated);
      return updated;
    }

    const data = await apiFetch<{ profile: Profile }>('/api/profiles/me', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    useAuthStore.getState().setProfile(data.profile);
    return data.profile;
  },

  async listBlockedUsers(currentUserId: string): Promise<Profile[]> {
    if (isSupabaseActive() && supabase) {
      const { data, error } = await supabase
        .from('blocked_users')
        .select('blocked_id, profiles!blocked_users_blocked_id_fkey(*)')
        .eq('blocker_id', currentUserId);
      if (error) throw new Error(error.message);
      return (data ?? [])
        .map((row) => (row as unknown as { profiles: Profile | null }).profiles)
        .filter((p): p is Profile => Boolean(p));
    }
    const data = await apiFetch<{ blocked?: Profile[] }>('/api/blocked');
    return Array.isArray(data?.blocked) ? data.blocked : [];
  },

  async blockUser(currentUserId: string, targetUserId: string): Promise<void> {
    if (isSupabaseActive() && supabase) {
      const { error } = await supabase
        .from('blocked_users')
        .insert({ blocker_id: currentUserId, blocked_id: targetUserId } as never);
      if (error) throw new Error(error.message);
      return;
    }
    await apiFetch(`/api/blocked/${targetUserId}`, { method: 'POST' });
  },

  async unblockUser(currentUserId: string, targetUserId: string): Promise<void> {
    if (isSupabaseActive() && supabase) {
      const { error } = await supabase
        .from('blocked_users')
        .delete()
        .eq('blocker_id', currentUserId)
        .eq('blocked_id', targetUserId);
      if (error) throw new Error(error.message);
      return;
    }
    await apiFetch(`/api/blocked/${targetUserId}`, { method: 'DELETE' });
  },

  async lookupContact(identifier: string, currentUserId?: string): Promise<Profile | null> {
    const trimmed = identifier.trim();
    if (!trimmed) return null;

    if (isSupabaseActive() && supabase) {
      const isEmail = trimmed.includes('@');
      const normalized = isEmail ? trimmed.toLowerCase() : trimmed.replace(/\s+/g, '');
      let query = supabase.from('profiles').select('*');
      if (currentUserId) {
        query = query.neq('id', currentUserId);
      }
      if (isEmail) {
        query = query.ilike('email', normalized);
      } else {
        const digits = normalized.replace(/\D/g, '');
        const tail = digits.length >= 7 ? digits.slice(-10) : normalized;
        query = query.ilike('phone', `%${tail}%`);
      }
      const { data, error } = await query.limit(1).maybeSingle();
      if (error) throw new Error(error.message);
      return (data as Profile | null) ?? null;
    }

    const res = await apiFetch<{ profile: Profile | null }>(
      `/api/profiles/lookup?q=${encodeURIComponent(trimmed)}`
    );
    return res.profile;
  },
};
