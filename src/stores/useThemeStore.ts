import { create } from 'zustand';
import { STORAGE_KEYS } from '@/lib/storage';

type Theme = 'light' | 'dark' | 'system';

const THEMES: readonly Theme[] = ['light', 'dark', 'system'];

interface ThemeStore {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  effectiveDark: () => boolean;
}

function applyTheme(theme: Theme) {
  const dark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  try {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  } catch {}
}

export const useThemeStore = create<ThemeStore>((set, get) => ({
  theme: 'system',

  setTheme: (theme) => {
    applyTheme(theme);
    set({ theme });
  },

  effectiveDark: () => {
    const { theme } = get();
    if (typeof window === 'undefined') return false;
    return (
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    );
  },
}));

/**
 * 스토어를 localStorage 저장값으로 맞춘다. 화면 클래스는 layout.tsx 인라인 스크립트가 이미 적용했으므로
 * 여기서는 상태만 바꾼다. 마운트 뒤(useEffect)에서 부른다.
 */
export function restoreThemeFromStorage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme) as Theme | null;
    if (saved && THEMES.includes(saved)) {
      useThemeStore.setState({ theme: saved });
    }
  } catch {}
}
