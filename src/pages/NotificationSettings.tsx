import React, { useState } from 'react';
import { AppBar } from '../components/layout/AppBar';
import { Toggle } from '../components/ui/Toggle';
import { useTranslation } from '../i18n/useTranslation';
import { useToastStore } from '../store/toastStore';
import type { NotificationSettingsState } from '../types/chat';

const STORAGE_KEY = 'verdant_notifications';

const DEFAULT_SETTINGS: NotificationSettingsState = {
  messagesEnabled: true,
  messagesSound: true,
  messagesVibrate: true,
  groupsEnabled: true,
  groupsSound: true,
  groupsVibrate: false,
  callRingtone: 'Verdant Chime',
};

function readInitial(): NotificationSettingsState {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<NotificationSettingsState>) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const NotificationSettings: React.FC = () => {
  const { t } = useTranslation();
  const showToast = useToastStore((s) => s.showToast);
  const [settings, setSettings] = useState<NotificationSettingsState>(readInitial);

  const update = async <K extends keyof NotificationSettingsState>(
    key: K,
    value: NotificationSettingsState[K]
  ) => {
    if (
      (key === 'messagesEnabled' || key === 'groupsEnabled') &&
      value === true &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'default'
    ) {
      await Notification.requestPermission().catch(() => {});
    }

    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
    showToast(t.settings.profileSaved, 'success');
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F1] dark:bg-[#0B141A]">
      <AppBar title={t.settings.notificationsTitle} backTo="/settings" />

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 p-4">
        <section className="divide-y divide-black/5 rounded-2xl bg-white shadow-sm dark:divide-white/10 dark:bg-[#111B21]">
          <div className="px-4 pt-4 pb-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#006D2F] dark:text-[#25D366]">
              {t.settings.messagesSection}
            </h2>
          </div>
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.settings.showNotifications}
            </span>
            <Toggle
              checked={settings.messagesEnabled}
              onChange={(v) => void update('messagesEnabled', v)}
              ariaLabel={`${t.settings.messagesSection} ${t.settings.showNotifications}`}
            />
          </div>
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.settings.sound}
            </span>
            <Toggle
              checked={settings.messagesSound}
              onChange={(v) => void update('messagesSound', v)}
              ariaLabel={`${t.settings.messagesSection} ${t.settings.sound}`}
            />
          </div>
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.settings.vibrate}
            </span>
            <Toggle
              checked={settings.messagesVibrate}
              onChange={(v) => void update('messagesVibrate', v)}
              ariaLabel={`${t.settings.messagesSection} ${t.settings.vibrate}`}
            />
          </div>
        </section>

        <section className="divide-y divide-black/5 rounded-2xl bg-white shadow-sm dark:divide-white/10 dark:bg-[#111B21]">
          <div className="px-4 pt-4 pb-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#006D2F] dark:text-[#25D366]">
              {t.settings.groupsSection}
            </h2>
          </div>
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.settings.showNotifications}
            </span>
            <Toggle
              checked={settings.groupsEnabled}
              onChange={(v) => void update('groupsEnabled', v)}
              ariaLabel={`${t.settings.groupsSection} ${t.settings.showNotifications}`}
            />
          </div>
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.settings.sound}
            </span>
            <Toggle
              checked={settings.groupsSound}
              onChange={(v) => void update('groupsSound', v)}
              ariaLabel={`${t.settings.groupsSection} ${t.settings.sound}`}
            />
          </div>
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.settings.vibrate}
            </span>
            <Toggle
              checked={settings.groupsVibrate}
              onChange={(v) => void update('groupsVibrate', v)}
              ariaLabel={`${t.settings.groupsSection} ${t.settings.vibrate}`}
            />
          </div>
        </section>

        <section className="rounded-2xl bg-white p-4 shadow-sm dark:bg-[#111B21]">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[#006D2F] dark:text-[#25D366]">
            {t.settings.callsSection}
          </h2>
          <div className="mt-3 flex items-center justify-between gap-4">
            <label htmlFor="ringtone-select" className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.settings.ringtone}
            </label>
            <select
              id="ringtone-select"
              value={settings.callRingtone}
              onChange={(e) =>
                void update(
                  'callRingtone',
                  e.target.value as NotificationSettingsState['callRingtone']
                )
              }
              className="min-h-[40px] rounded-lg border border-[#6C7B6B]/30 bg-[#FFF8F1] px-3 text-sm text-[#1E1B17] dark:border-white/15 dark:bg-[#202C33] dark:text-[#F7F0E7]"
            >
              <option value="Verdant Chime">Verdant Chime</option>
              <option value="Soft Bell">Soft Bell</option>
              <option value="Classic Pulse">Classic Pulse</option>
              <option value="Silent">Silent</option>
            </select>
          </div>
        </section>
      </main>
    </div>
  );
};
