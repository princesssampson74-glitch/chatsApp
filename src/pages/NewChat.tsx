import React, { useMemo, useState } from 'react';
import { Search, UserPlus, Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AppBar } from '../components/layout/AppBar';
import { BottomNav } from '../components/layout/BottomNav';
import { Avatar } from '../components/ui/Avatar';
import { EmptyState } from '../components/ui/EmptyState';
import { SearchBar } from '../components/ui/SearchBar';
import { SkeletonRow } from '../components/ui/SkeletonRow';
import { useTranslation } from '../i18n/useTranslation';
import { conversationService } from '../services/conversationService';
import { profileService } from '../services/profileService';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { groupContactsByLetter } from '../utils/chatLogic';

export const NewChat: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const showToast = useToastStore((s) => s.showToast);

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const { data: contacts = [], isLoading } = useQuery({
    queryKey: ['contacts'],
    queryFn: () => profileService.listContacts(userId!),
    enabled: Boolean(userId),
  });

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? contacts.filter(
          (c) =>
            c.full_name.toLowerCase().includes(q) ||
            (c.phone ?? '').includes(q) ||
            (c.email ?? '').toLowerCase().includes(q)
        )
      : contacts;
    return groupContactsByLetter(filtered);
  }, [contacts, query]);

  const handleOpenChat = async (targetUserId: string) => {
    if (!userId) return;
    try {
      const conv = await conversationService.openOrCreateDirectConversation(userId, targetUserId);
      navigate(`/chats/${conv.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start chat', 'error');
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F1] dark:bg-[#0B141A]">
      <AppBar
        backTo="/chats"
        title={t.chats.newChatTitle}
        subtitle={`${contacts.length} ${t.chats.contacts.toLowerCase()}`}
        rightSlot={
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label={t.common.search}
            className="flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/10"
          >
            <Search className="h-5 w-5" />
          </button>
        }
      />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col bg-white shadow-sm md:my-4 md:overflow-hidden md:rounded-2xl md:border md:border-black/5 dark:border-white/10 dark:bg-[#111B21]">
        {(searchOpen || query) && (
          <div className="border-b border-black/5 p-3 dark:border-white/10">
            <SearchBar value={query} onChange={setQuery} placeholder={t.chats.searchPlaceholder} />
          </div>
        )}

        <div className="divide-y divide-black/5 border-b border-black/5 dark:divide-white/5 dark:border-white/10">
          <button
            type="button"
            onClick={() => navigate('/groups/create')}
            className="flex min-h-[60px] w-full items-center gap-3.5 px-4 py-3 text-start hover:bg-[#F5F6F6] dark:hover:bg-[#202C33]"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366] text-white">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-sm font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.chats.newGroupAction}
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/contacts/add')}
            className="flex min-h-[60px] w-full items-center gap-3.5 px-4 py-3 text-start hover:bg-[#F5F6F6] dark:hover:bg-[#202C33]"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#075E54] text-white">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-sm font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
              {t.chats.newContactAction}
            </span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <p className="px-4 py-2.5 text-xs font-semibold text-[#6C7B6B] dark:text-[#8696A0]">
            {t.chats.contactsOnVerdant}
          </p>

          {isLoading ? (
            <SkeletonRow count={5} />
          ) : sections.length === 0 ? (
            <EmptyState
              title={t.chats.noSearchResults}
              subtitle={t.chats.emptySubtitle}
              variant="search"
            />
          ) : (
            sections.map((section) => (
              <div key={section.letter}>
                <div className="bg-[#FFF8F1] px-4 py-1 text-xs font-bold text-[#006D2F] dark:bg-[#0B141A] dark:text-[#25D366]">
                  {section.letter}
                </div>
                <ul className="divide-y divide-black/5 dark:divide-white/5">
                  {section.contacts.map((contact) => (
                    <li key={contact.id}>
                      <button
                        type="button"
                        onClick={() => void handleOpenChat(contact.id)}
                        className="flex min-h-[64px] w-full items-center gap-3.5 px-4 py-2.5 text-start hover:bg-[#F5F6F6] dark:hover:bg-[#202C33]"
                      >
                        <Avatar
                          name={contact.full_name}
                          src={contact.avatar_url}
                          size="md"
                          isOnline={contact.is_online}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-sm font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
                            {contact.full_name}
                          </p>
                          <p className="truncate text-xs text-[#6C7B6B] dark:text-[#8696A0]">
                            {contact.about}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      </main>

      <BottomNav className="md:hidden" />
    </div>
  );
};
