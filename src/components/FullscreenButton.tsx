import { Maximize2, Minimize2 } from 'lucide-react';

interface FullscreenButtonProps {
  isFullscreen: boolean;
  onToggle: () => void;
}

export function FullscreenButton({
  isFullscreen,
  onToggle,
}: FullscreenButtonProps) {
  return (
    <button
      type="button"
      data-testid="fullscreen-toggle-button"
      onClick={onToggle}
      aria-label={
        isFullscreen ? 'Keluar dari mode layar penuh' : 'Masuk ke mode layar penuh'
      }
      title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
      className="min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-md border border-white/25 bg-[#081E42] dark:bg-slate-800/90 hover:bg-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 print:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
    >
      {isFullscreen ? (
        <Minimize2 className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
      ) : (
        <Maximize2 className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
      )}
      <span className="hidden sm:inline">
        {isFullscreen ? 'Keluar Penuh' : 'Layar Penuh'}
      </span>
    </button>
  );
}
