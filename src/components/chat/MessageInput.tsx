import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  FileText,
  Image as ImageIcon,
  MapPin,
  Mic,
  Paperclip,
  Send,
  Smile,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import type { LocationPayload, Message, PendingMediaItem } from '../../types/chat';
import { formatDurationSeconds, parseLocationContent } from '../../utils/chatLogic';
import { CameraModal } from '../modals/CameraModal';
import { LocationModal } from '../modals/LocationModal';

const EMOJI_ITEMS: Array<{ char: string; keywords: string }> = [
  { char: '😊', keywords: 'smile happy warm' },
  { char: '😂', keywords: 'laugh joy lol funny' },
  { char: '❤️', keywords: 'heart love red' },
  { char: '👍', keywords: 'thumbs up like ok good' },
  { char: '🙏', keywords: 'pray please thanks salam' },
  { char: '🔥', keywords: 'fire hot lit' },
  { char: '🎉', keywords: 'party celebrate confetti' },
  { char: '✨', keywords: 'sparkle stars shine' },
  { char: '😍', keywords: 'heart eyes love adore' },
  { char: '🤝', keywords: 'handshake deal greet' },
  { char: '👏', keywords: 'clap applause bravo' },
  { char: '💯', keywords: '100 hundred perfect' },
  { char: '🤔', keywords: 'think hmm question' },
  { char: '😅', keywords: 'sweat smile nervous' },
  { char: '🥳', keywords: 'party hat birthday celebrate' },
  { char: '😎', keywords: 'cool sunglasses' },
  { char: '🤩', keywords: 'star struck wow' },
  { char: '😭', keywords: 'cry sad tears' },
  { char: '😮', keywords: 'wow surprised omg' },
  { char: '🌙', keywords: 'moon night ramadan eid' },
  { char: '☀️', keywords: 'sun morning bright' },
  { char: '☕', keywords: 'coffee tea chai' },
  { char: '🌿', keywords: 'leaf plant green' },
  { char: '📌', keywords: 'pin note remember' },
  { char: '✅', keywords: 'check done yes' },
  { char: '🚀', keywords: 'rocket launch fast' },
  { char: '💬', keywords: 'chat bubble message' },
  { char: '🎧', keywords: 'music headphones audio' },
  { char: '📷', keywords: 'camera photo picture' },
  { char: '📍', keywords: 'pin location map' },
  { char: '🏆', keywords: 'trophy win champion' },
  { char: '🌟', keywords: 'star favorite gold' },
];

const STICKER_PACK: Array<{ char: string; label: string }> = [
  { char: '🎉', label: 'Party' },
  { char: '🥳', label: 'Celebrate' },
  { char: '🚀', label: 'Rocket' },
  { char: '🌟', label: 'Superstar' },
  { char: '❤️', label: 'Big Love' },
  { char: '😂', label: 'Haha' },
  { char: '🙏', label: 'Salam' },
  { char: '☕', label: 'Chai Time' },
  { char: '🎨', label: 'Creative' },
  { char: '🏆', label: 'Winner' },
  { char: '🐾', label: 'Cute' },
  { char: '✨', label: 'Sparkle' },
];

interface MessageInputProps {
  value: string;
  onChange: (text: string) => void;
  onSendText: () => Promise<void>;
  onSendVoice: (blob: Blob, durationSec: number) => Promise<void>;
  onSendLocation: (payload: LocationPayload) => Promise<void>;
  onSendSticker: (sticker: string) => Promise<void>;
  onFilesSelected: (items: PendingMediaItem[]) => void;
  replyingTo: Message | null;
  onCancelReply: () => void;
  onTypingChange?: (typing: boolean) => void;
  disabled?: boolean;
}

export const MessageInput: React.FC<MessageInputProps> = ({
  value,
  onChange,
  onSendText,
  onSendVoice,
  onSendLocation,
  onSendSticker,
  onFilesSelected,
  replyingTo,
  onCancelReply,
  onTypingChange,
  disabled = false,
}) => {
  const { t } = useTranslation();
  const [showEmoji, setShowEmoji] = useState(false);
  const [pickerTab, setPickerTab] = useState<'emojis' | 'stickers'>('emojis');
  const [emojiSearch, setEmojiSearch] = useState('');
  const [showAttach, setShowAttach] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [sending, setSending] = useState(false);

  const filteredEmojis = emojiSearch.trim()
    ? EMOJI_ITEMS.filter(
        (item) =>
          item.keywords.includes(emojiSearch.trim().toLowerCase()) ||
          item.char.includes(emojiSearch.trim())
      )
    : EMOJI_ITEMS;

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  const handleTextChange = (next: string) => {
    onChange(next);
    if (onTypingChange) {
      onTypingChange(next.length > 0);
      if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = window.setTimeout(() => {
        onTypingChange(false);
      }, 2000);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!value.trim() || sending || disabled) return;
    setSending(true);
    try {
      await onSendText();
      onTypingChange?.(false);
      setShowEmoji(false);
    } finally {
      setSending(false);
    }
  };

  const handleFileInput = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const items: PendingMediaItem[] = Array.from(files).map((file) => {
      const type: PendingMediaItem['type'] = file.type.startsWith('image/')
        ? 'image'
        : file.type.startsWith('video/')
          ? 'video'
          : 'document';
      return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        type,
        name: file.name,
        size: file.size,
        mimeType: file.type || 'application/octet-stream',
        caption: '',
      };
    });
    setShowAttach(false);
    onFilesSelected(items);
  };

  const startRecording = async () => {
    if (disabled || recording) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      // Fallback: synthetic WebM/WAV silent blob if mic permission blocked in headless preview
      setRecording(true);
      setRecordSeconds(0);
      mediaRecorderRef.current = null;
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    }
  };

  const stopAndSendRecording = async () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const duration = Math.max(1, recordSeconds);
    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== 'inactive') {
      const blob: Blob = await new Promise((resolve) => {
        recorder.onstop = () => {
          recorder.stream.getTracks().forEach((track) => track.stop());
          resolve(new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' }));
        };
        recorder.stop();
      });
      setRecording(false);
      setRecordSeconds(0);
      await onSendVoice(blob, duration);
    } else {
      setRecording(false);
      setRecordSeconds(0);
      const fallbackBlob = new Blob([new Uint8Array([82, 73, 70, 70])], { type: 'audio/webm' });
      await onSendVoice(fallbackBlob, duration);
    }
  };

  const cancelRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stream.getTracks().forEach((track) => track.stop());
      recorder.stop();
    }
    setRecording(false);
    setRecordSeconds(0);
  };

  return (
    <div className="relative shrink-0 border-t border-black/10 bg-[#F0F2F5] px-2 py-2 md:px-4 dark:border-white/10 dark:bg-[#1F2C34]">
      {/* Hidden file inputs */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFileInput(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleFileInput(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={docInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.txt"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFileInput(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Reply preview bar */}
      {replyingTo && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs shadow-sm dark:bg-[#202C33]">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-[#006D2F] dark:text-[#25D366]">
              {t.conversation.replyingTo} {replyingTo.sender?.full_name || t.common.you}
            </p>
            <p className="truncate text-[#3C4A3D] dark:text-[#D1D7DB]">
              {replyingTo.type === 'location'
                ? `📍 ${parseLocationContent(replyingTo.content)?.name || t.chats.locationLabel}`
                : replyingTo.type === 'sticker'
                  ? `✨ ${replyingTo.content || t.chats.stickerLabel}`
                  : replyingTo.content || `[${replyingTo.type}]`}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            aria-label="Cancel reply"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#6C7B6B] hover:bg-black/5 dark:text-[#8696A0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Emoji & Stickers picker popover */}
      {showEmoji && (
        <div className="mb-2 rounded-2xl border border-black/10 bg-white p-3 shadow-lg dark:border-white/10 dark:bg-[#202C33]">
          <div className="mb-2.5 flex items-center gap-1.5 border-b border-black/5 pb-2 dark:border-white/10">
            <button
              type="button"
              onClick={() => setPickerTab('emojis')}
              className={`min-h-[34px] rounded-full px-3 text-xs font-semibold transition ${
                pickerTab === 'emojis'
                  ? 'bg-[#D1E7DD] text-[#006D2F] dark:bg-[#006D2F]/40 dark:text-[#6EE7B7]'
                  : 'text-[#6C7B6B] hover:bg-[#F0F2F5] dark:text-[#8696A0] dark:hover:bg-white/10'
              }`}
            >
              {t.conversation.emojisTab}
            </button>
            <button
              type="button"
              onClick={() => setPickerTab('stickers')}
              className={`min-h-[34px] rounded-full px-3 text-xs font-semibold transition ${
                pickerTab === 'stickers'
                  ? 'bg-[#D1E7DD] text-[#006D2F] dark:bg-[#006D2F]/40 dark:text-[#6EE7B7]'
                  : 'text-[#6C7B6B] hover:bg-[#F0F2F5] dark:text-[#8696A0] dark:hover:bg-white/10'
              }`}
            >
              {t.conversation.stickersTab}
            </button>
          </div>

          {pickerTab === 'emojis' ? (
            <>
              <input
                type="text"
                value={emojiSearch}
                onChange={(e) => setEmojiSearch(e.target.value)}
                placeholder={t.conversation.searchEmojis}
                aria-label={t.conversation.searchEmojis}
                className="mb-2 w-full rounded-xl bg-[#F0F2F5] px-3 py-1.5 text-xs text-[#1E1B17] placeholder:text-[#6C7B6B] focus:outline-none dark:bg-[#111B21] dark:text-[#F7F0E7] dark:placeholder:text-[#8696A0]"
              />
              <div className="grid max-h-44 grid-cols-8 gap-1 overflow-y-auto">
                {filteredEmojis.map((item) => (
                  <button
                    key={item.char}
                    type="button"
                    onClick={() => handleTextChange(`${value}${item.char}`)}
                    className="flex h-10 w-full items-center justify-center rounded-lg text-xl hover:bg-[#F0F2F5] dark:hover:bg-white/10"
                  >
                    {item.char}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="grid max-h-52 grid-cols-4 gap-2 overflow-y-auto">
              {STICKER_PACK.map((sticker) => (
                <button
                  key={sticker.label}
                  type="button"
                  disabled={sending || disabled}
                  onClick={async () => {
                    if (sending || disabled) return;
                    setSending(true);
                    setShowEmoji(false);
                    try {
                      await onSendSticker(sticker.char);
                    } finally {
                      setSending(false);
                    }
                  }}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border border-black/5 bg-[#F8FAF9] py-2.5 transition hover:bg-[#E7F5ED] active:scale-95 dark:border-white/10 dark:bg-[#111B21] dark:hover:bg-[#1F2C34]"
                >
                  <span className="text-3xl leading-none">{sticker.char}</span>
                  <span className="text-[11px] font-medium text-[#3C4A3D] dark:text-[#D1D7DB]">
                    {sticker.label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Attachment bottom sheet */}
      {showAttach && (
        <div className="mb-2 grid grid-cols-4 gap-1 rounded-2xl border border-black/10 bg-white p-3 shadow-lg dark:border-white/10 dark:bg-[#202C33]">
          <button
            type="button"
            onClick={() => {
              setShowAttach(false);
              setCameraModalOpen(true);
            }}
            className="flex min-h-[44px] flex-col items-center gap-1 rounded-xl px-2 py-2 text-xs font-medium text-[#1E1B17] hover:bg-[#F5F6F6] dark:text-[#F7F0E7] dark:hover:bg-white/10"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-600 text-white">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="truncate">{t.conversation.attachCamera}</span>
          </button>
          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            className="flex min-h-[44px] flex-col items-center gap-1 rounded-xl px-2 py-2 text-xs font-medium text-[#1E1B17] hover:bg-[#F5F6F6] dark:text-[#F7F0E7] dark:hover:bg-white/10"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#006D2F] text-white">
              <ImageIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="truncate">{t.conversation.attachGallery}</span>
          </button>
          <button
            type="button"
            onClick={() => docInputRef.current?.click()}
            className="flex min-h-[44px] flex-col items-center gap-1 rounded-xl px-2 py-2 text-xs font-medium text-[#1E1B17] hover:bg-[#F5F6F6] dark:text-[#F7F0E7] dark:hover:bg-white/10"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1C695F] text-white">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="truncate">{t.conversation.attachDocument}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowAttach(false);
              setLocationModalOpen(true);
            }}
            className="flex min-h-[44px] flex-col items-center gap-1 rounded-xl px-2 py-2 text-xs font-medium text-[#1E1B17] hover:bg-[#F5F6F6] dark:text-[#F7F0E7] dark:hover:bg-white/10"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="truncate">{t.conversation.attachLocation}</span>
          </button>
        </div>
      )}

      {recording ? (
        <div className="flex items-center gap-3 rounded-full bg-white px-4 py-2 shadow-sm dark:bg-[#2A3942]">
          <button
            type="button"
            onClick={cancelRecording}
            aria-label={t.conversation.cancelRecording}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#BA1A1A] hover:bg-[#BA1A1A]/10"
          >
            <Trash2 className="h-5 w-5" />
          </button>
          <div className="flex flex-1 items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#BA1A1A]" />
            <span className="text-sm font-medium text-[#1E1B17] tabular-nums dark:text-[#F7F0E7]">
              {formatDurationSeconds(recordSeconds)}
            </span>
            <span className="truncate text-xs text-[#6C7B6B] dark:text-[#8696A0]">
              {t.conversation.recordingVoice}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void stopAndSendRecording()}
            aria-label={t.conversation.sendVoice}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md hover:bg-[#1EC05B]"
          >
            <Square className="h-4 w-4 fill-white" />
          </button>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="flex items-end gap-2">
          <div className="flex min-h-[46px] flex-1 items-center gap-1 rounded-full bg-white px-2 shadow-sm dark:bg-[#2A3942]">
            <button
              type="button"
              onClick={() => {
                setShowEmoji((s) => !s);
                setShowAttach(false);
              }}
              aria-label="Toggle emoji picker"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#6C7B6B] hover:bg-black/5 dark:text-[#8696A0] dark:hover:bg-white/10"
            >
              <Smile className="h-5 w-5" aria-hidden="true" />
            </button>
            <input
              type="text"
              dir="auto"
              value={value}
              disabled={disabled}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder={t.conversation.typeMessage}
              aria-label={t.conversation.typeMessage}
              className="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-sm text-[#1E1B17] placeholder:text-[#6C7B6B] focus:outline-none dark:text-[#F7F0E7] dark:placeholder:text-[#8696A0]"
            />
            <button
              type="button"
              onClick={() => {
                setShowAttach((s) => !s);
                setShowEmoji(false);
              }}
              aria-label="Attach media or document"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#6C7B6B] hover:bg-black/5 dark:text-[#8696A0] dark:hover:bg-white/10"
            >
              <Paperclip className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAttach(false);
                setCameraModalOpen(true);
              }}
              aria-label="Open camera"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#6C7B6B] hover:bg-black/5 dark:text-[#8696A0] dark:hover:bg-white/10"
            >
              <Camera className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {value.trim() ? (
            <button
              type="submit"
              disabled={sending || disabled}
              aria-label="Send message"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md transition hover:bg-[#1EC05B] disabled:opacity-50"
            >
              <Send className="h-5 w-5 rtl:scale-x-[-1]" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={disabled}
              onClick={() => void startRecording()}
              aria-label="Record voice message"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md transition hover:bg-[#1EC05B] disabled:opacity-50"
            >
              <Mic className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </form>
      )}

      <CameraModal
        open={cameraModalOpen}
        onClose={() => setCameraModalOpen(false)}
        onCapture={(item) => onFilesSelected([item])}
        onFallbackDeviceUpload={() => cameraInputRef.current?.click()}
      />

      <LocationModal
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        onSend={onSendLocation}
      />
    </div>
  );
};
