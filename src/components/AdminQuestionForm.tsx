import { useState } from 'react';
import { AlertCircle, ArrowLeft, Check, Eye, Image as ImageIcon } from 'lucide-react';
import { isSafeSvgMarkup, validateAndParseQuestionBank } from '../data/questionBank';
import type {
  DifficultyLevel,
  OptionKey,
  QuestionCategory,
  RawBankQuestion,
} from '../types/exam';
import { SvgQuestionFigure } from './SvgQuestionFigure';

interface AdminQuestionFormProps {
  initialItem: RawBankQuestion;
  isNew: boolean;
  existingIds: readonly string[];
  onSave: (item: RawBankQuestion, originalId?: string) => void;
  onCancel: () => void;
}

const OPTION_KEYS: readonly OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

export function AdminQuestionForm({
  initialItem,
  isNew,
  existingIds,
  onSave,
  onCancel,
}: AdminQuestionFormProps) {
  const originalId = isNew ? undefined : initialItem.id;
  const [draft, setDraft] = useState<RawBankQuestion>(() => ({
    ...initialItem,
    opsi: initialItem.opsi.map((opt) => ({ ...opt })),
  }));
  const [showOptionSvgs, setShowOptionSvgs] = useState<boolean>(() =>
    initialItem.opsi.some((o) => Boolean(o.svgGambar))
  );
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubtesChange = (nextSubtes: QuestionCategory) => {
    setDraft((prev) => {
      let nextOpsi = prev.opsi.map((o) => ({ ...o }));
      if (nextSubtes === 'TKP') {
        const points = [5, 4, 3, 2, 1];
        nextOpsi = nextOpsi.map((o, idx) => ({ ...o, poin: points[idx] ?? 1 }));
      } else {
        const hasSingleFive =
          nextOpsi.filter((o) => o.poin === 5).length === 1 &&
          nextOpsi.filter((o) => o.poin === 0).length === 4;
        if (!hasSingleFive) {
          nextOpsi = nextOpsi.map((o, idx) => ({
            ...o,
            poin: idx === 0 ? 5 : 0,
          }));
        }
      }
      return {
        ...prev,
        subtes: nextSubtes,
        opsi: nextOpsi,
      };
    });
    setFormError(null);
  };

  const handleSetCorrectOption = (key: OptionKey) => {
    setDraft((prev) => ({
      ...prev,
      opsi: prev.opsi.map((o) => ({
        ...o,
        poin: o.huruf === key ? 5 : 0,
      })),
    }));
    setFormError(null);
  };

  const handleOptionTextChange = (key: OptionKey, teks: string) => {
    setDraft((prev) => ({
      ...prev,
      opsi: prev.opsi.map((o) => (o.huruf === key ? { ...o, teks } : o)),
    }));
  };

  const handleOptionPointChange = (key: OptionKey, poin: number) => {
    setDraft((prev) => ({
      ...prev,
      opsi: prev.opsi.map((o) => (o.huruf === key ? { ...o, poin } : o)),
    }));
  };

  const handleOptionSvgChange = (key: OptionKey, svgText: string) => {
    setDraft((prev) => ({
      ...prev,
      opsi: prev.opsi.map((o) => {
        if (o.huruf !== key) return o;
        if (!svgText.trim()) {
          const rest = { ...o };
          delete rest.svgGambar;
          return rest;
        }
        return { ...o, svgGambar: svgText };
      }),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedId = draft.id.trim();

    const duplicateExists = existingIds.some(
      (id) => id === cleanedId && id !== originalId
    );
    if (duplicateExists) {
      setFormError(`ID soal "${cleanedId}" sudah digunakan oleh soal lain.`);
      return;
    }

    const cleanedItem: RawBankQuestion = {
      id: cleanedId,
      subtes: draft.subtes,
      kategori: draft.kategori.trim(),
      kesulitan: draft.kesulitan,
      pertanyaan: draft.pertanyaan.trim(),
      ...(draft.svgGambar?.trim() ? { svgGambar: draft.svgGambar.trim() } : {}),
      opsi: OPTION_KEYS.map((key) => {
        const found = draft.opsi.find((o) => o.huruf === key) ?? {
          huruf: key,
          teks: '',
          poin: 0,
        };
        return {
          huruf: key,
          teks: found.teks.trim(),
          poin: found.poin,
          ...(found.svgGambar?.trim() ? { svgGambar: found.svgGambar.trim() } : {}),
        };
      }),
      pembahasan: draft.pembahasan.trim(),
    };

    const validation = validateAndParseQuestionBank([cleanedItem], 'editor-form');
    if (!validation.valid) {
      const firstIssue = validation.issues[0];
      setFormError(
        firstIssue ? `${firstIssue.field}: ${firstIssue.message}` : 'Data soal belum valid.'
      );
      return;
    }

    setFormError(null);
    onSave(cleanedItem, originalId);
  };

  const hasValidMainSvg =
    Boolean(draft.svgGambar?.trim()) && isSafeSvgMarkup(draft.svgGambar ?? '');

  const inputBaseClass =
    'w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 dark:focus:ring-sky-500/30 focus:border-[#0B2A5B] dark:focus:border-sky-500';

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0B2A5B] dark:hover:text-sky-300 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Kembali ke Daftar Soal</span>
        </button>
        <h3 className="text-sm sm:text-base font-bold text-[#0B2A5B] dark:text-white">
          {isNew ? 'Tambah Soal Baru' : `Edit Soal: ${initialItem.id}`}
        </h3>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 dark:border-rose-800 bg-red-50 dark:bg-rose-950/50 px-4 py-3 text-xs sm:text-sm text-red-800 dark:text-rose-200 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-rose-400" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      {/* Metadata Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
        <div>
          <label
            htmlFor="admin-q-id"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
          >
            ID Soal
          </label>
          <input
            id="admin-q-id"
            type="text"
            value={draft.id}
            onChange={(e) => setDraft((p) => ({ ...p, id: e.target.value }))}
            placeholder="TWK-001"
            className={`${inputBaseClass} font-mono-tabular`}
          />
        </div>

        <div>
          <label
            htmlFor="admin-q-subtes"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
          >
            Subtes
          </label>
          <select
            id="admin-q-subtes"
            value={draft.subtes}
            onChange={(e) => handleSubtesChange(e.target.value as QuestionCategory)}
            className={inputBaseClass}
          >
            <option value="TWK">TWK</option>
            <option value="TIU">TIU</option>
            <option value="TKP">TKP</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="admin-q-kategori"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
          >
            Kategori Kisi-kisi
          </label>
          <input
            id="admin-q-kategori"
            type="text"
            value={draft.kategori}
            onChange={(e) => setDraft((p) => ({ ...p, kategori: e.target.value }))}
            placeholder="Contoh: Nasionalisme"
            className={inputBaseClass}
          />
        </div>

        <div>
          <label
            htmlFor="admin-q-kesulitan"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
          >
            Kesulitan
          </label>
          <select
            id="admin-q-kesulitan"
            value={draft.kesulitan}
            onChange={(e) =>
              setDraft((p) => ({ ...p, kesulitan: e.target.value as DifficultyLevel }))
            }
            className={inputBaseClass}
          >
            <option value="mudah">Mudah</option>
            <option value="sedang">Sedang</option>
            <option value="sulit">Sulit</option>
          </select>
        </div>
      </div>

      {/* Prompt */}
      <div>
        <label
          htmlFor="admin-q-pertanyaan"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
        >
          Teks Pertanyaan
        </label>
        <textarea
          id="admin-q-pertanyaan"
          rows={4}
          value={draft.pertanyaan}
          onChange={(e) => setDraft((p) => ({ ...p, pertanyaan: e.target.value }))}
          placeholder="Tulis pertanyaan soal di sini..."
          className={inputBaseClass}
        />
      </div>

      {/* Optional Main SVG */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="admin-q-svg"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <ImageIcon className="w-3.5 h-3.5 text-[#0B2A5B] dark:text-sky-300" aria-hidden="true" />
            <span>SVG Gambar Soal (Opsional — untuk soal Figural/Grafik)</span>
          </label>
          {draft.svgGambar?.trim() && !hasValidMainSvg && (
            <span className="text-[11px] font-semibold text-red-600 dark:text-rose-400">
              Markup SVG tidak valid/aman
            </span>
          )}
        </div>
        <textarea
          id="admin-q-svg"
          rows={2}
          value={draft.svgGambar ?? ''}
          onChange={(e) =>
            setDraft((p) => ({
              ...p,
              svgGambar: e.target.value || undefined,
            }))
          }
          placeholder='<svg viewBox="0 0 400 120" ...>...</svg>'
          className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 dark:focus:ring-sky-500/30"
        />
        {hasValidMainSvg && draft.svgGambar && (
          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-2.5">
            <div className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mb-1">
              <Eye className="w-3 h-3" aria-hidden="true" />
              <span>Pratinjau SVG Soal</span>
            </div>
            <SvgQuestionFigure svg={draft.svgGambar} alt="Pratinjau SVG Soal" />
          </div>
        )}
      </div>

      {/* Options A-E */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Pilihan Jawaban (A–E){' '}
            <span className="font-normal text-slate-500 dark:text-slate-400">
              {draft.subtes === 'TKP'
                ? '— Wajib menggunakan poin 1, 2, 3, 4, dan 5 secara unik.'
                : '— Pilih 1 kunci jawaban benar (5 poin).'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowOptionSvgs((v) => !v)}
            className="text-xs font-semibold text-[#0B2A5B] dark:text-sky-300 hover:underline cursor-pointer"
          >
            {showOptionSvgs ? 'Sembunyikan SVG Opsi' : '+ Tambah SVG pada Opsi'}
          </button>
        </div>

        <div className="space-y-2.5">
          {OPTION_KEYS.map((key) => {
            const opt = draft.opsi.find((o) => o.huruf === key) ?? {
              huruf: key,
              teks: '',
              poin: 0,
            };
            const isCorrect = draft.subtes !== 'TKP' && opt.poin === 5;
            return (
              <div
                key={key}
                className={`rounded-lg border p-3 space-y-2 ${
                  isCorrect
                    ? 'border-emerald-300 dark:border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/30'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="w-7 h-7 rounded bg-[#0B2A5B] dark:bg-sky-600 text-white text-xs font-bold flex items-center justify-center">
                      {key}
                    </span>

                    {draft.subtes === 'TKP' ? (
                      <select
                        aria-label={`Poin Opsi ${key}`}
                        value={opt.poin}
                        onChange={(e) =>
                          handleOptionPointChange(key, Number(e.target.value))
                        }
                        className="px-2 py-1.5 text-xs font-bold rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                      >
                        {[5, 4, 3, 2, 1].map((pt) => (
                          <option key={pt} value={pt}>
                            {pt} Poin
                          </option>
                        ))}
                      </select>
                    ) : (
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="correct-option-key"
                          checked={isCorrect}
                          onChange={() => handleSetCorrectOption(key)}
                          className="accent-emerald-600"
                        />
                        <span>{isCorrect ? 'Benar (5)' : 'Salah (0)'}</span>
                      </label>
                    )}
                  </div>

                  <input
                    type="text"
                    aria-label={`Teks Opsi ${key}`}
                    value={opt.teks}
                    onChange={(e) => handleOptionTextChange(key, e.target.value)}
                    placeholder={`Teks pilihan ${key}...`}
                    className="flex-1 px-3 py-1.5 text-xs sm:text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 dark:focus:ring-sky-500/30"
                  />
                </div>

                {showOptionSvgs && (
                  <input
                    type="text"
                    aria-label={`SVG Opsi ${key}`}
                    value={opt.svgGambar ?? ''}
                    onChange={(e) => handleOptionSvgChange(key, e.target.value)}
                    placeholder={`Opsional: <svg ...> untuk opsi ${key}`}
                    className="w-full px-3 py-1.5 text-xs font-mono-tabular rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Explanation */}
      <div>
        <label
          htmlFor="admin-q-pembahasan"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
        >
          Pembahasan &amp; Kunci Penjelasan
        </label>
        <textarea
          id="admin-q-pembahasan"
          rows={3}
          value={draft.pembahasan}
          onChange={(e) => setDraft((p) => ({ ...p, pembahasan: e.target.value }))}
          placeholder="Tulis penjelasan pembahasan soal..."
          className={inputBaseClass}
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
        >
          Batal
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 min-h-[42px] px-5 py-2 text-xs sm:text-sm font-bold text-white bg-[#0B2A5B] hover:bg-[#123C7D] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg shadow-xs cursor-pointer"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Simpan Soal ke Draft</span>
        </button>
      </div>
    </form>
  );
}
