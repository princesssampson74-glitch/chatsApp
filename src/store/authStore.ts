import { create } from 'zustand';
import type { Profile } from '../types/chat';

export type AuthMode = 'local' | 'supabase';

interface AuthState {
  token: string | null;
  userId: string | null;
  authMode: AuthMode | null;
  profile: Profile | null;
  initialized: boolean;
  setAuth: (payload: {
    token: string | null;
    userId: string | null;
    profile: Profile | null;
    authMode?: AuthMode;
  }) => void;
  setProfile: (profile: Profile | null) => void;
  setInitialized: (initialized: boolean) => void;
  clearAuth: () => void;
}

const SESSION_STORAGE_KEY = 'verdant_session';

function readInitialSession(): {
  token: string | null;
  userId: string | null;
  authMode: AuthMode | null;
} {
  if (typeof window === 'undefined') return { token: null, userId: null, authMode: null };
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return { token: null, userId: null, authMode: null };
    const parsed = JSON.parse(raw) as {
      token?: string;
      userId?: string;
      authMode?: AuthMode;
    };
    const token = typeof parsed.token === 'string' ? parsed.token : null;
    const userId = typeof parsed.userId === 'string' ? parsed.userId : null;
    const authMode =
      parsed.authMode === 'local' || parsed.authMode === 'supabase'
        ? parsed.authMode
        : token?.startsWith('demo-')
          ? 'local'
          : null;
    return { token, userId, authMode };
  } catch {
    return { token: null, userId: null, authMode: null };
  }
}

const initial = readInitialSession();

export const useAuthStore = create<AuthState>((set) => ({
  token: initial.token,
  userId: initial.userId,
  authMode: initial.authMode,
  profile: null,
  initialized: false,
  setAuth: ({ token, userId, profile, authMode = 'local' }) => {
    if (typeof window !== 'undefined') {
      if (token && userId) {
        window.localStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({ token, userId, authMode })
        );
      } else {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    }
    set({ token, userId, authMode: token && userId ? authMode : null, profile, initialized: true });
  },
  setProfile: (profile) => set({ profile }),
  setInitialized: (initialized) => set({ initialized }),
  clearAuth: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
    set({ token: null, userId: null, authMode: null, profile: null, initialized: true });
  },
}));
