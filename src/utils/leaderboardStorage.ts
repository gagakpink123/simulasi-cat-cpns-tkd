import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import type { ExamMode, FormationTrack, ParticipantInfo, ScoreReport } from '../types/exam';
import type { LeaderboardRecord } from '../types/leaderboard';
import { buildLeaderboardRecord, sortLeaderboardRecords } from './leaderboardLogic';

const COLLECTION_NAME = 'leaderboardRecords';
const LOCAL_STORAGE_KEY = 'CAT_CPNS_LEADERBOARD_RECORDS_2027';

export type LeaderboardSource = 'firestore' | 'local';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const currentUser = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}

export function getLeaderboardRecordsLocal(): LeaderboardRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return sortLeaderboardRecords(parsed as LeaderboardRecord[]);
    }
  } catch {
    // Ignore
  }
  return [];
}

export function subscribeToLeaderboard(
  callback: (
    records: LeaderboardRecord[],
    source: LeaderboardSource,
    errorMessage?: string
  ) => void
): () => void {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      orderBy('totalScore', 'desc'),
      limit(100)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const records: LeaderboardRecord[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as LeaderboardRecord;
          records.push({ ...data, id: docSnap.id || data.id });
        });
        callback(sortLeaderboardRecords(records), 'firestore');
      },
      (error) => {
        const info = logFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
        callback(getLeaderboardRecordsLocal(), 'local', info.error);
      }
    );
    return unsubscribe;
  } catch (err) {
    const info = logFirestoreError(err, OperationType.LIST, COLLECTION_NAME);
    callback(getLeaderboardRecordsLocal(), 'local', info.error);
    return () => {};
  }
}

export async function saveExamResultToLeaderboard(
  participant: ParticipantInfo,
  formationTrack: FormationTrack,
  examMode: ExamMode,
  report: ScoreReport
): Promise<LeaderboardRecord> {
  const newRecord = buildLeaderboardRecord(
    participant,
    formationTrack,
    examMode,
    report
  );

  // Save locally first for instant feedback
  try {
    const local = getLeaderboardRecordsLocal();
    local.unshift(newRecord);
    const sorted = sortLeaderboardRecords(local);
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sorted.slice(0, 100)));
  } catch {
    // Ignore
  }

  // Sync to Firestore in real-time
  try {
    await addDoc(collection(db, COLLECTION_NAME), {
      ...newRecord,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    logFirestoreError(err, OperationType.CREATE, COLLECTION_NAME);
  }

  return newRecord;
}

export function clearLeaderboardRecords(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
