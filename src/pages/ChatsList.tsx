import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChatListPane } from '../components/chat/ChatListPane';
import { DesktopShell } from '../components/layout/DesktopShell';
import { ThemeModal } from '../components/modals/ThemeModal';
import { EmptyState } from '../components/ui/EmptyState';
import { useRealtime } from '../hooks/useRealtime';
import { useTranslation } from '../i18n/useTranslation';
import { conversationService } from '../services/conversationService';
import { profileService } from '../services/profileService';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import type { ThemeMode } from '../types/chat';

export const ChatsList: React.FC = () => {
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const [themeModalOpen, setThemeModalOpen] = useState(false);

  useRealtime();

  const { data: conversations = [] } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => conversationService.listConversations(userId!),
    enabled: Boolean(userId),
  });

  useEffect(() => {
    const unread = conversations.reduce((sum, c) => sum + c.unread_count, 0);
    document.title = unread > 0 ? `(${unread}) ${t.appName}` : t.appName;
    return () => {
      document.title = t.appName;
    };
  }, [conversations, t.appName]);

  const handleSelectTheme = async (next: ThemeMode) => {
    setTheme(next);
    if (userId) {
      await profileService.updateMyProfile(userId, { theme: next }).catch(() => {});
    }
  };

  return (
    <>
      <DesktopShell
        leftPane={<ChatListPane onOpenThemeModal={() => setThemeModalOpen(true)} />}
        rightPane={
          <div className="flex h-full flex-col items-center justify-center bg-[#FFF8F1] p-8 text-center dark:bg-[#222E35]">
            <EmptyState
              variant="messages"
              title={t.appName}
              subtitle={t.tagline}
            />
          </div>
        }
      />
      <ThemeModal
        open={themeModalOpen}
        currentTheme={theme}
        onSelect={(mode) => void handleSelectTheme(mode)}
        onClose={() => setThemeModalOpen(false)}
      />
    </>
  );
};
