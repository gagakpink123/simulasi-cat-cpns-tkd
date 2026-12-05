import { useEffect } from 'react';
import { XCircle } from 'lucide-react';
import type { AnswersMap } from '../types/exam';
import { calculateExamStats } from '../utils/examLogic';

interface CancelExamConfirmModalProps {
  open: boolean;
  totalQuestions: number;
  answers: AnswersMap;
  onCancel: () => void;
  onConfirmCancel: () => void;
}

export function CancelExamConfirmModal({
  open,
  totalQuestions,
  answers,
  onCancel,
  onConfirmCancel,
}: CancelExamConfirmModalProps) {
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

  if (!open) return null;

  const stats = calculateExamStats(answers, totalQuestions);

  return (
    <div
      data-testid="cancel-exam-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-exam-dialog-title"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-4 bg-[#0B2A5B] dark:bg-slate-950 text-white border-b-2 border-[#F59E0B] flex items-center gap-2.5 shrink-0">
          <XCircle className="w-5 h-5 text-rose-300 shrink-0" aria-hidden="true" />
          <h2 id="cancel-exam-dialog-title" className="text-base font-bold">
            Konfirmasi Batalkan Ujian
          </h2>
        </div>

        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            Apakah Anda yakin ingin membatalkan sesi ujian yang sedang berlangsung dan kembali ke halaman awal?
          </p>

          <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 text-xs sm:text-sm space-y-2 font-mono-tabular">
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Progres Tersimpan</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {stats.answered} / {stats.total} Soal
              </span>
            </div>
          </div>

          <p className="text-xs text-red-700 dark:text-rose-300 bg-red-50 dark:bg-rose-950/40 border border-red-200 dark:border-rose-800/60 rounded-lg px-3 py-2.5 leading-relaxed">
            Seluruh jawaban pada sesi ini akan dihapus, laporan hasil tidak ditampilkan, dan nilai tidak dicatat ke papan peringkat.
          </p>
        </div>

        <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-900/90 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Lanjutkan Ujian
          </button>
          <button
            type="button"
            data-testid="confirm-cancel-exam-button"
            onClick={onConfirmCancel}
            className="min-h-[44px] px-4 py-2 text-sm font-bold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Ya, Batalkan Ujian
          </button>
        </div>
      </div>
    </div>
  );
}
