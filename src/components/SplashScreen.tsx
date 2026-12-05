import { useCallback, useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

interface SplashScreenProps {
  onFinish?: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [isExiting, setIsExiting] = useState(false);
  const [isRendered, setIsRendered] = useState(true);

  const handleDismiss = useCallback(() => {
    setIsExiting((prev) => {
      if (prev) return prev;
      window.setTimeout(() => {
        setIsRendered(false);
        onFinish?.();
      }, 650);
      return true;
    });
  }, [onFinish]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      handleDismiss();
    }, 2200);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        handleDismiss();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleDismiss]);

  if (!isRendered) return null;

  return (
    <div
      data-testid="splash-screen"
      role="banner"
      aria-label="Layar Pembuka Simulasi CAT BKN"
      onClick={handleDismiss}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B2A5B] dark:bg-slate-950 text-white px-6 select-none cursor-pointer overflow-hidden transition-transform duration-600 ease-in-out motion-reduce:transition-none ${
        isExiting ? '-translate-y-full shadow-2xl' : 'translate-y-0'
      }`}
    >
      {/* Subtle institutional ambient glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/50 via-[#0B2A5B] to-[#071936] dark:from-blue-950/60 dark:via-slate-950 dark:to-slate-950 pointer-events-none" />

      {/* Top gold border accent */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#F59E0B]" />

      <div className="relative z-10 flex flex-col items-center text-center max-w-lg space-y-6">
        <div className="relative">
          <div className="absolute -inset-2 rounded-full bg-amber-400/15 blur-xl pointer-events-none" />
          <img
            src="/assets/aistudio/Emblemed-cat-2027_3f57fb1e.png"
            alt="Logo Resmi Simulasi CAT BKN 2027"
            className="relative w-44 h-44 sm:w-56 sm:h-56 object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.45)] transition-transform duration-300 hover:scale-105 motion-reduce:transform-none"
            loading="eager"
          />
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-bold tracking-[0.14em] uppercase text-amber-300">
            Sesuai Standar CAT CPNS BKN
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            SIMULASI CAT BKN
          </h1>
          <p className="text-sm sm:text-base text-blue-100/90 font-medium max-w-md">
            Sistem Ujian Seleksi Kompetensi Dasar (SKD) CPNS
          </p>
        </div>

        <div className="pt-3 flex items-center gap-1.5 text-xs text-blue-200/80">
          <ArrowUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Sentuh layar atau tunggu sebentar untuk masuk</span>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#F59E0B]/60" />
    </div>
  );
}
