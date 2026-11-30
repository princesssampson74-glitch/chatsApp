import React from 'react';
import { Globe } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import type { LanguageCode } from '../../types/chat';

interface LanguageModalProps {
  open: boolean;
  currentLanguage: LanguageCode;
  onSelect: (language: LanguageCode) => void;
  onClose: () => void;
}

export const LanguageModal: React.FC<LanguageModalProps> = ({
  open,
  currentLanguage,
  onSelect,
  onClose,
}) => {
  const { t } = useTranslation();
  if (!open) return null;

  const options: Array<{ id: LanguageCode; label: string }> = [
    { id: 'en', label: t.settings.languageEnglish },
    { id: 'ur', label: t.settings.languageUrdu },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="language-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-[#233138]">
        <h2
          id="language-modal-title"
          className="font-display text-lg font-semibold text-[#1E1B17] dark:text-[#F7F0E7]"
        >
          {t.settings.languageTitle}
        </h2>
        <div className="mt-4 space-y-2">
          {options.map((opt) => {
            const selected = currentLanguage === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onSelect(opt.id);
                  onClose();
                }}
                className={`flex min-h-[48px] w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  selected
                    ? 'bg-[#D1E7DD]/70 text-[#006D2F] dark:bg-[#006D2F]/35 dark:text-[#25D366]'
                    : 'text-[#1E1B17] hover:bg-[#F5F6F6] dark:text-[#F7F0E7] dark:hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Globe className="h-5 w-5" aria-hidden="true" />
                  <span>{opt.label}</span>
                </span>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                    selected
                      ? 'border-[#006D2F] dark:border-[#25D366]'
                      : 'border-[#6C7B6B]/50'
                  }`}
                >
                  {selected && (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#006D2F] dark:bg-[#25D366]" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg px-4 py-2 text-sm font-medium text-[#006D2F] hover:bg-[#006D2F]/10 dark:text-[#25D366]"
          >
            {t.common.cancel}
          </button>
        </div>
      </div>
    </div>
  );
};
