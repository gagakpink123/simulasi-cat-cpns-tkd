export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'CAT_CPNS_THEME';

export function parseStoredTheme(raw: string | null | undefined): ThemeMode | null {
  if (raw === 'light' || raw === 'dark') {
    return raw;
  }
  return null;
}

export function resolveInitialTheme(
  storedRaw: string | null | undefined,
  prefersDarkSystem: boolean
): ThemeMode {
  const parsed = parseStoredTheme(storedRaw);
  if (parsed) return parsed;
  return prefersDarkSystem ? 'dark' : 'light';
}

export function toggleThemeMode(current: ThemeMode): ThemeMode {
  return current === 'dark' ? 'light' : 'dark';
}

export function readClientTheme(): ThemeMode {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  if (typeof window === 'undefined') {
    return 'light';
  }
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    stored = null;
  }
  const prefersDark =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return resolveInitialTheme(stored, prefersDark);
}

export function applyClientTheme(theme: ThemeMode, persist = true): void {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors (e.g. private browsing)
    }
  }
}
