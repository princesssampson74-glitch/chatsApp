import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AppBar } from '../components/layout/AppBar';
import { Avatar } from '../components/ui/Avatar';
import { Toggle } from '../components/ui/Toggle';
import { useTranslation } from '../i18n/useTranslation';
import { profileService } from '../services/profileService';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import type { ProfileVisibilityScope, VisibilityScope } from '../types/chat';

export const PrivacySettings: React.FC = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const profile = useAuthStore((s) => s.profile);
  const showToast = useToastStore((s) => s.showToast);

  const { data: blockedList = [] } = useQuery({
    queryKey: ['blocked-users'],
    queryFn: () => profileService.listBlockedUsers(userId!),
    enabled: Boolean(userId),
  });

  const updateField = async (patch: Record<string, unknown>) => {
    if (!userId) return;
    try {
      await profileService.updateMyProfile(userId, patch);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleUnblock = async (targetId: string) => {
    if (!userId) return;
    await profileService.unblockUser(userId, targetId);
    await queryClient.invalidateQueries({ queryKey: ['blocked-users'] });
  };

  const scopeOptions: Array<{ value: VisibilityScope; label: string }> = [
    { value: 'everyone', label: t.settings.everyone },
    { value: 'contacts', label: t.settings.myContacts },
    { value: 'nobody', label: t.settings.nobody },
  ];

  const profileScopeOptions: Array<{ value: ProfileVisibilityScope; label: string }> = [
    { value: 'everyone', label: t.settings.everyone },
    { value: 'contacts', label: t.settings.myContacts },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F1] dark:bg-[#0B141A]">
      <AppBar title={t.settings.privacyTitle} backTo="/settings" />

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 p-4">
        <section className="divide-y divide-black/5 rounded-2xl bg-white shadow-sm dark:divide-white/10 dark:bg-[#111B21]">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <label htmlFor="last-seen-select" className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.settings.lastSeen}
            </label>
            <select
              id="last-seen-select"
              value={profile?.last_seen_visibility ?? 'everyone'}
              onChange={(e) =>
                void updateField({ last_seen_visibility: e.target.value as VisibilityScope })
              }
              className="min-h-[40px] rounded-lg border border-[#6C7B6B]/30 bg-[#FFF8F1] px-3 text-sm text-[#1E1B17] dark:border-white/15 dark:bg-[#202C33] dark:text-[#F7F0E7]"
            >
              {scopeOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <label htmlFor="avatar-vis-select" className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.settings.profilePhoto}
            </label>
            <select
              id="avatar-vis-select"
              value={profile?.avatar_visibility ?? 'everyone'}
              onChange={(e) =>
                void updateField({ avatar_visibility: e.target.value as ProfileVisibilityScope })
              }
              className="min-h-[40px] rounded-lg border border-[#6C7B6B]/30 bg-[#FFF8F1] px-3 text-sm text-[#1E1B17] dark:border-white/15 dark:bg-[#202C33] dark:text-[#F7F0E7]"
            >
              {profileScopeOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <label htmlFor="about-vis-select" className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.settings.aboutPrivacy}
            </label>
            <select
              id="about-vis-select"
              value={profile?.about_visibility ?? 'everyone'}
              onChange={(e) =>
                void updateField({ about_visibility: e.target.value as ProfileVisibilityScope })
              }
              className="min-h-[40px] rounded-lg border border-[#6C7B6B]/30 bg-[#FFF8F1] px-3 text-sm text-[#1E1B17] dark:border-white/15 dark:bg-[#202C33] dark:text-[#F7F0E7]"
            >
              {profileScopeOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-start justify-between gap-4 px-4 py-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
                {t.settings.readReceipts}
              </p>
              <p className="text-xs leading-relaxed text-[#6C7B6B] dark:text-[#8696A0]">
                {t.settings.readReceiptsHelp}
              </p>
            </div>
            <Toggle
              checked={profile?.read_receipts_enabled ?? true}
              onChange={(next) => void updateField({ read_receipts_enabled: next })}
              ariaLabel={t.settings.readReceipts}
            />
          </div>
        </section>

        {/* Blocked Contacts */}
        <section className="rounded-2xl bg-white p-4 shadow-sm dark:bg-[#111B21]">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[#6C7B6B] dark:text-[#8696A0]">
            {t.settings.blockedContacts}
          </h2>
          {blockedList.length === 0 ? (
            <p className="mt-2 text-sm text-[#6C7B6B] dark:text-[#8696A0]">
              {t.settings.noBlockedContacts}
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-black/5 dark:divide-white/5">
              {blockedList.map((user) => (
                <li key={user.id} className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={user.full_name} src={user.avatar_url} size="sm" />
                    <span className="text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
                      {user.full_name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleUnblock(user.id)}
                    className="min-h-[38px] rounded-lg px-3 text-xs font-semibold text-[#006D2F] hover:bg-[#006D2F]/10 dark:text-[#25D366]"
                  >
                    {t.conversation.unblock}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
};
