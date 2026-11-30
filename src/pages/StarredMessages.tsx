import React from 'react';
import { ArrowUpRight, ExternalLink, FileText, MapPin, Star } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AppBar } from '../components/layout/AppBar';
import { EmptyState } from '../components/ui/EmptyState';
import { SkeletonRow } from '../components/ui/SkeletonRow';
import { useTranslation } from '../i18n/useTranslation';
import { messageService } from '../services/messageService';
import { buildGoogleMapsUrl, formatTimeShort, parseLocationContent } from '../utils/chatLogic';

export const StarredMessages: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, lang } = useTranslation();

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['starred-messages'],
    queryFn: () => messageService.listStarredMessages(),
  });

  const handleUnstar = async (messageId: string, conversationId: string) => {
    await messageService.toggleStarMessage(messageId, false);
    await queryClient.invalidateQueries({ queryKey: ['starred-messages'] });
    await queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F1] dark:bg-[#0B141A]">
      <AppBar title={t.starred.title} backTo="/settings" />

      <main className="mx-auto w-full max-w-2xl flex-1 p-4 pb-8">
        {isLoading ? (
          <div className="rounded-2xl bg-white p-4 dark:bg-[#111B21]">
            <SkeletonRow count={4} />
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 shadow-sm dark:bg-[#111B21]">
            <EmptyState
              variant="messages"
              title={t.starred.emptyTitle}
              subtitle={t.starred.emptySubtitle}
            />
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => {
              const { message, conversationId, conversationTitle, conversationType } = item;
              const targetPath =
                conversationType === 'group' ? `/groups/${conversationId}` : `/chats/${conversationId}`;
              return (
                <li
                  key={message.id}
                  className="rounded-2xl bg-white p-4 shadow-sm dark:bg-[#111B21]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#006D2F] dark:text-[#25D366]">
                        {conversationTitle}
                      </p>
                      <p className="text-[11px] text-[#6C7B6B] dark:text-[#8696A0]">
                        {message.sender?.full_name || t.common.you} ·{' '}
                        {formatTimeShort(message.created_at, lang)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleUnstar(message.id, conversationId)}
                      aria-label={t.conversation.unstar}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-amber-500 hover:bg-amber-500/10"
                    >
                      <Star className="h-4 w-4 fill-amber-500" />
                    </button>
                  </div>

                  <div className="mt-2.5">
                    {message.type === 'image' && message.media_url && (
                      <img
                        src={message.media_url}
                        alt={message.content || t.chats.photoLabel}
                        className="mb-2 max-h-40 rounded-lg object-cover"
                      />
                    )}
                    {message.type === 'document' && (
                      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
                        <FileText className="h-4 w-4 text-[#075E54] dark:text-[#25D366]" />
                        <span>{message.content || t.chats.documentLabel}</span>
                      </div>
                    )}
                    {message.type === 'location' && (() => {
                      const loc = parseLocationContent(message.content);
                      const href = loc ? buildGoogleMapsUrl(loc) : 'https://maps.google.com/';
                      return (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mb-2 inline-flex items-center gap-2 rounded-lg bg-[#D1E7DD]/50 px-3 py-2 text-xs font-medium text-[#006D2F] hover:underline dark:bg-[#006D2F]/25 dark:text-[#25D366]"
                        >
                          <MapPin className="h-4 w-4 shrink-0" />
                          <span>{loc?.name || t.chats.locationLabel}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      );
                    })()}
                    {message.type === 'sticker' && (
                      <div className="mb-1 py-1 text-4xl leading-none select-none" aria-label={t.chats.stickerLabel}>
                        {message.content || '✨'}
                      </div>
                    )}
                    {message.content &&
                      message.type !== 'document' &&
                      message.type !== 'location' &&
                      message.type !== 'sticker' && (
                        <p dir="auto" className="text-sm text-[#1E1B17] dark:text-[#F7F0E7]">
                          {message.content}
                        </p>
                      )}
                  </div>

                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => navigate(targetPath)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#006D2F] hover:bg-[#006D2F]/10 dark:text-[#25D366]"
                    >
                      <span>{t.starred.openChat}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 rtl:scale-x-[-1]" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
};
