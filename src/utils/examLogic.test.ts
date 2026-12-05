import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  isSafeSvgMarkup,
  parseRawQuestionBank,
  validateAndParseQuestionBank,
} from '../data/questionBank';
import type { RawBankQuestion } from '../types/exam';
import {
  EXAM_DURATION_SECONDS,
  EXAM_STORAGE_VERSION,
  MAX_FONT_SCALE,
  MAX_TOTAL_SCORE,
  MIN_FONT_SCALE,
  PASSING_GRADES,
  TOTAL_QUESTIONS,
  calculateExamStats,
  calculateRealtimeScore,
  calculateScoreReport,
  clampFontScale,
  composeExamQuestions,
  createDummyParticipant,
  deserializeExamProgress,
  formatCountdown,
  getNextQuestionNumber,
  getPrevQuestionNumber,
  getQuestionBankSummary,
  getQuestionCategory,
  isLowTimeWarning,
  restoreQuestionsFromIds,
  scoreQuestion,
  serializeExamProgress,
  validateParticipant,
} from './examLogic';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const PUBLIC_BANK_PATH = path.resolve(process.cwd(), 'public/data/bankSoal.json');
const RAW_PUBLIC_BANK = JSON.parse(
  fs.readFileSync(PUBLIC_BANK_PATH, 'utf8')
) as RawBankQuestion[];
const BANK_REPORT = validateAndParseQuestionBank(
  RAW_PUBLIC_BANK,
  '/data/bankSoal.json'
);
const QUESTION_BANK = BANK_REPORT.questions;
const QUESTION_BANK_BY_ID = BANK_REPORT.bankById;

test('formatCountdown formats BKN 100-minute duration and edge values', () => {
  assert.equal(formatCountdown(EXAM_DURATION_SECONDS), '01:40:00');
  assert.equal(formatCountdown(3599), '00:59:59');
  assert.equal(formatCountdown(0), '00:00:00');
  assert.equal(formatCountdown(-15), '00:00:00');
});

test('isLowTimeWarning triggers strictly below 5 minutes (300s)', () => {
  assert.equal(isLowTimeWarning(300), false);
  assert.equal(isLowTimeWarning(299), true);
  assert.equal(isLowTimeWarning(60), true);
  assert.equal(isLowTimeWarning(0), true);
});

test('public/data/bankSoal.json passes validation with 510 HOTS questions (142 TWK, 166 TIU incl. 22 SVG figural, 202 TKP)', () => {
  assert.equal(BANK_REPORT.valid, true);
  assert.equal(BANK_REPORT.issues.length, 0);
  assert.equal(BANK_REPORT.warnings.length, 0);
  assert.equal(BANK_REPORT.stats.total, 510);
  assert.deepEqual(BANK_REPORT.stats.byCategory, {
    TWK: 142,
    TIU: 166,
    TKP: 202,
  });
  assert.equal(BANK_REPORT.stats.figuralSvgCount, 22);
  assert.equal(BANK_REPORT.stats.quotasMet, true);

  const summary = getQuestionBankSummary(QUESTION_BANK);
  assert.equal(summary.bankTotal, 510);
  assert.equal(summary.examTotal, 110);
  assert.equal(summary.isFullBknFormat, true);
  assert.deepEqual(summary.examByCategory, {
    TWK: 30,
    TIU: 35,
    TKP: 45,
  });

  const reparsed = parseRawQuestionBank(RAW_PUBLIC_BANK);
  assert.equal(reparsed.length, 510);
  assert.equal(reparsed[0].subCategory, RAW_PUBLIC_BANK[0].kategori);
});

test('validateAndParseQuestionBank rejects malformed schema, duplicate IDs, bad scoring, and unsafe SVG', () => {
  const nonArrayReport = validateAndParseQuestionBank({ items: [] });
  assert.equal(nonArrayReport.valid, false);
  assert.equal(nonArrayReport.issues[0]?.field, 'root');

  const emptyReport = validateAndParseQuestionBank([]);
  assert.equal(emptyReport.valid, false);
  assert.equal(emptyReport.issues[0]?.field, 'root');

  const baseTwk = structuredClone(RAW_PUBLIC_BANK[0]);
  const dupReport = validateAndParseQuestionBank([baseTwk, baseTwk]);
  assert.equal(dupReport.valid, false);
  assert.ok(dupReport.issues.some((issue) => issue.field === 'id'));

  const badTkp = structuredClone(
    RAW_PUBLIC_BANK.find((item) => item.subtes === 'TKP')!
  );
  const tkpOne = badTkp.opsi.find((opt) => opt.poin === 1)!;
  tkpOne.poin = 5;
  const badTkpReport = validateAndParseQuestionBank([badTkp]);
  assert.equal(badTkpReport.valid, false);
  assert.ok(badTkpReport.issues.some((issue) => issue.field === 'opsi.poin'));

  const badTwk = structuredClone(baseTwk);
  const twkZero = badTwk.opsi.find((opt) => opt.poin === 0)!;
  twkZero.poin = 5;
  const badTwkReport = validateAndParseQuestionBank([badTwk]);
  assert.equal(badTwkReport.valid, false);
  assert.ok(badTwkReport.issues.some((issue) => issue.field === 'opsi.poin'));

  const missingOpt = structuredClone(baseTwk);
  missingOpt.opsi = missingOpt.opsi.slice(0, 4);
  const missingOptReport = validateAndParseQuestionBank([missingOpt]);
  assert.equal(missingOptReport.valid, false);
  assert.ok(missingOptReport.issues.some((issue) => issue.field === 'opsi'));

  const unsafeSvg = structuredClone(
    RAW_PUBLIC_BANK.find((item) => Boolean(item.svgGambar))!
  );
  unsafeSvg.svgGambar = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';
  assert.equal(isSafeSvgMarkup(unsafeSvg.svgGambar), false);
  const unsafeSvgReport = validateAndParseQuestionBank([unsafeSvg]);
  assert.equal(unsafeSvgReport.valid, false);
  assert.ok(unsafeSvgReport.issues.some((issue) => issue.field === 'svgGambar'));

  // Valid partial bank emits quota warning instead of failing
  const smallValidBank = [
    ...RAW_PUBLIC_BANK.filter((q) => q.subtes === 'TWK').slice(0, 10),
    ...RAW_PUBLIC_BANK.filter((q) => q.subtes === 'TIU').slice(0, 10),
    ...RAW_PUBLIC_BANK.filter((q) => q.subtes === 'TKP').slice(0, 10),
  ];
  const smallReport = validateAndParseQuestionBank(smallValidBank);
  assert.equal(smallReport.valid, true);
  assert.equal(smallReport.stats.quotasMet, false);
  assert.equal(smallReport.warnings.length, 1);
});

test('composeExamQuestions builds balanced 110-question official BKN format from 510-item bank and scales down cleanly', () => {
  const fullExamA = composeExamQuestions(QUESTION_BANK, createSeededRng(77));
  const fullExamB = composeExamQuestions(QUESTION_BANK, createSeededRng(1024));

  assert.equal(fullExamA.length, 110);
  assert.equal(new Set(fullExamA.map((q) => q.id)).size, 110);
  assert.notDeepEqual(
    fullExamA.map((q) => q.id),
    fullExamB.map((q) => q.id)
  );

  const twk = fullExamA.slice(0, 30);
  const tiu = fullExamA.slice(30, 65);
  const tkp = fullExamA.slice(65, 110);

  assert.ok(twk.every((q, idx) => q.category === 'TWK' && q.number === idx + 1));
  assert.ok(tiu.every((q, idx) => q.category === 'TIU' && q.number === idx + 31));
  assert.ok(tkp.every((q, idx) => q.category === 'TKP' && q.number === idx + 66));

  const countDiff = (list: typeof fullExamA) => ({
    mudah: list.filter((q) => q.difficulty === 'mudah').length,
    sedang: list.filter((q) => q.difficulty === 'sedang').length,
    sulit: list.filter((q) => q.difficulty === 'sulit').length,
  });

  assert.deepEqual(countDiff(twk), { mudah: 10, sedang: 10, sulit: 10 });
  assert.deepEqual(countDiff(tiu), { mudah: 12, sedang: 12, sulit: 11 });
  assert.deepEqual(countDiff(tkp), { mudah: 15, sedang: 15, sulit: 15 });

  // Proportional subset check (30 items)
  const smallSlice = [
    ...QUESTION_BANK.filter((q) => q.category === 'TWK').slice(0, 10),
    ...QUESTION_BANK.filter((q) => q.category === 'TIU').slice(0, 10),
    ...QUESTION_BANK.filter((q) => q.category === 'TKP').slice(0, 10),
  ];
  const smallExam = composeExamQuestions(smallSlice, createSeededRng(42));
  assert.equal(smallExam.length, 30);
  assert.ok(smallExam.slice(0, 10).every((q, i) => q.category === 'TWK' && q.number === i + 1));
  assert.ok(smallExam.slice(10, 20).every((q, i) => q.category === 'TIU' && q.number === i + 11));
  assert.ok(smallExam.slice(20, 30).every((q, i) => q.category === 'TKP' && q.number === i + 21));

  // Sub-category blueprint stratification on full 110-item exam
  const countSub = (list: typeof fullExamA, needle: string) =>
    list.filter((q) => q.subCategory.toLowerCase().includes(needle)).length;

  assert.equal(countSub(twk, 'nasionalisme'), 6);
  assert.equal(countSub(twk, 'integritas'), 6);
  assert.equal(countSub(twk, 'bela negara'), 6);
  assert.equal(countSub(twk, 'pilar negara'), 6);
  assert.equal(countSub(twk, 'bahasa negara'), 6);

  assert.equal(countSub(tiu, 'figural - serial'), 3);
  assert.equal(countSub(tiu, 'figural - analogi'), 2);
  assert.equal(countSub(tiu, 'figural - ketidaksamaan'), 2);

  assert.equal(countSub(tkp, 'pelayanan publik'), 8);
  assert.equal(countSub(tkp, 'profesionalisme'), 8);
  assert.equal(countSub(tkp, 'anti radikalisme'), 8);
  assert.equal(countSub(tkp, 'jejaring kerja'), 7);
  assert.equal(countSub(tkp, 'sosial budaya'), 7);
  assert.equal(countSub(tkp, 'teknologi informasi'), 7);
});

test('option shuffling preserves exact answer keys/scores, skips fixed-label Ketidaksamaan SVG items, and validates per-option SVGs', () => {
  const exam = composeExamQuestions(QUESTION_BANK, createSeededRng(99));

  // Ketidaksamaan with "Gambar (A)".."Gambar (E)" must retain A-E order
  const ketidaksamaanItems = exam.filter((q) =>
    q.subCategory.toLowerCase().includes('ketidaksamaan')
  );
  assert.ok(ketidaksamaanItems.length > 0);
  for (const item of ketidaksamaanItems) {
    assert.deepEqual(item.optionOrder, ['A', 'B', 'C', 'D', 'E']);
  }

  // Shuffled TKP must still have unique scores 1..5 summing to 15
  const tkpItem = exam.find((q) => q.category === 'TKP')!;
  const scores = Object.values(tkpItem.optionScores ?? {}).sort((a, b) => a - b);
  assert.deepEqual(scores, [1, 2, 3, 4, 5]);

  // Verify TIU-18, TIU-30, TIU-61 have safe per-option SVGs on all 5 options
  for (const figId of ['TIU-18', 'TIU-30', 'TIU-61']) {
    const bankItem = QUESTION_BANK_BY_ID[figId];
    assert.ok(bankItem, `Missing ${figId}`);
    assert.ok(
      bankItem.options.every((opt) => Boolean(opt.svgGraphic && isSafeSvgMarkup(opt.svgGraphic))),
      `${figId} should have safe SVG on all 5 options`
    );
  }

  // Reject unsafe script inside opsi[].svgGambar
  const badOptionSvg = structuredClone(
    RAW_PUBLIC_BANK.find((q) => q.id === 'TIU-18')!
  );
  badOptionSvg.opsi[0].svgGambar =
    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';
  const badOptReport = validateAndParseQuestionBank([badOptionSvg]);
  assert.equal(badOptReport.valid, false);
  assert.ok(
    badOptReport.issues.some((issue) => issue.field === 'opsi[0].svgGambar')
  );
});

test('scoreQuestion and calculateRealtimeScore follow BKN rules without double counting', () => {
  const exam = composeExamQuestions(QUESTION_BANK, createSeededRng(7));
  const qTwk = exam[0];
  const qTiu = exam[30];
  const qTkp = exam[65];

  const wrongTwkOption = (['A', 'B', 'C', 'D', 'E'] as const).find(
    (k) => k !== qTwk.correctOption
  )!;

  assert.equal(scoreQuestion(qTwk, qTwk.correctOption), 5);
  assert.equal(scoreQuestion(qTwk, wrongTwkOption), 0);
  assert.equal(scoreQuestion(qTwk, undefined), 0);

  const tkpOptionDScore = qTkp.optionScores!.D;
  assert.equal(scoreQuestion(qTkp, 'D'), tkpOptionDScore);
  assert.equal(scoreQuestion(qTkp, undefined), 0);

  const score1 = calculateRealtimeScore(exam, {
    1: qTwk.correctOption!,
    31: qTiu.correctOption!,
    66: 'D',
  });
  assert.equal(score1, 5 + 5 + tkpOptionDScore);
});

test('calculateScoreReport enforces KepmenPANRB 321/2024 passing grades for umum, cumlaude, and khusus tracks', () => {
  const fullExam = composeExamQuestions(QUESTION_BANK, createSeededRng(21));
  const maxAnswers: Record<number, 'A' | 'B' | 'C' | 'D' | 'E'> = {};
  for (const q of fullExam) {
    if (q.category === 'TKP' && q.optionScores) {
      maxAnswers[q.number] = (['A', 'B', 'C', 'D', 'E'] as const).find(
        (k) => q.optionScores![k] === 5
      )!;
    } else if (q.correctOption) {
      maxAnswers[q.number] = q.correctOption;
    }
  }
  const perfectReport = calculateScoreReport(fullExam, maxAnswers, 'umum');
  assert.equal(perfectReport.totalQuestions, 110);
  assert.equal(perfectReport.subtests[0].passingGrade, PASSING_GRADES.TWK);
  assert.equal(perfectReport.subtests[1].passingGrade, PASSING_GRADES.TIU);
  assert.equal(perfectReport.subtests[2].passingGrade, PASSING_GRADES.TKP);
  assert.equal(perfectReport.totalPassingGrade, null);
  assert.equal(perfectReport.totalScore, 550);
  assert.equal(perfectReport.maxTotalScore, MAX_TOTAL_SCORE);
  assert.equal(perfectReport.isPassedAll, true);

  // Cumlaude / Diaspora: TIU >= 85 and Total >= 311 (even if TWK < 65)
  const cumlaudeAnswers: Record<number, 'A' | 'B' | 'C' | 'D' | 'E'> = {};
  fullExam.forEach((q) => {
    if (q.category === 'TWK' && q.number <= 10) {
      cumlaudeAnswers[q.number] = q.correctOption!; // 50 pts (< 65 umum)
    } else if (q.category === 'TIU' && q.number <= 48) {
      cumlaudeAnswers[q.number] = q.correctOption!; // 18 * 5 = 90 pts (>= 85)
    } else if (q.category === 'TKP' && q.optionScores) {
      cumlaudeAnswers[q.number] = (['A', 'B', 'C', 'D', 'E'] as const).find(
        (k) => q.optionScores![k] === 4
      )!; // 45 * 4 = 180 pts -> Total 320 (>= 311)
    }
  });
  const cumlaudePass = calculateScoreReport(fullExam, cumlaudeAnswers, 'cumlaude');
  assert.equal(cumlaudePass.subtests[0].passingGrade, null);
  assert.equal(cumlaudePass.subtests[0].passed, null);
  assert.equal(cumlaudePass.subtests[1].passingGrade, 85);
  assert.equal(cumlaudePass.subtests[1].passed, true);
  assert.equal(cumlaudePass.subtests[2].passingGrade, null);
  assert.equal(cumlaudePass.totalPassingGrade, 311);
  assert.equal(cumlaudePass.totalScore, 320);
  assert.equal(cumlaudePass.isPassedAll, true);

  // Khusus / Disabilitas: TIU >= 60 and Total >= 286
  const khususFailAnswers: Record<number, 'A' | 'B' | 'C' | 'D' | 'E'> = {};
  fullExam.forEach((q) => {
    if (q.category === 'TIU' && q.number <= 41) {
      khususFailAnswers[q.number] = q.correctOption!; // 11 * 5 = 55 pts (< 60)
    } else if (q.category === 'TKP' && q.optionScores) {
      khususFailAnswers[q.number] = (['A', 'B', 'C', 'D', 'E'] as const).find(
        (k) => q.optionScores![k] === 5
      )!; // 225 + 55 = 280 (< 286)
    }
  });
  const khususFail = calculateScoreReport(fullExam, khususFailAnswers, 'khusus');
  assert.equal(khususFail.subtests[1].passingGrade, 60);
  assert.equal(khususFail.subtests[1].passed, false);
  assert.equal(khususFail.totalPassingGrade, 286);
  assert.equal(khususFail.passedTotalThreshold, false);
  assert.equal(khususFail.isPassedAll, false);

  const smallSlice = [
    ...QUESTION_BANK.filter((q) => q.category === 'TWK').slice(0, 10),
    ...QUESTION_BANK.filter((q) => q.category === 'TIU').slice(0, 10),
    ...QUESTION_BANK.filter((q) => q.category === 'TKP').slice(0, 10),
  ];
  const smallExam = composeExamQuestions(smallSlice, createSeededRng(21));
  const emptySmallReport = calculateScoreReport(smallExam, {}, 'umum');
  assert.equal(emptySmallReport.totalQuestions, 30);
  assert.equal(emptySmallReport.maxTotalScore, 150);
  assert.equal(emptySmallReport.isPassedAll, false);
  assert.equal(emptySmallReport.subtests[0].passingGrade, 22);
  assert.equal(emptySmallReport.subtests[1].passingGrade, 23);
  assert.equal(emptySmallReport.subtests[2].passingGrade, 37);
});

test('calculateExamStats accurately counts answered and unanswered for 110 questions', () => {
  const emptyStats = calculateExamStats({}, 110);
  assert.deepEqual(emptyStats, { total: 110, answered: 0, unanswered: 110 });

  const partialStats = calculateExamStats({ 1: 'A', 35: 'C', 110: 'E' }, 110);
  assert.deepEqual(partialStats, { total: 110, answered: 3, unanswered: 107 });
});

test('localStorage serialization and question restoration preserve formationTrack, optionOrders, and focusLeaveCount', () => {
  const exam = composeExamQuestions(QUESTION_BANK, createSeededRng(12));
  const optionOrders: Record<string, ('A' | 'B' | 'C' | 'D' | 'E')[]> = {};
  for (const q of exam) {
    if (q.optionOrder) optionOrders[q.id] = q.optionOrder;
  }

  const raw = serializeExamProgress({
    version: EXAM_STORAGE_VERSION,
    screen: 'result',
    participant: { name: 'Rizky Pratama Putra', participantNumber: '2430042110004812' },
    formationTrack: 'cumlaude',
    examMode: 'simulasi',
    questionIds: exam.map((q) => q.id),
    optionOrders,
    currentQuestionNumber: 66,
    answers: { 1: 'B', 66: 'A' },
    remainingSeconds: 0,
    fontScale: 2,
    focusLeaveCount: 2,
  });

  const parsed = deserializeExamProgress(raw);
  assert.ok(parsed);
  assert.equal(parsed.screen, 'result');
  assert.equal(parsed.formationTrack, 'cumlaude');
  assert.equal(parsed.focusLeaveCount, 2);
  assert.deepEqual(parsed.answers, { 1: 'B', 66: 'A' });

  const restored = restoreQuestionsFromIds(
    parsed.questionIds,
    QUESTION_BANK_BY_ID,
    parsed.optionOrders
  );
  assert.ok(restored);
  assert.equal(restored.length, 110);
  assert.deepEqual(restored[0].options, exam[0].options);
  assert.equal(restored[0].correctOption, exam[0].correctOption);

  assert.equal(deserializeExamProgress('{bad json'), null);
  assert.equal(restoreQuestionsFromIds(['invalid-id'], QUESTION_BANK_BY_ID), null);
  assert.equal(restoreQuestionsFromIds(['TIU-01', 'TWK-01'], QUESTION_BANK_BY_ID), null);
});

test('navigation bounds, font scale, category mapping, and participant validation', () => {
  assert.equal(getPrevQuestionNumber(1), 1);
  assert.equal(getNextQuestionNumber(110, TOTAL_QUESTIONS), 110);
  assert.equal(clampFontScale(-3), MIN_FONT_SCALE);
  assert.equal(clampFontScale(99), MAX_FONT_SCALE);
  assert.equal(getQuestionCategory(1), 'TWK');
  assert.equal(getQuestionCategory(31), 'TIU');
  assert.equal(getQuestionCategory(66), 'TKP');

  const invalid = validateParticipant({ name: '   ', participantNumber: '' });
  assert.equal(invalid.valid, false);
  const valid = validateParticipant(createDummyParticipant(0));
  assert.equal(valid.valid, true);
});
