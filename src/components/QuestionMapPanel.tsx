import { useEffect, useRef } from 'react';
import { LogOut, XCircle } from 'lucide-react';
import type { AnswersMap } from '../types/exam';
import { calculateExamStats } from '../utils/examLogic';

interface QuestionMapPanelProps {
  currentQuestionNumber: number;
  totalQuestions: number;
  answers: AnswersMap;
  onSelectQuestion: (questionNumber: number) => void;
  onRequestFinish: () => void;
  onRequestCancel: () => void;
}

export function QuestionMapPanel({
  currentQuestionNumber,
  totalQuestions,
  answers,
  onSelectQuestion,
  onRequestFinish,
  onRequestCancel,
}: QuestionMapPanelProps) {
  const stats = calculateExamStats(answers, totalQuestions);
  const activeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (activeButtonRef.current) {
      activeButtonRef.current.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      });
    }
  }, [currentQuestionNumber]);

  const questionNumbers = Array.from(
    { length: totalQuestions },
    (_, idx) => idx + 1
  );

  return (
    <aside
      aria-label="Peta Soal dan Statistik Ujian"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs flex flex-col justify-between transition-colors"
    >
      <div>
        {/* Stats Header */}
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 rounded-t-xl">
          <h2 className="text-sm font-bold text-[#0B2A5B] dark:text-white mb-1.5">
            Peta Soal Ujian
          </h2>
          <div
            data-testid="question-stats"
            className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300 font-mono-tabular"
          >
            <span>Total: {stats.total}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              |
            </span>
            <span className="text-[#16A34A] dark:text-emerald-400">
              Dijawab: {stats.answered}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              |
            </span>
            <span className="text-[#DC2626] dark:text-rose-400">
              Belum: {stats.unanswered}
            </span>
          </div>
        </div>

        {/* Status Legend */}
        <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          <div className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="w-3.5 h-3.5 rounded-xs bg-[#DC2626] inline-block"
            />
            <span>Belum Dijawab</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="w-3.5 h-3.5 rounded-xs bg-[#16A34A] inline-block"
            />
            <span>Sudah Dijawab</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="w-3.5 h-3.5 rounded-xs bg-white dark:bg-slate-900 border-[2.5px] border-[#1D4ED8] dark:border-sky-400 inline-block"
            />
            <span>Soal Aktif</span>
          </div>
        </div>

        {/* 1..110 Question Number Grid */}
        <div className="p-3.5">
          <div
            data-testid="question-map-grid"
            className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-6 xl:grid-cols-7 gap-1.5 max-h-[378px] overflow-y-auto p-1.5"
          >
            {questionNumbers.map((num) => {
              const isAnswered = answers[num] !== undefined;
              const isActive = num === currentQuestionNumber;

              return (
                <button
                  key={num}
                  ref={isActive ? activeButtonRef : null}
                  type="button"
                  onClick={() => onSelectQuestion(num)}
                  aria-current={isActive ? 'step' : undefined}
                  aria-label={`Soal nomor ${num}, ${
                    isAnswered ? 'sudah dijawab' : 'belum dijawab'
                  }${isActive ? ', sedang aktif' : ''}`}
                  className={`h-[42px] rounded-md text-xs font-bold font-mono-tabular flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B] dark:focus-visible:outline-sky-400 ${
                    isAnswered
                      ? 'bg-[#16A34A] hover:bg-[#15803D] text-white'
                      : 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                  } ${
                    isActive
                      ? 'ring-[3px] ring-[#1D4ED8] dark:ring-sky-400 ring-offset-2 dark:ring-offset-slate-900 border-2 border-white shadow-sm'
                      : ''
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Finish & Cancel Exam Actions */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 rounded-b-xl space-y-2.5">
        <button
          type="button"
          onClick={onRequestFinish}
          className="w-full min-h-[44px] px-4 py-2.5 bg-[#E04318] hover:bg-[#C23610] text-white text-sm font-bold rounded-lg inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E04318]"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Selesai Ujian</span>
        </button>

        <button
          type="button"
          data-testid="cancel-exam-button"
          onClick={onRequestCancel}
          className="w-full min-h-[44px] px-4 py-2.5 bg-white dark:bg-slate-800/90 hover:bg-red-50 dark:hover:bg-rose-950/50 text-red-700 dark:text-rose-300 border border-red-300 dark:border-rose-800/80 text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Batalkan Ujian</span>
        </button>
      </div>
    </aside>
  );
}
