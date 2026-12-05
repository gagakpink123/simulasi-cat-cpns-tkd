import { Clock, Pause, User } from 'lucide-react';
import type { ExamMode, FormationTrack, ParticipantInfo } from '../types/exam';
import {
  FORMATION_TRACKS,
  formatCountdown,
  isLowTimeWarning,
} from '../utils/examLogic';
import type { ThemeMode } from '../utils/theme';
import { BknEmblem } from './BknEmblem';
import { FullscreenButton } from './FullscreenButton';
import { ThemeToggleButton } from './ThemeToggleButton';

interface ExamHeaderProps {
  participant: ParticipantInfo;
  mode: ExamMode;
  formationTrack?: FormationTrack;
  currentScore: number;
  remainingSeconds: number;
  isTimerPaused: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

export function ExamHeader({
  participant,
  mode,
  formationTrack = 'umum',
  currentScore,
  remainingSeconds,
  isTimerPaused,
  theme,
  onToggleTheme,
  isFullscreen = false,
  onToggleFullscreen,
}: ExamHeaderProps) {
  const formattedTime = formatCountdown(remainingSeconds);
  const isLowTime = isLowTimeWarning(remainingSeconds);
  const trackLabel = FORMATION_TRACKS[formationTrack].shortLabel;

  const timerBoxClass = isLowTime
    ? 'timer-blink-red text-white border-red-300'
    : isTimerPaused
      ? 'bg-amber-50 text-[#0B2A5B] border-amber-400 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-500/70'
      : 'bg-white text-[#0B2A5B] border-white dark:bg-slate-800 dark:text-white dark:border-slate-600';

  return (
    <header className="bg-[#0B2A5B] dark:bg-slate-900 text-white border-b-4 border-[#F59E0B] shadow-sm transition-colors print:hidden">
      <div className="max-w-[1440px] mx-auto px-3.5 sm:px-6 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        {/* Brand & Mode + Mobile Quick Controls */}
        <div className="w-full lg:w-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <BknEmblem className="w-8 h-8 sm:w-10 sm:h-10 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg font-bold tracking-tight text-white truncate">
                SIMULASI CAT BKN
              </h1>
              <p className="text-[11px] sm:text-xs text-blue-100/85 truncate">
                {mode === 'latihan'
                  ? 'Mode Latihan Interaktif'
                  : 'Mode Simulasi CAT Asli'}{' '}
                · Jalur {trackLabel}
              </p>
            </div>
          </div>

          <div className="flex lg:hidden items-center gap-1.5 shrink-0">
            <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
            {onToggleFullscreen && (
              <FullscreenButton
                isFullscreen={isFullscreen}
                onToggle={onToggleFullscreen}
              />
            )}
          </div>
        </div>

        {/* Participant Info + Live Score + Countdown Timer + Desktop Controls */}
        <div className="w-full lg:w-auto flex flex-wrap items-center justify-between lg:justify-end gap-2.5 sm:gap-3.5 lg:ml-auto">
          {/* Participant Identity */}
          <div className="flex items-center gap-2 sm:pr-2 sm:border-r sm:border-white/20 min-w-0">
            <div className="hidden sm:flex w-8 h-8 rounded-md bg-white/10 items-center justify-center shrink-0">
              <User className="w-4 h-4 text-amber-300" aria-hidden="true" />
            </div>
            <div className="text-left leading-tight min-w-0">
              <div
                data-testid="header-participant-name"
                className="text-xs sm:text-sm font-semibold text-white max-w-[150px] sm:max-w-[210px] truncate"
              >
                {participant.name}
              </div>
              <div
                data-testid="header-participant-number"
                className="text-[11px] text-amber-200/90 truncate max-w-[150px] sm:max-w-[210px]"
                title={`Doa & Harapan: ${participant.participantNumber}`}
              >
                Doa: {participant.participantNumber}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 ml-auto sm:ml-0">
            {/* Skor Real-Time Box */}
            <div
              data-testid="realtime-score-box"
              className="bg-[#081E42] dark:bg-slate-800/90 border border-white/25 dark:border-slate-700 rounded-md px-2.5 sm:px-3.5 py-1.5 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0"
            >
              <span className="text-[11px] sm:text-xs text-blue-100/85 font-medium">
                Skor:
              </span>
              <span
                data-testid="realtime-score-value"
                className="text-sm sm:text-base font-bold text-amber-300 font-mono-tabular"
              >
                {currentScore}
              </span>
            </div>

            {/* Countdown Timer */}
            <div
              data-testid="countdown-timer"
              data-low-time={isLowTime ? 'true' : 'false'}
              data-paused={isTimerPaused ? 'true' : 'false'}
              aria-label={`Sisa waktu ujian ${formattedTime}${
                isTimerPaused ? ', timer dijeda' : ''
              }`}
              className={`rounded-md px-2.5 sm:px-3.5 py-1.5 flex items-center gap-1.5 sm:gap-2 border whitespace-nowrap shrink-0 ${timerBoxClass}`}
            >
              {isTimerPaused ? (
                <Pause
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                    isLowTime ? 'text-white' : 'text-amber-700 dark:text-amber-300'
                  }`}
                  aria-hidden="true"
                />
              ) : (
                <Clock
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                    isLowTime ? 'text-white' : 'text-[#0B2A5B] dark:text-sky-300'
                  }`}
                  aria-hidden="true"
                />
              )}
              <span
                data-testid="countdown-timer-text"
                className="text-sm sm:text-base font-bold font-mono-tabular tracking-tight"
              >
                {formattedTime}
              </span>
              {isTimerPaused && (
                <span
                  className={`text-[11px] font-bold ${
                    isLowTime ? 'text-white' : 'text-amber-800 dark:text-amber-300'
                  }`}
                >
                  · Jeda
                </span>
              )}
            </div>

            <div className="hidden lg:flex items-center gap-2 shrink-0">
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
      </div>
    </header>
  );
}
