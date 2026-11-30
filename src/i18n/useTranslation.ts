import { useLanguageStore } from '../store/languageStore';
import { en } from './en';
import { ur } from './ur';

export function useTranslation() {
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.language === 'ur' ? s.setLanguage : s.setLanguage);
  return {
    t: language === 'ur' ? ur : en,
    lang: language,
    isRtl: language === 'ur',
    setLanguage,
  };
}
