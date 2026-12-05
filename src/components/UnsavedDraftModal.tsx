import { useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import type { OptionKey } from '../types/exam';

interface UnsavedDraftModalProps {
  open: boolean;
  questionNumber: number;
  draftOption: OptionKey | null;
  targetNumber: number | null;
  onSaveAndMove: () => void;
  onDiscardAndMove: () => void;
  onCancel: () => void;
}

export function UnsavedDraftModal({
  open,
  questionNumber,
  draftOption,
  targetNumber,
  onSaveAndMove,
  onDiscardAndMove,
  onCancel,
}: UnsavedDraftModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel]);

  if (!open || !draftOption || targetNumber === null) return null;

  return (
    <div
      data-testid="unsaved-draft-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unsaved-draft-title"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-4 bg-[#0B2A5B] dark:bg-slate-950 text-white border-b-2 border-[#F59E0B] flex items-center gap-2.5 shrink-0">
          <AlertCircle className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
          <h2 id="unsaved-draft-title" className="text-base font-bold">
            Pilihan Jawaban Belum Disimpan
          </h2>
        </div>

        <div className="p-5 sm:p-6 space-y-3 overflow-y-auto">
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            Anda memilih{' '}
            <strong className="text-[#0B2A5B] dark:text-sky-300">
              Opsi {draftOption}
            </strong>{' '}
            pada <strong>Soal No. {questionNumber}</strong>, tetapi belum menekan tombol{' '}
            <em>Simpan dan Lanjutkan</em>.
          </p>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Apakah Anda ingin menyimpan pilihan tersebut sebelum berpindah ke{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              Soal No. {targetNumber}
            </strong>
            ?
          </p>
        </div>

        <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-900/90 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            data-testid="discard-and-move-button"
            onClick={onDiscardAndMove}
            className="min-h-[44px] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#DC2626] dark:text-rose-400 bg-white dark:bg-slate-800 border border-red-300 dark:border-rose-700/70 hover:bg-red-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Abaikan &amp; Pindah
          </button>
          <button
            type="button"
            data-testid="save-and-move-button"
            onClick={onSaveAndMove}
            className="min-h-[44px] px-4 py-2 text-xs sm:text-sm font-bold text-white bg-[#0B2A5B] hover:bg-[#123C7D] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Simpan &amp; Pindah
          </button>
        </div>
      </div>
    </div>
  );
}
