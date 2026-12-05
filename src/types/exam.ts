export type ExamMode = 'latihan' | 'simulasi';

export type FormationTrack = 'umum' | 'cumlaude' | 'khusus';

export type ExamScreen = 'lobby' | 'exam' | 'result';

export type QuestionCategory = 'TWK' | 'TIU' | 'TKP';

export type DifficultyLevel = 'mudah' | 'sedang' | 'sulit';

export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

export interface RawBankOption {
  huruf: OptionKey;
  teks: string;
  poin: number;
  svgGambar?: string;
}

export interface RawBankQuestion {
  id: string;
  subtes: QuestionCategory;
  kategori: string;
  kesulitan: DifficultyLevel;
  pertanyaan: string;
  svgGambar?: string;
  opsi: RawBankOption[];
  pembahasan: string;
}

export interface QuestionOption {
  key: OptionKey;
  text: string;
  svgGraphic?: string;
}

export interface BankQuestion {
  id: string;
  category: QuestionCategory;
  subCategory: string;
  difficulty: DifficultyLevel;
  prompt: string;
  svgGraphic?: string;
  options: QuestionOption[];
  /** Wajib diisi untuk TWK dan TIU */
  correctOption?: OptionKey;
  /** Wajib diisi untuk TKP: bobot 1-5 untuk tiap opsi A-E */
  optionScores?: Record<OptionKey, number>;
  explanation: string;
}

export interface ExamQuestion extends BankQuestion {
  number: number;
  categoryFullName: string;
  /** Urutan huruf asal (sebelum pengacakan opsi) untuk keperluan persistensi sesi */
  optionOrder?: OptionKey[];
}

export interface ParticipantInfo {
  name: string;
  participantNumber: string;
}

export type AnswersMap = Record<number, OptionKey>;

export interface SubtestResult {
  category: QuestionCategory;
  categoryFullName: string;
  questionCount: number;
  answeredCount: number;
  score: number;
  passingGrade: number | null;
  maxScore: number;
  passed: boolean | null;
}

export interface ScoreReport {
  formationTrack: FormationTrack;
  subtests: SubtestResult[];
  totalScore: number;
  maxTotalScore: number;
  totalPassingGrade: number | null;
  passedTotalThreshold: boolean;
  totalAnswered: number;
  totalQuestions: number;
  isPassedAll: boolean;
}

export interface PersistedExamState {
  version: number;
  screen: ExamScreen;
  participant: ParticipantInfo;
  formationTrack: FormationTrack;
  examMode: ExamMode;
  questionIds: string[];
  optionOrders?: Record<string, OptionKey[]>;
  currentQuestionNumber: number;
  answers: AnswersMap;
  remainingSeconds: number;
  fontScale: number;
  focusLeaveCount?: number;
}

export interface BankValidationIssue {
  index: number;
  id?: string;
  field: string;
  message: string;
}

export interface BankValidationStats {
  total: number;
  byCategory: Record<QuestionCategory, number>;
  byDifficulty: Record<DifficultyLevel, number>;
  figuralSvgCount: number;
  quotasMet: boolean;
  missingForFullQuota: Record<QuestionCategory, number>;
}

export interface BankValidationReport {
  valid: boolean;
  sourceUrl: string;
  questions: BankQuestion[];
  bankById: Record<string, BankQuestion>;
  stats: BankValidationStats;
  issues: BankValidationIssue[];
  warnings: string[];
  loadedAt: string;
}
