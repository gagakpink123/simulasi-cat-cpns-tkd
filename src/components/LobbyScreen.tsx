import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  Monitor,
  RefreshCw,
  Trophy,
} from 'lucide-react';
import type {
  BankValidationReport,
  ExamMode,
  FormationTrack,
  ParticipantInfo,
} from '../types/exam';
import {
  FORMATION_TRACKS,
  type QuestionBankSummary,
  validateParticipant,
} from '../utils/examLogic';
import type { ThemeMode } from '../utils/theme';
import { AppFooter } from './AppFooter';
import { BknEmblem } from './BknEmblem';
import { FullscreenButton } from './FullscreenButton';
import { LeaderboardSection } from './LeaderboardSection';
import { PreExamConfirmModal } from './PreExamConfirmModal';
import { ThemeToggleButton } from './ThemeToggleButton';

interface LobbyScreenProps {
  participant: ParticipantInfo;
  selectedMode: ExamMode;
  selectedFormationTrack: FormationTrack;
  bankSummary: QuestionBankSummary;
  validationReport: BankValidationReport;
  isReloadingBank: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onReloadBank: () => void;
  onOpenAdmin?: () => void;
  onStartExam: (
    participant: ParticipantInfo,
    mode: ExamMode,
    formationTrack: FormationTrack
  ) => void;
}

export function LobbyScreen({
  participant: initialParticipant,
  selectedMode: initialMode,
  selectedFormationTrack: initialTrack,
  bankSummary,
  validationReport,
  isReloadingBank,
  theme,
  onToggleTheme,
  isFullscreen = false,
  onToggleFullscreen,
  onReloadBank,
  onOpenAdmin,
  onStartExam,
}: LobbyScreenProps) {
  const [name, setName] = useState(initialParticipant.name);
  const [participantNumber, setParticipantNumber] = useState(
    initialParticipant.participantNumber
  );
  const [mode, setMode] = useState<ExamMode>(initialMode);
  const [formationTrack, setFormationTrack] = useState<FormationTrack>(initialTrack);
  const [errors, setErrors] = useState<Partial<Record<keyof ParticipantInfo, string>>>({});
  const [pendingCandidate, setPendingCandidate] = useState<ParticipantInfo | null>(null);
  const [activeTab, setActiveTab] = useState<'exam' | 'leaderboard'>('exam');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const candidate: ParticipantInfo = {
      name: name.trim(),
      participantNumber: participantNumber.trim(),
    };
    const validation = validateParticipant(candidate);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setPendingCandidate(candidate);
  };

  const handleConfirmVerifiedStart = () => {
    if (!pendingCandidate) return;
    const confirmedParticipant = pendingCandidate;
    setPendingCandidate(null);
    onStartExam(confirmedParticipant, mode, formationTrack);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] dark:bg-slate-950 transition-colors">
      {/* Institutional BKN Top Header */}
      <header className="bg-[#0B2A5B] dark:bg-slate-900 text-white border-b-4 border-[#F59E0B] transition-colors">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BknEmblem className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-bold tracking-tight text-white truncate">
                SIMULASI CAT BKN
              </h1>
              <p className="text-[11px] sm:text-sm text-blue-100/85 truncate">
                Sistem Ujian Seleksi Kompetensi Dasar (SKD) CPNS
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-auto">
            <div className="hidden lg:block text-right text-xs text-blue-100/80 pr-2 border-r border-white/15">
              <div>Sesuai Standar CAT CPNS BKN</div>
              <div className="font-mono-tabular text-amber-300 font-medium">
                {bankSummary.examTotal} Soal HOTS · 100 Menit
              </div>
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
      </header>

      {/* Main Lobby Content */}
      <main className="flex-1 flex flex-col items-center px-4 sm:px-6 py-5 sm:py-9 max-w-6xl mx-auto w-full space-y-5 sm:space-y-6">
        {/* Lobby Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Navigasi Halaman Utama"
          className="w-full max-w-5xl grid grid-cols-2 sm:inline-flex sm:w-auto sm:self-start gap-1.5 p-1 bg-slate-200/75 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'exam'}
            onClick={() => setActiveTab('exam')}
            className={`min-h-[44px] px-3 sm:px-5 py-2 text-xs sm:text-sm font-bold rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'exam'
                ? 'bg-[#0B2A5B] dark:bg-sky-600 text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
            }`}
          >
            <Monitor className="w-4 h-4 shrink-0 hidden sm:inline" aria-hidden="true" />
            <span>Mulai Ujian</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'leaderboard'}
            onClick={() => setActiveTab('leaderboard')}
            className={`min-h-[44px] px-3 sm:px-5 py-2 text-xs sm:text-sm font-bold rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'leaderboard'
                ? 'bg-[#0B2A5B] dark:bg-sky-600 text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0 hidden sm:inline" aria-hidden="true" />
            <span>Peringkat Nasional</span>
          </button>
        </div>

        {activeTab === 'leaderboard' ? (
          <div className="w-full max-w-5xl">
            <LeaderboardSection />
          </div>
        ) : (
          <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
            {/* Left Panel: Exam Overview (flat hairline sections, no cards-within-cards) */}
            <section
              aria-label="Informasi Ujian SKD"
              className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-7 flex flex-col justify-between shadow-xs transition-colors"
            >
              <div>
                <h2 className="text-lg sm:text-2xl font-bold text-[#0B2A5B] dark:text-white text-balance">
                  Persiapan Ujian Computer Assisted Test
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Lengkapi identitas peserta dan pilih mode simulasi di sebelah kanan sebelum memasuki ruang ujian CAT.
                </p>

                <dl className="mt-6 border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  <div className="py-3 flex items-baseline justify-between gap-3">
                    <dt className="text-slate-500 dark:text-slate-400">Jumlah Butir Soal</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100 font-mono-tabular text-right">
                      {bankSummary.examTotal} Soal
                      {bankSummary.isFullBknFormat
                        ? ' (Standar BKN)'
                        : ` (Bank: ${bankSummary.bankTotal})`}
                    </dd>
                  </div>
                  <div className="py-3 flex items-baseline justify-between gap-3">
                    <dt className="text-slate-500 dark:text-slate-400">Waktu Pengerjaan</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100 font-mono-tabular text-right">
                      01:40:00 (100 Menit)
                    </dd>
                  </div>
                  <div className="py-3 flex items-baseline justify-between gap-3">
                    <dt className="text-slate-500 dark:text-slate-400">Komposisi Soal</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100 font-mono-tabular text-right">
                      TWK {bankSummary.examByCategory.TWK} · TIU{' '}
                      {bankSummary.examByCategory.TIU} · TKP{' '}
                      {bankSummary.examByCategory.TKP}
                    </dd>
                  </div>
                  <div className="py-3 flex items-baseline justify-between gap-3">
                    <dt className="text-slate-500 dark:text-slate-400">Tingkat Kesulitan</dt>
                    <dd className="font-medium text-slate-700 dark:text-slate-300 text-right">
                      Mudah · Sedang · Sulit
                    </dd>
                  </div>
                  <div className="py-3 flex items-baseline justify-between gap-3">
                    <dt className="text-slate-500 dark:text-slate-400">Jalur Formasi</dt>
                    <dd className="font-semibold text-[#0B2A5B] dark:text-sky-300 text-right">
                      {FORMATION_TRACKS[formationTrack].shortLabel}
                    </dd>
                  </div>
                </dl>

                {/* External JSON Bank Validation Summary (flat section) */}
                <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Bank Soal Valid</span>
                    </div>
                    <button
                      type="button"
                      onClick={onReloadBank}
                      disabled={isReloadingBank}
                      className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#0B2A5B] dark:text-sky-300 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-60 border border-slate-300 dark:border-slate-700 rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isReloadingBank ? 'animate-spin' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {isReloadingBank ? 'Memuat...' : 'Muat Ulang'}
                      </span>
                    </button>
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 font-mono-tabular">
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-sans whitespace-nowrap shrink-0">
                        <Database className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Total Bank Soal</span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {validationReport.stats.total} Soal
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        {validationReport.stats.byCategory.TWK} TWK ·{' '}
                        {validationReport.stats.byCategory.TIU} TIU ·{' '}
                        {validationReport.stats.byCategory.TKP} TKP ·{' '}
                        {validationReport.stats.figuralSvgCount} Figural SVG
                      </span>
                      <span className="truncate max-w-[180px]" title={validationReport.sourceUrl}>
                        {validationReport.sourceUrl}
                      </span>
                    </div>
                  </div>

                  {validationReport.warnings.length > 0 && (
                    <div
                      role="status"
                      className="rounded-lg border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2"
                    >
                      <AlertTriangle
                        className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400"
                        aria-hidden="true"
                      />
                      <div className="space-y-1">
                        {validationReport.warnings.map((warning, idx) => (
                          <p key={idx} className="leading-relaxed">
                            {warning}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Progres pengerjaan tersimpan otomatis di peramban. Pastikan posisi layar nyaman sebelum menekan Mulai Ujian.
              </div>
            </section>

            {/* Right Panel: Participant Form & Mode Selector */}
            <section
              aria-label="Formulir Masuk Ruang Ujian"
              className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-7 shadow-xs transition-colors"
            >
              <form onSubmit={handleSubmit} noValidate className="space-y-5 sm:space-y-6">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                    Identitas Peserta &amp; Mode Ujian
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    Masukkan nama Anda dan isi kolom doa &amp; harapan sebelum memulai ujian simulasi.
                  </p>
                </div>

                {/* Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="participant-name"
                      className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                    >
                      Nama Peserta
                    </label>
                    <input
                      id="participant-name"
                      name="participantName"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder="Contoh: Nama Lengkap Anda"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'error-name' : undefined}
                      className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm rounded-lg border bg-white dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 dark:focus:ring-sky-500/30 transition-colors ${
                        errors.name
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-slate-300 dark:border-slate-700 focus:border-[#0B2A5B] dark:focus:border-sky-500'
                      }`}
                    />
                    {errors.name && (
                      <p
                        id="error-name"
                        role="alert"
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-rose-400"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="participant-number"
                      className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                    >
                      Nomor Peserta (Doa &amp; Harapan)
                    </label>
                    <input
                      id="participant-number"
                      name="participantNumber"
                      type="text"
                      value={participantNumber}
                      onChange={(e) => {
                        setParticipantNumber(e.target.value);
                        if (errors.participantNumber) {
                          setErrors((prev) => ({ ...prev, participantNumber: undefined }));
                        }
                      }}
                      placeholder="Contoh: Bismillah Lolos CPNS 2027"
                      aria-invalid={Boolean(errors.participantNumber)}
                      aria-describedby={
                        errors.participantNumber
                          ? 'error-number'
                          : 'participant-number-note'
                      }
                      className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm rounded-lg border bg-white dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 dark:focus:ring-sky-500/30 transition-colors ${
                        errors.participantNumber
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-slate-300 dark:border-slate-700 focus:border-[#0B2A5B] dark:focus:border-sky-500'
                      }`}
                    />
                    <p
                      id="participant-number-note"
                      className="mt-1.5 text-xs text-amber-800 dark:text-amber-200/90 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/50 rounded-md px-2.5 py-1 leading-relaxed"
                    >
                      Diisi doa dan harapan terbaik Anda sebagai penyemangat simulasi.
                    </p>
                    {errors.participantNumber && (
                      <p
                        id="error-number"
                        role="alert"
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-rose-400"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {errors.participantNumber}
                      </p>
                    )}
                  </div>
                </div>

                {/* Formation Track Selection */}
                <div>
                  <label
                    htmlFor="formation-track"
                    className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                  >
                    Jalur Formasi (Standar Ambang Batas KepmenPANRB)
                  </label>
                  <select
                    id="formation-track"
                    name="formationTrack"
                    value={formationTrack}
                    onChange={(e) => setFormationTrack(e.target.value as FormationTrack)}
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 dark:focus:ring-sky-500/30 focus:border-[#0B2A5B] dark:focus:border-sky-500 transition-colors"
                  >
                    {(Object.keys(FORMATION_TRACKS) as FormationTrack[]).map((key) => (
                      <option key={key} value={key}>
                        {FORMATION_TRACKS[key].label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {FORMATION_TRACKS[formationTrack].description}
                  </p>
                </div>

                {/* Exam Mode Selection */}
                <fieldset>
                  <legend className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2.5">
                    Pilih Mode Ujian
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <label
                      className={`relative flex flex-col p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                        mode === 'latihan'
                          ? 'border-[#0B2A5B] bg-[#EFF4FB] dark:border-sky-500 dark:bg-sky-950/40'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <input
                        type="radio"
                        name="examMode"
                        value="latihan"
                        checked={mode === 'latihan'}
                        onChange={() => setMode('latihan')}
                        className="sr-only"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-sm font-bold text-[#0B2A5B] dark:text-sky-300">
                          <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                          Mode Latihan Interaktif
                        </span>
                        <span
                          aria-hidden="true"
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            mode === 'latihan'
                              ? 'border-[#0B2A5B] bg-[#0B2A5B] dark:border-sky-400 dark:bg-sky-500'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                          }`}
                        >
                          {mode === 'latihan' && (
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          )}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        Timer berhenti sementara saat opsi diklik dan langsung menampilkan kunci jawaban serta pembahasan.
                      </p>
                    </label>

                    <label
                      className={`relative flex flex-col p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                        mode === 'simulasi'
                          ? 'border-[#0B2A5B] bg-[#EFF4FB] dark:border-sky-500 dark:bg-sky-950/40'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <input
                        type="radio"
                        name="examMode"
                        value="simulasi"
                        checked={mode === 'simulasi'}
                        onChange={() => setMode('simulasi')}
                        className="sr-only"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-sm font-bold text-[#0B2A5B] dark:text-sky-300">
                          <Monitor className="w-4 h-4 shrink-0" aria-hidden="true" />
                          Mode Simulasi CAT Asli
                        </span>
                        <span
                          aria-hidden="true"
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            mode === 'simulasi'
                              ? 'border-[#0B2A5B] bg-[#0B2A5B] dark:border-sky-400 dark:bg-sky-500'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                          }`}
                        >
                          {mode === 'simulasi' && (
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          )}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        Timer 100 menit berjalan terus tanpa jeda dan tanpa kunci jawaban, menyerupai kondisi ujian resmi BKN.
                      </p>
                    </label>
                  </div>
                </fieldset>

                {/* Submit CTA */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Mode terpilih:{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {mode === 'latihan'
                        ? 'Mode Latihan Interaktif'
                        : 'Mode Simulasi CAT Asli'}
                    </strong>
                  </span>
                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[46px] px-7 py-2.5 bg-[#0B2A5B] hover:bg-[#123C7D] dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B] dark:focus-visible:outline-sky-400"
                  >
                    <span>Mulai Ujian</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>

      <PreExamConfirmModal
        open={pendingCandidate !== null}
        participant={pendingCandidate ?? { name: '', participantNumber: '' }}
        examMode={mode}
        formationTrack={formationTrack}
        examTotalQuestions={bankSummary.examTotal}
        onCancel={() => setPendingCandidate(null)}
        onConfirmStart={handleConfirmVerifiedStart}
      />

      <AppFooter onOpenAdmin={onOpenAdmin} />
    </div>
  );
}
