import React, { useMemo, useState } from 'react';
import { Forward, Search, X } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '../../i18n/useTranslation';
import { conversationService } from '../../services/conversationService';
import { messageService } from '../../services/messageService';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import type { Message } from '../../types/chat';
import { Avatar } from '../ui/Avatar';

interface ForwardModalProps {
  message: Message | null;
  onClose: () => void;
}

export const ForwardModal: React.FC<ForwardModalProps> = ({ message, onClose }) => {
  const { t } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const showToast = useToastStore((s) => s.showToast);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [sendingId, setSendingId] = useState<string | null>(null);

  const { data: conversations = [] } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => conversationService.listConversations(userId!),
    enabled: Boolean(userId && message),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? conversations.filter((c) => c.title.toLowerCase().includes(q)) : conversations;
  }, [conversations, search]);

  if (!message) return null;

  const handleForward = async (targetConversationId: string) => {
    if (!userId || sendingId) return;
    setSendingId(targetConversationId);
    try {
      await messageService.forwardMessage(message, targetConversationId, userId);
      await queryClient.invalidateQueries({ queryKey: ['messages', targetConversationId] });
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
      showToast(t.conversation.forwardedToast, 'success');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to forward message', 'error');
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="forward-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 md:items-center md:p-4"
    >
      <div className="flex max-h-[82vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl md:rounded-2xl dark:bg-[#202C33]">
        <div className="flex items-center justify-between border-b border-black/10 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <Forward className="h-5 w-5 text-[#006D2F] dark:text-[#25D366]" aria-hidden="true" />
            <h2
              id="forward-modal-title"
              className="font-display text-base font-semibold text-[#1E1B17] dark:text-[#F7F0E7]"
            >
              {t.conversation.forwardTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#6C7B6B] hover:bg-black/5 dark:text-[#8696A0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-black/5 p-3 dark:border-white/10">
          <div className="flex items-center gap-2 rounded-xl bg-[#F0F2F5] px-3 py-2 dark:bg-[#111B21]">
            <Search className="h-4 w-4 text-[#6C7B6B]" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="w-full bg-transparent text-sm text-[#1E1B17] placeholder:text-[#6C7B6B] focus:outline-none dark:text-[#F7F0E7]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6C7B6B] dark:text-[#8696A0]">
              {t.chats.noSearchResults}
            </p>
          ) : (
            <ul className="divide-y divide-black/5 dark:divide-white/5">
              {filtered.map((conv) => (
                <li key={conv.id}>
                  <button
                    type="button"
                    disabled={Boolean(sendingId)}
                    onClick={() => void handleForward(conv.id)}
                    className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-start hover:bg-[#F5F6F6] disabled:opacity-50 dark:hover:bg-white/5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        name={conv.title}
                        src={conv.avatar_url}
                        size="sm"
                        isGroup={conv.type === 'group'}
                      />
                      <span className="truncate text-sm font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
                        {conv.title}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-[#006D2F] dark:text-[#25D366]">
                      {sendingId === conv.id ? '...' : t.conversation.forward}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
