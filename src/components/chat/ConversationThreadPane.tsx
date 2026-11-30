import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  BellOff,
  BrainCircuit,
  Download,
  Image as ImageIcon,
  Info,
  MoreVertical,
  Phone,
  Search,
  Trash2,
  User,
  Video,
  X,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useMessages } from '../../hooks/useMessages';
import { usePresence } from '../../hooks/usePresence';
import { sendTypingSignal, useRealtime } from '../../hooks/useRealtime';
import { useTranslation } from '../../i18n/useTranslation';
import { conversationService } from '../../services/conversationService';
import { groupService } from '../../services/groupService';
import { messageService } from '../../services/messageService';
import { profileService } from '../../services/profileService';
import { storageService } from '../../services/storageService';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { useToastStore } from '../../store/toastStore';
import type { LocationPayload, Message, PendingMediaItem } from '../../types/chat';
import { formatDateChip, formatLastSeen, formatLocationContent } from '../../utils/chatLogic';
import { AppBar } from '../layout/AppBar';
import { DeepThinkModal } from '../modals/DeepThinkModal';
import { ForwardModal } from '../modals/ForwardModal';
import { MediaPreviewModal } from '../modals/MediaPreviewModal';
import { WallpaperModal } from '../modals/WallpaperModal';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { SkeletonRow } from '../ui/SkeletonRow';
import { ChatBubble } from './ChatBubble';
import { MessageInput } from './MessageInput';
import { SystemChip } from './SystemChip';

interface ConversationThreadPaneProps {
  conversationId: string;
  mode: 'direct' | 'group';
}

export const ConversationThreadPane: React.FC<ConversationThreadPaneProps> = ({
  conversationId,
  mode,
}) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t, lang } = useTranslation();
  const userId = useAuthStore((s) => s.userId);
  const profile = useAuthStore((s) => s.profile);
  const wallpaper = useThemeStore((s) => s.wallpaper);
  const setWallpaper = useThemeStore((s) => s.setWallpaper);
  const showToast = useToastStore((s) => s.showToast);

  useRealtime(conversationId);
  const { typingUsers } = usePresence(conversationId);
  const { conversation, messages, isLoading, sendMessage, markRead } = useMessages(conversationId);

  const [draft, setDraft] = useState('');
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [pendingMedia, setPendingMedia] = useState<PendingMediaItem[]>([]);
  const [lightboxImage, setLightboxImage] = useState<Message | null>(null);
  const [forwardingMessage, setForwardingMessage] = useState<Message | null>(null);
  const [wallpaperModalOpen, setWallpaperModalOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const wallpaperClass =
    wallpaper === 'cream'
      ? 'chat-wallpaper-cream'
      : wallpaper === 'mint'
        ? 'chat-wallpaper-mint'
        : wallpaper === 'midnight'
          ? 'chat-wallpaper-midnight'
          : 'chat-wallpaper';

  const visibleMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) => {
      const contentMatch = (m.content ?? '').toLowerCase().includes(q);
      const senderMatch = (m.sender?.full_name ?? '').toLowerCase().includes(q);
      return contentMatch || senderMatch;
    });
  }, [messages, searchQuery]);

  const { data: blockedList = [] } = useQuery({
    queryKey: ['blocked-users'],
    queryFn: () => profileService.listBlockedUsers(userId!),
    enabled: Boolean(userId),
  });

  const isGroup = mode === 'group' || conversation?.type === 'group';
  const otherUser = conversation?.other_user;
  const isBlocked = useMemo(
    () => Boolean(otherUser && blockedList.some((b) => b.id === otherUser.id)),
    [otherUser, blockedList]
  );

  const hasUnreadIncoming = useMemo(
    () =>
      Boolean(
        userId &&
          messages.some(
            (m) =>
              m.sender_id !== userId &&
              m.type !== 'system' &&
              !m.statuses?.some((s) => s.recipient_id === userId && Boolean(s.read_at))
          )
      ),
    [messages, userId]
  );

  useEffect(() => {
    if (conversationId && userId && hasUnreadIncoming) {
      markRead();
    }
  }, [conversationId, userId, hasUnreadIncoming, markRead]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, conversationId]);

  const subtitle = useMemo(() => {
    if (typingUsers.length > 0) {
      return isGroup ? `${typingUsers[0]} ${t.common.typing}` : t.common.typing;
    }
    if (isGroup) {
      const count = conversation?.member_count ?? 1;
      return `${count} ${count === 1 ? t.common.member : t.common.members}`;
    }
    if (!otherUser) return '';
    return formatLastSeen(otherUser.is_online, otherUser.last_seen_at, lang);
  }, [typingUsers, isGroup, conversation?.member_count, otherUser, lang, t.common.member, t.common.members, t.common.typing]);

  const handleSendText = async () => {
    if (!draft.trim()) return;
    const text = draft;
    const replyId = replyingTo?.id ?? null;
    setDraft('');
    setReplyingTo(null);
    try {
      await sendMessage({
        type: 'text',
        content: text,
        reply_to_id: replyId,
      });
    } catch (err) {
      setDraft(text);
      showToast(err instanceof Error ? err.message : 'Message could not be sent', 'error');
    }
  };

  const handleSendVoice = async (blob: Blob, durationSec: number) => {
    if (!userId) return;
    try {
      const file = new File([blob], `voice-${Date.now()}.webm`, {
        type: blob.type || 'audio/webm',
      });
      const uploaded = await storageService.uploadFile('voice', file, userId);
      await sendMessage({
        type: 'audio',
        media_url: uploaded.url,
        media_type: uploaded.mimeType,
        media_size: uploaded.size,
        voice_duration: durationSec,
        reply_to_id: replyingTo?.id ?? null,
      });
      setReplyingTo(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Voice message failed', 'error');
    }
  };

  const handleSendMedia = async (items: PendingMediaItem[]) => {
    if (!userId) return;
    try {
      for (const item of items) {
        const uploaded = await storageService.uploadFile('media', item.file, userId);
        await sendMessage({
          type: item.type,
          content: item.caption || (item.type === 'document' ? item.name : null),
          media_url: uploaded.url,
          media_type: uploaded.mimeType,
          media_size: uploaded.size,
          reply_to_id: replyingTo?.id ?? null,
        });
      }
      setReplyingTo(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Media upload failed', 'error');
    }
  };

  const handleSendLocation = async (payload: LocationPayload) => {
    try {
      await sendMessage({
        type: 'location',
        content: formatLocationContent(payload),
        reply_to_id: replyingTo?.id ?? null,
      });
      setReplyingTo(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Location could not be sent', 'error');
    }
  };

  const handleSendSticker = async (sticker: string) => {
    try {
      await sendMessage({
        type: 'sticker',
        content: sticker,
        reply_to_id: replyingTo?.id ?? null,
      });
      setReplyingTo(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sticker could not be sent', 'error');
    }
  };

  const handleReact = async (messageId: string, emoji: string) => {
    try {
      await messageService.reactToMessage(messageId, emoji);
      await queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to react', 'error');
    }
  };

  const handleDeleteMessage = async (messageId: string, scope: 'me' | 'everyone') => {
    try {
      await messageService.deleteMessage(messageId, scope);
      await queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete message', 'error');
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(t.conversation.copied, 'success');
    } catch {
      showToast(t.conversation.copied, 'info');
    }
  };

  const handleToggleStar = async (messageId: string) => {
    await messageService.toggleStarMessage(messageId);
    await queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
    await queryClient.invalidateQueries({ queryKey: ['starred-messages'] });
  };

  const handleBlockToggle = async () => {
    if (!userId || !otherUser) return;
    if (isBlocked) {
      await profileService.unblockUser(userId, otherUser.id);
    } else {
      await profileService.blockUser(userId, otherUser.id);
    }
    await queryClient.invalidateQueries({ queryKey: ['blocked-users'] });
    setMenuOpen(false);
  };

  const handleClearChat = async () => {
    await conversationService.clearChat(conversationId);
    await queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
    await queryClient.invalidateQueries({ queryKey: ['conversations'] });
    setMenuOpen(false);
  };

  const handleMuteToggle = async () => {
    const next = !(conversation?.is_muted ?? false);
    await conversationService.setMuted(conversationId, next);
    await queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
    setMenuOpen(false);
  };

  const handleExitGroup = async () => {
    if (!userId || !conversation?.group_id) return;
    await groupService.removeOrExitMember(conversation.group_id, userId);
    await queryClient.invalidateQueries({ queryKey: ['conversations'] });
    navigate('/chats', { replace: true });
  };

  const handleHeaderTap = () => {
    if (isGroup && conversation?.group_id) {
      navigate(`/groups/${conversation.group_id}/info`);
    } else if (otherUser) {
      navigate(`/contacts/${otherUser.id}`);
    }
  };

  // Group messages by date chip
  let lastChip = '';

  return (
    <div className="relative flex h-full flex-col bg-[#ECE5DD] dark:bg-[#0B141A]">
      <AppBar
        backTo="/chats"
        hideBackOnDesktop
        leftSlot={
          <button
            type="button"
            onClick={handleHeaderTap}
            aria-label="View profile"
            className="rounded-full focus-visible:outline-2 focus-visible:outline-white"
          >
            <Avatar
              name={conversation?.title || 'Chat'}
              src={conversation?.avatar_url}
              size="sm"
              isGroup={isGroup}
              isOnline={Boolean(otherUser?.is_online)}
            />
          </button>
        }
        title={conversation?.title || t.chats.title}
        subtitle={subtitle}
        onTitleClick={handleHeaderTap}
        rightSlot={
          <div className="relative flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => {
                setSearchOpen((open) => {
                  if (open) setSearchQuery('');
                  return !open;
                });
              }}
              aria-label={t.common.search}
              title={t.conversation.searchInChat}
              className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10 sm:h-11 sm:w-11"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              aria-label={t.conversation.aiAssistTitle}
              title={t.conversation.aiAssistTitle}
              className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10 sm:h-11 sm:w-11"
            >
              <BrainCircuit className="h-5 w-5" aria-hidden="true" />
            </button>
            {!isGroup && otherUser && (
              <>
                <button
                  type="button"
                  onClick={() => navigate(`/call/${otherUser.id}?type=video`)}
                  aria-label={t.contactProfile.videoBtn}
                  title={t.contactProfile.videoBtn}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10 sm:h-11 sm:w-11"
                >
                  <Video className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/call/${otherUser.id}?type=voice`)}
                  aria-label={t.contactProfile.callBtn}
                  title={t.contactProfile.callBtn}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10 sm:h-11 sm:w-11"
                >
                  <Phone className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Conversation menu"
              className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10 sm:h-11 sm:w-11"
            >
              <MoreVertical className="h-5 w-5" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute end-0 top-12 z-40 min-w-[205px] overflow-hidden rounded-xl border border-black/10 bg-white py-1 text-[#1E1B17] shadow-xl dark:border-white/10 dark:bg-[#233138] dark:text-[#F7F0E7]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    handleHeaderTap();
                  }}
                  className="flex min-h-[44px] w-full items-center gap-3 px-4 text-sm hover:bg-[#F5F6F6] dark:hover:bg-white/10"
                >
                  {isGroup ? <Info className="h-4 w-4" /> : <User className="h-4 w-4" />}
                  <span>{isGroup ? t.conversation.groupInfo : t.conversation.viewContact}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setWallpaperModalOpen(true);
                  }}
                  className="flex min-h-[44px] w-full items-center gap-3 px-4 text-sm hover:bg-[#F5F6F6] dark:hover:bg-white/10"
                >
                  <ImageIcon className="h-4 w-4" />
                  <span>{t.conversation.wallpaperLabel}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleMuteToggle()}
                  className="flex min-h-[44px] w-full items-center gap-3 px-4 text-sm hover:bg-[#F5F6F6] dark:hover:bg-white/10"
                >
                  <BellOff className="h-4 w-4" />
                  <span>
                    {conversation?.is_muted
                      ? t.conversation.unmuteNotifications
                      : t.conversation.muteNotifications}
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleClearChat()}
                  className="flex min-h-[44px] w-full items-center gap-3 px-4 text-sm hover:bg-[#F5F6F6] dark:hover:bg-white/10"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>{t.conversation.clearChat}</span>
                </button>
                {!isGroup && otherUser && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleBlockToggle()}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-sm text-[#BA1A1A] hover:bg-[#BA1A1A]/10 dark:text-red-400"
                  >
                    <Ban className="h-4 w-4" />
                    <span>{isBlocked ? t.conversation.unblock : t.conversation.blockContact}</span>
                  </button>
                )}
                {isGroup && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleExitGroup()}
                    className="flex min-h-[44px] w-full items-center gap-3 px-4 text-sm text-[#BA1A1A] hover:bg-[#BA1A1A]/10 dark:text-red-400"
                  >
                    <Ban className="h-4 w-4" />
                    <span>{t.conversation.exitGroup}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        }
      />

      {searchOpen && (
        <div className="flex items-center gap-2 border-b border-black/10 bg-white px-3 py-2 dark:border-white/10 dark:bg-[#1F2C34]">
          <Search className="h-4 w-4 shrink-0 text-[#6C7B6B] dark:text-[#8696A0]" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.conversation.searchInChat}
            aria-label={t.conversation.searchInChat}
            className="min-w-0 flex-1 bg-transparent text-sm text-[#1E1B17] placeholder:text-[#6C7B6B] focus:outline-none dark:text-[#F7F0E7] dark:placeholder:text-[#8696A0]"
          />
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSearchOpen(false);
            }}
            aria-label={t.common.close}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6C7B6B] hover:bg-black/5 dark:text-[#8696A0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Timeline */}
      <div className={`${wallpaperClass} flex flex-1 flex-col overflow-y-auto px-3 py-3 md:px-6`}>
        {isLoading ? (
          <SkeletonRow count={5} />
        ) : visibleMessages.length === 0 ? (
          <EmptyState
            variant="messages"
            title={searchQuery.trim() ? t.conversation.noMatchInChat : t.conversation.emptyTitle}
            subtitle={searchQuery.trim() ? '' : t.conversation.emptySubtitle}
          />
        ) : (
          <div className="mx-auto flex w-full max-w-4xl flex-col pb-2">
            {visibleMessages.map((msg, idx) => {
              const chip = formatDateChip(msg.created_at, lang);
              const showChip = chip !== lastChip;
              lastChip = chip;

              const prev = visibleMessages[idx - 1];
              const isFirstInBurst =
                showChip || !prev || prev.sender_id !== msg.sender_id || prev.type === 'system';

              return (
                <React.Fragment key={msg.id}>
                  {showChip && <SystemChip text={chip} />}
                  {msg.type === 'system' ? (
                    <SystemChip text={msg.content || ''} />
                  ) : (
                    <ChatBubble
                      message={msg}
                      isOwn={msg.sender_id === userId}
                      isGroup={isGroup}
                      currentUserId={userId!}
                      readReceiptsEnabled={profile?.read_receipts_enabled ?? true}
                      isFirstInBurst={isFirstInBurst}
                      highlightQuery={searchQuery}
                      onReply={setReplyingTo}
                      onForward={setForwardingMessage}
                      onReact={(id, emoji) => void handleReact(id, emoji)}
                      onCopy={(txt) => void handleCopy(txt)}
                      onToggleStar={(id) => void handleToggleStar(id)}
                      onDelete={(id, scope) => void handleDeleteMessage(id, scope)}
                      onMediaClick={setLightboxImage}
                    />
                  )}
                </React.Fragment>
              );
            })}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Blocked banner or input composer */}
      {isBlocked ? (
        <div className="flex items-center justify-between gap-3 border-t border-black/10 bg-white px-4 py-3 text-sm dark:border-white/10 dark:bg-[#1F2C34]">
          <span className="text-[#3C4A3D] dark:text-[#D1D7DB]">
            {t.conversation.blockedBanner}
          </span>
          <Button variant="secondary" onClick={() => void handleBlockToggle()}>
            {t.conversation.unblock}
          </Button>
        </div>
      ) : (
        <MessageInput
          value={draft}
          onChange={setDraft}
          onSendText={handleSendText}
          onSendVoice={handleSendVoice}
          onSendLocation={handleSendLocation}
          onSendSticker={handleSendSticker}
          onFilesSelected={setPendingMedia}
          replyingTo={replyingTo}
          onCancelReply={() => setReplyingTo(null)}
          onTypingChange={(typing) => sendTypingSignal(conversationId, typing)}
        />
      )}

      {pendingMedia.length > 0 && (
        <MediaPreviewModal
          items={pendingMedia}
          onClose={() => setPendingMedia([])}
          onSend={handleSendMedia}
        />
      )}

      <DeepThinkModal
        open={aiOpen}
        messages={messages}
        onClose={() => setAiOpen(false)}
        onUseDraft={(text) => setDraft(text)}
      />

      <ForwardModal
        message={forwardingMessage}
        onClose={() => setForwardingMessage(null)}
      />

      <WallpaperModal
        open={wallpaperModalOpen}
        current={wallpaper}
        onSelect={setWallpaper}
        onClose={() => setWallpaperModalOpen(false)}
      />

      {lightboxImage && lightboxImage.media_url && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col bg-black/90 text-white"
        >
          <div className="flex h-14 items-center justify-between px-4">
            <span className="text-sm font-medium">
              {lightboxImage.sender?.full_name || conversation?.title}
            </span>
            <div className="flex items-center gap-1">
              <a
                href={lightboxImage.media_url}
                download
                aria-label="Download image"
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10"
              >
                <Download className="h-5 w-5" />
              </a>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label={t.common.close}
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div className="flex flex-1 items-center justify-center p-4">
            <img
              src={lightboxImage.media_url}
              alt={lightboxImage.content || t.chats.photoLabel}
              className="max-h-[80vh] max-w-full rounded-lg object-contain"
            />
          </div>
          {lightboxImage.content && (
            <p className="pb-6 text-center text-sm text-white/85">{lightboxImage.content}</p>
          )}
        </div>
      )}
    </div>
  );
};
