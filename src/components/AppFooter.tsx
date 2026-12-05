import { Instagram } from 'lucide-react';

interface AppFooterProps {
  className?: string;
  onOpenAdmin?: () => void;
}

export function AppFooter({ className = '', onOpenAdmin }: AppFooterProps) {
  return (
    <footer
      data-testid="app-footer"
      className={`bg-[#0B2A5B] dark:bg-slate-900 text-white border-t-4 border-[#F59E0B] transition-colors print:hidden ${className}`}
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col items-center justify-center text-center space-y-4">
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-amber-300">
            Simulasi Mandiri SKD CPNS
          </p>
          <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed max-w-2xl mx-auto">
            Simulasi CAT BKN sesuai standar Tes Kemampuan Dasar. Dibuat oleh{' '}
            <strong className="text-white">Adnan Jogja</strong> (2026).
          </p>
        </div>

        {/* Social / Contact Links */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <a
            href="https://www.instagram.com/adnanjogja"
            target="_blank"
            rel="noopener noreferrer"
            title="Kunjungi Instagram @adnanjogja"
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Instagram className="w-3.5 h-3.5 text-pink-300 shrink-0" aria-hidden="true" />
            <span>Instagram @adnanjogja</span>
          </a>
          <a
            href="https://www.threads.net/@adnanjogja"
            target="_blank"
            rel="noopener noreferrer"
            title="Kunjungi Threads @adnanjogja"
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <svg
              className="w-3.5 h-3.5 shrink-0 fill-current text-white"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.26 18.3 1.5 15.244 1.5 11.892 1.5 5.568 6.136 0 12.502 0c3.42 0 6.273 1.258 8.252 3.639 1.874 2.254 2.766 5.344 2.58 8.937-.245 4.743-2.613 8.358-6.666 10.177-1.396.626-2.915.945-4.482.947zm0-2.155c1.238 0 2.434-.249 3.555-.74 3.238-1.42 5.127-4.275 5.321-8.04.153-2.95-.572-5.467-2.099-7.279C17.406 3.964 15.083 3 12.502 3 7.375 3 3.655 7.42 3.655 11.892c0 2.802.624 5.327 1.854 7.507 1.458 2.585 3.753 3.446 6.677 3.446zm4.195-9.155c-.157 2.748-1.536 4.398-3.791 4.398-1.517 0-2.656-.889-2.97-2.316 1.157-.423 2.518-1.127 3.57-2.003.545.922 1.523 1.521 2.68 1.521.171 0 .341-.013.511-.04v-1.56zm-4.707-1.332c-.898.718-2.012 1.29-3.056 1.637.284-1.745 1.439-3.09 3.056-3.09.289 0 .564.045.819.127-.276.438-.567.892-.819 1.326zm4.707-1.353c-.39-.144-.834-.225-1.314-.225-1.928 0-3.486 1.341-4.148 3.284-.049-.003-.098-.006-.148-.006-2.684 0-4.662 2.072-4.662 4.887 0 2.602 1.819 4.603 4.545 4.603 3.491 0 5.642-2.583 5.867-6.529l.01-.225c.09-1.554-.265-2.883-1.025-3.834-.734-.918-1.802-1.408-3.175-1.459 2.977-.078 4.629 1.42 4.808 3.834l.012.164h1.758c-.244-3.528-2.584-5.698-6.578-5.698z" />
            </svg>
            <span>Threads @adnanjogja</span>
          </a>
        </div>

        {/* Copyright & Hidden Admin Entry */}
        <div className="pt-3 border-t border-white/10 w-full text-xs text-blue-100/75">
          <div>
            {onOpenAdmin ? (
              <button
                type="button"
                data-testid="hidden-admin-trigger"
                aria-label="Masuk Panel Admin © 2026 Adnan Jogja"
                onClick={onOpenAdmin}
                className="inline bg-transparent border-0 p-0 text-inherit font-inherit cursor-pointer hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 rounded-xs"
              >
                &copy; 2026 Adnan Jogja
              </button>
            ) : (
              <span>&copy; 2026 Adnan Jogja</span>
            )}
            . Hak Cipta Terpelihara. Kritik &amp; saran silakan hubungi tautan di atas.
          </div>
        </div>
      </div>
    </footer>
  );
}
