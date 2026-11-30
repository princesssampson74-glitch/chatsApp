import React, { useMemo, useState } from 'react';
import {
  Edit3,
  Moon,
  MoreVertical,
  Search,
  Settings as SettingsIcon,
  Users,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/useTranslation';
import { conversationService } from '../../services/conversationService';
import { useAuthStore } from '../../store/authStore';
import type { ChatFilterTab, ConversationSummary } from '../../types/chat';
import {
  filterConversations,
  formatTimeShort,
  parseLocationContent,
} from '../../utils/chatLogic';
import { AppBar } from '../layout/AppBar';
import { BottomNav } from '../layout/BottomNav';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import { SearchBar } from '../ui/SearchBar';
import { SkeletonRow } from '../ui/SkeletonRow';
import { TickIcon } from './TickIcon';

interface ChatListPaneProps {
  activeConversationId?: string;
  onOpenThemeModal?: () => void;
}

export const ChatListPane: React.FC<ChatListPaneProps> = ({
  activeConversationId,
  onOpenThemeModal,
}) => {
  const navigate = useNavigate();
  const { t, lang } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const profile = useAuthStore((s) => s.profile);

  const [tab, setTab] = useState<ChatFilterTab>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => conversationService.listConversations(userId!),
    enabled: Boolean(userId),
  });

  const filtered = useMemo(
    () => filterConversations(conversations, tab, searchQuery),
    [conversations, tab, searchQuery]
  );

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, c) => sum + c.unread_count, 0),
    [conversations]
  );

  const openConversation = (conv: ConversationSummary) => {
    if (conv.type === 'group') {
      navigate(`/groups/${conv.id}`);
    } else {
      navigate(`/chats/${conv.id}`);
    }
  };

  const renderPreview = (conv: ConversationSummary): string => {
    const msg = conv.last_message;
    if (!msg) return t.conversation.emptySubtitle;
    if (msg.is_deleted_for_all) return t.chats.deletedMessage;
    const prefix =
      conv.type === 'group' && msg.type !== 'system' && msg.sender
        ? `${msg.sender_id === userId ? t.common.you : msg.sender.full_name.split(' ')[0]}: `
        : '';
    if (msg.type === 'image') return `${prefix}📷 ${msg.content || t.chats.photoLabel}`;
    if (msg.type === 'video') return `${prefix}🎥 ${msg.content || t.chats.videoLabel}`;
    if (msg.type === 'audio') return `${prefix}🎤 ${t.chats.voiceLabel}`;
    if (msg.type === 'document') return `${prefix}📄 ${msg.content || t.chats.documentLabel}`;
    if (msg.type === 'sticker') return `${prefix}✨ ${msg.content || ''} ${t.chats.stickerLabel}`.trim();
    if (msg.type === 'location') {
      const loc = parseLocationContent(msg.content);
      return `${prefix}📍 ${loc?.name || t.chats.locationLabel}`;
    }
    return `${prefix}${msg.content ?? ''}`;
  };

  return (
    <div className="relative flex h-full flex-col bg-white dark:bg-[#111B21]">
      <AppBar
        title={t.chats.title}
        rightSlot={
          <div className="relative flex items-center gap-1">
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label={t.common.search}
              className="flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/10"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="More options"
              aria-expanded={menuOpen}
              className="flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/10"
            >
              <MoreVertical className="h-5 w-5" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute end-0 top-12 z-40 min-w-[190px] overflow-hidden rounded-xl border border-black/10 bg-white py-1 text-[#1E1B17] shadow-xl dark:border-white/10 dark:bg-[#233138] dark:text-[#F7F0E7]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/groups/create');
                  }}
                  className="flex min-h-[44px] w-full items-center gap-3 px-4 text-sm hover:bg-[#F5F6F6] dark:hover:bg-white/10"
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>{t.chats.newGroupAction}</span>
                </button>
                {onOpenThemeModal && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenThemeModal();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-sm hover:bg-[#F5F6F6] dark:hover:bg-white/10"
                  >
                    <Moon className="h-4 w-4" aria-hidden="true" />
                    <span>{t.settings.theme}</span>
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/settings');
                  }}
                  className="flex min-h-[44px] w-full items-center gap-3 px-4 text-sm hover:bg-[#F5F6F6] dark:hover:bg-white/10"
                >
                  <SettingsIcon className="h-4 w-4" aria-hidden="true" />
                  <span>{t.chats.settings}</span>
                </button>
              </div>
            )}
          </div>
        }
      />

      {/* Search + filter tabs */}
      <div className="space-y-2 border-b border-black/5 px-3 py-2.5 dark:border-white/10">
        {(searchOpen || searchQuery) && (
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder={t.chats.searchPlaceholder}
          />
        )}

        <div className="flex items-center gap-2" role="tablist" aria-label="Chat filters">
          {(
            [
              { id: 'all', label: t.chats.tabAll },
              { id: 'unread', label: t.chats.tabUnread },
              { id: 'groups', label: t.chats.tabGroups },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`min-h-[36px] rounded-full px-3.5 text-xs font-medium transition whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#D1E7DD] text-[#006D2F] dark:bg-[#006D2F]/40 dark:text-[#6EE7B7]'
                    : 'bg-[#F0F2F5] text-[#3C4A3D] hover:bg-[#E4E7EB] dark:bg-[#202C33] dark:text-[#8696A0]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <SkeletonRow count={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={searchQuery ? t.chats.noSearchResults : t.chats.emptyTitle}
            subtitle={t.chats.emptySubtitle}
            variant="chats"
            action={
              !searchQuery && (
                <Button onClick={() => navigate('/chats/new')}>
                  {t.chats.startNewChat}
                </Button>
              )
            }
          />
        ) : (
          <ul className="divide-y divide-black/5 dark:divide-white/5">
            {filtered.map((conv) => {
              const isActive = conv.id === activeConversationId;
              const lastMsg = conv.last_message;
              const isOwnLast = lastMsg?.sender_id === userId && lastMsg?.type !== 'system';
              const lastTick = isOwnLast
                ? lastMsg?.statuses?.every((s) => s.read_at) && profile?.read_receipts_enabled !== false
                  ? 'read'
                  : lastMsg?.statuses?.some((s) => s.delivered_at)
                    ? 'delivered'
                    : 'sent'
                : null;

              return (
                <li key={conv.id}>
                  <button
                    type="button"
                    onClick={() => openConversation(conv)}
                    className={`flex min-h-[72px] w-full items-center gap-3 px-4 py-3 text-start transition ${
                      isActive
                        ? 'bg-[#D1E7DD]/45 dark:bg-[#2A3942]'
                        : 'hover:bg-[#F5F6F6] dark:hover:bg-[#202C33]'
                    }`}
                  >
                    <Avatar
                      name={conv.title}
                      src={conv.avatar_url}
                      size="md"
                      isGroup={conv.type === 'group'}
                      isOnline={Boolean(conv.other_user?.is_online)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-display text-sm font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
                          {conv.title}
                        </span>
                        <span
                          className={`shrink-0 text-[11px] tabular-nums ${
                            conv.unread_count > 0
                              ? 'font-semibold text-[#006D2F] dark:text-[#25D366]'
                              : 'text-[#6C7B6B] dark:text-[#8696A0]'
                          }`}
                        >
                          {lastMsg ? formatTimeShort(lastMsg.created_at, lang) : ''}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-center gap-1">
                          {lastTick && <TickIcon state={lastTick} />}
                          <p dir="auto" className="truncate text-xs text-[#3C4A3D] dark:text-[#8696A0]">
                            {renderPreview(conv)}
                          </p>
                        </div>
                        <Badge count={conv.unread_count} />
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* New Chat FAB */}
      <button
        type="button"
        onClick={() => navigate('/chats/new')}
        aria-label={t.chats.startNewChat}
        className="absolute bottom-20 end-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_4px_10px_rgba(0,0,0,0.24)] transition hover:bg-[#1EC05B] active:scale-95 md:bottom-5"
      >
        <Edit3 className="h-6 w-6" aria-hidden="true" />
      </button>

      <BottomNav unreadTotal={unreadTotal} className="md:hidden" />
    </div>
  );
};
