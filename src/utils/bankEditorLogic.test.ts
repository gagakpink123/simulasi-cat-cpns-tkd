import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validateAndParseQuestionBank } from '../data/questionBank';
import type { RawBankQuestion } from '../types/exam';
import {
  bankQuestionsToRaw,
  createBlankRawQuestion,
  deleteRawQuestion,
  encodeUtf8Base64,
  filterRawQuestions,
  formatBankJson,
  generateNextQuestionId,
  upsertRawQuestion,
} from './bankEditorLogic';

test('bankQuestionsToRaw performs lossless round-trip on public/data/bankSoal.json', () => {
  const bankPath = path.resolve(process.cwd(), 'public/data/bankSoal.json');
  const rawPayload = JSON.parse(fs.readFileSync(bankPath, 'utf8')) as RawBankQuestion[];
  const parsed = validateAndParseQuestionBank(rawPayload);
  assert.equal(parsed.valid, true);

  const roundTripped = bankQuestionsToRaw(parsed.questions);
  assert.equal(roundTripped.length, rawPayload.length);

  const revalidated = validateAndParseQuestionBank(roundTripped);
  assert.equal(revalidated.valid, true);
  assert.deepEqual(revalidated.stats, parsed.stats);
});

test('generateNextQuestionId finds next sequential ID per subtes', () => {
  const sample: RawBankQuestion[] = [
    createBlankRawQuestion('TWK-001', 'TWK'),
    createBlankRawQuestion('TWK-014', 'TWK'),
    createBlankRawQuestion('TIU-009', 'TIU'),
  ];
  assert.equal(generateNextQuestionId(sample, 'TWK'), 'TWK-015');
  assert.equal(generateNextQuestionId(sample, 'TIU'), 'TIU-010');
  assert.equal(generateNextQuestionId(sample, 'TKP'), 'TKP-001');
});

test('upsertRawQuestion, deleteRawQuestion, and filterRawQuestions manipulate items cleanly', () => {
  const item1: RawBankQuestion = {
    ...createBlankRawQuestion('TWK-001', 'TWK'),
    pertanyaan: 'Apa dasar negara Indonesia?',
    pembahasan: 'Pancasila adalah dasar negara Indonesia.',
    opsi: [
      { huruf: 'A', teks: 'Pancasila', poin: 5 },
      { huruf: 'B', teks: 'UUD 1945', poin: 0 },
      { huruf: 'C', teks: 'Bhinneka Tunggal Ika', poin: 0 },
      { huruf: 'D', teks: 'NKRI', poin: 0 },
      { huruf: 'E', teks: 'Tap MPR', poin: 0 },
    ],
  };

  const added = upsertRawQuestion([], item1);
  assert.equal(added.length, 1);

  const updatedItem1 = { ...item1, id: 'TWK-002', pertanyaan: 'Siapa perumus Pancasila?' };
  const updated = upsertRawQuestion(added, updatedItem1, 'TWK-001');
  assert.equal(updated.length, 1);
  assert.equal(updated[0].id, 'TWK-002');

  const filteredMatch = filterRawQuestions(updated, 'perumus', 'TWK');
  assert.equal(filteredMatch.length, 1);
  const filteredMiss = filterRawQuestions(updated, 'perumus', 'TIU');
  assert.equal(filteredMiss.length, 0);

  const deleted = deleteRawQuestion(updated, 'TWK-002');
  assert.equal(deleted.length, 0);
});

test('formatBankJson and encodeUtf8Base64 preserve Unicode Indonesian characters', () => {
  const sample = [
    {
      ...createBlankRawQuestion('TKP-001', 'TKP'),
      pertanyaan: 'Bagaimana sikap Anda saat rekan kerja berbeda pendapat? — Uji Unicode ✓',
    },
  ];
  const json = formatBankJson(sample);
  const b64 = encodeUtf8Base64(json);
  const decoded = Buffer.from(b64, 'base64').toString('utf8');
  assert.equal(decoded, json);
});
