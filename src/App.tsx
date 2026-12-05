import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, FileWarning, RefreshCw } from 'lucide-react';
import { Analytics } from '@vercel/analytics/react';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { AppFooter } from './components/AppFooter';
import { BknEmblem } from './components/BknEmblem';
import { CancelExamConfirmModal } from './components/CancelExamConfirmModal';
import { ExamHeader } from './components/ExamHeader';
import { FinishConfirmModal } from './components/FinishConfirmModal';
import { LobbyScreen } from './components/LobbyScreen';
import { QuestionMapPanel } from './components/QuestionMapPanel';
import { QuestionPanel } from './components/QuestionPanel';
import { ScoreReportScreen } from './components/ScoreReportScreen';
import { SplashScreen } from './components/SplashScreen';
import { ThemeToggleButton } from './components/ThemeToggleButton';
import { UnsavedDraftModal } from './components/UnsavedDraftModal';
import {
  PUBLIC_BANK_URL,
  fetchAndValidateQuestionBank,
} from './data/questionBank';
import type {
  AnswersMap,
  BankValidationReport,
  ExamMode,
  ExamQuestion,
  ExamScreen,
  FormationTrack,
  OptionKey,
  ParticipantInfo,
} from './types/exam';
import {
  DEFAULT_FONT_SCALE,
  EXAM_DURATION_SECONDS,
  EXAM_STORAGE_KEY,
  EXAM_STORAGE_VERSION,
  calculateRealtimeScore,
  calculateScoreReport,
  clampFontScale,
  composeExamQuestions,
  deserializeExamProgress,
  getNextQuestionNumber,
  getPrevQuestionNumber,
  getQuestionBankSummary,
  restoreQuestionsFromIds,
  serializeExamProgress,
} from './utils/examLogic';
import { saveExamResultToLeaderboard } from './utils/leaderboardStorage';
import {
  applyClientTheme,
  readClientTheme,
  toggleThemeMode,
  type ThemeMode,
} from './utils/theme';

type BankLoadState =
  | { status: 'loading' }
  | { status: 'ready'; report: BankValidationReport; isReloading: boolean }
  | { status: 'error'; report: BankValidationReport; isReloading: boolean };

function shouldAutostartFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

function requestBrowserFullscreen(): void {
  if (typeof document === 'undefined') return;
  try {
    const el = document.documentElement;
    if (el && typeof el.requestFullscreen === 'function' && !document.fullscreenElement) {
      void el.requestFullscreen().catch(() => {});
    }
  } catch {
    // Abaikan jika browser/iframe menolak fullscreen
  }
}

function exitBrowserFullscreen(): void {
  if (typeof document === 'undefined') return;
  try {
    if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      void document.exitFullscreen().catch(() => {});
    }
  } catch {
    // Abaikan
  }
}

export default function App() {
  const [bankState, setBankState] = useState<BankLoadState>({ status: 'loading' });
  const hasHydratedSessionRef = useRef(false);
  const hasSubmittedResultRef = useRef(false);

  const [theme, setTheme] = useState<ThemeMode>(readClientTheme);
  const [screen, setScreen] = useState<ExamScreen>('lobby');
  const [participant, setParticipant] = useState<ParticipantInfo>({
    name: '',
    participantNumber: '',
  });
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [formationTrack, setFormationTrack] = useState<FormationTrack>('umum');
  const [examMode, setExamMode] = useState<ExamMode>('simulasi');
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [currentQuestionNumber, setCurrentQuestionNumber] = useState<number>(1);
  const [answers, setAnswers] = useState<AnswersMap>({});
  const [draftOption, setDraftOption] = useState<OptionKey | null>(null);
  const [fontScale, setFontScale] = useState<number>(DEFAULT_FONT_SCALE);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    EXAM_DURATION_SECONDS
  );
  const [isTimerPaused, setIsTimerPaused] = useState<boolean>(false);
  const [validationNotice, setValidationNotice] = useState<string | null>(null);
  const [isFinishModalOpen, setIsFinishModalOpen] = useState<boolean>(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState<boolean>(false);
  const [pendingNavTarget, setPendingNavTarget] = useState<number | null>(null);
  const [focusLeaveCount, setFocusLeaveCount] = useState<number>(0);
  const [showFocusWarning, setShowFocusWarning] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);
  const [isUsingLocalPreviewBank, setIsUsingLocalPreviewBank] = useState<boolean>(false);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = toggleThemeMode(prev);
      applyClientTheme(next, true);
      return next;
    });
  }, []);

  useEffect(() => {
    applyClientTheme(theme, false);
  }, [theme]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [screen]);

  const loadAndValidateBank = useCallback(async (isManualReload = false) => {
    setBankState((prev) => {
      if (isManualReload && prev.status !== 'loading') {
        return { ...prev, isReloading: true };
      }
      return { status: 'loading' };
    });

    const report = await fetchAndValidateQuestionBank(PUBLIC_BANK_URL);
    setIsUsingLocalPreviewBank(false);

    if (!report.valid) {
      setBankState({
        status: 'error',
        report,
        isReloading: false,
      });
      return;
    }

    if (!hasHydratedSessionRef.current) {
      hasHydratedSessionRef.current = true;
      let restored = false;

      if (typeof window !== 'undefined') {
        try {
          const rawSaved = window.localStorage.getItem(EXAM_STORAGE_KEY);
          if (rawSaved) {
            const saved = deserializeExamProgress(rawSaved);
            if (saved && (saved.screen === 'exam' || saved.screen === 'result')) {
              const restoredQuestions = restoreQuestionsFromIds(
                saved.questionIds,
                report.bankById,
                saved.optionOrders
              );
              if (restoredQuestions) {
                const resolvedScreen: ExamScreen =
                  saved.screen === 'result' || saved.remainingSeconds <= 0
                    ? 'result'
                    : 'exam';
                hasSubmittedResultRef.current = resolvedScreen === 'result';
                setShowSplash(false);
                setScreen(resolvedScreen);
                setParticipant(saved.participant);
                setFormationTrack(saved.formationTrack);
                setExamMode(saved.examMode);
                setExamQuestions(restoredQuestions);
                setCurrentQuestionNumber(saved.currentQuestionNumber);
                setAnswers(saved.answers);
                setDraftOption(saved.answers[saved.currentQuestionNumber] ?? null);
                setRemainingSeconds(saved.remainingSeconds);
                setFontScale(saved.fontScale);
                setFocusLeaveCount(saved.focusLeaveCount ?? 0);
                setShowFocusWarning((saved.focusLeaveCount ?? 0) > 0);
                restored = true;
              } else {
                window.localStorage.removeItem(EXAM_STORAGE_KEY);
              }
            } else {
              window.localStorage.removeItem(EXAM_STORAGE_KEY);
            }
          }
        } catch {
          // Abaikan jika localStorage tidak tersedia
        }
      }

      if (!restored && shouldAutostartFromUrl()) {
        hasSubmittedResultRef.current = false;
        setShowSplash(false);
        setExamQuestions(composeExamQuestions(report.questions));
        setScreen('exam');
      }
    }

    setBankState({
      status: 'ready',
      report,
      isReloading: false,
    });
  }, []);

  useEffect(() => {
    void loadAndValidateBank(false);
  }, [loadAndValidateBank]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (
      typeof document === 'undefined' ||
      bankState.status !== 'ready' ||
      screen !== 'exam' ||
      examMode !== 'simulasi'
    ) {
      return;
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setFocusLeaveCount((prev) => prev + 1);
        setShowFocusWarning(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [bankState.status, screen, examMode]);

  const bankSummary = useMemo(() => {
    if (bankState.status !== 'ready') return null;
    return getQuestionBankSummary(bankState.report.questions);
  }, [bankState]);

  const currentScore = useMemo(
    () => calculateRealtimeScore(examQuestions, answers),
    [examQuestions, answers]
  );

  // Countdown timer effect
  useEffect(() => {
    if (bankState.status !== 'ready' || screen !== 'exam' || isTimerPaused) {
      return;
    }

    const timerId = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [bankState.status, screen, isTimerPaused]);

  // Auto-finish exam when countdown reaches 00:00:00 and sync score to leaderboard
  useEffect(() => {
    if (bankState.status === 'ready' && screen === 'exam' && remainingSeconds <= 0) {
      setIsFinishModalOpen(false);
      setIsCancelModalOpen(false);
      setPendingNavTarget(null);
      setIsTimerPaused(false);
      exitBrowserFullscreen();

      if (!hasSubmittedResultRef.current && examQuestions.length > 0) {
        hasSubmittedResultRef.current = true;
        const report = calculateScoreReport(examQuestions, answers, formationTrack);
        void saveExamResultToLeaderboard(participant, formationTrack, examMode, report);
      }

      setScreen('result');
    }
  }, [
    bankState.status,
    screen,
    remainingSeconds,
    examQuestions,
    answers,
    formationTrack,
    participant,
    examMode,
  ]);

  // Persist exam and result progress in localStorage
  useEffect(() => {
    if (typeof window === 'undefined' || bankState.status !== 'ready') return;
    try {
      if ((screen === 'exam' || screen === 'result') && examQuestions.length > 0) {
        const optionOrders: Record<string, OptionKey[]> = {};
        for (const q of examQuestions) {
          if (q.optionOrder) {
            optionOrders[q.id] = q.optionOrder;
          }
        }
        const serialized = serializeExamProgress({
          version: EXAM_STORAGE_VERSION,
          screen,
          participant,
          formationTrack,
          examMode,
          questionIds: examQuestions.map((q) => q.id),
          optionOrders,
          currentQuestionNumber,
          answers,
          remainingSeconds,
          fontScale,
          focusLeaveCount,
        });
        window.localStorage.setItem(EXAM_STORAGE_KEY, serialized);
      }
    } catch {
      // Abaikan kegagalan penulisan storage
    }
  }, [
    bankState.status,
    screen,
    participant,
    formationTrack,
    examMode,
    examQuestions,
    currentQuestionNumber,
    answers,
    remainingSeconds,
    fontScale,
    focusLeaveCount,
  ]);

  const handleApplyPreviewBank = (previewReport: BankValidationReport) => {
    setBankState({
      status: 'ready',
      report: previewReport,
      isReloading: false,
    });
    setIsUsingLocalPreviewBank(true);
  };

  if (bankState.status === 'loading') {
    return <SplashScreen />;
  }

  if (bankState.status === 'error') {
    const { report, isReloading } = bankState;
    return (
      <div className="min-h-screen flex flex-col bg-[#F4F6F9] dark:bg-slate-950 transition-colors">
        <header className="bg-[#0B2A5B] dark:bg-slate-900 text-white border-b-4 border-[#F59E0B]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <BknEmblem className="w-10 h-10 shrink-0" />
              <div>
                <h1 className="text-base sm:text-xl font-bold tracking-tight text-white">
                  SIMULASI CAT BKN
                </h1>
                <p className="text-xs sm:text-sm text-blue-100/85">
                  Validasi Bank Soal Eksternal
                </p>
              </div>
            </div>
            <ThemeToggleButton theme={theme} onToggle={handleToggleTheme} />
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8">
          <section
            role="alert"
            aria-label="Laporan Kesalahan Validasi Bank Soal"
            className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-red-200 dark:border-rose-800/70 rounded-xl p-6 sm:p-8 shadow-xs"
          >
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-lg bg-red-50 dark:bg-rose-950/60 border border-red-200 dark:border-rose-800 text-red-700 dark:text-rose-300 shrink-0">
                <FileWarning className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  Bank Soal Gagal Dimuat atau Tidak Valid
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Sistem menemukan{' '}
                  <strong className="font-mono-tabular text-red-700 dark:text-rose-400">
                    {report.issues.length} kesalahan validasi
                  </strong>{' '}
                  pada berkas{' '}
                  <span className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200">
                    {report.sourceUrl}
                  </span>
                  . Perbaiki berkas JSON tersebut lalu muat ulang tanpa perlu membangun ulang aplikasi.
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle
                    className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  Daftar Temuan Validasi
                </span>
                <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                  {report.issues.length} temuan
                </span>
              </div>
              <ul className="max-h-72 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-700 text-xs sm:text-sm">
                {report.issues.map((issue, idx) => (
                  <li key={`${issue.index}-${issue.field}-${idx}`} className="px-4 py-3 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs">
                      {issue.index >= 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold">
                          Baris #{issue.index + 1}
                        </span>
                      )}
                      {issue.id && (
                        <span className="px-1.5 py-0.5 rounded bg-red-100 dark:bg-rose-950 text-red-800 dark:text-rose-300 font-semibold">
                          ID: {issue.id}
                        </span>
                      )}
                      <span className="text-slate-500 dark:text-slate-400">
                        Field: {issue.field}
                      </span>
                    </div>
                    <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                      {issue.message}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pastikan setiap soal memiliki ID unik, opsi A–E lengkap, dan aturan poin BKN yang benar.
              </p>
              <button
                type="button"
                onClick={() => void loadAndValidateBank(true)}
                disabled={isReloading}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 bg-[#0B2A5B] hover:bg-[#123C7D] dark:bg-sky-600 dark:hover:bg-sky-500 disabled:opacity-60 text-white text-sm font-bold rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B]"
              >
                <RefreshCw
                  className={`w-4 h-4 shrink-0 ${isReloading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {isReloading ? 'Memvalidasi Ulang...' : 'Muat Ulang Bank Soal'}
                </span>
              </button>
            </div>
          </section>
        </main>

        <AppFooter onOpenAdmin={() => setIsAdminModalOpen(true)} />
        <AdminDashboardModal
          open={isAdminModalOpen}
          currentQuestions={[]}
          isUsingLocalPreviewBank={isUsingLocalPreviewBank}
          onClose={() => setIsAdminModalOpen(false)}
          onApplyPreviewBank={handleApplyPreviewBank}
          onResetServerBank={() => void loadAndValidateBank(true)}
        />
        <Analytics />
      </div>
    );
  }

  const totalExamQuestions = examQuestions.length;
  const hasUnsavedDraft =
    draftOption !== null && draftOption !== answers[currentQuestionNumber];

  const navigateToQuestion = (
    nextNumber: number,
    nextAnswers: AnswersMap = answers,
    maxCount: number = totalExamQuestions
  ) => {
    const clamped = Math.min(maxCount, Math.max(1, nextNumber));
    setCurrentQuestionNumber(clamped);
    setDraftOption(nextAnswers[clamped] ?? null);
    setIsTimerPaused(false);
    setValidationNotice(null);
  };

  const requestNavigateToQuestion = (nextNumber: number) => {
    const clamped = Math.min(totalExamQuestions, Math.max(1, nextNumber));
    if (clamped === currentQuestionNumber) return;

    if (hasUnsavedDraft) {
      setPendingNavTarget(clamped);
      return;
    }
    navigateToQuestion(clamped);
  };

  const handleSaveDraftAndMove = () => {
    if (pendingNavTarget === null || !draftOption) {
      setPendingNavTarget(null);
      return;
    }
    const updatedAnswers: AnswersMap = {
      ...answers,
      [currentQuestionNumber]: draftOption,
    };
    setAnswers(updatedAnswers);
    navigateToQuestion(pendingNavTarget, updatedAnswers, totalExamQuestions);
    setPendingNavTarget(null);
  };

  const handleDiscardDraftAndMove = () => {
    if (pendingNavTarget === null) return;
    navigateToQuestion(pendingNavTarget);
    setPendingNavTarget(null);
  };

  const handleStartExam = (
    nextParticipant: ParticipantInfo,
    mode: ExamMode,
    nextTrack: FormationTrack
  ) => {
    const freshlyComposed = composeExamQuestions(bankState.report.questions);
    hasSubmittedResultRef.current = false;
    setParticipant(nextParticipant);
    setFormationTrack(nextTrack);
    setExamMode(mode);
    setExamQuestions(freshlyComposed);
    setAnswers({});
    setDraftOption(null);
    setCurrentQuestionNumber(1);
    setRemainingSeconds(EXAM_DURATION_SECONDS);
    setIsTimerPaused(false);
    setValidationNotice(null);
    setIsFinishModalOpen(false);
    setIsCancelModalOpen(false);
    setPendingNavTarget(null);
    setFocusLeaveCount(0);
    setShowFocusWarning(false);
    setScreen('exam');

    if (mode === 'simulasi') {
      requestBrowserFullscreen();
    }
  };

  const handleToggleFullscreen = () => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      exitBrowserFullscreen();
    } else {
      requestBrowserFullscreen();
    }
  };

  const handleSelectOption = (key: OptionKey) => {
    setDraftOption(key);
    if (examMode === 'latihan') {
      setIsTimerPaused(true);
    }
    if (validationNotice) {
      setValidationNotice(null);
    }
  };

  const handleSaveAndNext = () => {
    if (!draftOption) {
      setValidationNotice(
        'Pilih salah satu jawaban (A–E) terlebih dahulu, atau gunakan tombol Lewati Soal.'
      );
      return;
    }

    const updatedAnswers: AnswersMap = {
      ...answers,
      [currentQuestionNumber]: draftOption,
    };
    setAnswers(updatedAnswers);
    setIsTimerPaused(false);

    if (currentQuestionNumber < totalExamQuestions) {
      navigateToQuestion(
        getNextQuestionNumber(currentQuestionNumber, totalExamQuestions),
        updatedAnswers,
        totalExamQuestions
      );
    } else {
      setValidationNotice(null);
    }
  };

  const handleSkipQuestion = () => {
    if (currentQuestionNumber < totalExamQuestions) {
      requestNavigateToQuestion(
        getNextQuestionNumber(currentQuestionNumber, totalExamQuestions)
      );
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionNumber > 1) {
      requestNavigateToQuestion(getPrevQuestionNumber(currentQuestionNumber));
    }
  };

  const handleConfirmFinishExam = () => {
    setIsFinishModalOpen(false);
    setIsCancelModalOpen(false);
    setPendingNavTarget(null);
    setIsTimerPaused(false);
    exitBrowserFullscreen();

    if (!hasSubmittedResultRef.current && examQuestions.length > 0) {
      hasSubmittedResultRef.current = true;
      const report = calculateScoreReport(examQuestions, answers, formationTrack);
      void saveExamResultToLeaderboard(participant, formationTrack, examMode, report);
    }

    setScreen('result');
  };

  const handleReturnToLobby = () => {
    hasSubmittedResultRef.current = false;
    setIsFinishModalOpen(false);
    setIsCancelModalOpen(false);
    setPendingNavTarget(null);
    setIsTimerPaused(false);
    setAnswers({});
    setDraftOption(null);
    setCurrentQuestionNumber(1);
    setRemainingSeconds(EXAM_DURATION_SECONDS);
    setValidationNotice(null);
    setFocusLeaveCount(0);
    setShowFocusWarning(false);
    exitBrowserFullscreen();
    try {
      window.localStorage.removeItem(EXAM_STORAGE_KEY);
    } catch {
      // Abaikan
    }
    setScreen('lobby');
  };

  if (screen === 'lobby' && bankSummary) {
    return (
      <>
        {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
        <LobbyScreen
          participant={participant}
          selectedMode={examMode}
          selectedFormationTrack={formationTrack}
          bankSummary={bankSummary}
          validationReport={bankState.report}
          isReloadingBank={bankState.isReloading}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onReloadBank={() => void loadAndValidateBank(true)}
          onOpenAdmin={() => setIsAdminModalOpen(true)}
          onStartExam={handleStartExam}
        />
        <AdminDashboardModal
          open={isAdminModalOpen}
          currentQuestions={bankState.report.questions}
          isUsingLocalPreviewBank={isUsingLocalPreviewBank}
          onClose={() => setIsAdminModalOpen(false)}
          onApplyPreviewBank={handleApplyPreviewBank}
          onResetServerBank={() => void loadAndValidateBank(true)}
        />
        <Analytics />
      </>
    );
  }

  if (screen === 'result') {
    return (
      <>
        <ScoreReportScreen
          participant={participant}
          examMode={examMode}
          formationTrack={formationTrack}
          questions={examQuestions}
          answers={answers}
          remainingSeconds={remainingSeconds}
          focusLeaveCount={focusLeaveCount}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onReturnToLobby={handleReturnToLobby}
        />
        <Analytics />
      </>
    );
  }

  const activeQuestion =
    examQuestions[currentQuestionNumber - 1] ?? examQuestions[0];

  if (!activeQuestion) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] dark:bg-slate-950 transition-colors">
      <ExamHeader
        participant={participant}
        mode={examMode}
        formationTrack={formationTrack}
        currentScore={currentScore}
        remainingSeconds={remainingSeconds}
        isTimerPaused={isTimerPaused}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4">
        {examMode === 'simulasi' && showFocusWarning && focusLeaveCount > 0 && (
          <div
            data-testid="kiosk-focus-warning"
            role="alert"
            className="bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700/70 text-amber-950 dark:text-amber-100 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs"
          >
            <div className="flex items-start gap-2.5 text-xs sm:text-sm">
              <AlertTriangle
                className="w-4 h-4 sm:w-5 sm:h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong>Peringatan Mode Simulasi CAT:</strong> Terdeteksi keluar atau berpindah dari jendela ujian sebanyak{' '}
                <strong className="font-mono-tabular">{focusLeaveCount}</strong> kali. Harap tetap berada pada layar ujian hingga selesai.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowFocusWarning(false)}
              className="text-xs font-semibold text-amber-900 dark:text-amber-200 hover:underline underline-offset-2 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-10 gap-5 items-start">
          {/* Left Column (70% width): Question Area */}
          <div className="lg:col-span-7">
            <QuestionPanel
              question={activeQuestion}
              totalQuestions={totalExamQuestions}
              examMode={examMode}
              selectedOption={draftOption}
              savedOption={answers[currentQuestionNumber]}
              fontScale={fontScale}
              isTimerPaused={isTimerPaused}
              validationNotice={validationNotice}
              onSelectOption={handleSelectOption}
              onDecreaseFont={() =>
                setFontScale((prev) => clampFontScale(prev - 1))
              }
              onIncreaseFont={() =>
                setFontScale((prev) => clampFontScale(prev + 1))
              }
              onPrevious={handlePreviousQuestion}
              onSkip={handleSkipQuestion}
              onSaveAndNext={handleSaveAndNext}
            />
          </div>

          {/* Right Column (30% width): Question Map & Stats */}
          <div className="lg:col-span-3">
            <QuestionMapPanel
              currentQuestionNumber={currentQuestionNumber}
              totalQuestions={totalExamQuestions}
              answers={answers}
              onSelectQuestion={requestNavigateToQuestion}
              onRequestFinish={() => setIsFinishModalOpen(true)}
              onRequestCancel={() => setIsCancelModalOpen(true)}
            />
          </div>
        </div>
      </main>

      <UnsavedDraftModal
        open={pendingNavTarget !== null}
        questionNumber={currentQuestionNumber}
        draftOption={draftOption}
        targetNumber={pendingNavTarget}
        onSaveAndMove={handleSaveDraftAndMove}
        onDiscardAndMove={handleDiscardDraftAndMove}
        onCancel={() => setPendingNavTarget(null)}
      />

      <FinishConfirmModal
        open={isFinishModalOpen}
        totalQuestions={totalExamQuestions}
        answers={answers}
        onCancel={() => setIsFinishModalOpen(false)}
        onConfirmFinish={handleConfirmFinishExam}
      />

      <CancelExamConfirmModal
        open={isCancelModalOpen}
        totalQuestions={totalExamQuestions}
        answers={answers}
        onCancel={() => setIsCancelModalOpen(false)}
        onConfirmCancel={handleReturnToLobby}
      />
      <Analytics />
    </div>
  );
}
