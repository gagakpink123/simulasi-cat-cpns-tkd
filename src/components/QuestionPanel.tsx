import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  SkipForward,
  XCircle,
} from 'lucide-react';
import type { ExamMode, ExamQuestion, OptionKey } from '../types/exam';
import {
  DIFFICULTY_LABELS,
  MAX_FONT_SCALE,
  MIN_FONT_SCALE,
  scoreQuestion,
} from '../utils/examLogic';
import { SvgQuestionFigure } from './SvgQuestionFigure';

interface QuestionPanelProps {
  question: ExamQuestion;
  totalQuestions: number;
  examMode: ExamMode;
  selectedOption: OptionKey | null;
  savedOption: OptionKey | undefined;
  fontScale: number;
  isTimerPaused: boolean;
  validationNotice: string | null;
  onSelectOption: (key: OptionKey) => void;
  onDecreaseFont: () => void;
  onIncreaseFont: () => void;
  onPrevious: () => void;
  onSkip: () => void;
  onSaveAndNext: () => void;
}

const FONT_SIZE_CLASSES = [
  'text-[14px] leading-relaxed',
  'text-[15.5px] leading-relaxed',
  'text-[17px] leading-relaxed',
  'text-[19px] leading-relaxed',
  'text-[21px] leading-relaxed',
] as const;

const OPTION_TEXT_CLASSES = [
  'text-[13.5px] leading-snug',
  'text-[15px] leading-snug',
  'text-[16.5px] leading-snug',
  'text-[18px] leading-snug',
  'text-[20px] leading-snug',
] as const;

export function QuestionPanel({
  question,
  totalQuestions,
  examMode,
  selectedOption,
  savedOption,
  fontScale,
  isTimerPaused,
  validationNotice,
  onSelectOption,
  onDecreaseFont,
  onIncreaseFont,
  onPrevious,
  onSkip,
  onSaveAndNext,
}: QuestionPanelProps) {
  const questionTextClass =
    FONT_SIZE_CLASSES[fontScale] ?? FONT_SIZE_CLASSES[1];
  const optionTextClass =
    OPTION_TEXT_CLASSES[fontScale] ?? OPTION_TEXT_CLASSES[1];

  const isFirstQuestion = question.number <= 1;
  const isLastQuestion = question.number >= totalQuestions;
  const showInteractiveExplanation =
    examMode === 'latihan' && selectedOption !== null;

  const earnedPointsForDraft =
    selectedOption !== null ? scoreQuestion(question, selectedOption) : 0;
  const hasUnsavedDraft =
    selectedOption !== null && selectedOption !== savedOption;
  const hasAllOptionSvgs = question.options.every((opt) =>
    Boolean(opt.svgGraphic)
  );
  const isSimulasiMode = examMode === 'simulasi';

  return (
    <section
      aria-label={`Area Soal Nomor ${question.number}`}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs flex flex-col justify-between transition-colors"
    >
      {/* Question Header Bar */}
      <div>
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-3 rounded-t-xl">
          <div className="flex flex-wrap items-baseline gap-2 min-w-0">
            <h2
              data-testid="question-label"
              className="text-base sm:text-lg font-bold text-[#0B2A5B] dark:text-white"
            >
              Soal No. {question.number} - {question.category}
            </h2>
            <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
              · {question.subCategory} · Tingkat{' '}
              {DIFFICULTY_LABELS[question.difficulty]}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
              Ukuran Teks:
            </span>
            <div className="inline-flex items-center border border-slate-300 dark:border-slate-700 rounded-md overflow-hidden bg-white dark:bg-slate-800">
              <button
                type="button"
                onClick={onDecreaseFont}
                disabled={fontScale <= MIN_FONT_SCALE}
                aria-label="Perkecil ukuran teks"
                className="min-w-[40px] min-h-[38px] px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors border-r border-slate-300 dark:border-slate-700 cursor-pointer"
              >
                A-
              </button>
              <button
                type="button"
                onClick={onIncreaseFont}
                disabled={fontScale >= MAX_FONT_SCALE}
                aria-label="Perbesar ukuran teks"
                className="min-w-[40px] min-h-[38px] px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                A+
              </button>
            </div>
          </div>
        </div>

        {/* Question Prompt & Options */}
        <div
          className={`p-4 sm:p-7 space-y-5 sm:space-y-6 ${isSimulasiMode ? 'select-none' : ''}`}
          onCopy={(e) => {
            if (isSimulasiMode) e.preventDefault();
          }}
          onContextMenu={(e) => {
            if (isSimulasiMode) e.preventDefault();
          }}
        >
          <div>
            <p
              data-testid="question-prompt"
              className={`${questionTextClass} text-slate-900 dark:text-slate-100 font-medium`}
            >
              {question.prompt}
            </p>
            {question.svgGraphic && (
              <SvgQuestionFigure
                svg={question.svgGraphic}
                alt={`Gambar soal figural nomor ${question.number}`}
              />
            )}
            <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
              {savedOption && (
                <p className="text-xs font-medium text-[#16A34A] dark:text-emerald-400">
                  Jawaban tersimpan saat ini: Opsi {savedOption}
                </p>
              )}
              {hasUnsavedDraft && (
                <span
                  data-testid="unsaved-draft-indicator"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-700/70 rounded px-2 py-0.5"
                >
                  Pilihan Opsi {selectedOption} belum disimpan
                </span>
              )}
            </div>
          </div>

          <fieldset>
            <legend className="sr-only">
              Pilihan Jawaban Soal Nomor {question.number}
            </legend>
            <div
              className={
                hasAllOptionSvgs
                  ? 'grid grid-cols-2 sm:grid-cols-5 gap-3'
                  : 'space-y-2.5'
              }
            >
              {question.options.map((opt) => {
                const isSelected = selectedOption === opt.key;
                const isCorrectInPractice =
                  showInteractiveExplanation &&
                  question.category !== 'TKP' &&
                  question.correctOption === opt.key;
                const isWrongSelectedInPractice =
                  showInteractiveExplanation &&
                  question.category !== 'TKP' &&
                  isSelected &&
                  question.correctOption !== opt.key;

                let cardStyle =
                  'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50/70 dark:hover:bg-slate-800';
                let letterStyle =
                  'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200';

                if (isCorrectInPractice) {
                  cardStyle =
                    'border-[#16A34A] dark:border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 ring-1 ring-[#16A34A] dark:ring-emerald-500';
                  letterStyle =
                    'bg-[#16A34A] border-[#16A34A] text-white';
                } else if (isWrongSelectedInPractice) {
                  cardStyle =
                    'border-[#DC2626] dark:border-rose-500 bg-red-50/70 dark:bg-rose-950/40 ring-1 ring-[#DC2626] dark:ring-rose-500';
                  letterStyle =
                    'bg-[#DC2626] border-[#DC2626] text-white';
                } else if (isSelected) {
                  cardStyle =
                    'border-[#0B2A5B] dark:border-sky-500 bg-[#EFF4FB] dark:bg-sky-950/50 ring-1 ring-[#0B2A5B] dark:ring-sky-500';
                  letterStyle =
                    'bg-[#0B2A5B] dark:bg-sky-600 border-[#0B2A5B] dark:border-sky-600 text-white';
                }

                if (hasAllOptionSvgs && opt.svgGraphic) {
                  const optDataUri = `data:image/svg+xml;utf8,${encodeURIComponent(opt.svgGraphic)}`;
                  return (
                    <label
                      key={opt.key}
                      data-testid={`option-card-${opt.key}`}
                      className={`flex flex-col items-center justify-between gap-2 p-3 rounded-lg border transition-colors cursor-pointer ${cardStyle}`}
                    >
                      <input
                        type="radio"
                        name={`question-${question.number}-option`}
                        value={opt.key}
                        checked={isSelected}
                        onChange={() => onSelectOption(opt.key)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`w-7 h-7 rounded-md text-xs font-bold flex items-center justify-center shrink-0 border transition-colors ${letterStyle}`}
                      >
                        {opt.key}
                      </span>
                      <div className="w-full rounded bg-white p-1.5 flex items-center justify-center border border-slate-200 dark:border-slate-700">
                        <img
                          src={optDataUri}
                          alt={opt.text}
                          className="w-full max-w-[110px] h-auto select-none pointer-events-none"
                          loading="eager"
                        />
                      </div>
                      <span className="sr-only">{opt.text}</span>
                    </label>
                  );
                }

                return (
                  <label
                    key={opt.key}
                    data-testid={`option-card-${opt.key}`}
                    className={`flex items-start gap-3.5 p-3.5 sm:p-4 rounded-lg border transition-colors cursor-pointer min-h-[48px] ${cardStyle}`}
                  >
                    <input
                      type="radio"
                      name={`question-${question.number}-option`}
                      value={opt.key}
                      checked={isSelected}
                      onChange={() => onSelectOption(opt.key)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`w-7 h-7 rounded-md text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 border transition-colors ${letterStyle}`}
                    >
                      {opt.key}
                    </span>
                    <div className="flex-1 space-y-2 pt-0.5">
                      <span className={`${optionTextClass} text-slate-800 dark:text-slate-100 block`}>
                        {opt.text}
                      </span>
                      {opt.svgGraphic && (
                        <img
                          src={`data:image/svg+xml;utf8,${encodeURIComponent(opt.svgGraphic)}`}
                          alt={opt.text}
                          className="w-28 h-auto rounded border border-slate-200 dark:border-slate-700 bg-white p-1 select-none"
                          loading="eager"
                        />
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Interactive Practice Explanation Box */}
          {showInteractiveExplanation && selectedOption && (
            <div
              data-testid="practice-explanation-box"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/70 p-4 sm:p-5 space-y-3"
            >
              {question.category === 'TKP' && question.optionScores ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-2.5">
                    <div className="inline-flex items-center gap-2 text-sm font-bold text-[#0B2A5B] dark:text-sky-300">
                      <BookOpenCheck
                        className="w-4 h-4 shrink-0 text-[#0B2A5B] dark:text-sky-300"
                        aria-hidden="true"
                      />
                      <span>Kunci Poin &amp; Pembahasan TKP</span>
                    </div>
                    <span className="text-xs font-bold text-[#0B2A5B] dark:text-sky-300 font-mono-tabular">
                      Pilihan Anda ({selectedOption}): +{earnedPointsForDraft} Poin
                    </span>
                  </div>

                  <div
                    data-testid="tkp-points-breakdown"
                    className="grid grid-cols-2 sm:grid-cols-5 gap-2"
                  >
                    {question.options.map((opt) => {
                      const pts = question.optionScores?.[opt.key] ?? 0;
                      const isPicked = opt.key === selectedOption;
                      const isBest = pts === 5;
                      return (
                        <div
                          key={opt.key}
                          className={`rounded-md border px-3 py-2 text-xs font-mono-tabular flex items-center justify-between ${
                            isPicked
                              ? 'border-[#0B2A5B] dark:border-sky-500 bg-[#EFF4FB] dark:bg-sky-950/60 text-[#0B2A5B] dark:text-sky-200 font-bold'
                              : isBest
                                ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-300 font-semibold'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span>Opsi {opt.key}</span>
                          <span>{pts} poin</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-2.5">
                  {selectedOption === question.correctOption ? (
                    <div className="inline-flex items-center gap-2 text-sm font-bold text-[#15803D] dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Jawaban Anda Benar (+5 Poin)</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-2 text-sm font-bold text-[#DC2626] dark:text-rose-400">
                      <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Jawaban Kurang Tepat (0 Poin)</span>
                    </div>
                  )}
                  <span className="text-xs sm:text-sm font-bold text-[#0B2A5B] dark:text-sky-300">
                    Kunci Jawaban: Opsi {question.correctOption}
                  </span>
                </div>
              )}

              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {question.explanation}
              </p>

              {isTimerPaused && (
                <p className="text-xs text-amber-800 dark:text-amber-300 font-medium pt-1">
                  Timer sedang dijeda. Klik Simpan dan Lanjutkan atau pindah nomor untuk melanjutkan hitungan waktu.
                </p>
              )}
            </div>
          )}

          {validationNotice && (
            <div
              role="status"
              className="flex items-center gap-2 text-xs sm:text-sm font-medium text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-700/70 rounded-lg px-3.5 py-2.5"
            >
              <AlertCircle
                className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <span>{validationNotice}</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom 3 Navigation Actions (ergonomic grid on mobile, split bar on sm+) */}
      <div className="px-4 sm:px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 rounded-b-xl grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onPrevious}
          disabled={isFirstQuestion}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          <span>Sebelumnya</span>
        </button>

        <button
          type="button"
          onClick={onSkip}
          disabled={isLastQuestion}
          className="sm:hidden inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SkipForward className="w-4 h-4" aria-hidden="true" />
          <span>Lewati Soal</span>
        </button>

        <div className="col-span-2 sm:col-span-1 flex items-center gap-2.5 sm:ml-auto">
          <button
            type="button"
            onClick={onSkip}
            disabled={isLastQuestion}
            className="hidden sm:inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SkipForward className="w-4 h-4" aria-hidden="true" />
            <span>Lewati Soal</span>
          </button>

          <button
            type="button"
            onClick={onSaveAndNext}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2 text-sm font-bold text-white bg-[#0B2A5B] hover:bg-[#123C7D] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B] dark:focus-visible:outline-sky-400"
          >
            <span>Simpan dan Lanjutkan</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
