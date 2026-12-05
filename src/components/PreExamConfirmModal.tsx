import { useEffect } from 'react';
import { ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';
import type { ExamMode, FormationTrack, ParticipantInfo } from '../types/exam';
import { FORMATION_TRACKS } from '../utils/examLogic';

interface PreExamConfirmModalProps {
  open: boolean;
  participant: ParticipantInfo;
  examMode: ExamMode;
  formationTrack: FormationTrack;
  examTotalQuestions: number;
  onCancel: () => void;
  onConfirmStart: () => void;
}

export function PreExamConfirmModal({
  open,
  participant,
  examMode,
  formationTrack,
  examTotalQuestions,
  onCancel,
  onConfirmStart,
}: PreExamConfirmModalProps) {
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

  const track = FORMATION_TRACKS[formationTrack];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pre-exam-dialog-title"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-4 bg-[#0B2A5B] dark:bg-slate-950 text-white border-b-2 border-[#F59E0B] flex items-center gap-2.5 shrink-0">
          <UserCheck className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
          <div>
            <h2 id="pre-exam-dialog-title" className="text-base font-bold">
              Verifikasi Peserta &amp; Tata Tertib CAT
            </h2>
            <p className="text-xs text-blue-100/85">
              Pastikan data peserta dan jalur formasi sudah benar sebelum waktu ujian berjalan.
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-4 text-xs sm:text-sm space-y-2.5">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Nama Peserta</span>
              <span className="font-bold text-slate-900 dark:text-white text-right">
                {participant.name}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Doa &amp; Harapan</span>
              <span
                className="font-medium text-slate-900 dark:text-slate-100 text-right max-w-[240px] truncate"
                title={participant.participantNumber}
              >
                {participant.participantNumber}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Jalur Formasi</span>
              <span className="font-semibold text-[#0B2A5B] dark:text-sky-300 text-right">
                {track.label}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Mode Ujian</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-right">
                {examMode === 'simulasi'
                  ? 'Mode Simulasi CAT Asli'
                  : 'Mode Latihan Interaktif'}
              </span>
            </div>
            <div className="flex justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-700 font-mono-tabular">
              <span className="text-slate-500 dark:text-slate-400">Paket &amp; Waktu</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {examTotalQuestions} Soal · 100 Menit
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-blue-200 dark:border-sky-800/60 bg-[#EFF4FB] dark:bg-sky-950/40 p-4 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2A5B] dark:text-sky-300">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Tata Tertib Singkat Pelaksanaan CAT BKN</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <li>
                Klik <strong>Simpan dan Lanjutkan</strong> agar pilihan jawaban tercatat resmi pada peta soal.
              </li>
              <li>
                Urutan soal dan posisi opsi jawaban diacak otomatis untuk tiap sesi ujian.
              </li>
              <li>
                Ambang batas acuan:{' '}
                <span className="font-medium text-slate-900 dark:text-white">
                  {track.description}
                </span>
              </li>
              {examMode === 'simulasi' && (
                <li>
                  Mode Simulasi CAT Asli mengaktifkan tampilan layar penuh, membatasi salin teks, dan mencatat perpindahan tab.
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-900/90 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            Periksa Kembali Data
          </button>
          <button
            type="button"
            data-testid="confirm-start-exam-button"
            onClick={onConfirmStart}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 text-sm font-bold text-white bg-[#0B2A5B] hover:bg-[#123C7D] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B] dark:focus-visible:outline-sky-400"
          >
            <span>Mulai Mengerjakan Sekarang</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
