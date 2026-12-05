import type {
  AnswersMap,
  BankQuestion,
  DifficultyLevel,
  ExamMode,
  ExamQuestion,
  FormationTrack,
  OptionKey,
  ParticipantInfo,
  PersistedExamState,
  QuestionCategory,
  ScoreReport,
  SubtestResult,
} from '../types/exam';

export const TOTAL_QUESTIONS = 110;
export const EXAM_DURATION_SECONDS = 100 * 60; // 01:40:00 (6000 detik)
export const LOW_TIME_THRESHOLD_SECONDS = 5 * 60; // 300 detik (5 menit)
export const MIN_FONT_SCALE = 0;
export const MAX_FONT_SCALE = 4;
export const DEFAULT_FONT_SCALE = 1;
export const EXAM_STORAGE_KEY = 'cat_bkn_cpns_progress_v1';
export const EXAM_STORAGE_VERSION = 3;

export const OPTION_KEYS: readonly OptionKey[] = ['A', 'B', 'C', 'D', 'E'] as const;

export const CATEGORY_ORDER: readonly QuestionCategory[] = ['TWK', 'TIU', 'TKP'] as const;

export const CATEGORY_QUOTAS: Record<QuestionCategory, number> = {
  TWK: 30, // Maksimal Nomor 1–30
  TIU: 35, // Maksimal Nomor 31–65
  TKP: 45, // Maksimal Nomor 66–110
};

export const PASSING_GRADES: Record<QuestionCategory, number> = {
  TWK: 65,
  TIU: 80,
  TKP: 166,
};

export const MAX_SUBTEST_SCORES: Record<QuestionCategory, number> = {
  TWK: 150,
  TIU: 175,
  TKP: 225,
};

export const MAX_TOTAL_SCORE = 550;

export interface FormationTrackConfig {
  id: FormationTrack;
  label: string;
  shortLabel: string;
  description: string;
  subtestMin: Partial<Record<QuestionCategory, number>>;
  totalMin: number | null;
}

/**
 * Mengacu KepmenPANRB No. 321 Tahun 2024 tentang Nilai Ambang Batas SKD CPNS.
 */
export const FORMATION_TRACKS: Record<FormationTrack, FormationTrackConfig> = {
  umum: {
    id: 'umum',
    label: 'Pelamar Umum',
    shortLabel: 'Umum',
    description: 'TWK ≥ 65 · TIU ≥ 80 · TKP ≥ 166 (wajib memenuhi ketiga subtes).',
    subtestMin: { TWK: 65, TIU: 80, TKP: 166 },
    totalMin: null,
  },
  cumlaude: {
    id: 'cumlaude',
    label: 'Cumlaude / Diaspora',
    shortLabel: 'Cumlaude/Diaspora',
    description: 'Total SKD ≥ 311 dan TIU ≥ 85 (TWK & TKP akumulasi total).',
    subtestMin: { TIU: 85 },
    totalMin: 311,
  },
  khusus: {
    id: 'khusus',
    label: 'Disabilitas / Daerah Khusus',
    shortLabel: 'Kebutuhan Khusus',
    description: 'Total SKD ≥ 286 dan TIU ≥ 60 (TWK & TKP akumulasi total).',
    subtestMin: { TIU: 60 },
    totalMin: 286,
  },
};

export const DIFFICULTY_LEVELS: readonly DifficultyLevel[] = [
  'mudah',
  'sedang',
  'sulit',
] as const;

export const CATEGORY_FULL_NAMES: Record<QuestionCategory, string> = {
  TWK: 'Tes Wawasan Kebangsaan',
  TIU: 'Tes Intelegensia Umum',
  TKP: 'Tes Karakteristik Pribadi',
};

export const DIFFICULTY_LABELS: Record<DifficultyLevel, string> = {
  mudah: 'Mudah',
  sedang: 'Sedang',
  sulit: 'Sulit',
};

/**
 * Target proporsi sub-materi resmi pada paket penuh 110 soal:
 * - TWK (30): 5 pilar masing-masing 6 soal
 * - TIU (35): Verbal 12, Numerik 16, Figural 7
 * - TKP (45): 6 aspek (3 aspek x 8 + 3 aspek x 7)
 */
interface SubBlueprintTarget {
  matcher: (subCategory: string) => boolean;
  quota: number;
}

const SUB_BLUEPRINTS: Record<QuestionCategory, readonly SubBlueprintTarget[]> = {
  TWK: [
    { matcher: (s) => s.toLowerCase().includes('nasionalisme'), quota: 6 },
    { matcher: (s) => s.toLowerCase().includes('integritas'), quota: 6 },
    { matcher: (s) => s.toLowerCase().includes('bela negara'), quota: 6 },
    { matcher: (s) => s.toLowerCase().includes('pilar negara'), quota: 6 },
    { matcher: (s) => s.toLowerCase().includes('bahasa negara'), quota: 6 },
  ],
  TIU: [
    { matcher: (s) => s.toLowerCase().includes('analogi') && s.toLowerCase().includes('verbal'), quota: 4 },
    { matcher: (s) => s.toLowerCase().includes('silogisme'), quota: 4 },
    { matcher: (s) => s.toLowerCase().includes('analitis'), quota: 4 },
    { matcher: (s) => s.toLowerCase().includes('deret'), quota: 4 },
    { matcher: (s) => s.toLowerCase().includes('berhitung'), quota: 4 },
    { matcher: (s) => s.toLowerCase().includes('perbandingan'), quota: 4 },
    { matcher: (s) => s.toLowerCase().includes('soal cerita'), quota: 4 },
    { matcher: (s) => s.toLowerCase().includes('figural - serial'), quota: 3 },
    { matcher: (s) => s.toLowerCase().includes('figural - analogi'), quota: 2 },
    { matcher: (s) => s.toLowerCase().includes('figural - ketidaksamaan'), quota: 2 },
  ],
  TKP: [
    { matcher: (s) => s.toLowerCase().includes('pelayanan publik'), quota: 8 },
    { matcher: (s) => s.toLowerCase().includes('profesionalisme'), quota: 8 },
    { matcher: (s) => s.toLowerCase().includes('anti radikalisme'), quota: 8 },
    { matcher: (s) => s.toLowerCase().includes('jejaring kerja'), quota: 7 },
    { matcher: (s) => s.toLowerCase().includes('sosial budaya'), quota: 7 },
    { matcher: (s) => s.toLowerCase().includes('teknologi informasi'), quota: 7 },
  ],
};

export interface QuestionBankSummary {
  bankTotal: number;
  bankByCategory: Record<QuestionCategory, number>;
  examTotal: number;
  examByCategory: Record<QuestionCategory, number>;
  isFullBknFormat: boolean;
}

export function getQuestionBankSummary(
  bank: readonly BankQuestion[]
): QuestionBankSummary {
  const bankByCategory: Record<QuestionCategory, number> = {
    TWK: 0,
    TIU: 0,
    TKP: 0,
  };

  for (const item of bank) {
    bankByCategory[item.category] += 1;
  }

  const examByCategory: Record<QuestionCategory, number> = {
    TWK: Math.min(CATEGORY_QUOTAS.TWK, bankByCategory.TWK),
    TIU: Math.min(CATEGORY_QUOTAS.TIU, bankByCategory.TIU),
    TKP: Math.min(CATEGORY_QUOTAS.TKP, bankByCategory.TKP),
  };

  const examTotal =
    examByCategory.TWK + examByCategory.TIU + examByCategory.TKP;

  return {
    bankTotal: bank.length,
    bankByCategory,
    examTotal,
    examByCategory,
    isFullBknFormat:
      examByCategory.TWK === CATEGORY_QUOTAS.TWK &&
      examByCategory.TIU === CATEGORY_QUOTAS.TIU &&
      examByCategory.TKP === CATEGORY_QUOTAS.TKP,
  };
}

export function formatCountdown(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  return [hours, minutes, seconds]
    .map((unit) => String(unit).padStart(2, '0'))
    .join(':');
}

export function isLowTimeWarning(remainingSeconds: number): boolean {
  return remainingSeconds < LOW_TIME_THRESHOLD_SECONDS;
}

export function getQuestionCategory(questionNumber: number): QuestionCategory {
  if (questionNumber >= 1 && questionNumber <= 30) return 'TWK';
  if (questionNumber >= 31 && questionNumber <= 65) return 'TIU';
  return 'TKP';
}

export function shuffleArray<T>(
  items: readonly T[],
  rng: () => number = Math.random
): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Soal Figural Ketidaksamaan yang opsinya menyebut label tetap "Gambar (A)".."Gambar (E)"
 * merujuk langsung pada label di dalam gambar SVG gabungan sehingga tidak boleh diacak hurufnya.
 */
export function canShuffleQuestionOptions(question: BankQuestion): boolean {
  const hasFixedImageLabels = question.options.every((opt) =>
    /^Gambar\s*\([A-E]\)/i.test(opt.text.trim())
  );
  return !hasFixedImageLabels;
}

export function applyOptionOrder(
  question: BankQuestion,
  order: readonly OptionKey[]
): BankQuestion & { optionOrder: OptionKey[] } {
  const optionByKey = new Map(question.options.map((opt) => [opt.key, opt]));
  const reorderedOptions = OPTION_KEYS.map((displayKey, idx) => {
    const origKey = order[idx] ?? displayKey;
    const origOpt = optionByKey.get(origKey) ?? question.options[idx];
    return {
      key: displayKey,
      text: origOpt.text,
      ...(origOpt.svgGraphic ? { svgGraphic: origOpt.svgGraphic } : {}),
    };
  });

  if (question.category === 'TKP' && question.optionScores) {
    const nextScores = {} as Record<OptionKey, number>;
    OPTION_KEYS.forEach((displayKey, idx) => {
      const origKey = order[idx] ?? displayKey;
      nextScores[displayKey] = question.optionScores![origKey] ?? 0;
    });
    return {
      ...question,
      options: reorderedOptions,
      optionScores: nextScores,
      optionOrder: [...order],
    };
  }

  let nextCorrect = question.correctOption;
  if (question.correctOption) {
    const newIndex = order.indexOf(question.correctOption);
    if (newIndex >= 0) {
      nextCorrect = OPTION_KEYS[newIndex];
    }
  }

  return {
    ...question,
    options: reorderedOptions,
    correctOption: nextCorrect,
    optionOrder: [...order],
  };
}

export function shuffleQuestionOptions(
  question: BankQuestion,
  rng: () => number = Math.random
): BankQuestion & { optionOrder: OptionKey[] } {
  if (!canShuffleQuestionOptions(question)) {
    return applyOptionOrder(question, OPTION_KEYS);
  }
  const order = shuffleArray(OPTION_KEYS, rng);
  return applyOptionOrder(question, order);
}

function pickBalancedByDifficulty(
  pool: readonly BankQuestion[],
  count: number,
  rng: () => number
): BankQuestion[] {
  if (count <= 0 || pool.length === 0) return [];
  const target = Math.min(count, pool.length);

  const buckets: Record<DifficultyLevel, BankQuestion[]> = {
    mudah: shuffleArray(
      pool.filter((q) => q.difficulty === 'mudah'),
      rng
    ),
    sedang: shuffleArray(
      pool.filter((q) => q.difficulty === 'sedang'),
      rng
    ),
    sulit: shuffleArray(
      pool.filter((q) => q.difficulty === 'sulit'),
      rng
    ),
  };

  const basePerTier = Math.floor(target / DIFFICULTY_LEVELS.length);
  const remainder = target % DIFFICULTY_LEVELS.length;

  const picked: BankQuestion[] = [];
  const pickedIds = new Set<string>();

  DIFFICULTY_LEVELS.forEach((level, idx) => {
    const tierGoal = basePerTier + (idx < remainder ? 1 : 0);
    for (const q of buckets[level].slice(0, tierGoal)) {
      picked.push(q);
      pickedIds.add(q.id);
    }
  });

  if (picked.length < target) {
    const rest = shuffleArray(
      pool.filter((q) => !pickedIds.has(q.id)),
      rng
    );
    picked.push(...rest.slice(0, target - picked.length));
  }

  return picked;
}

function pickSubItemsWithBudget(
  subPool: readonly BankQuestion[],
  quota: number,
  tierBudget: Record<DifficultyLevel, number>,
  rng: () => number
): BankQuestion[] {
  if (quota <= 0 || subPool.length === 0) return [];
  const target = Math.min(quota, subPool.length);

  const buckets: Record<DifficultyLevel, BankQuestion[]> = {
    mudah: shuffleArray(
      subPool.filter((q) => q.difficulty === 'mudah'),
      rng
    ),
    sedang: shuffleArray(
      subPool.filter((q) => q.difficulty === 'sedang'),
      rng
    ),
    sulit: shuffleArray(
      subPool.filter((q) => q.difficulty === 'sulit'),
      rng
    ),
  };

  const picked: BankQuestion[] = [];
  for (let slot = 0; slot < target; slot += 1) {
    // Pilih level kesulitan yang masih tersedia di subPool dengan sisa anggaran tertinggi
    const availableLevels = DIFFICULTY_LEVELS.filter(
      (lvl) => buckets[lvl].length > 0
    );
    if (availableLevels.length === 0) break;

    availableLevels.sort((a, b) => {
      const diff = tierBudget[b] - tierBudget[a];
      if (diff !== 0) return diff;
      return buckets[b].length - buckets[a].length;
    });

    const chosenLevel = availableLevels[0];
    const item = buckets[chosenLevel].shift()!;
    picked.push(item);
    tierBudget[chosenLevel] = Math.max(0, tierBudget[chosenLevel] - 1);
  }

  return picked;
}

export function composeExamQuestions(
  bank: readonly BankQuestion[],
  rng: () => number = Math.random
): ExamQuestion[] {
  const composed: ExamQuestion[] = [];

  for (const category of CATEGORY_ORDER) {
    const categoryPool = bank.filter((q) => q.category === category);
    const targetQuota = Math.min(CATEGORY_QUOTAS[category], categoryPool.length);

    if (targetQuota === 0) continue;

    const basePerTier = Math.floor(targetQuota / DIFFICULTY_LEVELS.length);
    const remainder = targetQuota % DIFFICULTY_LEVELS.length;
    const tierBudget: Record<DifficultyLevel, number> = {
      mudah: basePerTier + (remainder > 0 ? 1 : 0),
      sedang: basePerTier + (remainder > 1 ? 1 : 0),
      sulit: basePerTier,
    };

    const selectedForCategory: BankQuestion[] = [];
    const selectedIds = new Set<string>();

    // Gunakan cetak biru sub-materi saat kuota kategori penuh (30/35/45)
    // Prioritaskan sub-materi yang opsi tingkat kesulitannya paling terbatas terlebih dahulu
    if (targetQuota === CATEGORY_QUOTAS[category]) {
      const subEntries = SUB_BLUEPRINTS[category].map((sub) => {
        const pool = categoryPool.filter((q) => sub.matcher(q.subCategory));
        const activeTiers = DIFFICULTY_LEVELS.filter((lvl) =>
          pool.some((q) => q.difficulty === lvl)
        ).length;
        return { sub, activeTiers, poolSize: pool.length };
      });

      subEntries.sort(
        (a, b) => a.activeTiers - b.activeTiers || a.poolSize - b.poolSize
      );

      for (const { sub } of subEntries) {
        const subPool = categoryPool.filter(
          (q) => !selectedIds.has(q.id) && sub.matcher(q.subCategory)
        );
        const subPicked = pickSubItemsWithBudget(
          subPool,
          sub.quota,
          tierBudget,
          rng
        );
        for (const item of subPicked) {
          selectedForCategory.push(item);
          selectedIds.add(item.id);
        }
      }
    }

    // Lengkapi sisa kuota dengan penyeimbangan tingkat kesulitan (Mudah/Sedang/Sulit)
    if (selectedForCategory.length < targetQuota) {
      const remainingPool = categoryPool.filter((q) => !selectedIds.has(q.id));
      const needed = targetQuota - selectedForCategory.length;
      const topUp = pickBalancedByDifficulty(remainingPool, needed, rng);
      for (const item of topUp) {
        selectedForCategory.push(item);
        selectedIds.add(item.id);
      }
    }

    const shuffledCategory = shuffleArray(selectedForCategory, rng);
    for (const item of shuffledCategory) {
      const withShuffledOptions = shuffleQuestionOptions(item, rng);
      composed.push({
        ...withShuffledOptions,
        number: composed.length + 1,
        categoryFullName: CATEGORY_FULL_NAMES[item.category],
      });
    }
  }

  return composed;
}

function isValidOptionOrder(order: unknown): order is OptionKey[] {
  if (!Array.isArray(order) || order.length !== 5) return false;
  const set = new Set(order);
  return set.size === 5 && OPTION_KEYS.every((k) => set.has(k));
}

export function restoreQuestionsFromIds(
  questionIds: readonly string[],
  bankById: Record<string, BankQuestion>,
  optionOrders?: Record<string, OptionKey[]>
): ExamQuestion[] | null {
  if (
    !Array.isArray(questionIds) ||
    questionIds.length === 0 ||
    questionIds.length > TOTAL_QUESTIONS
  ) {
    return null;
  }

  const restored: ExamQuestion[] = [];
  const seenIds = new Set<string>();
  let lastCategoryOrderIdx = 0;

  for (let idx = 0; idx < questionIds.length; idx += 1) {
    const id = questionIds[idx];
    if (seenIds.has(id)) return null;

    const found = bankById[id];
    if (!found) return null;

    const catOrderIdx = CATEGORY_ORDER.indexOf(found.category);
    if (catOrderIdx < lastCategoryOrderIdx) {
      return null;
    }
    lastCategoryOrderIdx = catOrderIdx;

    seenIds.add(id);
    const savedOrder = optionOrders?.[id];
    const reordered = isValidOptionOrder(savedOrder)
      ? applyOptionOrder(found, savedOrder)
      : applyOptionOrder(found, OPTION_KEYS);

    restored.push({
      ...reordered,
      number: idx + 1,
      categoryFullName: CATEGORY_FULL_NAMES[found.category],
    });
  }

  return restored;
}

export function scoreQuestion(
  question: Pick<BankQuestion, 'category' | 'correctOption' | 'optionScores'>,
  selectedOption?: OptionKey
): number {
  if (!selectedOption) return 0;

  if (question.category === 'TKP') {
    return question.optionScores?.[selectedOption] ?? 0;
  }

  return selectedOption === question.correctOption ? 5 : 0;
}

export function calculateRealtimeScore(
  questions: readonly ExamQuestion[],
  answers: AnswersMap
): number {
  let total = 0;
  for (const question of questions) {
    total += scoreQuestion(question, answers[question.number]);
  }
  return total;
}

export function getSubtestPassingGrade(
  category: QuestionCategory,
  questionCount: number,
  formationTrack: FormationTrack = 'umum'
): number | null {
  if (questionCount <= 0) return 0;

  const trackConfig = FORMATION_TRACKS[formationTrack];
  const baseMin = trackConfig.subtestMin[category];
  if (baseMin === undefined) {
    return null;
  }

  if (questionCount === CATEGORY_QUOTAS[category]) {
    return baseMin;
  }
  const maxForBatch = questionCount * 5;
  return Math.ceil((baseMin / MAX_SUBTEST_SCORES[category]) * maxForBatch);
}

export function getTotalPassingGrade(
  totalQuestions: number,
  formationTrack: FormationTrack = 'umum'
): number | null {
  const baseTotalMin = FORMATION_TRACKS[formationTrack].totalMin;
  if (baseTotalMin === null) return null;
  if (totalQuestions <= 0) return 0;
  if (totalQuestions === TOTAL_QUESTIONS) return baseTotalMin;
  return Math.ceil((baseTotalMin / MAX_TOTAL_SCORE) * (totalQuestions * 5));
}

export function calculateScoreReport(
  questions: readonly ExamQuestion[],
  answers: AnswersMap,
  formationTrack: FormationTrack = 'umum'
): ScoreReport {
  const subtests: SubtestResult[] = CATEGORY_ORDER.map((category) => {
    const categoryQuestions = questions.filter((q) => q.category === category);
    let score = 0;
    let answeredCount = 0;

    for (const q of categoryQuestions) {
      const ans = answers[q.number];
      if (ans !== undefined) {
        answeredCount += 1;
      }
      score += scoreQuestion(q, ans);
    }

    const questionCount = categoryQuestions.length;
    const maxScore = questionCount * 5;
    const passingGrade = getSubtestPassingGrade(
      category,
      questionCount,
      formationTrack
    );

    return {
      category,
      categoryFullName: CATEGORY_FULL_NAMES[category],
      questionCount,
      answeredCount,
      score,
      passingGrade,
      maxScore,
      passed: passingGrade === null ? null : score >= passingGrade,
    };
  });

  const totalScore = subtests.reduce((acc, item) => acc + item.score, 0);
  const maxTotalScore = subtests.reduce((acc, item) => acc + item.maxScore, 0);
  const totalAnswered = subtests.reduce((acc, item) => acc + item.answeredCount, 0);
  const totalPassingGrade = getTotalPassingGrade(questions.length, formationTrack);
  const passedTotalThreshold =
    totalPassingGrade === null ? true : totalScore >= totalPassingGrade;
  const isPassedAll =
    passedTotalThreshold &&
    subtests.every((item) => item.passed === null || item.passed);

  return {
    formationTrack,
    subtests,
    totalScore,
    maxTotalScore,
    totalPassingGrade,
    passedTotalThreshold,
    totalAnswered,
    totalQuestions: questions.length,
    isPassedAll,
  };
}

export function calculateExamStats(
  answers: AnswersMap,
  totalQuestions: number = TOTAL_QUESTIONS
): { total: number; answered: number; unanswered: number } {
  let answered = 0;
  for (let i = 1; i <= totalQuestions; i += 1) {
    if (answers[i] !== undefined) {
      answered += 1;
    }
  }
  const unanswered = Math.max(0, totalQuestions - answered);
  return {
    total: totalQuestions,
    answered,
    unanswered,
  };
}

export function getNextQuestionNumber(
  current: number,
  totalQuestions: number = TOTAL_QUESTIONS
): number {
  if (current >= totalQuestions) return totalQuestions;
  if (current < 1) return 1;
  return current + 1;
}

export function getPrevQuestionNumber(current: number): number {
  if (current <= 1) return 1;
  return current - 1;
}

export function clampFontScale(scale: number): number {
  return Math.min(MAX_FONT_SCALE, Math.max(MIN_FONT_SCALE, Math.round(scale)));
}

export function validateParticipant(info: ParticipantInfo): {
  valid: boolean;
  errors: Partial<Record<keyof ParticipantInfo, string>>;
} {
  const errors: Partial<Record<keyof ParticipantInfo, string>> = {};
  if (!info.name.trim()) {
    errors.name = 'Nama peserta wajib diisi.';
  }
  if (!info.participantNumber.trim()) {
    errors.participantNumber = 'Doa dan harapan Anda wajib diisi.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function createDummyParticipant(seedIndex = 0): ParticipantInfo {
  const presets: ParticipantInfo[] = [
    { name: 'Rizky Pratama Putra', participantNumber: '2430042110004812' },
    { name: 'Nadia Kusuma Wardani', participantNumber: '2430042120007395' },
    { name: 'Bagas Adi Nugroho', participantNumber: '2430042110011204' },
  ];
  return presets[Math.abs(seedIndex) % presets.length];
}

function isValidMode(mode: unknown): mode is ExamMode {
  return mode === 'latihan' || mode === 'simulasi';
}

function isValidFormationTrack(track: unknown): track is FormationTrack {
  return track === 'umum' || track === 'cumlaude' || track === 'khusus';
}

function isValidOptionKey(val: unknown): val is OptionKey {
  return val === 'A' || val === 'B' || val === 'C' || val === 'D' || val === 'E';
}

export function serializeExamProgress(state: PersistedExamState): string {
  return JSON.stringify(state);
}

export function deserializeExamProgress(raw: string | null): PersistedExamState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedExamState>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.version !== EXAM_STORAGE_VERSION) return null;
    if (
      parsed.screen !== 'lobby' &&
      parsed.screen !== 'exam' &&
      parsed.screen !== 'result'
    ) {
      return null;
    }
    if (!isValidMode(parsed.examMode)) return null;
    const formationTrack: FormationTrack = isValidFormationTrack(parsed.formationTrack)
      ? parsed.formationTrack
      : 'umum';
    if (
      !parsed.participant ||
      typeof parsed.participant.name !== 'string' ||
      typeof parsed.participant.participantNumber !== 'string'
    ) {
      return null;
    }
    if (!Array.isArray(parsed.questionIds) || parsed.questionIds.length === 0) {
      return null;
    }

    const cleanIds = parsed.questionIds.filter(
      (id): id is string => typeof id === 'string'
    );
    const maxAllowed = Math.min(TOTAL_QUESTIONS, cleanIds.length);

    const cleanAnswers: AnswersMap = {};
    if (parsed.answers && typeof parsed.answers === 'object') {
      for (const [k, v] of Object.entries(parsed.answers)) {
        const num = Number(k);
        if (
          Number.isInteger(num) &&
          num >= 1 &&
          num <= maxAllowed &&
          isValidOptionKey(v)
        ) {
          cleanAnswers[num] = v;
        }
      }
    }

    const cleanOptionOrders: Record<string, OptionKey[]> = {};
    if (parsed.optionOrders && typeof parsed.optionOrders === 'object') {
      for (const [qId, order] of Object.entries(parsed.optionOrders)) {
        if (isValidOptionOrder(order)) {
          cleanOptionOrders[qId] = [...order];
        }
      }
    }

    const currentQuestionNumber =
      typeof parsed.currentQuestionNumber === 'number' &&
      Number.isInteger(parsed.currentQuestionNumber)
        ? Math.min(maxAllowed, Math.max(1, parsed.currentQuestionNumber))
        : 1;

    const remainingSeconds =
      typeof parsed.remainingSeconds === 'number' &&
      Number.isFinite(parsed.remainingSeconds)
        ? Math.max(0, Math.min(EXAM_DURATION_SECONDS, Math.floor(parsed.remainingSeconds)))
        : EXAM_DURATION_SECONDS;

    const fontScale =
      typeof parsed.fontScale === 'number' && Number.isFinite(parsed.fontScale)
        ? clampFontScale(parsed.fontScale)
        : DEFAULT_FONT_SCALE;

    const focusLeaveCount =
      typeof parsed.focusLeaveCount === 'number' &&
      Number.isInteger(parsed.focusLeaveCount) &&
      parsed.focusLeaveCount >= 0
        ? parsed.focusLeaveCount
        : 0;

    return {
      version: EXAM_STORAGE_VERSION,
      screen: parsed.screen,
      participant: {
        name: parsed.participant.name,
        participantNumber: parsed.participant.participantNumber,
      },
      formationTrack,
      examMode: parsed.examMode,
      questionIds: cleanIds,
      optionOrders: cleanOptionOrders,
      currentQuestionNumber,
      answers: cleanAnswers,
      remainingSeconds,
      fontScale,
      focusLeaveCount,
    };
  } catch {
    return null;
  }
}
