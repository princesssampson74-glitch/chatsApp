import React from 'react';
import { Check, Image as ImageIcon, X } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import type { ChatWallpaperId } from '../../types/chat';

interface WallpaperModalProps {
  open: boolean;
  current: ChatWallpaperId;
  onSelect: (id: ChatWallpaperId) => void;
  onClose: () => void;
}

const WALLPAPERS: Array<{ id: ChatWallpaperId; label: string; previewClass: string }> = [
  { id: 'default', label: 'Classic Sand', previewClass: 'bg-[#ECE5DD] dark:bg-[#0B141A]' },
  { id: 'cream', label: 'Warm Cream', previewClass: 'bg-[#FFF8F1] dark:bg-[#121B22]' },
  { id: 'mint', label: 'Verdant Mint', previewClass: 'bg-[#E7F5ED] dark:bg-[#0C1F17]' },
  { id: 'midnight', label: 'Midnight Slate', previewClass: 'bg-[#102027]' },
];

export const WallpaperModal: React.FC<WallpaperModalProps> = ({
  open,
  current,
  onSelect,
  onClose,
}) => {
  const { t } = useTranslation();
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallpaper-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-[#233138]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-[#006D2F] dark:text-[#25D366]" aria-hidden="true" />
            <h2
              id="wallpaper-modal-title"
              className="font-display text-base font-semibold text-[#1E1B17] dark:text-[#F7F0E7]"
            >
              {t.conversation.wallpaperLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#6C7B6B] hover:bg-black/5 dark:text-[#8696A0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {WALLPAPERS.map((wp) => {
            const active = current === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => {
                  onSelect(wp.id);
                  onClose();
                }}
                className={`flex flex-col overflow-hidden rounded-xl border-2 text-start transition ${
                  active
                    ? 'border-[#006D2F] dark:border-[#25D366]'
                    : 'border-black/10 hover:border-black/25 dark:border-white/10'
                }`}
              >
                <div className={`relative h-20 w-full ${wp.previewClass}`}>
                  {active && (
                    <span className="absolute end-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#006D2F] text-white dark:bg-[#25D366] dark:text-[#0B141A]">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
                <span className="px-3 py-2 text-xs font-medium text-[#1E1B17] dark:text-[#F7F0E7]">
                  {wp.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
