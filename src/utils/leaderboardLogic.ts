import type { ExamMode, FormationTrack, ParticipantInfo, ScoreReport } from '../types/exam';
import type { LeaderboardRecord } from '../types/leaderboard';

const MAX_NAME_LENGTH = 100;
const MAX_PRAYER_LENGTH = 200;

export function buildLeaderboardRecord(
  participant: ParticipantInfo,
  formationTrack: FormationTrack,
  examMode: ExamMode,
  report: ScoreReport,
  nowMs: number = Date.now(),
  suffix: string = Math.random().toString(36).slice(2, 7)
): LeaderboardRecord {
  const twkSub = report.subtests.find((s) => s.category === 'TWK')?.score ?? 0;
  const tiuSub = report.subtests.find((s) => s.category === 'TIU')?.score ?? 0;
  const tkpSub = report.subtests.find((s) => s.category === 'TKP')?.score ?? 0;

  const safeSuffix = suffix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'rec';
  const recordId = `rec_${nowMs}_${safeSuffix}`.slice(0, 128);

  const safeName = (participant.name.trim() || 'Peserta Tanpa Nama').slice(0, MAX_NAME_LENGTH);
  const safePrayer = (participant.participantNumber.trim() || '-').slice(0, MAX_PRAYER_LENGTH);

  const maxTotalScore = Math.min(550, Math.max(1, Math.round(report.maxTotalScore)));
  const totalScore = Math.min(maxTotalScore, Math.max(0, Math.round(report.totalScore)));

  return {
    id: recordId,
    participant: {
      name: safeName,
      participantNumber: safePrayer,
    },
    formationTrack,
    examMode,
    totalScore,
    maxTotalScore,
    subtestScores: {
      TWK: Math.min(150, Math.max(0, Math.round(twkSub))),
      TIU: Math.min(175, Math.max(0, Math.round(tiuSub))),
      TKP: Math.min(225, Math.max(0, Math.round(tkpSub))),
    },
    isPassedAll: Boolean(report.isPassedAll),
    timestamp: new Date(nowMs).toISOString().slice(0, 64),
  };
}

export function sortLeaderboardRecords(records: readonly LeaderboardRecord[]): LeaderboardRecord[] {
  return [...records].sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.subtestScores.TKP !== a.subtestScores.TKP) return b.subtestScores.TKP - a.subtestScores.TKP;
    if (b.subtestScores.TIU !== a.subtestScores.TIU) return b.subtestScores.TIU - a.subtestScores.TIU;
    if (b.subtestScores.TWK !== a.subtestScores.TWK) return b.subtestScores.TWK - a.subtestScores.TWK;
    return (b.timestamp || '').localeCompare(a.timestamp || '');
  });
}
