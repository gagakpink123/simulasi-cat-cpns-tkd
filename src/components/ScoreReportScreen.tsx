import { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Printer,
  RotateCcw,
  User,
  XCircle,
} from 'lucide-react';
import type {
  AnswersMap,
  ExamMode,
  ExamQuestion,
  FormationTrack,
  ParticipantInfo,
} from '../types/exam';
import {
  FORMATION_TRACKS,
  TOTAL_QUESTIONS,
  calculateScoreReport,
  formatCountdown,
} from '../utils/examLogic';
import type { ThemeMode } from '../utils/theme';
import { AnswerReviewList } from './AnswerReviewList';
import { BknEmblem } from './BknEmblem';
import { FullscreenButton } from './FullscreenButton';
import { ThemeToggleButton } from './ThemeToggleButton';

interface ScoreReportScreenProps {
  participant: ParticipantInfo;
  examMode: ExamMode;
  formationTrack?: FormationTrack;
  questions: readonly ExamQuestion[];
  answers: AnswersMap;
  remainingSeconds: number;
  focusLeaveCount?: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onReturnToLobby: () => void;
}

export function ScoreReportScreen({
  participant,
  examMode,
  formationTrack = 'umum',
  questions,
  answers,
  remainingSeconds,
  focusLeaveCount = 0,
  theme,
  onToggleTheme,
  isFullscreen = false,
  onToggleFullscreen,
  onReturnToLobby,
}: ScoreReportScreenProps) {
  const [showReview, setShowReview] = useState(false);

  const report = calculateScoreReport(questions, answers, formationTrack);
  const trackConfig = FORMATION_TRACKS[formationTrack];

  const printedTimestamp = useMemo(
    () =>
      new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'long',
        timeStyle: 'short',
      }).format(new Date()),
    []
  );

  const failureReasons = report.subtests
    .filter((sub) => sub.passed === false)
    .map((sub) => sub.category as string);
  if (report.totalPassingGrade !== null && !report.passedTotalThreshold) {
    failureReasons.push(`Total SKD (min. ${report.totalPassingGrade})`);
  }

  const handleToggleReview = () => {
    setShowReview((prev) => {
      const next = !prev;
      if (next) {
        window.requestAnimationFrame(() => {
          document
            .getElementById('pembahasan-lengkap')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] dark:bg-slate-950 print:bg-white transition-colors">
      {/* Official BKN Header */}
      <header className="bg-[#0B2A5B] dark:bg-slate-900 text-white border-b-4 border-[#F59E0B] shadow-sm print:bg-[#0B2A5B] print:shadow-none">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <BknEmblem className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap">
                SIMULASI CAT BKN
              </h1>
              <p className="text-xs text-blue-100/85 whitespace-nowrap">
                Laporan Hasil Akhir SKD CPNS ·{' '}
                {examMode === 'latihan'
                  ? 'Mode Latihan Interaktif'
                  : 'Mode Simulasi CAT Asli'}
              </p>
            </div>
          </div>

          <div className="w-full sm:w-auto flex flex-wrap items-center justify-between sm:justify-end gap-2.5 sm:gap-3 ml-auto">
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex w-8 h-8 rounded-md bg-white/10 items-center justify-center shrink-0">
                <User className="w-4 h-4 text-amber-300" aria-hidden="true" />
              </div>
              <div className="text-left leading-tight">
                <div
                  data-testid="report-participant-name"
                  className="text-xs sm:text-sm font-semibold text-white max-w-[170px] sm:max-w-[230px] truncate"
                >
                  {participant.name}
                </div>
                <div
                  data-testid="report-participant-number"
                  className="text-[11px] sm:text-xs text-amber-200/90 truncate max-w-[170px] sm:max-w-[230px]"
                  title={`Doa & Harapan: ${participant.participantNumber}`}
                >
                  Doa: {participant.participantNumber}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="bg-[#081E42] dark:bg-slate-800 border border-white/25 dark:border-slate-700 rounded-md px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs text-blue-100/90 font-mono-tabular whitespace-nowrap">
                {remainingSeconds === 0
                  ? 'Waktu Habis (00:00:00)'
                  : `Sisa: ${formatCountdown(remainingSeconds)}`}
              </div>

              <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />

              {onToggleFullscreen && (
                <FullscreenButton
                  isFullscreen={isFullscreen}
                  onToggle={onToggleFullscreen}
                />
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6 print:py-4 print:px-0">
        {/* Printable Official Certificate Metadata Bar */}
        <section
          aria-label="Informasi Peserta dan Jalur Formasi"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-3.5 shadow-xs print:bg-white print:border-slate-200 print:shadow-none flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
        >
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <div>
              <span className="text-slate-500 dark:text-slate-400 print:text-slate-500">
                Jalur Formasi:{' '}
              </span>
              <strong
                data-testid="report-formation-track"
                className="text-[#0B2A5B] dark:text-sky-300 print:text-[#0B2A5B]"
              >
                {trackConfig.label}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 print:text-slate-500">
                Waktu Cetak:{' '}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200 print:text-slate-800">
                {printedTimestamp}
              </span>
            </div>
          </div>
          {examMode === 'simulasi' && focusLeaveCount > 0 && (
            <div className="text-xs font-medium text-amber-800 dark:text-amber-300 print:text-amber-800">
              Catatan Pengawasan: {focusLeaveCount}× perpindahan fokus jendela
            </div>
          )}
        </section>

        {/* Final Passing Status Banner */}
        {report.isPassedAll ? (
          <section
            data-testid="passing-status-banner"
            data-passed="true"
            aria-label="Status Kelulusan Akhir"
            className="bg-[#15803D] text-white border border-emerald-900/30 rounded-xl p-5 sm:p-6 shadow-xs print:shadow-none flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <CheckCircle2
                className="w-8 h-8 sm:w-9 sm:h-9 text-emerald-100 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight">
                  SELAMAT! ANDA MEMENUHI SYARAT PASSING GRADE SKD CPNS
                </h2>
                <p className="text-xs sm:text-sm text-emerald-50/95 leading-relaxed">
                  Nilai Anda memenuhi standar ambang batas jalur{' '}
                  <strong>{trackConfig.label}</strong> ({trackConfig.description}).
                </p>
              </div>
            </div>

            <div className="bg-emerald-900/35 border border-emerald-200/30 rounded-lg px-4 py-2.5 text-left sm:text-right shrink-0">
              <div className="text-[11px] text-emerald-100/90 font-medium">
                Total Skor Akhir
              </div>
              <div
                data-testid="banner-total-score"
                className="text-2xl font-bold font-mono-tabular text-white"
              >
                {report.totalScore}{' '}
                <span className="text-sm font-medium text-emerald-100/85">
                  / {report.maxTotalScore}
                </span>
              </div>
            </div>
          </section>
        ) : (
          <section
            data-testid="passing-status-banner"
            data-passed="false"
            aria-label="Status Kelulusan Akhir"
            className="bg-[#DC2626] text-white border border-red-900/30 rounded-xl p-5 sm:p-6 shadow-xs print:shadow-none flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <XCircle
                className="w-8 h-8 sm:w-9 sm:h-9 text-red-100 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight">
                  MAAF, ANDA TIDAK MEMENUHI SYARAT PASSING GRADE
                </h2>
                <p className="text-xs sm:text-sm text-red-50/95 leading-relaxed">
                  Komponen yang belum memenuhi ambang batas jalur{' '}
                  <strong>{trackConfig.label}</strong>:{' '}
                  <span className="font-bold">{failureReasons.join(', ')}</span>.
                </p>
              </div>
            </div>

            <div className="bg-red-950/35 border border-red-200/30 rounded-lg px-4 py-2.5 text-left sm:text-right shrink-0">
              <div className="text-[11px] text-red-100/90 font-medium">
                Total Skor Akhir
              </div>
              <div
                data-testid="banner-total-score"
                className="text-2xl font-bold font-mono-tabular text-white"
              >
                {report.totalScore}{' '}
                <span className="text-sm font-medium text-red-100/85">
                  / {report.maxTotalScore}
                </span>
              </div>
            </div>
          </section>
        )}

        {/* Subtest Score Breakdown Table */}
        <section
          aria-label="Tabel Rincian Nilai Per Subtes"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs print:bg-white print:border-slate-200 print:shadow-none overflow-hidden"
        >
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 print:bg-slate-50 print:border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#0B2A5B] dark:text-white print:text-[#0B2A5B]">
                Rincian Nilai Per Subtes
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 print:text-slate-500">
                Acuan KepmenPANRB No. 321 Tahun 2024 · {trackConfig.label}
              </p>
            </div>
            <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 print:text-slate-600 font-mono-tabular">
              Dijawab: {report.totalAnswered} / {report.totalQuestions} Soal
            </span>
          </div>

          <div className="overflow-x-auto">
            <table
              data-testid="score-breakdown-table"
              className="w-full text-left border-collapse"
            >
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 print:bg-slate-50 print:border-slate-200 text-xs font-bold text-slate-600 dark:text-slate-300 print:text-slate-600">
                  <th scope="col" className="px-5 py-3.5">
                    Subtes
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right whitespace-nowrap">
                    Jumlah Soal
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right whitespace-nowrap">
                    Nilai Anda
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right whitespace-nowrap">
                    Ambang Batas
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right whitespace-nowrap">
                    Maksimal
                  </th>
                  <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 print:divide-slate-200 text-sm">
                {report.subtests.map((sub) => (
                  <tr
                    key={sub.category}
                    data-testid={`subtest-row-${sub.category}`}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div className="font-bold text-[#0B2A5B] dark:text-sky-300 print:text-[#0B2A5B]">
                        {sub.category} ({sub.questionCount} soal)
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 print:text-slate-500">
                        {sub.categoryFullName} · Terjawab {sub.answeredCount} soal
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right font-mono-tabular text-slate-700 dark:text-slate-300 print:text-slate-700 whitespace-nowrap">
                      {sub.questionCount}
                    </td>
                    <td
                      data-testid={`subtest-score-${sub.category}`}
                      className="px-4 py-4 text-right font-mono-tabular font-bold text-base text-slate-900 dark:text-white print:text-slate-900 whitespace-nowrap"
                    >
                      {sub.score}
                    </td>
                    <td
                      data-testid={`subtest-threshold-${sub.category}`}
                      className="px-4 py-4 text-right font-mono-tabular text-slate-700 dark:text-slate-300 print:text-slate-700 whitespace-nowrap"
                    >
                      {sub.passingGrade === null ? '—' : sub.passingGrade}
                    </td>
                    <td className="px-4 py-4 text-right font-mono-tabular text-slate-700 dark:text-slate-300 print:text-slate-700 whitespace-nowrap">
                      {sub.maxScore}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      {sub.passed === null ? (
                        <span
                          data-testid={`subtest-status-${sub.category}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded print:bg-slate-100 print:text-slate-600"
                        >
                          Akumulasi Total
                        </span>
                      ) : sub.passed ? (
                        <span
                          data-testid={`subtest-status-${sub.category}`}
                          className="inline-flex items-center gap-1.5 font-bold text-[#15803D] dark:text-emerald-400 print:text-[#15803D]"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Memenuhi</span>
                        </span>
                      ) : (
                        <span
                          data-testid={`subtest-status-${sub.category}`}
                          className="inline-flex items-center gap-1.5 font-bold text-[#DC2626] dark:text-rose-400 print:text-[#DC2626]"
                        >
                          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Tidak Memenuhi</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr
                  data-testid="subtest-row-TOTAL"
                  className="bg-[#EFF4FB] dark:bg-sky-950/40 print:bg-[#EFF4FB] border-t-2 border-[#0B2A5B]/25 dark:border-sky-800/70 text-sm font-bold"
                >
                  <td className="px-5 py-4 text-[#0B2A5B] dark:text-white print:text-[#0B2A5B]">
                    Total Skor Akhir
                  </td>
                  <td className="px-4 py-4 text-right font-mono-tabular text-slate-800 dark:text-slate-200 print:text-slate-800 whitespace-nowrap">
                    {report.totalQuestions}
                  </td>
                  <td
                    data-testid="total-score-value"
                    className="px-4 py-4 text-right font-mono-tabular text-lg text-[#0B2A5B] dark:text-sky-300 print:text-[#0B2A5B] whitespace-nowrap"
                  >
                    {report.totalScore}
                  </td>
                  <td
                    data-testid="total-threshold-value"
                    className="px-4 py-4 text-right font-mono-tabular text-slate-700 dark:text-slate-300 print:text-slate-700 whitespace-nowrap"
                  >
                    {report.totalPassingGrade === null
                      ? '—'
                      : `≥ ${report.totalPassingGrade}`}
                  </td>
                  <td className="px-4 py-4 text-right font-mono-tabular text-slate-800 dark:text-slate-200 print:text-slate-800 whitespace-nowrap">
                    {report.maxTotalScore}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    {report.isPassedAll ? (
                      <span className="inline-flex items-center gap-1.5 text-[#15803D] dark:text-emerald-400 print:text-[#15803D]">
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Memenuhi</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[#DC2626] dark:text-rose-400 print:text-[#DC2626]">
                        <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Tidak Memenuhi</span>
                      </span>
                    )}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          {report.totalQuestions < TOTAL_QUESTIONS && (
            <div className="px-5 sm:px-6 py-3 bg-slate-50/70 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
              Catatan: Karena paket soal aktif berjumlah {report.totalQuestions} soal (bukan 110 soal), nilai ambang batas jalur {trackConfig.label} disesuaikan secara proporsional terhadap standar resmi BKN.
            </div>
          )}
        </section>

        {/* Bottom Actions (hidden when printing certificate) */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 print:hidden">
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleReview}
              aria-expanded={showReview}
              data-testid="toggle-review-button"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-bold text-white bg-[#0B2A5B] hover:bg-[#123C7D] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B]"
            >
              <BookOpenCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Lihat Pembahasan Lengkap</span>
              {showReview ? (
                <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              data-testid="print-report-button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-semibold text-[#0B2A5B] dark:text-sky-300 bg-white dark:bg-slate-900 border border-[#0B2A5B]/30 dark:border-slate-700 hover:bg-[#EFF4FB] dark:hover:bg-slate-800 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Cetak / Unduh PDF Hasil CAT</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onReturnToLobby}
            data-testid="return-lobby-button"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Kembali ke Halaman Awal</span>
          </button>
        </div>

        {/* Full Review List (hidden when printing certificate) */}
        {showReview && (
          <div className="print:hidden">
            <AnswerReviewList questions={questions} answers={answers} />
          </div>
        )}
      </main>
    </div>
  );
}
