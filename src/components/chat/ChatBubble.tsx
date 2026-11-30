import React, { useEffect, useRef, useState } from 'react';
import {
  Ban,
  ChevronDown,
  Copy,
  ExternalLink,
  FileText,
  Forward,
  MapPin,
  Pause,
  Play,
  Reply,
  Star,
  Trash2,
} from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import type { Message } from '../../types/chat';
import {
  buildGoogleMapsUrl,
  canDeleteForEveryone,
  computeMessageTickState,
  formatDurationSeconds,
  formatTimeShort,
  parseLocationContent,
} from '../../utils/chatLogic';
import { TickIcon } from './TickIcon';

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '🙏', '🔥'];

function renderHighlightedText(text: string, query?: string): React.ReactNode {
  const clean = query?.trim();
  if (!clean) return text;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  if (parts.length <= 1) return text;
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="rounded bg-amber-300/75 px-0.5 text-[#1E1B17] dark:bg-amber-400/40 dark:text-white"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

interface ChatBubbleProps {
  message: Message;
  isOwn: boolean;
  isGroup?: boolean;
  currentUserId: string;
  readReceiptsEnabled: boolean;
  isFirstInBurst: boolean;
  highlightQuery?: string;
  onReply: (message: Message) => void;
  onForward: (message: Message) => void;
  onReact: (messageId: string, emoji: string) => void;
  onCopy: (text: string) => void;
  onToggleStar: (messageId: string) => void;
  onDelete: (messageId: string, scope: 'me' | 'everyone') => void;
  onMediaClick?: (message: Message) => void;
}

const SENDER_COLORS = [
  'text-[#006D2F] dark:text-[#25D366]',
  'text-[#1C695F] dark:text-[#5EEAD4]',
  'text-[#B45309] dark:text-[#FBBF24]',
  'text-[#7C3AED] dark:text-[#C4B5FD]',
];

function pickSenderColor(senderId: string): string {
  let sum = 0;
  for (let i = 0; i < senderId.length; i++) sum += senderId.charCodeAt(i);
  return SENDER_COLORS[sum % SENDER_COLORS.length];
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({
  message,
  isOwn,
  isGroup = false,
  currentUserId,
  readReceiptsEnabled,
  isFirstInBurst,
  highlightQuery,
  onReply,
  onForward,
  onReact,
  onCopy,
  onToggleStar,
  onDelete,
  onMediaClick,
}) => {
  const { t, lang } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const tickState = computeMessageTickState(
    message.statuses,
    message.sender_id,
    currentUserId,
    readReceiptsEnabled
  );

  const allowDeleteForEveryone = isOwn && !message.is_deleted_for_all && canDeleteForEveryone(message.created_at);

  const toggleVoicePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlayingAudio) {
      audio.pause();
      setIsPlayingAudio(false);
    } else {
      void audio.play().catch(() => setIsPlayingAudio(false));
      setIsPlayingAudio(true);
    }
  };

  const bubbleTail = isFirstInBurst
    ? isOwn
      ? 'rounded-lg rounded-ee-none'
      : 'rounded-lg rounded-es-none'
    : 'rounded-lg';

  const bubbleBg = isOwn
    ? 'bg-[#DCF8C6] text-[#1E1B17] dark:bg-[#005C4B] dark:text-[#F7F0E7]'
    : 'bg-white text-[#1E1B17] dark:bg-[#202C33] dark:text-[#F7F0E7]';

  const hasUrdu = /[\u0600-\u06FF]/.test(message.content ?? '');

  return (
    <div
      className={`group flex w-full ${isOwn ? 'justify-end' : 'justify-start'} ${
        isFirstInBurst ? 'mt-2' : 'mt-1'
      }`}
    >
      <div
        className={`relative max-w-[78%] px-3 py-2 shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] md:max-w-[65%] ${bubbleTail} ${bubbleBg}`}
      >
        {!isOwn && isGroup && isFirstInBurst && message.sender && (
          <p className={`mb-0.5 text-xs font-semibold ${pickSenderColor(message.sender_id)}`}>
            {message.sender.full_name}
          </p>
        )}

        {message.reply_to && !message.is_deleted_for_all && (
          <div className="mb-1.5 rounded-md bg-black/5 px-2.5 py-1.5 pe-7 text-xs dark:bg-white/10">
            <p className="font-semibold text-[#006D2F] dark:text-[#25D366]">
              {message.reply_to.sender_name || t.common.you}
            </p>
            <p dir="auto" className="truncate text-[#3C4A3D] dark:text-[#D1D7DB]">
              {message.reply_to.type === 'location'
                ? `📍 ${parseLocationContent(message.reply_to.content)?.name || t.chats.locationLabel}`
                : message.reply_to.type === 'sticker'
                  ? `✨ ${message.reply_to.content || t.chats.stickerLabel}`
                  : message.reply_to.content || `[${message.reply_to.type}]`}
            </p>
          </div>
        )}

        {message.is_deleted_for_all ? (
          <div className="flex items-center gap-1.5 text-sm italic text-[#6C7B6B] dark:text-[#8696A0]">
            <Ban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.chats.deletedMessage}</span>
          </div>
        ) : (
          <>
            {message.type === 'image' && message.media_url && (
              <button
                type="button"
                onClick={() => onMediaClick?.(message)}
                className="mb-1.5 block overflow-hidden rounded-md focus-visible:outline-2 focus-visible:outline-[#006D2F]"
              >
                <img
                  src={message.media_url}
                  alt={message.content || t.chats.photoLabel}
                  referrerPolicy="no-referrer"
                  className="max-h-64 w-full rounded-md object-cover"
                />
              </button>
            )}

            {message.type === 'video' && message.media_url && (
              <div className="relative mb-1.5 overflow-hidden rounded-md bg-black">
                {videoPlaying ? (
                  <video
                    src={message.media_url}
                    controls
                    autoPlay
                    playsInline
                    className="max-h-64 w-full rounded-md"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setVideoPlaying(true)}
                    aria-label={`Play ${t.chats.videoLabel}`}
                    className="relative block w-full focus-visible:outline-2 focus-visible:outline-[#25D366]"
                  >
                    <video
                      src={message.media_url}
                      preload="metadata"
                      muted
                      playsInline
                      className="max-h-64 w-full rounded-md object-cover opacity-90"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/70 text-white shadow-lg">
                        <Play className="h-5 w-5 ms-0.5 fill-white" />
                      </span>
                    </span>
                  </button>
                )}
              </div>
            )}

            {message.type === 'document' && message.media_url && (
              <a
                href={message.media_url}
                download
                className="mb-1.5 flex items-center gap-2.5 rounded-md bg-black/5 p-2.5 text-sm hover:bg-black/10 dark:bg-white/10"
              >
                <FileText className="h-6 w-6 shrink-0 text-[#075E54] dark:text-[#25D366]" aria-hidden="true" />
                <span className="truncate font-medium">{message.content || t.chats.documentLabel}</span>
              </a>
            )}

            {message.type === 'audio' && message.media_url && (
              <div className="flex min-w-[200px] items-center gap-2.5 py-1">
                <audio
                  ref={audioRef}
                  src={message.media_url}
                  onEnded={() => {
                    setIsPlayingAudio(false);
                    setAudioProgress(0);
                  }}
                  onTimeUpdate={(e) => {
                    const el = e.currentTarget;
                    if (el.duration) {
                      setAudioProgress((el.currentTime / el.duration) * 100);
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={toggleVoicePlay}
                  aria-label={isPlayingAudio ? 'Pause voice note' : 'Play voice note'}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#006D2F] text-white dark:bg-[#25D366] dark:text-[#0B141A]"
                >
                  {isPlayingAudio ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ms-0.5" />}
                </button>
                <div className="flex flex-1 flex-col gap-1">
                  <div className="flex items-center gap-0.5">
                    {[12, 20, 14, 24, 18, 10, 22, 16, 12, 20, 14, 18, 12, 22, 14, 10].map((h, i) => (
                      <span
                        key={i}
                        style={{ height: `${h}px` }}
                        className={`w-1 rounded-full transition-colors ${
                          (i / 16) * 100 <= audioProgress
                            ? 'bg-[#006D2F] dark:bg-[#25D366]'
                            : 'bg-[#6C7B6B]/40 dark:bg-white/25'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-[#3C4A3D] tabular-nums dark:text-[#8696A0]">
                    {formatDurationSeconds(message.voice_duration ?? 0)}
                  </span>
                </div>
              </div>
            )}

            {message.type === 'location' && (() => {
              const loc = parseLocationContent(message.content);
              const mapsHref = loc ? buildGoogleMapsUrl(loc) : 'https://maps.google.com/';
              const hasCoords =
                typeof loc?.lat === 'number' &&
                typeof loc?.lng === 'number' &&
                (loc.lat !== 0 || loc.lng !== 0);
              return (
                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mb-1 block min-w-[210px] overflow-hidden rounded-lg border border-black/10 bg-[#F0F7F3] transition hover:brightness-95 dark:border-white/10 dark:bg-[#111B21]"
                >
                  <div className="relative h-24 w-full overflow-hidden bg-[#DDF0E4] dark:bg-[#132229]">
                    <svg viewBox="0 0 320 110" className="h-full w-full object-cover" aria-hidden="true">
                      <rect width="320" height="110" className="fill-[#DDF0E4] dark:fill-[#132229]" />
                      <path
                        d="M0 28 L320 48 M0 82 L320 64 M70 0 L105 110 M220 0 L195 110"
                        className="stroke-white/80 dark:stroke-white/10"
                        strokeWidth="7"
                        fill="none"
                      />
                      <path
                        d="M0 55 L320 55 M150 0 L150 110"
                        className="stroke-[#C3E2CF] dark:stroke-white/15"
                        strokeWidth="10"
                        fill="none"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#006D2F] text-white shadow-md dark:bg-[#25D366] dark:text-[#0B141A]">
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                  <div className="px-2.5 py-2">
                    <p className="truncate text-sm font-semibold text-[#1E1B17] dark:text-[#F7F0E7]">
                      {loc?.name || t.chats.locationLabel}
                    </p>
                    {hasCoords && (
                      <p className="mt-0.5 text-[11px] text-[#3C4A3D] tabular-nums dark:text-[#8696A0]">
                        {loc!.lat!.toFixed(5)}, {loc!.lng!.toFixed(5)}
                      </p>
                    )}
                    <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#006D2F] dark:text-[#25D366]">
                      <span>{t.conversation.openInMaps}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </div>
                  </div>
                </a>
              );
            })()}

            {message.type === 'sticker' && (
              <div
                className="py-1 pe-6 text-5xl leading-none select-none"
                aria-label={t.chats.stickerLabel}
              >
                {message.content || '✨'}
              </div>
            )}

            {message.content &&
              message.type !== 'document' &&
              message.type !== 'location' &&
              message.type !== 'sticker' && (
                <p
                  dir="auto"
                  className={`whitespace-pre-wrap break-words pe-8 text-[15px] leading-relaxed ${
                    hasUrdu ? 'font-[var(--font-urdu)] leading-[1.95]' : ''
                  }`}
                >
                  {renderHighlightedText(message.content, highlightQuery)}
                </p>
              )}
          </>
        )}

        {message.reactions && Object.keys(message.reactions).length > 0 && !message.is_deleted_for_all && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {Object.entries(message.reactions).map(([emoji, users]) => {
              if (!Array.isArray(users) || users.length === 0) return null;
              const mine = users.includes(currentUserId);
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onReact(message.id, emoji)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition ${
                    mine
                      ? 'border-[#006D2F]/40 bg-[#D1E7DD] text-[#006D2F] dark:border-[#25D366]/50 dark:bg-[#006D2F]/35 dark:text-[#6EE7B7]'
                      : 'border-black/10 bg-black/5 text-[#1E1B17] hover:bg-black/10 dark:border-white/15 dark:bg-white/10 dark:text-[#F7F0E7]'
                  }`}
                >
                  <span>{emoji}</span>
                  <span className="tabular-nums font-medium">{users.length}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-1 flex items-center justify-end gap-1.5">
          {message.starred && (
            <Star className="h-3 w-3 fill-amber-500 text-amber-500" aria-label="Starred" />
          )}
          <span className="text-[11px] text-[#3C4A3D]/80 tabular-nums dark:text-[#8696A0]">
            {formatTimeShort(message.created_at, lang)}
          </span>
          {tickState && <TickIcon state={tickState} />}
        </div>

        {/* Message actions menu trigger */}
        {!message.is_deleted_for_all && (
          <div ref={menuRef} className="absolute end-1.5 top-1.5">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Message options"
              className={`flex h-6 w-6 items-center justify-center rounded-full bg-black/5 transition hover:opacity-100 focus:opacity-100 dark:bg-white/10 ${
                menuOpen
                  ? 'opacity-100'
                  : 'opacity-70 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100'
              }`}
            >
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute end-0 top-7 z-30 min-w-[205px] overflow-hidden rounded-xl border border-black/10 bg-white py-1 shadow-lg dark:border-white/10 dark:bg-[#233138]"
              >
                <div className="flex items-center justify-between gap-1 border-b border-black/5 px-2.5 py-1.5 dark:border-white/10">
                  {QUICK_REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onReact(message.id, emoji);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-base transition hover:scale-110 hover:bg-[#F5F6F6] dark:hover:bg-white/10"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onReply(message);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-start text-sm text-[#1E1B17] hover:bg-[#F5F6F6] dark:text-[#F7F0E7] dark:hover:bg-white/10"
                >
                  <Reply className="h-4 w-4" aria-hidden="true" />
                  <span>{t.conversation.reply}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onForward(message);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-start text-sm text-[#1E1B17] hover:bg-[#F5F6F6] dark:text-[#F7F0E7] dark:hover:bg-white/10"
                >
                  <Forward className="h-4 w-4" aria-hidden="true" />
                  <span>{t.conversation.forward}</span>
                </button>
                {message.content && message.type !== 'sticker' && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      if (message.type === 'location') {
                        const loc = parseLocationContent(message.content);
                        onCopy(loc ? buildGoogleMapsUrl(loc) : 'https://maps.google.com/');
                      } else {
                        onCopy(message.content!);
                      }
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-start text-sm text-[#1E1B17] hover:bg-[#F5F6F6] dark:text-[#F7F0E7] dark:hover:bg-white/10"
                  >
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>{t.conversation.copy}</span>
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleStar(message.id);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-start text-sm text-[#1E1B17] hover:bg-[#F5F6F6] dark:text-[#F7F0E7] dark:hover:bg-white/10"
                >
                  <Star className="h-4 w-4" aria-hidden="true" />
                  <span>{message.starred ? t.conversation.unstar : t.conversation.star}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(message.id, 'me');
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-start text-sm text-[#BA1A1A] hover:bg-[#BA1A1A]/10 dark:text-red-400"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.conversation.deleteForMe}</span>
                </button>
                {allowDeleteForEveryone && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(message.id, 'everyone');
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-start text-sm text-[#BA1A1A] hover:bg-[#BA1A1A]/10 dark:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t.conversation.deleteForEveryone}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
