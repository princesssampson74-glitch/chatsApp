import { useEffect } from 'react';
import {
  ensureSupabaseSchemaStatus,
  isSupabaseActive,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import { authService } from '../services/authService';
import { useAuthStore } from '../store/authStore';
import { useLanguageStore } from '../store/languageStore';
import { useThemeStore } from '../store/themeStore';

export function useAuthInitializer() {
  const token = useAuthStore((s) => s.token);
  const authMode = useAuthStore((s) => s.authMode);
  const initialized = useAuthStore((s) => s.initialized);
  const setAuth = useAuthStore((s) => s.setAuth);
  const setProfile = useAuthStore((s) => s.setProfile);
  const setInitialized = useAuthStore((s) => s.setInitialized);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const setTheme = useThemeStore((s) => s.setTheme);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const schemaReady = await ensureSupabaseSchemaStatus();
      if (schemaReady && supabase && authMode !== 'local') {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user && active) {
          const profile = await authService.fetchMe();
          setAuth({
            token: data.session.access_token,
            userId: data.session.user.id,
            profile,
            authMode: 'supabase',
          });
          if (profile) {
            setLanguage(profile.language);
            setTheme(profile.theme);
          }
          if (active) setInitialized(true);
          return;
        }
      }

      if (token) {
        try {
          const profile = await authService.fetchMe();
          if (active && profile) {
            setProfile(profile);
            setLanguage(profile.language);
            setTheme(profile.theme);
          }
        } catch {
          if (active) clearAuth();
        } finally {
          if (active) setInitialized(true);
        }
      } else if (active) {
        setInitialized(true);
      }
    }

    void bootstrap();

    if (isSupabaseConfigured && supabase) {
      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!session && isSupabaseActive()) {
          clearAuth();
        }
      });
      return () => {
        active = false;
        sub.subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, [token, authMode, setAuth, setProfile, setInitialized, clearAuth, setLanguage, setTheme]);

  return { initialized };
}
