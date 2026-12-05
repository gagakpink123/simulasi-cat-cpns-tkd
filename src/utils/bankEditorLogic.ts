import type {
  BankQuestion,
  DifficultyLevel,
  OptionKey,
  QuestionCategory,
  RawBankOption,
  RawBankQuestion,
} from '../types/exam';

const OPTION_KEYS: readonly OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

export function bankQuestionsToRaw(
  questions: readonly BankQuestion[]
): RawBankQuestion[] {
  return questions.map((q) => {
    const opsi: RawBankOption[] = q.options.map((opt) => {
      let poin = 0;
      if (q.category === 'TKP') {
        poin = q.optionScores?.[opt.key] ?? 1;
      } else {
        poin = q.correctOption === opt.key ? 5 : 0;
      }
      return {
        huruf: opt.key,
        teks: opt.text,
        poin,
        ...(opt.svgGraphic ? { svgGambar: opt.svgGraphic } : {}),
      };
    });

    return {
      id: q.id,
      subtes: q.category,
      kategori: q.subCategory,
      kesulitan: q.difficulty,
      pertanyaan: q.prompt,
      ...(q.svgGraphic ? { svgGambar: q.svgGraphic } : {}),
      opsi,
      pembahasan: q.explanation,
    };
  });
}

export function formatBankJson(rawItems: readonly RawBankQuestion[]): string {
  return JSON.stringify(rawItems, null, 2);
}

export function generateNextQuestionId(
  items: readonly RawBankQuestion[],
  subtes: QuestionCategory
): string {
  const prefix = `${subtes}-`;
  let maxNumber = 0;
  for (const item of items) {
    if (item.id.startsWith(prefix)) {
      const suffix = item.id.slice(prefix.length);
      const num = Number.parseInt(suffix, 10);
      if (Number.isFinite(num) && num > maxNumber) {
        maxNumber = num;
      }
    }
  }
  const nextNum = String(maxNumber + 1).padStart(3, '0');
  return `${prefix}${nextNum}`;
}

export function createBlankRawQuestion(
  id: string,
  subtes: QuestionCategory = 'TWK',
  kesulitan: DifficultyLevel = 'sedang'
): RawBankQuestion {
  const defaultPoints: Record<OptionKey, number> =
    subtes === 'TKP'
      ? { A: 5, B: 4, C: 3, D: 2, E: 1 }
      : { A: 5, B: 0, C: 0, D: 0, E: 0 };

  return {
    id,
    subtes,
    kategori:
      subtes === 'TWK'
        ? 'Nasionalisme'
        : subtes === 'TIU'
          ? 'Penalaran Analitis'
          : 'Pelayanan Publik',
    kesulitan,
    pertanyaan: '',
    opsi: OPTION_KEYS.map((huruf) => ({
      huruf,
      teks: '',
      poin: defaultPoints[huruf],
    })),
    pembahasan: '',
  };
}

export function upsertRawQuestion(
  items: readonly RawBankQuestion[],
  nextItem: RawBankQuestion,
  originalId?: string
): RawBankQuestion[] {
  const targetId = originalId ?? nextItem.id;
  const existingIndex = items.findIndex((item) => item.id === targetId);
  if (existingIndex === -1) {
    return [...items, nextItem];
  }
  return items.map((item, idx) => (idx === existingIndex ? nextItem : item));
}

export function deleteRawQuestion(
  items: readonly RawBankQuestion[],
  id: string
): RawBankQuestion[] {
  return items.filter((item) => item.id !== id);
}

export function filterRawQuestions(
  items: readonly RawBankQuestion[],
  searchQuery: string,
  subtesFilter: 'ALL' | QuestionCategory
): RawBankQuestion[] {
  const normalized = searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    if (subtesFilter !== 'ALL' && item.subtes !== subtesFilter) {
      return false;
    }
    if (!normalized) return true;
    return (
      item.id.toLowerCase().includes(normalized) ||
      item.kategori.toLowerCase().includes(normalized) ||
      item.pertanyaan.toLowerCase().includes(normalized) ||
      item.pembahasan.toLowerCase().includes(normalized)
    );
  });
}

export function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}
