import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import type { AnswersMap, ExamQuestion, QuestionCategory } from '../types/exam';
import { DIFFICULTY_LABELS, scoreQuestion } from '../utils/examLogic';
import { SvgQuestionFigure } from './SvgQuestionFigure';

interface AnswerReviewListProps {
  questions: readonly ExamQuestion[];
  answers: AnswersMap;
}

type ReviewFilter = 'ALL' | QuestionCategory | 'IMPROVABLE';

export function AnswerReviewList({ questions, answers }: AnswerReviewListProps) {
  const [filter, setFilter] = useState<ReviewFilter>('ALL');

  const counts = useMemo(() => {
    let twk = 0;
    let tiu = 0;
    let tkp = 0;
    let improvable = 0;

    for (const q of questions) {
      if (q.category === 'TWK') twk += 1;
      else if (q.category === 'TIU') tiu += 1;
      else tkp += 1;

      const earned = scoreQuestion(q, answers[q.number]);
      if (earned < 5) improvable += 1;
    }

    return {
      all: questions.length,
      twk,
      tiu,
      tkp,
      improvable,
    };
  }, [questions, answers]);

  const filteredQuestions = useMemo(() => {
    if (filter === 'ALL') return questions;
    if (filter === 'IMPROVABLE') {
      return questions.filter((q) => scoreQuestion(q, answers[q.number]) < 5);
    }
    return questions.filter((q) => q.category === filter);
  }, [questions, answers, filter]);

  const filterTabs: { id: ReviewFilter; label: string; count: number }[] = [
    { id: 'ALL', label: 'Semua', count: counts.all },
    { id: 'TWK', label: 'TWK', count: counts.twk },
    { id: 'TIU', label: 'TIU', count: counts.tiu },
    { id: 'TKP', label: 'TKP', count: counts.tkp },
    { id: 'IMPROVABLE', label: 'Belum Maksimal', count: counts.improvable },
  ];

  return (
    <section
      id="pembahasan-lengkap"
      data-testid="answer-review-section"
      aria-label="Pembahasan Lengkap Seluruh Soal"
      className="space-y-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs px-5 sm:px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#0B2A5B] dark:text-white">
            Pembahasan Lengkap ({questions.length} Soal)
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Menampilkan {filteredQuestions.length} soal beserta jawaban Anda, kunci/bobot poin, dan pembahasan.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter kategori pembahasan"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
        >
          {filterTabs.map((tab) => {
            const isActive = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-[#0B2A5B] dark:text-sky-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>
      </div>

      {filteredQuestions.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
          <CheckCircle2
            className="w-8 h-8 text-[#16A34A] dark:text-emerald-400 mx-auto mb-2"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Seluruh soal pada kategori ini sudah dijawab dengan poin maksimal.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredQuestions.map((question) => {
            const userAnswer = answers[question.number];
            const earnedPoints = scoreQuestion(question, userAnswer);
            const isTkp = question.category === 'TKP';
            const isCorrectNonTkp =
              !isTkp && userAnswer !== undefined && userAnswer === question.correctOption;
            const isUnanswered = userAnswer === undefined;

            return (
              <article
                key={question.id}
                data-testid={`review-item-${question.number}`}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden"
              >
                {/* Header row */}
                <div className="px-5 py-3 bg-slate-50/70 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h4 className="text-sm sm:text-base font-bold text-[#0B2A5B] dark:text-white">
                      Soal No. {question.number} - {question.category}
                    </h4>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      · {question.subCategory} · Tingkat{' '}
                      {DIFFICULTY_LABELS[question.difficulty]}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold font-mono-tabular whitespace-nowrap">
                    {isUnanswered ? (
                      <>
                        <AlertCircle
                          className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-slate-600 dark:text-slate-300">
                          Tidak Dijawab · 0 Poin
                        </span>
                      </>
                    ) : isTkp ? (
                      <>
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            earnedPoints === 5
                              ? 'text-[#16A34A] dark:text-emerald-400'
                              : 'text-[#0B2A5B] dark:text-sky-300'
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={
                            earnedPoints === 5
                              ? 'text-[#15803D] dark:text-emerald-400'
                              : 'text-[#0B2A5B] dark:text-sky-300'
                          }
                        >
                          Jawaban Anda: {userAnswer} · +{earnedPoints} Poin
                        </span>
                      </>
                    ) : isCorrectNonTkp ? (
                      <>
                        <CheckCircle2
                          className="w-4 h-4 text-[#16A34A] dark:text-emerald-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-[#15803D] dark:text-emerald-400">
                          Benar ({userAnswer}) · +5 Poin
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle
                          className="w-4 h-4 text-[#DC2626] dark:text-rose-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-[#DC2626] dark:text-rose-400">
                          Salah ({userAnswer}) · Kunci: {question.correctOption} · 0 Poin
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Question prompt, options & explanation */}
                <div className="p-5 space-y-4">
                  <p className="text-sm sm:text-[15px] text-slate-900 dark:text-slate-100 font-medium leading-relaxed">
                    {question.prompt}
                  </p>
                  {question.svgGraphic && (
                    <SvgQuestionFigure
                      svg={question.svgGraphic}
                      alt={`Gambar soal figural nomor ${question.number}`}
                    />
                  )}

                  <div className="space-y-2">
                    {question.options.map((opt) => {
                      const isUserPicked = userAnswer === opt.key;
                      const isKey = !isTkp && question.correctOption === opt.key;
                      const tkpPoints = isTkp
                        ? (question.optionScores?.[opt.key] ?? 0)
                        : null;
                      const isBestTkp = isTkp && tkpPoints === 5;

                      let optionContainerClass =
                        'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 text-slate-700 dark:text-slate-200';
                      let badgeClass =
                        'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200';

                      if (isKey || isBestTkp) {
                        optionContainerClass =
                          'border-emerald-300 dark:border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 text-slate-900 dark:text-slate-100';
                        badgeClass =
                          'bg-[#16A34A] border-[#16A34A] text-white';
                      } else if (isUserPicked && !isTkp && !isKey) {
                        optionContainerClass =
                          'border-red-300 dark:border-rose-600 bg-red-50/70 dark:bg-rose-950/40 text-slate-900 dark:text-slate-100';
                        badgeClass =
                          'bg-[#DC2626] border-[#DC2626] text-white';
                      } else if (isUserPicked) {
                        optionContainerClass =
                          'border-[#0B2A5B] dark:border-sky-500 bg-[#EFF4FB] dark:bg-sky-950/50 text-slate-900 dark:text-slate-100';
                        badgeClass =
                          'bg-[#0B2A5B] dark:bg-sky-600 border-[#0B2A5B] dark:border-sky-600 text-white';
                      }

                      return (
                        <div
                          key={opt.key}
                          className={`rounded-lg border px-3.5 py-2.5 flex items-start justify-between gap-3 text-sm ${optionContainerClass}`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              className={`w-6 h-6 rounded text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 border ${badgeClass}`}
                            >
                              {opt.key}
                            </span>
                            <div className="min-w-0 pt-0.5 space-y-2">
                              <div>
                                <span className="leading-snug">{opt.text}</span>
                                {(isUserPicked || isKey) && (
                                  <span className="ml-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                                    {isUserPicked && isKey
                                      ? '· Jawaban Anda (Benar)'
                                      : isUserPicked
                                        ? '· Jawaban Anda'
                                        : '· Kunci Jawaban'}
                                  </span>
                                )}
                              </div>
                              {opt.svgGraphic && (
                                <img
                                  src={`data:image/svg+xml;utf8,${encodeURIComponent(opt.svgGraphic)}`}
                                  alt={opt.text}
                                  className="w-24 h-auto rounded border border-slate-200 dark:border-slate-700 bg-white p-1"
                                  loading="lazy"
                                />
                              )}
                            </div>
                          </div>

                          {tkpPoints !== null && (
                            <span
                              className={`text-xs font-bold font-mono-tabular whitespace-nowrap shrink-0 pt-0.5 ${
                                isBestTkp
                                  ? 'text-[#15803D] dark:text-emerald-400'
                                  : isUserPicked
                                    ? 'text-[#0B2A5B] dark:text-sky-300'
                                    : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {tkpPoints} poin
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/70 p-3.5 sm:p-4">
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      <span className="font-bold text-[#0B2A5B] dark:text-sky-300">
                        Pembahasan:{' '}
                      </span>
                      {question.explanation}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
