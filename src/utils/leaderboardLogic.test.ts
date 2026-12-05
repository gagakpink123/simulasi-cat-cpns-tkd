import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLeaderboardRecord, sortLeaderboardRecords } from './leaderboardLogic.ts';
import type { ScoreReport } from '../types/exam.ts';

function makeReport(twk: number, tiu: number, tkp: number, passed = true): ScoreReport {
  return {
    totalScore: twk + tiu + tkp,
    maxTotalScore: 550,
    formationTrack: 'umum',
    isPassedAll: passed,
    passedTotalThreshold: true,
    totalPassingGrade: null,
    totalAnswered: 110,
    totalQuestions: 110,
    subtests: [
      { category: 'TWK', categoryFullName: 'Tes Wawasan Kebangsaan', questionCount: 30, answeredCount: 30, score: twk, maxScore: 150, passingGrade: 65, passed: twk >= 65 },
      { category: 'TIU', categoryFullName: 'Tes Intelegensia Umum', questionCount: 35, answeredCount: 35, score: tiu, maxScore: 175, passingGrade: 80, passed: tiu >= 80 },
      { category: 'TKP', categoryFullName: 'Tes Karakteristik Pribadi', questionCount: 45, answeredCount: 45, score: tkp, maxScore: 225, passingGrade: 166, passed: tkp >= 166 },
    ],
  };
}

test('buildLeaderboardRecord sanitizes lengths, ID format, and numeric bounds', () => {
  const longName = 'A'.repeat(150);
  const longPrayer = 'B'.repeat(250);
  const rec = buildLeaderboardRecord(
    { name: `  ${longName}  `, participantNumber: `  ${longPrayer}  ` },
    'umum',
    'simulasi',
    makeReport(120, 140, 200),
    1700000000000,
    'abc$%123'
  );

  assert.equal(rec.participant.name.length, 100);
  assert.equal(rec.participant.participantNumber.length, 200);
  assert.match(rec.id, /^[a-zA-Z0-9_-]+$/);
  assert.equal(rec.totalScore, 460);
  assert.equal(rec.subtestScores.TWK, 120);
  assert.equal(rec.subtestScores.TIU, 140);
  assert.equal(rec.subtestScores.TKP, 200);
});

test('sortLeaderboardRecords orders by totalScore desc, then BKN tie-breakers TKP -> TIU -> TWK', () => {
  const r1 = buildLeaderboardRecord({ name: 'A', participantNumber: '1' }, 'umum', 'simulasi', makeReport(100, 100, 180), 1000, 'a');
  const r2 = buildLeaderboardRecord({ name: 'B', participantNumber: '2' }, 'umum', 'simulasi', makeReport(90, 100, 190), 1000, 'b');
  const r3 = buildLeaderboardRecord({ name: 'C', participantNumber: '3' }, 'umum', 'simulasi', makeReport(120, 140, 200), 1000, 'c');

  const sorted = sortLeaderboardRecords([r1, r2, r3]);
  assert.deepEqual(sorted.map((r) => r.participant.name), ['C', 'B', 'A']);
});
