import { useEffect, useMemo, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  FileJson,
  GitBranch,
  Image as ImageIcon,
  Loader2,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { validateAndParseQuestionBank } from '../data/questionBank';
import { auth } from '../firebase';
import type {
  BankQuestion,
  BankValidationReport,
  QuestionCategory,
  RawBankQuestion,
} from '../types/exam';
import {
  bankQuestionsToRaw,
  createBlankRawQuestion,
  deleteRawQuestion,
  encodeUtf8Base64,
  filterRawQuestions,
  formatBankJson,
  generateNextQuestionId,
  upsertRawQuestion,
} from '../utils/bankEditorLogic';
import { AdminQuestionForm } from './AdminQuestionForm';

const ADMIN_EMAIL = 'gagakpink@gmail.com';
const PAGE_SIZE = 15;

type AdminTab = 'questions' | 'replace' | 'publish';

interface AdminDashboardModalProps {
  open: boolean;
  currentQuestions: readonly BankQuestion[];
  isUsingLocalPreviewBank: boolean;
  onClose: () => void;
  onApplyPreviewBank: (report: BankValidationReport) => void;
  onResetServerBank: () => void;
}

function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const origin =
    typeof window !== 'undefined' ? window.location.hostname : 'domain ini';

  if (code === 'auth/popup-closed-by-user') {
    return 'Jendela login Google ditutup sebelum proses masuk selesai.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Popup login Google diblokir oleh peramban. Izinkan popup untuk melanjutkan.';
  }
  if (code === 'auth/unauthorized-domain') {
    return `Domain "${origin}" belum diizinkan pada Firebase Authentication. Tambahkan "${origin}" dan "cat-cpns.vercel.app" di Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Provider Google Sign-In belum diaktifkan di Firebase Console → Authentication → Sign-in method.';
  }
  return error instanceof Error
    ? `Gagal masuk dengan Google: ${error.message}`
    : 'Terjadi kesalahan saat masuk menggunakan akun Google.';
}

export function AdminDashboardModal({
  open,
  currentQuestions,
  isUsingLocalPreviewBank,
  onClose,
  onApplyPreviewBank,
  onResetServerBank,
}: AdminDashboardModalProps) {
  const [authUser, setAuthUser] = useState<User | null>(() => auth.currentUser);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('questions');
  const [draftItems, setDraftItems] = useState<RawBankQuestion[]>(() =>
    bankQuestionsToRaw(currentQuestions)
  );
  const [hasUnsavedDraftChanges, setHasUnsavedDraftChanges] = useState(false);

  // List & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [subtesFilter, setSubtesFilter] = useState<'ALL' | QuestionCategory>('ALL');
  const [page, setPage] = useState(1);
  const [editingTarget, setEditingTarget] = useState<{
    item: RawBankQuestion;
    isNew: boolean;
  } | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Replace / Bulk JSON state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [bulkJsonText, setBulkJsonText] = useState('');
  const [bulkValidation, setBulkValidation] = useState<BankValidationReport | null>(
    null
  );
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // GitHub direct push optional state (token kept in memory only, never persisted)
  const [ghRepo, setGhRepo] = useState('');
  const [ghBranch, setGhBranch] = useState('main');
  const [ghPath, setGhPath] = useState('public/data/bankSoal.json');
  const [ghToken, setGhToken] = useState('');
  const [ghCommitMsg, setGhCommitMsg] = useState(
    'chore: update bankSoal.json via Admin Dashboard'
  );
  const [ghPushing, setGhPushing] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Sync draft with active app questions whenever modal opens fresh without unsaved edits
  useEffect(() => {
    if (open && !hasUnsavedDraftChanges) {
      setDraftItems(bankQuestionsToRaw(currentQuestions));
    }
  }, [open, currentQuestions, hasUnsavedDraftChanges]);

  // Escape key closes delete dialog first, or closes modal when not editing
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (deleteConfirmId) {
          setDeleteConfirmId(null);
        } else if (!editingTarget) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, editingTarget, deleteConfirmId, onClose]);

  const draftReport = useMemo(
    () => validateAndParseQuestionBank(draftItems, 'admin-draft'),
    [draftItems]
  );

  const filteredItems = useMemo(
    () => filterRawQuestions(draftItems, searchQuery, subtesFilter),
    [draftItems, searchQuery, subtesFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredItems.slice(start, start + PAGE_SIZE);
  }, [filteredItems, safePage]);

  if (!open) return null;

  const userEmail = authUser?.email?.trim().toLowerCase() ?? '';
  const isAuthorizedAdmin =
    Boolean(authUser) &&
    userEmail === ADMIN_EMAIL &&
    authUser?.emailVerified !== false;

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account',
      });
      const credential = await signInWithPopup(auth, provider);
      const signedEmail = credential.user.email?.trim().toLowerCase() ?? '';
      if (signedEmail !== ADMIN_EMAIL || credential.user.emailVerified === false) {
        await signOut(auth);
        setAuthError(
          'Akses ditolak. Akun Google yang dipilih tidak memiliki izin administrator.'
        );
      }
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signOut(auth);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveQuestion = (savedItem: RawBankQuestion, originalId?: string) => {
    setDraftItems((prev) => upsertRawQuestion(prev, savedItem, originalId));
    setHasUnsavedDraftChanges(true);
    setEditingTarget(null);
    setStatusBanner({
      type: 'success',
      message: originalId
        ? `Soal "${savedItem.id}" berhasil diperbarui di draft.`
        : `Soal baru "${savedItem.id}" berhasil ditambahkan ke draft.`,
    });
  };

  const handleConfirmDeleteQuestion = () => {
    if (!deleteConfirmId) return;
    const deletedId = deleteConfirmId;
    setDraftItems((prev) => deleteRawQuestion(prev, deletedId));
    setHasUnsavedDraftChanges(true);
    setDeleteConfirmId(null);
    setStatusBanner({
      type: 'success',
      message: `Soal "${deletedId}" dihapus dari draft.`,
    });
  };

  const handleAddNewQuestion = (subtes: QuestionCategory) => {
    const nextId = generateNextQuestionId(draftItems, subtes);
    setEditingTarget({
      item: createBlankRawQuestion(nextId, subtes),
      isNew: true,
    });
  };

  const handleValidateBulkJson = (rawText: string) => {
    setBulkJsonText(rawText);
    if (!rawText.trim()) {
      setBulkValidation(null);
      return;
    }
    try {
      const parsed = JSON.parse(rawText) as unknown;
      setBulkValidation(validateAndParseQuestionBank(parsed, 'upload-json'));
    } catch (err) {
      setBulkValidation({
        valid: false,
        sourceUrl: 'upload-json',
        questions: [],
        bankById: {},
        stats: {
          total: 0,
          byCategory: { TWK: 0, TIU: 0, TKP: 0 },
          byDifficulty: { mudah: 0, sedang: 0, sulit: 0 },
          figuralSvgCount: 0,
          quotasMet: false,
          missingForFullQuota: { TWK: 30, TIU: 35, TKP: 45 },
        },
        issues: [
          {
            index: -1,
            field: 'json',
            message: `Sintaks JSON tidak valid: ${
              err instanceof Error ? err.message : 'kesalahan parsing'
            }`,
          },
        ],
        warnings: [],
        loadedAt: new Date().toISOString(),
      });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      handleValidateBulkJson(text);
    } catch {
      setStatusBanner({
        type: 'error',
        message: 'Gagal membaca berkas JSON yang dipilih.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyBulkToDraft = () => {
    if (!bulkValidation || !bulkValidation.valid) return;
    const rawItems = bankQuestionsToRaw(bulkValidation.questions);
    setDraftItems(rawItems);
    setHasUnsavedDraftChanges(true);
    setActiveTab('questions');
    setPage(1);
    setStatusBanner({
      type: 'success',
      message: `${rawItems.length} soal dari JSON baru berhasil dimuat ke draft admin. Buka tab "Simpan ke GitHub" untuk mengunduh atau menerapkan pratinjau.`,
    });
  };

  const handleDownloadJson = () => {
    if (!draftReport.valid) {
      setStatusBanner({
        type: 'error',
        message: 'Perbaiki kesalahan validasi bank soal sebelum mengunduh JSON.',
      });
      return;
    }
    const jsonString = formatBankJson(draftItems);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bankSoal.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusBanner({
      type: 'success',
      message:
        'Berkas bankSoal.json berhasil diunduh. Unggah ke folder public/data/ di repositori GitHub Anda agar Vercel otomatis memperbarui website.',
    });
  };

  const handleApplyLivePreview = () => {
    if (!draftReport.valid) {
      setStatusBanner({
        type: 'error',
        message: 'Bank soal draft belum valid dan tidak dapat diterapkan.',
      });
      return;
    }
    onApplyPreviewBank({
      ...draftReport,
      sourceUrl: 'Pratinjau Draft Admin (Sesi Browser Ini)',
    });
    setHasUnsavedDraftChanges(false);
    setStatusBanner({
      type: 'success',
      message:
        'Draft soal berhasil diterapkan untuk pratinjau langsung pada sesi browser ini. Jangan lupa unduh/push ke GitHub agar permanen untuk semua peserta.',
    });
  };

  const handlePushToGithub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftReport.valid) {
      setStatusBanner({
        type: 'error',
        message: 'Perbaiki kesalahan validasi draft sebelum push ke GitHub.',
      });
      return;
    }
    const cleanRepo = ghRepo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');
    const cleanBranch = ghBranch.trim() || 'main';
    const cleanPath = ghPath.trim().replace(/^\/+/, '') || 'public/data/bankSoal.json';
    const cleanToken = ghToken.trim();

    if (!cleanRepo.includes('/') || !cleanToken) {
      setStatusBanner({
        type: 'error',
        message: 'Isi nama repositori (format: username/nama-repo) dan GitHub Personal Access Token.',
      });
      return;
    }

    setGhPushing(true);
    setStatusBanner(null);
    try {
      const apiUrl = `https://api.github.com/repos/${cleanRepo}/contents/${cleanPath}`;
      const headers: Record<string, string> = {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${cleanToken}`,
        'Content-Type': 'application/json',
      };

      // Fetch existing file SHA if present
      let existingSha: string | undefined;
      const getResp = await fetch(`${apiUrl}?ref=${encodeURIComponent(cleanBranch)}`, {
        headers,
      });
      if (getResp.ok) {
        const meta = (await getResp.json()) as { sha?: string };
        existingSha = meta.sha;
      } else if (getResp.status !== 404) {
        const errBody = await getResp.text();
        throw new Error(`Gagal memeriksa berkas GitHub (${getResp.status}): ${errBody}`);
      }

      const contentBase64 = encodeUtf8Base64(formatBankJson(draftItems));
      const putResp = await fetch(apiUrl, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: ghCommitMsg.trim() || 'Update bankSoal.json via Admin Dashboard',
          content: contentBase64,
          branch: cleanBranch,
          ...(existingSha ? { sha: existingSha } : {}),
        }),
      });

      if (!putResp.ok) {
        const errData = (await putResp.json().catch(() => ({}))) as { message?: string };
        throw new Error(
          errData.message || `GitHub API menolak commit (HTTP ${putResp.status}).`
        );
      }

      setHasUnsavedDraftChanges(false);
      setStatusBanner({
        type: 'success',
        message: `Berhasil commit ${cleanPath} ke ${cleanRepo} (${cleanBranch}). Vercel akan otomatis men-deploy pembaruan dalam ~30–60 detik.`,
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Gagal mengirim berkas ke GitHub.',
      });
    } finally {
      setGhPushing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      data-testid="admin-dashboard-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
    >
      <div
        className={`bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full ${
          isAuthorizedAdmin ? 'max-w-5xl' : 'max-w-lg'
        } max-h-[92vh] flex flex-col overflow-hidden transition-all duration-200`}
      >
        {/* Top Institutional Bar */}
        <div className="bg-[#0B2A5B] dark:bg-slate-950 text-white border-b-4 border-[#F59E0B] px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-white/10 border border-white/15 shrink-0">
              <ShieldCheck className="w-5 h-5 text-amber-300" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="admin-modal-title"
                className="text-base sm:text-lg font-bold tracking-tight truncate"
              >
                Dashboard Admin Bank Soal
              </h2>
              <p className="text-xs text-blue-100/80 truncate">
                {isAuthorizedAdmin
                  ? `Masuk sebagai ${authUser?.email} · Sumber: GitHub JSON`
                  : 'Otentikasi Akun Google Administrator'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {authUser && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                disabled={authLoading}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-md border border-white/20 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Panel Admin"
              className="p-2 rounded-md border border-white/20 bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {!authUser ? (
            /* State 1: Google Sign-In Gate */
            <div className="max-w-md mx-auto py-8 text-center space-y-6">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#EFF4FB] dark:bg-sky-950/60 border border-[#0B2A5B]/15 dark:border-sky-800/60 flex items-center justify-center text-[#0B2A5B] dark:text-sky-300">
                <ShieldCheck className="w-8 h-8" aria-hidden="true" />
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Login Akun Admin
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Halaman ini khusus untuk pengelola bank soal aplikasi. Silakan masuk menggunakan akun Google administrator yang terdaftar.
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="text-left rounded-lg border border-red-200 dark:border-rose-800 bg-red-50 dark:bg-rose-950/50 px-4 py-3 text-xs text-red-800 dark:text-rose-200 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-rose-400" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="button"
                data-testid="admin-google-login-button"
                onClick={() => void handleGoogleSignIn()}
                disabled={authLoading}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-3 px-5 py-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-bold shadow-xs transition-all cursor-pointer disabled:opacity-60"
              >
                {authLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-[#0B2A5B] dark:text-sky-300" aria-hidden="true" />
                ) : (
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                )}
                <span>Masuk dengan Akun Google</span>
              </button>
            </div>
          ) : !isAuthorizedAdmin ? (
            /* State 2: Signed in with wrong Google account */
            <div className="max-w-md mx-auto py-8 text-center space-y-5">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-red-50 dark:bg-rose-950/60 border border-red-200 dark:border-rose-800 flex items-center justify-center text-red-600 dark:text-rose-400">
                <ShieldAlert className="w-8 h-8" aria-hidden="true" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Akses Admin Ditolak
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Akun Google yang sedang aktif tidak memiliki izin administrator. Silakan keluar dan masuk kembali dengan akun administrator yang berwenang.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="min-h-[42px] px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#0B2A5B] hover:bg-[#123C7D] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg cursor-pointer"
                >
                  Keluar &amp; Ganti Akun Google
                </button>
              </div>
            </div>
          ) : (
            /* State 3: Authenticated Admin Dashboard */
            <div className="space-y-5">
              {/* Top Stats & Status Bar */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded font-bold ${
                      draftReport.valid
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                        : 'bg-red-50 dark:bg-rose-950/60 text-red-800 dark:text-rose-300 border border-red-200 dark:border-rose-800'
                    }`}
                  >
                    {draftReport.valid ? (
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{draftReport.valid ? 'Draft Valid' : 'Draft Perlu Perbaikan'}</span>
                  </span>
                  <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">
                    Total: {draftItems.length} Soal (TWK {draftReport.stats.byCategory.TWK} · TIU{' '}
                    {draftReport.stats.byCategory.TIU} · TKP {draftReport.stats.byCategory.TKP})
                  </span>
                </div>

                {hasUnsavedDraftChanges && (
                  <span className="text-xs font-semibold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-700/70 px-2.5 py-1 rounded">
                    Ada perubahan belum disimpan ke GitHub
                  </span>
                )}
              </div>

              {statusBanner && (
                <div
                  role="status"
                  className={`rounded-lg border px-4 py-3 text-xs sm:text-sm flex items-start justify-between gap-3 ${
                    statusBanner.type === 'success'
                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                      : 'border-red-200 dark:border-rose-800 bg-red-50 dark:bg-rose-950/50 text-red-900 dark:text-rose-200'
                  }`}
                >
                  <span>{statusBanner.message}</span>
                  <button
                    type="button"
                    onClick={() => setStatusBanner(null)}
                    className="text-xs font-semibold underline shrink-0 cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              )}

              {/* Navigation Tabs */}
              {!editingTarget && (
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('questions')}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer ${
                      activeTab === 'questions'
                        ? 'bg-[#0B2A5B] dark:bg-sky-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Edit3 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Kelola &amp; Edit Soal ({draftItems.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('replace')}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer ${
                      activeTab === 'replace'
                        ? 'bg-[#0B2A5B] dark:bg-sky-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Ganti / Upload File JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('publish')}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer ${
                      activeTab === 'publish'
                        ? 'bg-[#0B2A5B] dark:bg-sky-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <GitBranch className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Simpan ke GitHub &amp; Pratinjau</span>
                  </button>
                </div>
              )}

              {/* Tab 1: Questions List or Form */}
              {activeTab === 'questions' &&
                (editingTarget ? (
                  <AdminQuestionForm
                    initialItem={editingTarget.item}
                    isNew={editingTarget.isNew}
                    existingIds={draftItems.map((i) => i.id)}
                    onSave={handleSaveQuestion}
                    onCancel={() => setEditingTarget(null)}
                  />
                ) : (
                  <div className="space-y-4">
                    {/* Search + Filter + Add Toolbar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-1 items-center gap-2.5">
                        <div className="relative flex-1">
                          <Search
                            className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            aria-label="Cari soal berdasarkan ID, kategori, atau isi pertanyaan"
                            value={searchQuery}
                            onChange={(e) => {
                              setSearchQuery(e.target.value);
                              setPage(1);
                            }}
                            placeholder="Cari ID (mis. TWK-001), kategori, atau teks..."
                            className="w-full min-h-[40px] pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 dark:focus:ring-sky-500/30"
                          />
                        </div>
                        <select
                          aria-label="Filter Subtes"
                          value={subtesFilter}
                          onChange={(e) => {
                            setSubtesFilter(e.target.value as 'ALL' | QuestionCategory);
                            setPage(1);
                          }}
                          className="min-h-[40px] px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                        >
                          <option value="ALL">Semua Subtes</option>
                          <option value="TWK">TWK</option>
                          <option value="TIU">TIU</option>
                          <option value="TKP">TKP</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleAddNewQuestion(
                              subtesFilter === 'ALL' ? 'TWK' : subtesFilter
                            )
                          }
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-bold text-white bg-[#0B2A5B] hover:bg-[#123C7D] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg cursor-pointer"
                        >
                          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Tambah Soal Baru</span>
                        </button>
                      </div>
                    </div>

                    {/* Question List */}
                    <div className="border border-slate-200 dark:border-slate-700 rounded-lg divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                      {paginatedItems.length === 0 ? (
                        <div className="py-10 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                          Tidak ada soal yang cocok dengan filter pencarian Anda.
                        </div>
                      ) : (
                        paginatedItems.map((item) => (
                          <div
                            key={item.id}
                            className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-mono-tabular font-bold text-[#0B2A5B] dark:text-sky-300 bg-[#EFF4FB] dark:bg-sky-950/60 px-2 py-0.5 rounded border border-[#0B2A5B]/15 dark:border-sky-800/60">
                                  {item.id}
                                </span>
                                <span className="font-bold text-slate-700 dark:text-slate-200">
                                  {item.subtes}
                                </span>
                                <span className="text-slate-500 dark:text-slate-400">
                                  · {item.kategori}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 capitalize text-[11px]">
                                  {item.kesulitan}
                                </span>
                                {(item.svgGambar ||
                                  item.opsi.some((o) => Boolean(o.svgGambar))) && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.5 rounded">
                                    <ImageIcon className="w-3 h-3" aria-hidden="true" />
                                    SVG
                                  </span>
                                )}
                              </div>
                              <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 line-clamp-2 leading-relaxed">
                                {item.pertanyaan}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingTarget({ item, isNew: false })
                                }
                                className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#0B2A5B] dark:text-sky-300 bg-white dark:bg-slate-800 hover:bg-[#EFF4FB] dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(item.id)}
                                className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-rose-300 bg-red-50 dark:bg-rose-950/50 hover:bg-red-100 dark:hover:bg-rose-950/80 border border-red-200 dark:border-rose-800/70 rounded-md cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Hapus</span>
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Pagination */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                      <span>
                        Menampilkan {paginatedItems.length} dari {filteredItems.length}{' '}
                        soal (Halaman {safePage} / {totalPages})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Prev</span>
                        </button>
                        <button
                          type="button"
                          disabled={safePage >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <span>Next</span>
                          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

              {/* Tab 2: Replace / Upload JSON File */}
              {activeTab === 'replace' && (
                <div className="space-y-4">
                  <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/50 p-5 text-center space-y-3">
                    <FileJson
                      className="w-9 h-9 mx-auto text-[#0B2A5B] dark:text-sky-300"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Unggah Berkas JSON Bank Soal Baru
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        Pilih file <code>.json</code> pengganti atau tempel teks JSON di bawah untuk divalidasi otomatis sebelum menggantikan draft.
                      </p>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={(e) => void handleFileUpload(e)}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-bold text-white bg-[#0B2A5B] hover:bg-[#123C7D] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg cursor-pointer"
                      >
                        <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Pilih File JSON (.json)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleValidateBulkJson(formatBankJson(draftItems))}
                        className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg cursor-pointer"
                      >
                        <span>Muat JSON Draft Saat Ini</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-bulk-json"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                    >
                      Editor / Tempel Teks JSON Mentah
                    </label>
                    <textarea
                      id="admin-bulk-json"
                      rows={9}
                      value={bulkJsonText}
                      onChange={(e) => handleValidateBulkJson(e.target.value)}
                      placeholder='[{"id": "TWK-001", "subtes": "TWK", ...}]'
                      className="w-full px-3.5 py-2.5 text-xs font-mono-tabular rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 dark:focus:ring-sky-500/30"
                    />
                  </div>

                  {bulkValidation && (
                    <div
                      className={`rounded-lg border p-4 space-y-2 text-xs ${
                        bulkValidation.valid
                          ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                          : 'border-red-200 dark:border-rose-800 bg-red-50 dark:bg-rose-950/50 text-red-900 dark:text-rose-200'
                      }`}
                    >
                      {bulkValidation.valid ? (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="font-bold text-sm flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              <span>
                                JSON Valid ({bulkValidation.stats.total} Soal)
                              </span>
                            </div>
                            <div className="font-mono-tabular">
                              TWK: {bulkValidation.stats.byCategory.TWK} · TIU:{' '}
                              {bulkValidation.stats.byCategory.TIU} · TKP:{' '}
                              {bulkValidation.stats.byCategory.TKP} · Figural SVG:{' '}
                              {bulkValidation.stats.figuralSvgCount}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={handleApplyBulkToDraft}
                            className="min-h-[40px] px-4 py-2 text-xs sm:text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                          >
                            Ganti Draft dengan JSON Ini
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="font-bold flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                            <span>
                              Ditemukan {bulkValidation.issues.length} kesalahan format:
                            </span>
                          </div>
                          <ul className="max-h-40 overflow-y-auto space-y-1 list-disc pl-5">
                            {bulkValidation.issues.slice(0, 15).map((issue, idx) => (
                              <li key={idx}>
                                {issue.index >= 0 ? `Baris #${issue.index + 1} ` : ''}
                                {issue.id ? `(${issue.id}) ` : ''}
                                <strong>{issue.field}</strong>: {issue.message}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Publish to GitHub & Live Preview */}
              {activeTab === 'publish' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Left: Download & Live Preview */}
                  <div className="space-y-4">
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 p-4 space-y-3">
                      <h3 className="text-sm font-bold text-[#0B2A5B] dark:text-sky-300">
                        1. Unduh Berkas JSON untuk GitHub (Direkomendasikan)
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        Unduh hasil editan Anda menjadi berkas{' '}
                        <code>bankSoal.json</code>, lalu unggah/timpa ke folder{' '}
                        <code>public/data/bankSoal.json</code> di repositori GitHub Anda. Vercel akan otomatis melakukan <em>deploy</em> dalam hitungan detik.
                      </p>
                      <button
                        type="button"
                        onClick={handleDownloadJson}
                        className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#0B2A5B] hover:bg-[#123C7D] dark:bg-sky-600 dark:hover:bg-sky-500 rounded-lg cursor-pointer"
                      >
                        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Unduh bankSoal.json ({draftItems.length} Soal)</span>
                      </button>
                    </div>

                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-3">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        2. Uji Coba Langsung di Browser Ini
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        Terapkan draft soal saat ini secara sementara pada sesi browser ini untuk menguji tampilan dan simulasi ujian sebelum Anda commit ke GitHub.
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleApplyLivePreview}
                          className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Terapkan Pratinjau Sekarang</span>
                        </button>
                        {isUsingLocalPreviewBank && (
                          <button
                            type="button"
                            onClick={() => {
                              setHasUnsavedDraftChanges(false);
                              onResetServerBank();
                            }}
                            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Reset ke File Server GitHub</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Optional Direct GitHub API Push */}
                  <form
                    onSubmit={(e) => void handlePushToGithub(e)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 p-4 space-y-3"
                  >
                    <h3 className="text-sm font-bold text-[#0B2A5B] dark:text-sky-300">
                      3. Push Langsung ke GitHub via API (Opsional)
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Kirim pembaruan langsung ke repositori GitHub menggunakan Personal Access Token (token hanya dipakai di memori saat sesi ini dan tidak disimpan).
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="gh-repo"
                          className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1"
                        >
                          Repositori (owner/repo)
                        </label>
                        <input
                          id="gh-repo"
                          type="text"
                          value={ghRepo}
                          onChange={(e) => setGhRepo(e.target.value)}
                          placeholder="username/simulasi-cat"
                          className="w-full px-3 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="gh-branch"
                          className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1"
                        >
                          Branch
                        </label>
                        <input
                          id="gh-branch"
                          type="text"
                          value={ghBranch}
                          onChange={(e) => setGhBranch(e.target.value)}
                          placeholder="main"
                          className="w-full px-3 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="gh-path"
                        className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1"
                      >
                        Lokasi File di Repo
                      </label>
                      <input
                        id="gh-path"
                        type="text"
                        value={ghPath}
                        onChange={(e) => setGhPath(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs font-mono-tabular rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="gh-token"
                        className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1"
                      >
                        GitHub Personal Access Token (Contents: Read &amp; Write)
                      </label>
                      <input
                        id="gh-token"
                        type="password"
                        value={ghToken}
                        onChange={(e) => setGhToken(e.target.value)}
                        placeholder="github_pat_..."
                        className="w-full px-3 py-1.5 text-xs font-mono-tabular rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="gh-commit"
                        className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1"
                      >
                        Pesan Commit
                      </label>
                      <input
                        id="gh-commit"
                        type="text"
                        value={ghCommitMsg}
                        onChange={(e) => setGhCommitMsg(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={ghPushing}
                      className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0B2A5B] bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {ghPushing ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <GitBranch className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {ghPushing ? 'Mengirim ke GitHub...' : 'Commit & Push ke GitHub'}
                      </span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Delete Question Confirm Sub-modal */}
      {deleteConfirmId && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDeleteConfirmId(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/65 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-sm w-full p-5 space-y-4 border border-slate-200 dark:border-slate-700"
          >
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              Hapus Soal?
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Anda yakin ingin menghapus soal{' '}
              <strong className="font-mono-tabular text-slate-900 dark:text-white">
                {deleteConfirmId}
              </strong>{' '}
              dari draft bank soal?
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="min-h-[38px] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteQuestion}
                className="min-h-[38px] px-3.5 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
