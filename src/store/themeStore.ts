import { create } from 'zustand';
import type { ChatWallpaperId, ThemeMode } from '../types/chat';

interface ThemeState {
  theme: ThemeMode;
  wallpaper: ChatWallpaperId;
  setTheme: (theme: ThemeMode) => void;
  setWallpaper: (wallpaper: ChatWallpaperId) => void;
  applyTheme: (theme: ThemeMode) => void;
}

const THEME_KEY = 'verdant_theme';
const WALLPAPER_KEY = 'chats_app_wallpaper';

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
  return 'light';
}

function readInitialWallpaper(): ChatWallpaperId {
  if (typeof window === 'undefined') return 'default';
  const saved = window.localStorage.getItem(WALLPAPER_KEY);
  if (saved === 'default' || saved === 'cream' || saved === 'mint' || saved === 'midnight') {
    return saved;
  }
  return 'default';
}

export function applyThemeToDom(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', isDark);
}

const initialTheme = readInitialTheme();
const initialWallpaper = readInitialWallpaper();
applyThemeToDom(initialTheme);

export const useThemeStore = create<ThemeState>((set) => ({
  theme: initialTheme,
  wallpaper: initialWallpaper,
  setTheme: (theme) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_KEY, theme);
    }
    applyThemeToDom(theme);
    set({ theme });
  },
  setWallpaper: (wallpaper) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(WALLPAPER_KEY, wallpaper);
    }
    set({ wallpaper });
  },
  applyTheme: (theme) => applyThemeToDom(theme),
}));
