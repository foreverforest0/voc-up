export type UserRole = 'student' | 'teacher';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  avatarBg?: string;
  createdAt: number;
}

export interface SRSData {
  stage: number;          // 0 = new, 1 = 1 day, 2 = 3 days, 3 = 7 days, 4 = 10 days, 5 = 14 days, 6 = 30 days...
  intervalDays: number;   // Current interval in days
  nextReviewDate: number; // Timestamp for next review
  lastReviewDate?: number;
  repetitions: number;
  easeFactor: number;
  lapses: number;
}

export interface WordEntry {
  id: string;
  en: string;           // Full English phrase, e.g. "to look for", "break the ice"
  ru: string;           // Russian translation, e.g. "искать", "растопить лед"
  cat: string;          // Category name, e.g. "Phrasal Verbs"
  notes?: string;
  studentId?: string;   // Assigned student UID
  addedBy?: string;     // Teacher UID or self
  createdAt: number;
  mastered?: boolean;
  srs?: SRSData;
}

export interface Category {
  id: string;
  name: string;
  color: 'lime' | 'pink' | 'lavender' | 'mint' | 'blue' | 'yellow' | 'peach';
}

export type ExerciseType = 'listen' | 'write' | 'match' | 'talk' | 'anki' | 'daily7';

export interface StreakData {
  currentStreak: number;
  bestStreak: number;
  lastCompletedDateString: string; // 'YYYY-MM-DD'
  historyDays: Record<string, boolean>; // 'YYYY-MM-DD': true
  dailyCompletedWordIds: string[]; // Words completed today
  xp: number;
  notificationsEnabled: boolean;
}

export interface StudentStats {
  totalWords: number;
  masteredWords: number;
  trainingsCompleted: number;
  lastActive: number;
}

