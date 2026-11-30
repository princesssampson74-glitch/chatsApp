import { apiFetch } from '../lib/apiClient';
import { ensureSupabaseSchemaStatus, isSupabaseActive, supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import type { Profile } from '../types/chat';

export interface AuthResult {
  token: string;
  userId: string;
  profile: Profile;
  isNewUser: boolean;
}

const localOtpPhones = new Set<string>();

function isUnsupportedPhoneProviderError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('unsupported phone provider') ||
    lower.includes('phone_provider_disabled') ||
    lower.includes('phone provider') ||
    lower.includes('sms')
  );
}

export const authService = {
  async sendPhoneOtp(phone: string): Promise<{ phone: string }> {
    const schemaReady = await ensureSupabaseSchemaStatus();
    if (schemaReady && supabase && !localOtpPhones.has(phone)) {
      const { error } = await supabase.auth.signInWithOtp({ phone });
      if (!error) {
        return { phone };
      }
      if (!isUnsupportedPhoneProviderError(error.message)) {
        throw new Error(error.message);
      }
      localOtpPhones.add(phone);
    }
    return apiFetch<{ ok: boolean; phone: string }>('/api/auth/phone/send-otp', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  },

  async verifyPhoneOtp(phone: string, code: string): Promise<AuthResult> {
    const schemaReady = await ensureSupabaseSchemaStatus();
    if (schemaReady && supabase && !localOtpPhones.has(phone)) {
      const { data, error } = await supabase.auth.verifyOtp({
        phone,
        token: code,
        type: 'sms',
      });
      if (error || !data.user || !data.session) {
        throw new Error(error?.message || 'Invalid verification code');
      }
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();

      const isNewUser = !profileRow;
      let profile = profileRow as Profile | null;
      if (!profile) {
        const created = {
          id: data.user.id,
          phone,
          full_name: `User ${phone.slice(-4)}`,
        };
        const { data: inserted, error: insertErr } = await supabase
          .from('profiles')
          .upsert(created as never)
          .select()
          .single();
        if (insertErr) throw new Error(insertErr.message);
        profile = inserted as Profile;
      }
      const result: AuthResult = {
        token: data.session.access_token,
        userId: data.user.id,
        profile,
        isNewUser,
      };
      useAuthStore.getState().setAuth({ ...result, authMode: 'supabase' });
      return result;
    }

    const result = await apiFetch<AuthResult>('/api/auth/phone/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ phone, code }),
    });
    useAuthStore.getState().setAuth({ ...result, authMode: 'local' });
    return result;
  },

  async loginWithEmail(email: string, password: string): Promise<AuthResult> {
    const schemaReady = await ensureSupabaseSchemaStatus();
    if (!schemaReady || !supabase) {
      throw new Error('Supabase is not reachable. Please try again shortly.');
    }
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
    if (error || !data.user || !data.session) {
      throw new Error(error?.message || 'Incorrect email or password');
    }
    const { data: profileRow, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();
    if (profileError) throw new Error(profileError.message);
    const fallbackProfile: Profile = {
      id: data.user.id,
      phone: null,
      email: cleanEmail,
      full_name: String(data.user.user_metadata?.full_name || cleanEmail.split('@')[0]),
      avatar_url: null,
      about: 'Hey there! I am using CHATS APP',
      language: 'en',
      theme: 'light',
      last_seen_visibility: 'everyone',
      avatar_visibility: 'everyone',
      about_visibility: 'everyone',
      read_receipts_enabled: true,
      is_online: true,
      last_seen_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const result: AuthResult = {
      token: data.session.access_token,
      userId: data.user.id,
      profile: (profileRow as unknown as Profile | null) ?? fallbackProfile,
      isNewUser: !profileRow,
    };
    useAuthStore.getState().setAuth({ ...result, authMode: 'supabase' });
    return result;
  },

  async registerWithEmail(fullName: string, email: string, password: string): Promise<AuthResult> {
    const schemaReady = await ensureSupabaseSchemaStatus();
    if (!schemaReady || !supabase) {
      throw new Error('Supabase is not reachable. Please try again shortly.');
    }
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    if (error || !data.user) throw new Error(error?.message || 'Registration failed');

    const fallbackProfile: Profile = {
      id: data.user.id,
      phone: null,
      email: cleanEmail,
      full_name: fullName.trim(),
      avatar_url: null,
      about: 'Hey there! I am using CHATS APP',
      language: 'en',
      theme: 'light',
      last_seen_visibility: 'everyone',
      avatar_visibility: 'everyone',
      about_visibility: 'everyone',
      read_receipts_enabled: true,
      is_online: true,
      last_seen_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const { data: profileRow, error: profileError } = await supabase
      .from('profiles')
      .upsert({ id: data.user.id, email: cleanEmail, full_name: fullName.trim() } as never)
      .select()
      .maybeSingle();
    if (profileError) throw new Error(profileError.message);

    const result: AuthResult = {
      token: data.session?.access_token ?? '',
      userId: data.user.id,
      profile: (profileRow as unknown as Profile | null) ?? fallbackProfile,
      isNewUser: true,
    };
    if (data.session) {
      useAuthStore.getState().setAuth({ ...result, authMode: 'supabase' });
    }
    return result;
  },

  async signInWithGoogle(): Promise<void> {
    const schemaReady = await ensureSupabaseSchemaStatus();
    if (!schemaReady || !supabase) {
      throw new Error('Supabase is not reachable. Please try again shortly.');
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) throw new Error(error.message);
  },

  async resetPassword(email: string): Promise<void> {
    const schemaReady = await ensureSupabaseSchemaStatus();
    if (!schemaReady || !supabase) {
      throw new Error('Supabase is not reachable. Please try again shortly.');
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: window.location.origin,
    });
    if (error) throw new Error(error.message);
  },

  async fetchMe(): Promise<Profile | null> {
    if (isSupabaseActive() && supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) return null;
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
      return (profile as Profile | null) ?? null;
    }

    const token = useAuthStore.getState().token;
    if (!token) return null;
    const data = await apiFetch<{ profile: Profile }>('/api/auth/me');
    useAuthStore.getState().setProfile(data.profile);
    return data.profile;
  },

  async logout(): Promise<void> {
    if (isSupabaseActive() && supabase) {
      await supabase.auth.signOut();
      useAuthStore.getState().clearAuth();
      return;
    }
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      useAuthStore.getState().clearAuth();
    }
  },

  async updatePhone(phone: string, code: string): Promise<Profile> {
    const clean = phone.replace(/\s+/g, '');
    const normalized = clean.startsWith('+') ? clean : `+${clean}`;
    if (isSupabaseActive() && supabase && !localOtpPhones.has(normalized)) {
      const { data: verifyData, error: verifyErr } = await supabase.auth.verifyOtp({
        phone: normalized,
        token: code,
        type: 'phone_change',
      });
      if (!verifyErr && verifyData.user) {
        const { data: updated, error: profErr } = await supabase
          .from('profiles')
          .update({ phone: normalized } as never)
          .eq('id', verifyData.user.id)
          .select()
          .single();
        if (profErr) throw new Error(profErr.message);
        const profile = updated as Profile;
        useAuthStore.getState().setProfile(profile);
        return profile;
      }
      if (verifyErr && !isUnsupportedPhoneProviderError(verifyErr.message)) {
        throw new Error(verifyErr.message);
      }
    }

    const res = await apiFetch<{ profile: Profile }>('/api/auth/account/phone', {
      method: 'PATCH',
      body: JSON.stringify({ phone: normalized, code }),
    });
    useAuthStore.getState().setProfile(res.profile);
    return res.profile;
  },

  async sendPhoneChangeOtp(phone: string): Promise<{ phone: string }> {
    const clean = phone.replace(/\s+/g, '');
    const normalized = clean.startsWith('+') ? clean : `+${clean}`;
    if (isSupabaseActive() && supabase && !localOtpPhones.has(normalized)) {
      const { error } = await supabase.auth.updateUser({ phone: normalized });
      if (!error) {
        return { phone: normalized };
      }
      if (!isUnsupportedPhoneProviderError(error.message)) {
        throw new Error(error.message);
      }
      localOtpPhones.add(normalized);
    }
    return apiFetch<{ ok: boolean; phone: string }>('/api/auth/phone/send-otp', {
      method: 'POST',
      body: JSON.stringify({ phone: normalized }),
    });
  },

  async updateEmail(email: string): Promise<Profile> {
    const cleanEmail = email.trim().toLowerCase();
    if (isSupabaseActive() && supabase) {
      const { data: userData, error } = await supabase.auth.updateUser({ email: cleanEmail });
      if (error || !userData.user) throw new Error(error?.message || 'Unable to update email');
      const { data: updated, error: profErr } = await supabase
        .from('profiles')
        .update({ email: cleanEmail } as never)
        .eq('id', userData.user.id)
        .select()
        .single();
      if (profErr) throw new Error(profErr.message);
      const profile = updated as Profile;
      useAuthStore.getState().setProfile(profile);
      return profile;
    }

    const res = await apiFetch<{ profile: Profile }>('/api/auth/account/email', {
      method: 'PATCH',
      body: JSON.stringify({ email: cleanEmail }),
    });
    useAuthStore.getState().setProfile(res.profile);
    return res.profile;
  },

  async updatePassword(currentPassword: string, newPassword: string): Promise<void> {
    if (isSupabaseActive() && supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      return;
    }
    await apiFetch<{ ok: boolean }>('/api/auth/account/password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  async deleteAccount(userId: string): Promise<void> {
    if (isSupabaseActive() && supabase) {
      await supabase.from('profiles').delete().eq('id', userId);
      await supabase.auth.signOut();
      useAuthStore.getState().clearAuth();
      return;
    }
    try {
      await apiFetch('/api/auth/account', { method: 'DELETE' });
    } finally {
      useAuthStore.getState().clearAuth();
    }
  },
};
