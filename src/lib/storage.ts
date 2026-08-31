import { Category, UserProfile, WordEntry } from '../types';

const STORAGE_KEYS = {
  USER: 'vocup_active_user',
  WORDS: 'vocup_words_db',
  STUDENTS: 'vocup_students_db',
  CATEGORIES: 'vocup_categories_db',
  STATS: 'vocup_stats_db',
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-1', name: 'Phrasal Verbs', color: 'lime' },
  { id: 'cat-2', name: 'Daily Idioms', color: 'pink' },
  { id: 'cat-3', name: 'Botanical & Nature', color: 'mint' },
  { id: 'cat-4', name: 'Creative & Design', color: 'lavender' },
  { id: 'cat-5', name: 'Academic & Talk', color: 'blue' },
];

export const INITIAL_STUDENTS: UserProfile[] = [
  {
    uid: 'student-anna',
    name: 'Anna Smith',
    email: 'anna@example.com',
    role: 'student',
    avatarBg: '#FFD1DC',
    createdAt: Date.now() - 86400000 * 5,
  },
  {
    uid: 'student-leo',
    name: 'Leo Garcia',
    email: 'leo@example.com',
    role: 'student',
    avatarBg: '#E3D7FF',
    createdAt: Date.now() - 86400000 * 3,
  },
  {
    uid: 'student-daria',
    name: 'Daria Romanova',
    email: 'daria@example.com',
    role: 'student',
    avatarBg: '#C7F9CC',
    createdAt: Date.now() - 86400000 * 2,
  },
];

export const INITIAL_WORDS: WordEntry[] = [
  {
    id: 'w-1',
    en: 'to look for',
    ru: 'искать',
    cat: 'Phrasal Verbs',
    studentId: 'student-anna',
    addedBy: 'teacher-main',
    createdAt: Date.now() - 3600000 * 20,
    mastered: true,
  },
  {
    id: 'w-2',
    en: 'come up with',
    ru: 'придумывать, находить идею',
    cat: 'Phrasal Verbs',
    studentId: 'student-anna',
    addedBy: 'teacher-main',
    createdAt: Date.now() - 3600000 * 18,
  },
  {
    id: 'w-3',
    en: 'break the ice',
    ru: 'растопить лед, разрядить обстановку',
    cat: 'Daily Idioms',
    studentId: 'student-anna',
    addedBy: 'teacher-main',
    createdAt: Date.now() - 3600000 * 15,
  },
  {
    id: 'w-4',
    en: 'run out of',
    ru: 'заканчиваться (о времени, деньгах)',
    cat: 'Phrasal Verbs',
    studentId: 'student-anna',
    addedBy: 'teacher-main',
    createdAt: Date.now() - 3600000 * 12,
  },
  {
    id: 'w-5',
    en: 'keep an eye on',
    ru: 'присматривать за кем-то / чем-то',
    cat: 'Daily Idioms',
    studentId: 'student-anna',
    addedBy: 'teacher-main',
    createdAt: Date.now() - 3600000 * 10,
  },
  {
    id: 'w-6',
    en: 'green thumb',
    ru: 'талант к садоводству и растениям',
    cat: 'Botanical & Nature',
    studentId: 'student-anna',
    addedBy: 'teacher-main',
    createdAt: Date.now() - 3600000 * 8,
  },
  {
    id: 'w-7',
    en: 'call it a day',
    ru: 'закругляться, закончить работу',
    cat: 'Daily Idioms',
    studentId: 'student-anna',
    addedBy: 'teacher-main',
    createdAt: Date.now() - 3600000 * 6,
  },
  {
    id: 'w-8',
    en: 'take into account',
    ru: 'принимать во внимание, учитывать',
    cat: 'Academic & Talk',
    studentId: 'student-anna',
    addedBy: 'teacher-main',
    createdAt: Date.now() - 3600000 * 4,
  },
  {
    id: 'w-9',
    en: 'flourish and thrive',
    ru: 'процветать и пышно расти',
    cat: 'Botanical & Nature',
    studentId: 'student-leo',
    addedBy: 'teacher-main',
    createdAt: Date.now() - 3600000 * 14,
  },
  {
    id: 'w-10',
    en: 'once in a blue moon',
    ru: 'очень редко, раз в сто лет',
    cat: 'Daily Idioms',
    studentId: 'student-leo',
    addedBy: 'teacher-main',
    createdAt: Date.now() - 3600000 * 9,
  },
  {
    id: 'w-11',
    en: 'put off',
    ru: 'откладывать на потом',
    cat: 'Phrasal Verbs',
    studentId: 'student-daria',
    addedBy: 'teacher-main',
    createdAt: Date.now() - 3600000 * 11,
  },
  {
    id: 'w-12',
    en: 'get along with',
    ru: 'хорошо ладить с кем-то',
    cat: 'Phrasal Verbs',
    studentId: 'student-daria',
    addedBy: 'teacher-main',
    createdAt: Date.now() - 3600000 * 5,
  }
];

export function getActiveUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setActiveUser(user: UserProfile | null): void {
  if (!user) {
    localStorage.removeItem(STORAGE_KEYS.USER);
  } else {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  }
}

export function getStoredWords(): WordEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WORDS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.WORDS, JSON.stringify(INITIAL_WORDS));
      return INITIAL_WORDS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_WORDS;
  }
}

export function saveStoredWords(words: WordEntry[]): void {
  localStorage.setItem(STORAGE_KEYS.WORDS, JSON.stringify(words));
}

export function getStoredStudents(): UserProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STUDENTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(INITIAL_STUDENTS));
      return INITIAL_STUDENTS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_STUDENTS;
  }
}

export function saveStoredStudents(students: UserProfile[]): void {
  localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
}

export function getStoredCategories(): Category[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
      return DEFAULT_CATEGORIES;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export function saveStoredCategories(categories: Category[]): void {
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
}

export function updateStoredWordCategory(wordId: string, newCat: string): WordEntry[] {
  const current = getStoredWords();
  const updated = current.map(w => (w.id === wordId ? { ...w, cat: newCat } : w));
  saveStoredWords(updated);
  return updated;
}

