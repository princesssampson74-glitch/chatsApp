import { create } from 'zustand';
import type { LanguageCode } from '../types/chat';

interface LanguageState {
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => void;
}

const LANG_KEY = 'verdant_language';

function readInitialLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'en';
  const saved = window.localStorage.getItem(LANG_KEY);
  return saved === 'ur' ? 'ur' : 'en';
}

export function applyLanguageToDom(language: LanguageCode) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr';
}

const initialLanguage = readInitialLanguage();
applyLanguageToDom(initialLanguage);

export const useLanguageStore = create<LanguageState>((set) => ({
  language: initialLanguage,
  setLanguage: (language) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_KEY, language);
    }
    applyLanguageToDom(language);
    set({ language });
  },
}));
