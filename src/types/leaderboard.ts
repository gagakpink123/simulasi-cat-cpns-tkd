import type { ExamMode, FormationTrack, ParticipantInfo } from './exam';

export interface LeaderboardRecord {
  id: string;
  participant: ParticipantInfo;
  formationTrack: FormationTrack;
  examMode: ExamMode;
  totalScore: number;
  maxTotalScore: number;
  subtestScores: {
    TWK: number;
    TIU: number;
    TKP: number;
  };
  isPassedAll: boolean;
  timestamp: string;
}
