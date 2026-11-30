import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { PWAInstallButton } from '../components/ui/PWAInstallButton';
import { useTranslation } from '../i18n/useTranslation';

export const Onboarding: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#FFF8F1] px-4 py-8 md:bg-[#F0F2F5] dark:bg-[#0B141A]">
      <section className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-sm md:border md:border-black/5 md:p-8 dark:border-white/10 dark:bg-[#111B21]">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#D1E7DD]/70 dark:bg-[#006D2F]/30">
            <svg viewBox="0 0 80 80" className="h-12 w-12" fill="none" aria-hidden="true">
              <circle cx="40" cy="40" r="28" fill="#075E54" />
              <path
                d="M24 53L28 42C25 38 24.5 32.5 27.2 28C30.4 22.5 37.6 20.4 43.8 22.8C51 25.5 54.6 33.6 51.8 40.8C49.2 47.4 41.8 51.2 35 49L24 53Z"
                fill="#25D366"
              />
              <path d="M33 34H46M33 39H41" stroke="#FFF8F1" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-[#1E1B17] dark:text-[#F7F0E7]">
            {t.onboarding.welcomeTitle}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#3C4A3D] dark:text-[#8696A0]">
            {t.onboarding.welcomeSubtitle}
          </p>
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-[#6C7B6B] dark:text-[#8696A0]">
          {t.onboarding.privacyNote}
        </p>

        <div className="mt-5 space-y-3">
          <Button fullWidth onClick={() => navigate('/login/phone')}>
            {t.onboarding.agreeAndContinue}
          </Button>

          <PWAInstallButton variant="card" />
        </div>
      </section>
    </main>
  );
};
