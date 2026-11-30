import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from '../i18n/useTranslation';
import { authService } from '../services/authService';
import { useAuthStore } from '../store/authStore';

export const SplashScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const initialized = useAuthStore((s) => s.initialized);

  useEffect(() => {
    const autostart = searchParams.get('autostart') === '1';
    if (autostart) {
      if (userId) {
        navigate('/chats', { replace: true });
      } else {
        void authService
          .signInDemo()
          .then(() => navigate('/chats', { replace: true }))
          .catch(() => navigate('/onboarding', { replace: true }));
      }
      return;
    }

    if (!initialized) return;

    const timer = window.setTimeout(() => {
      if (userId) {
        navigate('/chats', { replace: true });
      } else {
        navigate('/onboarding', { replace: true });
      }
    }, 1600);

    return () => window.clearTimeout(timer);
  }, [initialized, userId, navigate, searchParams]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-between bg-[#FFF8F1] px-6 py-12 text-center dark:bg-[#0B141A]">
      <div />
      <div className="flex flex-col items-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-[#075E54] shadow-lg">
          <svg viewBox="0 0 80 80" className="h-14 w-14" fill="none" aria-hidden="true">
            <circle cx="40" cy="40" r="28" fill="#25D366" />
            <path
              d="M23 55L27 43C23.8 38.4 23.2 32.4 26.2 27.4C29.8 21.2 37.8 18.8 44.8 21.4C52.8 24.4 56.8 33.4 53.8 41.4C51 48.8 42.6 53 35 50.6L23 55Z"
              fill="#FFF8F1"
            />
            <path d="M32 34H47M32 40H42" stroke="#006D2F" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </div>
        <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-[#1E1B17] dark:text-[#F7F0E7]">
          {t.appName}
        </h1>
        <p className="mt-2 max-w-xs text-sm text-[#3C4A3D] dark:text-[#8696A0]">
          {t.tagline}
        </p>
      </div>
      <div className="flex flex-col items-center gap-2">
        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#D1E7DD] dark:bg-[#202C33]">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-[#006D2F] dark:bg-[#25D366]" />
        </div>
        <span className="text-xs font-medium text-[#6C7B6B] dark:text-[#8696A0]">
          {t.common.loading}
        </span>
      </div>
    </main>
  );
};
