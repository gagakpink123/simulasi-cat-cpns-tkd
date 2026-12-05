import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Cloud,
  HardDrive,
  RefreshCw,
  Trash2,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import type { LeaderboardRecord } from '../types/leaderboard';
import { FORMATION_TRACKS } from '../utils/examLogic';
import {
  clearLeaderboardRecords,
  getLeaderboardRecordsLocal,
  subscribeToLeaderboard,
  type LeaderboardSource,
} from '../utils/leaderboardStorage';

export function LeaderboardSection() {
  const [records, setRecords] = useState<LeaderboardRecord[]>(getLeaderboardRecordsLocal);
  const [source, setSource] = useState<LeaderboardSource>('firestore');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [subscribeNonce, setSubscribeNonce] = useState<number>(0);
  const [filterTrack, setFilterTrack] = useState<string>('all');
  const [confirmClear, setConfirmClear] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = subscribeToLeaderboard((updatedRecords, nextSource, errorMsg) => {
      setRecords(updatedRecords);
      setSource(nextSource);
      setSyncError(errorMsg ?? null);
    });
    return () => unsubscribe();
  }, [subscribeNonce]);

  useEffect(() => {
    if (!confirmClear) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConfirmClear(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmClear]);

  const filteredRecords = records.filter((r) => {
    if (filterTrack === 'all') return true;
    return r.formationTrack === filterTrack;
  });

  const handleClear = () => {
    clearLeaderboardRecords();
    setRecords([]);
    setConfirmClear(false);
  };

  return (
    <section
      aria-label="Peringkat dan Riwayat Peserta CAT"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-7 shadow-xs transition-colors space-y-5 sm:space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="p-2.5 sm:p-3 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-sm shrink-0">
            <Trophy className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-[#0B2A5B] dark:text-white">
                Peringkat Nasional &amp; Riwayat Peserta
              </h2>
              <span
                data-testid="leaderboard-sync-status"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
              >
                {source === 'firestore' ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Sinkronisasi Live</span>
                  </>
                ) : (
                  <>
                    <HardDrive
                      className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                      aria-hidden="true"
                    />
                    <span className="text-amber-700 dark:text-amber-400">Mode Lokal</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Daftar nilai terbaik seluruh peserta ujian SKD CPNS secara real-time ({filteredRecords.length} peserta).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter Jalur Formasi Leaderboard"
            value={filterTrack}
            onChange={(e) => setFilterTrack(e.target.value)}
            className="w-full sm:w-auto min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/25 dark:focus:ring-sky-500/30 transition-colors"
          >
            <option value="all">Semua Jalur Formasi</option>
            <option value="umum">Umum</option>
            <option value="cumlaude">Cumlaude</option>
            <option value="khusus">Khusus (Disabilitas/Putra-Putri Papua)</option>
          </select>

          {source === 'local' && (
            <button
              type="button"
              onClick={() => setSubscribeNonce((n) => n + 1)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-semibold text-[#0B2A5B] dark:text-sky-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Hubungkan Live</span>
            </button>
          )}

          {source === 'local' && records.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-rose-300 bg-red-50 dark:bg-rose-950/40 hover:bg-red-100 dark:hover:bg-rose-950/70 border border-red-200 dark:border-rose-800/70 rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Hapus Riwayat Lokal</span>
            </button>
          )}
        </div>
      </div>

      {source === 'local' && syncError && (
        <div
          role="status"
          className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
        >
          Koneksi sinkronisasi live sedang terganggu, menampilkan data lokal peramban sementara. Tekan <strong>Hubungkan Live</strong> untuk mencoba kembali.
        </div>
      )}

      {records.length === 0 ? (
        <div className="py-14 px-4 text-center space-y-3 bg-slate-50/70 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
          <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
            <Users className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Belum ada riwayat pengerjaan ujian
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            Selesaikan simulasi ujian hingga halaman hasil akhir untuk mencatat skor Anda ke papan peringkat nasional.
          </p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="py-10 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Tidak ada peserta pada jalur formasi yang dipilih.
        </div>
      ) : (
        <>
          {/* Mobile Compact Card View (< md) */}
          <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {filteredRecords.map((rec, index) => {
              const rank = index + 1;
              return (
                <article
                  key={rec.id}
                  className={`p-4 space-y-2.5 ${
                    rank === 1
                      ? 'bg-amber-50/60 dark:bg-amber-950/20'
                      : 'bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-md font-mono-tabular text-xs font-extrabold shrink-0 ${
                          rank === 1
                            ? 'bg-amber-400 text-slate-950'
                            : rank === 2
                              ? 'bg-slate-300 text-slate-900 dark:bg-slate-600 dark:text-white'
                              : rank === 3
                                ? 'bg-amber-700 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        #{rank}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[#0B2A5B] dark:text-white flex items-center gap-1.5 truncate">
                          <span className="truncate">{rec.participant.name}</span>
                          {rank === 1 && (
                            <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <p className="text-xs text-amber-800/90 dark:text-amber-300/90 italic truncate">
                          "{rec.participant.participantNumber}"
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono-tabular font-extrabold text-base text-[#0B2A5B] dark:text-sky-300">
                        {rec.totalScore}
                        <span className="text-[11px] font-normal text-slate-400">
                          /{rec.maxTotalScore}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {FORMATION_TRACKS[rec.formationTrack]?.shortLabel || rec.formationTrack} ·{' '}
                        {rec.examMode === 'simulasi' ? 'Simulasi' : 'Latihan'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
                      TWK {rec.subtestScores.TWK} · TIU {rec.subtestScores.TIU} · TKP {rec.subtestScores.TKP}
                    </span>
                    {rec.isPassedAll ? (
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Lolos PG</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-red-600 dark:text-rose-400">
                        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Tidak Lolos</span>
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Table View (md+) */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table
              data-testid="leaderboard-table"
              className="w-full text-left border-collapse text-sm"
            >
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                  <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                    Rank
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Nama &amp; Doa/Harapan
                  </th>
                  <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                    Jalur
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-right whitespace-nowrap">
                    TWK
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-right whitespace-nowrap">
                    TIU
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-right whitespace-nowrap">
                    TKP
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right whitespace-nowrap">
                    Total Skor
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center whitespace-nowrap">
                    Status Ambang Batas
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRecords.map((rec, index) => {
                  const rank = index + 1;
                  const rowHighlight =
                    rank === 1
                      ? 'bg-amber-50/65 dark:bg-amber-950/20 font-medium'
                      : rank === 2
                        ? 'bg-slate-50/70 dark:bg-slate-800/40'
                        : rank === 3
                          ? 'bg-amber-700/[0.03] dark:bg-amber-950/10'
                          : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40';

                  return (
                    <tr
                      key={rec.id}
                      className={`transition-colors duration-150 ${rowHighlight}`}
                    >
                      <td className="px-4 py-3.5 text-center font-mono-tabular font-bold whitespace-nowrap">
                        {rank <= 3 ? (
                          <span
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-md text-xs font-extrabold ${
                              rank === 1
                                ? 'bg-amber-400 text-slate-950'
                                : rank === 2
                                  ? 'bg-slate-300 text-slate-900 dark:bg-slate-600 dark:text-white'
                                  : 'bg-amber-700 text-white'
                            }`}
                          >
                            {rank}
                          </span>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400 text-xs font-semibold">
                            #{rank}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-[#0B2A5B] dark:text-white flex items-center gap-1.5">
                          <span className="text-sm sm:text-base">{rec.participant.name}</span>
                          {rank === 1 && (
                            <Award className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <div
                          className="text-xs text-amber-800/90 dark:text-amber-300/90 italic mt-0.5 truncate max-w-xs sm:max-w-sm"
                          title={rec.participant.participantNumber}
                        >
                          "{rec.participant.participantNumber}"
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        <div>{FORMATION_TRACKS[rec.formationTrack]?.shortLabel || rec.formationTrack}</div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500">
                          {rec.examMode === 'simulasi' ? 'Simulasi' : 'Latihan'}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono-tabular font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {rec.subtestScores.TWK}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono-tabular font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {rec.subtestScores.TIU}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono-tabular font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {rec.subtestScores.TKP}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-tabular font-extrabold text-base text-[#0B2A5B] dark:text-sky-300 whitespace-nowrap">
                        {rec.totalScore}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          / {rec.maxTotalScore}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center whitespace-nowrap">
                        {rec.isPassedAll ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Lolos Passing Grade</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 dark:text-rose-400">
                            <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Tidak Lolos</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {confirmClear && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmClear(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-700"
          >
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Konfirmasi Hapus Riwayat Lokal
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Apakah Anda yakin ingin menghapus seluruh data riwayat pengerjaan peserta dari penyimpanan lokal peramban ini?
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[42px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[42px] px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer transition-colors"
              >
                Ya, Hapus Semua
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
