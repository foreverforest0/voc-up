export type UserRole = 'student' | 'teacher';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  avatarBg?: string;
  createdAt: number;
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
}

export interface Category {
  id: string;
  name: string;
  color: 'lime' | 'pink' | 'lavender' | 'mint' | 'blue' | 'yellow' | 'peach';
}

export type ExerciseType = 'listen' | 'write' | 'match' | 'talk';

export interface StudentStats {
  totalWords: number;
  masteredWords: number;
  trainingsCompleted: number;
  lastActive: number;
}
