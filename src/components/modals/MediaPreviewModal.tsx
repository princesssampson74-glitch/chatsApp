import React, { useState } from 'react';
import { FileText, Play, RotateCw, Send, X } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import type { PendingMediaItem } from '../../types/chat';

interface MediaPreviewModalProps {
  items: PendingMediaItem[];
  onClose: () => void;
  onSend: (itemsWithCaptions: PendingMediaItem[]) => Promise<void>;
}

export const MediaPreviewModal: React.FC<MediaPreviewModalProps> = ({
  items,
  onClose,
  onSend,
}) => {
  const { t } = useTranslation();
  const [list, setList] = useState<PendingMediaItem[]>(items);
  const [activeIndex, setActiveIndex] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [sending, setSending] = useState(false);

  if (list.length === 0) return null;
  const active = list[activeIndex] ?? list[0];

  const updateCaption = (caption: string) => {
    setList((prev) =>
      prev.map((item, idx) => (idx === activeIndex ? { ...item, caption } : item))
    );
  };

  const removeItem = (idxToRemove: number) => {
    const next = list.filter((_, idx) => idx !== idxToRemove);
    if (next.length === 0) {
      onClose();
      return;
    }
    setList(next);
    if (activeIndex >= next.length) {
      setActiveIndex(next.length - 1);
    }
  };

  const handleSend = async () => {
    if (sending) return;
    setSending(true);
    try {
      await onSend(list);
      onClose();
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Media preview"
      className="fixed inset-0 z-50 flex flex-col bg-[#0B141A] text-white"
    >
      <div className="flex h-14 items-center justify-between px-4">
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
        <span className="text-sm font-medium text-white/80">
          {list.length} {t.mediaPreview.filesSelected}
        </span>
        {active.type === 'image' ? (
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            aria-label={t.mediaPreview.cropRotate}
            className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"
          >
            <RotateCw className="h-5 w-5" />
          </button>
        ) : (
          <div className="w-11" />
        )}
      </div>

      <div className="flex flex-1 items-center justify-center overflow-hidden p-4">
        {active.type === 'image' && (
          <img
            src={active.previewUrl}
            alt={active.name}
            style={{ transform: `rotate(${rotation}deg)` }}
            className="max-h-[68vh] max-w-full rounded-xl object-contain transition-transform"
          />
        )}
        {active.type === 'video' && (
          <video
            src={active.previewUrl}
            controls
            className="max-h-[68vh] max-w-full rounded-xl"
          />
        )}
        {active.type === 'document' && (
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-[#202C33] p-8 text-center">
            <FileText className="h-14 w-14 text-[#25D366]" aria-hidden="true" />
            <p className="text-base font-medium">{active.name}</p>
            <p className="text-xs text-white/65">
              {(active.size / 1024).toFixed(1)} KB
            </p>
          </div>
        )}
      </div>

      {list.length > 1 && (
        <div className="flex items-center justify-center gap-2 overflow-x-auto px-4 pb-3 pt-1">
          {list.map((item, idx) => (
            <div key={item.id} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`h-14 w-14 overflow-hidden rounded-lg border-2 ${
                  idx === activeIndex ? 'border-[#25D366]' : 'border-transparent opacity-60'
                }`}
              >
                {item.type === 'image' ? (
                  <img src={item.previewUrl} alt={item.name} className="h-full w-full object-cover" />
                ) : item.type === 'video' ? (
                  <div className="flex h-full w-full items-center justify-center bg-[#202C33]">
                    <Play className="h-5 w-5 text-[#25D366]" />
                  </div>
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#202C33]">
                    <FileText className="h-5 w-5" />
                  </div>
                )}
              </button>
              <button
                type="button"
                onClick={() => removeItem(idx)}
                aria-label={`${t.common.delete} ${item.name}`}
                className="absolute -end-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-white hover:bg-[#BA1A1A]"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3 border-t border-white/10 bg-[#111B21] px-4 py-3">
        <input
          type="text"
          value={active.caption}
          onChange={(e) => updateCaption(e.target.value)}
          placeholder={t.mediaPreview.addCaption}
          aria-label={t.mediaPreview.addCaption}
          className="min-h-[44px] flex-1 rounded-full bg-[#2A3942] px-4 text-sm text-white placeholder:text-white/50 focus:outline-none"
        />
        <button
          type="button"
          disabled={sending}
          onClick={() => void handleSend()}
          aria-label={t.mediaPreview.send}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg hover:bg-[#1EC05B] disabled:opacity-50"
        >
          <Send className="h-5 w-5 rtl:scale-x-[-1]" />
        </button>
      </div>
    </div>
  );
};
