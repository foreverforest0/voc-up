import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  query,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { Category, StreakData, UserProfile, WordEntry } from '../types';
import { DEFAULT_CATEGORIES, INITIAL_STUDENTS, INITIAL_WORDS } from './storage';

// ── Firestore collections ──────────────────────────────────────────────
// Single shared "classroom" model: one teacher, many students, everyone
// authenticated with Firebase reads/writes the same pool of words,
// categories and profiles. Per-student progress (SRS state) lives on each
// word's own `srs` field, and daily streak/XP data lives in `streaks/{uid}`.
const profilesCol = collection(db, 'profiles');
const wordsCol = collection(db, 'words');
const categoriesCol = collection(db, 'categories');
const streaksCol = collection(db, 'streaks');

// ── Profiles (teacher + students) ──────────────────────────────────────
export async function upsertProfile(profile: UserProfile): Promise<void> {
  await setDoc(doc(profilesCol, profile.uid), profile, { merge: true });
}

export async function getProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(profilesCol, uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export function subscribeStudents(cb: (students: UserProfile[]) => void): Unsubscribe {
  return onSnapshot(profilesCol, snapshot => {
    const all = snapshot.docs.map(d => d.data() as UserProfile);
    cb(all.filter(u => u.role === 'student'));
  });
}

// ── Words ───────────────────────────────────────────────────────────────
// Students only see their own words. Teacher sees all words.
export async function seedWordsIfEmpty(): Promise<void> {
  const snap = await getDocs(wordsCol);
  if (!snap.empty) return;
  const batch = writeBatch(db);
  INITIAL_WORDS.forEach(w => batch.set(doc(wordsCol, w.id), w));
  await batch.commit();
}

/**
 * Subscribe to words.
 * - If `role` is 'student' and `uid` is provided, only that student's words
 *   are fetched (saves reads, keeps student cabinets private).
 * - If `role` is 'teacher', all words are fetched.
 */
export function subscribeWords(
  cb: (words: WordEntry[]) => void,
  role?: string,
  uid?: string
): Unsubscribe {
  if (role === 'student' && uid) {
    // Student: only their own words
    const q = query(wordsCol, where('studentId', '==', uid));
    return onSnapshot(q, snapshot => {
      cb(snapshot.docs.map(d => d.data() as WordEntry));
    });
  }
  // Teacher (or fallback): all words
  return onSnapshot(wordsCol, snapshot => {
    cb(snapshot.docs.map(d => d.data() as WordEntry));
  });
}

export async function saveWord(word: WordEntry): Promise<void> {
  await setDoc(doc(wordsCol, word.id), word, { merge: true });
}

export async function saveWordsBulk(words: WordEntry[]): Promise<void> {
  if (words.length === 0) return;
  const batch = writeBatch(db);
  words.forEach(w => batch.set(doc(wordsCol, w.id), w, { merge: true }));
  await batch.commit();
}

export async function deleteWordRemote(wordId: string): Promise<void> {
  await deleteDoc(doc(wordsCol, wordId));
}

// ── Categories ──────────────────────────────────────────────────────────
export async function seedCategoriesIfEmpty(): Promise<void> {
  const snap = await getDocs(categoriesCol);
  if (!snap.empty) return;
  const batch = writeBatch(db);
  DEFAULT_CATEGORIES.forEach(c => batch.set(doc(categoriesCol, c.id), c));
  await batch.commit();
}

export function subscribeCategories(cb: (categories: Category[]) => void): Unsubscribe {
  return onSnapshot(categoriesCol, snapshot => {
    cb(snapshot.docs.map(d => d.data() as Category));
  });
}

export async function saveCategory(category: Category): Promise<void> {
  await setDoc(doc(categoriesCol, category.id), category, { merge: true });
}

// ── Streak / XP data (per student) ─────────────────────────────────────
export function subscribeStreak(uid: string, cb: (data: StreakData | null) => void): Unsubscribe {
  return onSnapshot(doc(streaksCol, uid || 'guest'), snapshot => {
    cb(snapshot.exists() ? (snapshot.data() as StreakData) : null);
  });
}

export async function saveStreakRemote(uid: string, data: StreakData): Promise<void> {
  await setDoc(doc(streaksCol, uid || 'guest'), data, { merge: true });
}

// ── One-time bootstrap for legacy demo roster (only used if empty) ─────
export async function seedStudentsIfEmpty(): Promise<void> {
  const snap = await getDocs(profilesCol);
  const hasStudent = snap.docs.some(d => (d.data() as UserProfile).role === 'student');
  if (hasStudent) return;
  const batch = writeBatch(db);
  INITIAL_STUDENTS.forEach(s => batch.set(doc(profilesCol, s.uid), s));
  await batch.commit();
}
