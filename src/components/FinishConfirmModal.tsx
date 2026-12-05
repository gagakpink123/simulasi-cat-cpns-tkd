import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { AnswersMap } from '../types/exam';
import { calculateExamStats } from '../utils/examLogic';

interface FinishConfirmModalProps {
  open: boolean;
  totalQuestions: number;
  answers: AnswersMap;
  onCancel: () => void;
  onConfirmFinish: () => void;
}

export function FinishConfirmModal({
  open,
  totalQuestions,
  answers,
  onCancel,
  onConfirmFinish,
}: FinishConfirmModalProps) {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="finish-dialog-title"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-4 bg-[#0B2A5B] dark:bg-slate-950 text-white border-b-2 border-[#F59E0B] flex items-center gap-2.5 shrink-0">
          <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
          <h2 id="finish-dialog-title" className="text-base font-bold">
            Konfirmasi Selesai Ujian
          </h2>
        </div>

        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            Apakah Anda yakin ingin mengakhiri sesi ujian saat ini dan melihat Laporan Hasil Akhir?
          </p>

          <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 text-xs sm:text-sm space-y-2 font-mono-tabular">
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Total Soal</span>
              <span className="font-bold text-slate-900 dark:text-white">{stats.total}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Sudah Dijawab</span>
              <span className="font-bold text-[#16A34A] dark:text-emerald-400">
                {stats.answered}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Belum Dijawab</span>
              <span className="font-bold text-[#DC2626] dark:text-rose-400">
                {stats.unanswered}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Setelah diakhiri, sistem akan menghitung rincian skor TWK, TIU, TKP serta status kelulusan passing grade Anda.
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
            onClick={onConfirmFinish}
            className="min-h-[44px] px-4 py-2 text-sm font-bold text-white bg-[#E04318] hover:bg-[#C23610] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Akhiri &amp; Lihat Hasil
          </button>
        </div>
      </div>
    </div>
  );
}
