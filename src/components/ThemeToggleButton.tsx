import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../utils/theme';

interface ThemeToggleButtonProps {
  theme: ThemeMode;
  onToggle: () => void;
}

export function ThemeToggleButton({ theme, onToggle }: ThemeToggleButtonProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      data-testid="theme-toggle-button"
      onClick={onToggle}
      aria-pressed={isDark}
      aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
      title={isDark ? 'Mode Terang' : 'Mode Gelap'}
      className="min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-md border border-white/25 bg-[#081E42] dark:bg-slate-800/90 hover:bg-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 print:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
      )}
      <span className="hidden md:inline">
        {isDark ? 'Terang' : 'Gelap'}
      </span>
    </button>
  );
}
