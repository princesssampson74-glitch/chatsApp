import React, { useState } from 'react';
import {
  Bell,
  Globe,
  HelpCircle,
  KeyRound,
  Lock,
  LogOut,
  Palette,
  QrCode,
  Star,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppBar } from '../components/layout/AppBar';
import { BottomNav } from '../components/layout/BottomNav';
import { SettingsListItem } from '../components/layout/SettingsListItem';
import { LanguageModal } from '../components/modals/LanguageModal';
import { ThemeModal } from '../components/modals/ThemeModal';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { PWAInstallButton } from '../components/ui/PWAInstallButton';
import { useTranslation } from '../i18n/useTranslation';
import { authService } from '../services/authService';
import { profileService } from '../services/profileService';
import { useAuthStore } from '../store/authStore';
import { useLanguageStore } from '../store/languageStore';
import { useThemeStore } from '../store/themeStore';
import type { LanguageCode, ThemeMode } from '../types/chat';

export const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { t, lang } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const profile = useAuthStore((s) => s.profile);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);

  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [languageModalOpen, setLanguageModalOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const handleLanguageSelect = async (next: LanguageCode) => {
    setLanguage(next);
    if (userId) {
      await profileService.updateMyProfile(userId, { language: next }).catch(() => {});
    }
  };

  const handleThemeSelect = async (next: ThemeMode) => {
    setTheme(next);
    if (userId) {
      await profileService.updateMyProfile(userId, { theme: next }).catch(() => {});
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    setConfirmLogout(false);
    navigate('/onboarding', { replace: true });
  };

  const themeLabel =
    theme === 'dark'
      ? t.settings.themeDark
      : theme === 'system'
        ? t.settings.themeSystem
        : t.settings.themeLight;

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F1] dark:bg-[#0B141A]">
      <AppBar title={t.settings.title} backTo="/chats" />

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 p-0 pb-6 md:p-6">
        {/* Profile Header Card */}
        <section className="overflow-hidden bg-white shadow-sm md:rounded-2xl md:border md:border-black/5 dark:border-white/10 dark:bg-[#111B21]">
          <button
            type="button"
            onClick={() => navigate('/settings/profile')}
            className="flex w-full items-center gap-4 border-b border-black/5 px-4 py-4 text-start transition hover:bg-[#F5F6F6] dark:border-white/10 dark:hover:bg-[#202C33]"
          >
            <Avatar
              name={profile?.full_name || 'User'}
              src={profile?.avatar_url}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-display text-lg font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
                {profile?.full_name || 'User'}
              </h2>
              <p className="truncate text-sm text-[#6C7B6B] dark:text-[#8696A0]">
                {profile?.about || t.auth.defaultAbout}
              </p>
            </div>
            <QrCode className="h-5 w-5 shrink-0 text-[#006D2F] dark:text-[#25D366]" aria-hidden="true" />
          </button>

          <div className="divide-y divide-black/5 dark:divide-white/5">
            <SettingsListItem
              icon={<KeyRound className="h-5 w-5" />}
              label={t.settings.account}
              onClick={() => navigate('/settings/account')}
            />
            <SettingsListItem
              icon={<Lock className="h-5 w-5" />}
              label={t.settings.privacy}
              onClick={() => navigate('/settings/privacy')}
            />
            <SettingsListItem
              icon={<Bell className="h-5 w-5" />}
              label={t.settings.notifications}
              onClick={() => navigate('/settings/notifications')}
            />
            <SettingsListItem
              icon={<Star className="h-5 w-5" />}
              label={t.settings.starredMessages}
              onClick={() => navigate('/settings/starred')}
            />
            <SettingsListItem
              icon={<Globe className="h-5 w-5" />}
              label={t.settings.language}
              value={lang === 'ur' ? t.settings.languageUrdu : t.settings.languageEnglish}
              onClick={() => setLanguageModalOpen(true)}
            />
            <SettingsListItem
              icon={<Palette className="h-5 w-5" />}
              label={t.settings.theme}
              value={themeLabel}
              onClick={() => setThemeModalOpen(true)}
            />
            <SettingsListItem
              icon={<HelpCircle className="h-5 w-5" />}
              label={t.settings.help}
              onClick={() => navigate('/settings/help')}
            />
            <SettingsListItem
              icon={<LogOut className="h-5 w-5" />}
              label={t.settings.logout}
              destructive
              onClick={() => setConfirmLogout(true)}
            />
          </div>
        </section>

        <div className="px-4 md:px-0">
          <PWAInstallButton variant="card" />
        </div>
      </main>

      <BottomNav className="md:hidden" />

      <ThemeModal
        open={themeModalOpen}
        currentTheme={theme}
        onSelect={(mode) => void handleThemeSelect(mode)}
        onClose={() => setThemeModalOpen(false)}
      />

      <LanguageModal
        open={languageModalOpen}
        currentLanguage={lang}
        onSelect={(next) => void handleLanguageSelect(next)}
        onClose={() => setLanguageModalOpen(false)}
      />

      {confirmLogout && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-[#233138]">
            <p className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.settings.logoutConfirm}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmLogout(false)}>
                {t.common.cancel}
              </Button>
              <Button variant="destructive" onClick={() => void handleLogout()}>
                {t.settings.logout}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
