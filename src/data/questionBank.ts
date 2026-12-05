import type {
  BankQuestion,
  BankValidationIssue,
  BankValidationReport,
  BankValidationStats,
  DifficultyLevel,
  OptionKey,
  QuestionCategory,
  RawBankOption,
  RawBankQuestion,
} from '../types/exam';

export const PUBLIC_BANK_URL = '/data/bankSoal.json';

const VALID_CATEGORIES = new Set<QuestionCategory>(['TWK', 'TIU', 'TKP']);
const VALID_DIFFICULTIES = new Set<DifficultyLevel>(['mudah', 'sedang', 'sulit']);
const EXPECTED_OPTION_KEYS: readonly OptionKey[] = ['A', 'B', 'C', 'D', 'E'];
const TARGET_QUOTAS: Record<QuestionCategory, number> = {
  TWK: 30,
  TIU: 35,
  TKP: 45,
};

const UNSAFE_SVG_PATTERN =
  /<\s*script\b|on[a-z]+\s*=|javascript:|<\s*foreignObject\b|<\s*iframe\b|<\s*object\b|<\s*embed\b/i;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function createEmptyStats(): BankValidationStats {
  return {
    total: 0,
    byCategory: { TWK: 0, TIU: 0, TKP: 0 },
    byDifficulty: { mudah: 0, sedang: 0, sulit: 0 },
    figuralSvgCount: 0,
    quotasMet: false,
    missingForFullQuota: {
      TWK: TARGET_QUOTAS.TWK,
      TIU: TARGET_QUOTAS.TIU,
      TKP: TARGET_QUOTAS.TKP,
    },
  };
}

export function isSafeSvgMarkup(svg: string): boolean {
  const trimmed = svg.trim();
  if (!trimmed) return false;
  if (!/<svg[\s>]/i.test(trimmed) || !/<\/svg>/i.test(trimmed)) return false;
  if (UNSAFE_SVG_PATTERN.test(trimmed)) return false;
  return true;
}

export function parseRawQuestionBank(
  rawItems: readonly RawBankQuestion[]
): BankQuestion[] {
  return rawItems.map((item) => {
    const options = item.opsi.map((opt) => ({
      key: opt.huruf,
      text: opt.teks,
      ...(opt.svgGambar ? { svgGraphic: opt.svgGambar } : {}),
    }));

    if (item.subtes === 'TKP') {
      const optionScores = {} as Record<OptionKey, number>;
      for (const opt of item.opsi) {
        optionScores[opt.huruf] = opt.poin;
      }

      return {
        id: item.id,
        category: item.subtes,
        subCategory: item.kategori,
        difficulty: item.kesulitan,
        prompt: item.pertanyaan,
        svgGraphic: item.svgGambar,
        options,
        optionScores,
        explanation: item.pembahasan,
      };
    }

    const bestOption = item.opsi.find((opt) => opt.poin === 5);

    return {
      id: item.id,
      category: item.subtes,
      subCategory: item.kategori,
      difficulty: item.kesulitan,
      prompt: item.pertanyaan,
      svgGraphic: item.svgGambar,
      options,
      correctOption: bestOption?.huruf,
      explanation: item.pembahasan,
    };
  });
}

export function validateAndParseQuestionBank(
  payload: unknown,
  sourceUrl: string = PUBLIC_BANK_URL
): BankValidationReport {
  const loadedAt = new Date().toISOString();
  const issues: BankValidationIssue[] = [];
  const stats = createEmptyStats();

  if (!Array.isArray(payload)) {
    return {
      valid: false,
      sourceUrl,
      questions: [],
      bankById: {},
      stats,
      issues: [
        {
          index: -1,
          field: 'root',
          message: 'Akar berkas JSON harus berupa Array objek soal.',
        },
      ],
      warnings: [],
      loadedAt,
    };
  }

  if (payload.length === 0) {
    return {
      valid: false,
      sourceUrl,
      questions: [],
      bankById: {},
      stats,
      issues: [
        {
          index: -1,
          field: 'root',
          message: 'Bank soal JSON kosong (minimal harus memiliki 1 soal valid).',
        },
      ],
      warnings: [],
      loadedAt,
    };
  }

  const seenIds = new Set<string>();
  const validRawItems: RawBankQuestion[] = [];

  for (let i = 0; i < payload.length; i += 1) {
    const raw = payload[i];
    if (!isPlainObject(raw)) {
      issues.push({
        index: i,
        field: 'item',
        message: 'Elemen soal harus berupa objek JSON.',
      });
      continue;
    }

    const idVal = typeof raw.id === 'string' ? raw.id.trim() : '';
    const refId = idVal || `#${i + 1}`;
    let itemHasError = false;

    if (!idVal) {
      issues.push({
        index: i,
        field: 'id',
        message: 'Properti "id" wajib berupa string tidak kosong.',
      });
      itemHasError = true;
    } else if (seenIds.has(idVal)) {
      issues.push({
        index: i,
        id: idVal,
        field: 'id',
        message: `ID soal "${idVal}" terdeteksi duplikat.`,
      });
      itemHasError = true;
    } else {
      seenIds.add(idVal);
    }

    const subtes = raw.subtes;
    if (typeof subtes !== 'string' || !VALID_CATEGORIES.has(subtes as QuestionCategory)) {
      issues.push({
        index: i,
        id: refId,
        field: 'subtes',
        message: 'Properti "subtes" harus bernilai "TWK", "TIU", atau "TKP".',
      });
      itemHasError = true;
    }

    const kategori = typeof raw.kategori === 'string' ? raw.kategori.trim() : '';
    if (!kategori) {
      issues.push({
        index: i,
        id: refId,
        field: 'kategori',
        message: 'Properti "kategori" wajib diisi sesuai kisi-kisi.',
      });
      itemHasError = true;
    }

    const kesulitan = raw.kesulitan;
    if (
      typeof kesulitan !== 'string' ||
      !VALID_DIFFICULTIES.has(kesulitan as DifficultyLevel)
    ) {
      issues.push({
        index: i,
        id: refId,
        field: 'kesulitan',
        message: 'Properti "kesulitan" harus bernilai "mudah", "sedang", atau "sulit".',
      });
      itemHasError = true;
    }

    const pertanyaan =
      typeof raw.pertanyaan === 'string' ? raw.pertanyaan.trim() : '';
    if (!pertanyaan) {
      issues.push({
        index: i,
        id: refId,
        field: 'pertanyaan',
        message: 'Properti "pertanyaan" wajib berupa teks tidak kosong.',
      });
      itemHasError = true;
    }

    const pembahasan =
      typeof raw.pembahasan === 'string' ? raw.pembahasan.trim() : '';
    if (!pembahasan) {
      issues.push({
        index: i,
        id: refId,
        field: 'pembahasan',
        message: 'Properti "pembahasan" wajib berupa teks tidak kosong.',
      });
      itemHasError = true;
    }

    let svgGambar: string | undefined;
    if (raw.svgGambar !== undefined) {
      if (typeof raw.svgGambar !== 'string' || !isSafeSvgMarkup(raw.svgGambar)) {
        issues.push({
          index: i,
          id: refId,
          field: 'svgGambar',
          message:
            'Properti "svgGambar" harus berupa markup <svg>...</svg> yang valid dan aman.',
        });
        itemHasError = true;
      } else {
        svgGambar = raw.svgGambar;
      }
    }

    const opsiRaw = raw.opsi;
    const normalizedOptions: RawBankOption[] = [];
    if (!Array.isArray(opsiRaw) || opsiRaw.length !== 5) {
      issues.push({
        index: i,
        id: refId,
        field: 'opsi',
        message: 'Properti "opsi" harus berisi tepat 5 pilihan jawaban (A–E).',
      });
      itemHasError = true;
    } else {
      const seenLetters = new Set<OptionKey>();
      let optionError = false;

      for (let optIdx = 0; optIdx < opsiRaw.length; optIdx += 1) {
        const opt = opsiRaw[optIdx];
        if (!isPlainObject(opt)) {
          issues.push({
            index: i,
            id: refId,
            field: `opsi[${optIdx}]`,
            message: 'Setiap item opsi harus berupa objek JSON.',
          });
          optionError = true;
          continue;
        }

        const huruf = opt.huruf;
        if (
          typeof huruf !== 'string' ||
          !EXPECTED_OPTION_KEYS.includes(huruf as OptionKey)
        ) {
          issues.push({
            index: i,
            id: refId,
            field: `opsi[${optIdx}].huruf`,
            message: 'Huruf opsi harus salah satu dari A, B, C, D, atau E.',
          });
          optionError = true;
        } else if (seenLetters.has(huruf as OptionKey)) {
          issues.push({
            index: i,
            id: refId,
            field: `opsi[${optIdx}].huruf`,
            message: `Huruf opsi "${huruf}" duplikat.`,
          });
          optionError = true;
        } else {
          seenLetters.add(huruf as OptionKey);
        }

        const teks = typeof opt.teks === 'string' ? opt.teks.trim() : '';
        if (!teks) {
          issues.push({
            index: i,
            id: refId,
            field: `opsi[${optIdx}].teks`,
            message: `Teks jawaban pada opsi ${String(huruf ?? optIdx)} tidak boleh kosong.`,
          });
          optionError = true;
        }

        const poin = opt.poin;
        if (typeof poin !== 'number' || !Number.isFinite(poin) || !Number.isInteger(poin)) {
          issues.push({
            index: i,
            id: refId,
            field: `opsi[${optIdx}].poin`,
            message: `Poin pada opsi ${String(huruf ?? optIdx)} harus berupa bilangan bulat.`,
          });
          optionError = true;
        }

        let optSvgGambar: string | undefined;
        if (opt.svgGambar !== undefined) {
          if (typeof opt.svgGambar !== 'string' || !isSafeSvgMarkup(opt.svgGambar)) {
            issues.push({
              index: i,
              id: refId,
              field: `opsi[${optIdx}].svgGambar`,
              message: `Gambar SVG pada opsi ${String(huruf ?? optIdx)} tidak valid atau tidak aman.`,
            });
            optionError = true;
          } else {
            optSvgGambar = opt.svgGambar;
          }
        }

        if (!optionError) {
          normalizedOptions.push({
            huruf: huruf as OptionKey,
            teks,
            poin: poin as number,
            ...(optSvgGambar ? { svgGambar: optSvgGambar } : {}),
          });
        }
      }

      if (!optionError && seenLetters.size !== 5) {
        issues.push({
          index: i,
          id: refId,
          field: 'opsi',
          message: 'Opsi harus mencakup huruf A, B, C, D, dan E secara lengkap.',
        });
        optionError = true;
      }

      if (!optionError && typeof subtes === 'string' && VALID_CATEGORIES.has(subtes as QuestionCategory)) {
        if (subtes === 'TKP') {
          const sortedPoints = normalizedOptions.map((o) => o.poin).sort((a, b) => a - b);
          const isValidTkp =
            sortedPoints.length === 5 &&
            sortedPoints.every((val, idx) => val === idx + 1);
          if (!isValidTkp) {
            issues.push({
              index: i,
              id: refId,
              field: 'opsi.poin',
              message: 'Soal TKP wajib memiliki kombinasi poin tepat 1, 2, 3, 4, dan 5.',
            });
            optionError = true;
          }
        } else {
          const fiveCount = normalizedOptions.filter((o) => o.poin === 5).length;
          const zeroCount = normalizedOptions.filter((o) => o.poin === 0).length;
          if (fiveCount !== 1 || zeroCount !== 4) {
            issues.push({
              index: i,
              id: refId,
              field: 'opsi.poin',
              message: `Soal ${subtes} wajib memiliki tepat 1 opsi bernilai 5 poin dan 4 opsi bernilai 0 poin.`,
            });
            optionError = true;
          }
        }
      }

      if (optionError) {
        itemHasError = true;
      }
    }

    if (!itemHasError) {
      const cat = subtes as QuestionCategory;
      const diff = kesulitan as DifficultyLevel;
      stats.total += 1;
      stats.byCategory[cat] += 1;
      stats.byDifficulty[diff] += 1;
      if (svgGambar || normalizedOptions.some((o) => Boolean(o.svgGambar))) {
        stats.figuralSvgCount += 1;
      }

      // Preserve canonical A-E option ordering when normalizing
      const orderedOptions = [...normalizedOptions].sort(
        (a, b) =>
          EXPECTED_OPTION_KEYS.indexOf(a.huruf) -
          EXPECTED_OPTION_KEYS.indexOf(b.huruf)
      );

      validRawItems.push({
        id: idVal,
        subtes: cat,
        kategori,
        kesulitan: diff,
        pertanyaan,
        ...(svgGambar ? { svgGambar } : {}),
        opsi: orderedOptions,
        pembahasan,
      });
    }
  }

  stats.missingForFullQuota = {
    TWK: Math.max(0, TARGET_QUOTAS.TWK - stats.byCategory.TWK),
    TIU: Math.max(0, TARGET_QUOTAS.TIU - stats.byCategory.TIU),
    TKP: Math.max(0, TARGET_QUOTAS.TKP - stats.byCategory.TKP),
  };
  stats.quotasMet =
    stats.missingForFullQuota.TWK === 0 &&
    stats.missingForFullQuota.TIU === 0 &&
    stats.missingForFullQuota.TKP === 0;

  if (issues.length > 0) {
    return {
      valid: false,
      sourceUrl,
      questions: [],
      bankById: {},
      stats,
      issues,
      warnings: [],
      loadedAt,
    };
  }

  const questions = parseRawQuestionBank(validRawItems);
  const bankById = Object.fromEntries(questions.map((q) => [q.id, q]));

  const warnings: string[] = [];
  if (!stats.quotasMet) {
    const missingParts: string[] = [];
    if (stats.missingForFullQuota.TWK > 0) {
      missingParts.push(`TWK kurang ${stats.missingForFullQuota.TWK} soal`);
    }
    if (stats.missingForFullQuota.TIU > 0) {
      missingParts.push(`TIU kurang ${stats.missingForFullQuota.TIU} soal`);
    }
    if (stats.missingForFullQuota.TKP > 0) {
      missingParts.push(`TKP kurang ${stats.missingForFullQuota.TKP} soal`);
    }
    warnings.push(
      `Kuota format resmi 110 soal (30 TWK, 35 TIU, 45 TKP) belum terpenuhi (${missingParts.join(', ')}). Simulasi berjalan dengan mode penyesuaian proporsional.`
    );
  }

  return {
    valid: true,
    sourceUrl,
    questions,
    bankById,
    stats,
    issues: [],
    warnings,
    loadedAt,
  };
}

export async function fetchAndValidateQuestionBank(
  url: string = PUBLIC_BANK_URL
): Promise<BankValidationReport> {
  const loadedAt = new Date().toISOString();
  const emptyStats = createEmptyStats();

  try {
    const response = await fetch(url, {
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return {
        valid: false,
        sourceUrl: url,
        questions: [],
        bankById: {},
        stats: emptyStats,
        issues: [
          {
            index: -1,
            field: 'network',
            message: `Gagal mengunduh berkas bank soal dari ${url} (HTTP ${response.status}).`,
          },
        ],
        warnings: [],
        loadedAt,
      };
    }

    let parsed: unknown;
    try {
      parsed = await response.json();
    } catch (err) {
      return {
        valid: false,
        sourceUrl: url,
        questions: [],
        bankById: {},
        stats: emptyStats,
        issues: [
          {
            index: -1,
            field: 'json',
            message: `Format JSON tidak valid: ${
              err instanceof Error ? err.message : 'kesalahan sintaks JSON'
            }`,
          },
        ],
        warnings: [],
        loadedAt,
      };
    }

    return validateAndParseQuestionBank(parsed, url);
  } catch (err) {
    return {
      valid: false,
      sourceUrl: url,
      questions: [],
      bankById: {},
      stats: emptyStats,
      issues: [
        {
          index: -1,
          field: 'network',
          message: `Koneksi gagal saat membaca ${url}: ${
            err instanceof Error ? err.message : 'jaringan tidak tersedia'
          }`,
        },
      ],
      warnings: [],
      loadedAt,
    };
  }
}
