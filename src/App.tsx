import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  User,
  LogOut,
  Zap,
  Plus,
  Layers,
  Sparkles,
  BookOpen,
  Flame,
} from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Category,
  ExerciseType,
  StreakData,
  UserProfile,
  WordEntry,
} from './types';
import { auth } from './lib/firebase';
import {
  deleteWordRemote,
  getProfile,
  saveCategory,
  saveStreakRemote,
  saveWord,
  saveWordsBulk,
  seedCategoriesIfEmpty,
  seedStudentsIfEmpty,
  seedWordsIfEmpty,
  subscribeCategories,
  subscribeStreak,
  subscribeStudents,
  subscribeWords,
  upsertProfile,
} from './lib/cloudStore';
import {
  getStoredStreakData,
  recordDailyWorkoutCompletion,
  sendDailyReminderNotification,
} from './lib/srs';
import { AuthView } from './components/AuthView';
import { TeacherDashboard } from './components/TeacherDashboard';
import { StudentDashboard } from './components/StudentDashboard';
import { TrainingArena } from './components/TrainingArena';
import { CategoryModal } from './components/CategoryModal';
import { MarqueeTicker } from './components/MarqueeTicker';
import { SmileyIcon } from './components/SmileyIcon';

export default function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [currentUser, setCurrentUserState] = useState<UserProfile | null>(null);
  const [words, setWords] = useState<WordEntry[]>([]);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [streakData, setStreakData] = useState<StreakData>(() => getStoredStreakData('guest'));

  // Training Arena Modal State
  const [trainingState, setTrainingState] = useState<{
    isOpen: boolean;
    mode: ExerciseType;
    words: WordEntry[];
    title: string;
  }>({
    isOpen: false,
    mode: 'daily7',
    words: [],
    title: 'Ежедневная тренировка (7 слов)',
  });

  // Category Modal State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  // ── Firebase Auth session + live Firestore data sync ──────────────────
  // As soon as someone is signed in with Firebase, we load their profile and
  // subscribe to the shared classroom data (words/students/categories) plus
  // their personal streak doc. Any change made on another device streams in
  // live via onSnapshot, so progress is always in sync across devices.
  useEffect(() => {
    let unsubWords: (() => void) | undefined;
    let unsubStudents: (() => void) | undefined;
    let unsubCategories: (() => void) | undefined;
    let unsubStreak: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, async firebaseUser => {
      // Tear down previous subscriptions on every auth change
      unsubWords?.();
      unsubStudents?.();
      unsubCategories?.();
      unsubStreak?.();

      if (!firebaseUser) {
        setCurrentUserState(null);
        setWords([]);
        setStudents([]);
        setCategories([]);
        setAuthChecked(true);
        return;
      }

      try {
        await Promise.all([seedWordsIfEmpty(), seedCategoriesIfEmpty(), seedStudentsIfEmpty()]);

        let profile = await getProfile(firebaseUser.uid);
        if (!profile) {
          // Should not normally happen (AuthView writes the profile on signup),
          // but guard against an existing Firebase Auth user with no profile doc.
          profile = {
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
            email: firebaseUser.email || '',
            role: 'student',
            avatarBg: '#FFD1DC',
            createdAt: Date.now(),
          };
          await upsertProfile(profile);
        }
        setCurrentUserState(profile);

        unsubWords = subscribeWords(setWords, profile.role, profile.uid);
        unsubStudents = subscribeStudents(setStudents);
        unsubCategories = subscribeCategories(setCategories);
        unsubStreak = subscribeStreak(profile.uid, remote => {
          setStreakData(remote || getStoredStreakData(profile!.uid));
        });

        // Local browser notification for due reviews (best-effort, no network dependency)
        if ('Notification' in window && Notification.permission === 'granted') {
          const local = getStoredStreakData(profile.uid);
          if (local.notificationsEnabled) {
            // Notification count is computed once words arrive via subscribeWords above.
          }
        }
      } catch (err) {
        console.error('voc up: failed to load account data', err);
      } finally {
        setAuthChecked(true);
      }
    });

    return () => {
      unsubAuth();
      unsubWords?.();
      unsubStudents?.();
      unsubCategories?.();
      unsubStreak?.();
    };
  }, []);

  const handleLogout = async () => {
    setSelectedStudentId(null);
    await signOut(auth);
  };

  // Switch role on the fly for effortless testing — persists to the profile doc
  const handleToggleRole = () => {
    if (!currentUser) return;
    const nextRole = currentUser.role === 'teacher' ? 'student' : 'teacher';
    const updated: UserProfile = {
      ...currentUser,
      role: nextRole,
    };
    setCurrentUserState(updated);
    upsertProfile(updated).catch(err => console.error('voc up: failed to update role', err));
  };

  // Fire a local browser notification once when due words are detected for a
  // student who has notifications enabled (best-effort, does not block sync).
  const notifiedRef = React.useRef(false);
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'student') return;
    if (!streakData.notificationsEnabled) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    if (notifiedRef.current) return;

    const studentWords = words.filter(w => w.studentId === currentUser.uid || !w.studentId);
    const dueCount = studentWords.filter(w => {
      const srs = (w as any).srs;
      return srs && srs.nextReviewDate <= Date.now();
    }).length;

    if (dueCount > 0) {
      notifiedRef.current = true;
      sendDailyReminderNotification(dueCount);
    }
  }, [currentUser, words, streakData.notificationsEnabled]);

  // Add phrases (English phrase counted as 1 card + Russian translation)
  const handleAddPhrases = (
    entries: { en: string; ru: string; cat: string }[],
    targetStudentId?: string
  ) => {
    const newWords: WordEntry[] = entries.map((entry, idx) => ({
      id: `word-${Date.now()}-${idx}`,
      en: entry.en.trim(),
      ru: entry.ru.trim(),
      cat: entry.cat,
      studentId: targetStudentId || (currentUser?.role === 'student' ? currentUser.uid : undefined),
      addedBy: currentUser?.uid || 'system',
      createdAt: Date.now(),
    }));

    setWords(prev => [...newWords, ...prev]);
    saveWordsBulk(newWords).catch(err => console.error('voc up: failed to save words', err));
  };

  // Delete a word
  const handleDeleteWord = (wordId: string) => {
    setWords(prev => prev.filter(w => w.id !== wordId));
    deleteWordRemote(wordId).catch(err => console.error('voc up: failed to delete word', err));
  };

  // Update a word directly (for SRS Spaced Repetition reviews)
  const handleUpdateWord = (updatedWord: WordEntry) => {
    setWords(prev => prev.map(w => (w.id === updatedWord.id ? updatedWord : w)));
    saveWord(updatedWord).catch(err => console.error('voc up: failed to update word', err));
  };

  // Update a word's category manually
  const handleUpdateWordCategory = (wordId: string, newCategory: string) => {
    let target: WordEntry | undefined;
    setWords(prev =>
      prev.map(w => {
        if (w.id !== wordId) return w;
        target = { ...w, cat: newCategory };
        return target;
      })
    );
    if (target) {
      saveWord(target).catch(err => console.error('voc up: failed to update word category', err));
    }
  };

  // Add Category
  const handleAddCategory = (category: Category) => {
    setCategories(prev => [...prev, category]);
    saveCategory(category).catch(err => console.error('voc up: failed to save category', err));
  };

  // Add Student (teacher-created roster placeholder; the student gets full
  // cross-device sync once they sign up themselves with the same email)
  const handleAddStudent = (name: string, email: string) => {
    const newStudent: UserProfile = {
      uid: `student-${Date.now()}`,
      name,
      email,
      role: 'student',
      avatarBg: ['#FFD1DC', '#E3D7FF', '#C7F9CC', '#BEE1E6', '#FEF9C3'][
        Math.floor(Math.random() * 5)
      ],
      createdAt: Date.now(),
    };
    setStudents(prev => [...prev, newStudent]);
    upsertProfile(newStudent).catch(err => console.error('voc up: failed to add student', err));
  };

  // Complete Daily 7 Workout callback
  const handleCompleteDailyWorkout = (completedWordIds: string[]) => {
    const studentId = currentUser?.uid || 'guest';
    const { streakData: updatedStreak } = recordDailyWorkoutCompletion(studentId, completedWordIds);
    setStreakData(updatedStreak);
    saveStreakRemote(studentId, updatedStreak).catch(err =>
      console.error('voc up: failed to sync streak', err)
    );
  };

  const handleUpdateStreakData = (data: StreakData) => {
    setStreakData(data);
    const studentId = currentUser?.uid || 'guest';
    saveStreakRemote(studentId, data).catch(err => console.error('voc up: failed to sync streak', err));
  };

  // Open Training Arena for either teacher or student
  const handleStartTraining = (
    mode: ExerciseType,
    customWords?: WordEntry[],
    title?: string
  ) => {
    const targetPool = customWords && customWords.length > 0 ? customWords : words;
    setTrainingState({
      isOpen: true,
      mode,
      words: targetPool,
      title: title || (currentUser?.role === 'teacher' ? 'Тренировка учителя' : 'Тренировка ученика'),
    });
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F5EE]">
        <div className="flex items-center gap-2 text-[#1A1A1A]/60 font-bold text-sm uppercase tracking-wider">
          <SmileyIcon size={24} color="#DFFF00" />
          <span>Loading…</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthView />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5EE] text-[#1A1A1A]">
      {/* ── TOP ANNOUNCEMENT MARQUEE ── */}
      <MarqueeTicker bg="bg-[#DFFF00]" />

      {/* ── NAVIGATION HEADER ── */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5] border-b-[1.5px] border-[#1A1A1A] px-4 sm:px-8 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#DFFF00] neo-border flex items-center justify-center font-extrabold text-sm tracking-tighter text-[#1A1A1A] neo-shadow-sm">
              V!
            </div>
            <div>
              <div className="font-serif-headline text-2xl font-bold tracking-tight text-[#1A1A1A] flex items-center gap-1.5 leading-none">
                <span>voc up!</span>
                <span className="text-[10px] font-sans font-extrabold uppercase tracking-widest bg-[#1A1A1A] text-[#DFFF00] px-2 py-0.5 rounded-full">
                  ANKI
                </span>
              </div>
              <span className="text-[10px] text-[#1A1A1A]/60 font-semibold uppercase tracking-wider hidden sm:inline">
                интервальное повторение & словарь
              </span>
            </div>
          </div>

          {/* Center / Right Control Strip */}
          <div className="flex items-center gap-3">
            {/* Streak flame badge in header */}
            {currentUser.role === 'student' && (
              <div className="hidden sm:flex items-center gap-1.5 bg-[#FFD1DC] neo-border-thin px-3 py-1.5 rounded-xl font-mono-code font-bold text-xs text-rose-950">
                <Flame className="w-4 h-4 text-rose-600 fill-rose-500" />
                <span>{streakData.currentStreak} {streakData.currentStreak === 1 ? 'день' : 'дней'}</span>
              </div>
            )}

            {/* Quick Daily 7 Workout Button in Header */}
            <button
              onClick={() => handleStartTraining('daily7', words, '⚡ Ежедневная тренировка (7 слов)')}
              className="neo-btn bg-[#DFFF00] text-[#1A1A1A] px-3.5 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer hover:scale-102 transition-transform"
              title="Запустить ежедневную тренировку"
            >
              <Zap className="w-3.5 h-3.5 fill-[#1A1A1A]" />
              <span className="hidden sm:inline">7 слов на сегодня</span>
            </button>

            {/* Role Switcher Pill */}
            <button
              onClick={handleToggleRole}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-wider neo-border-thin flex items-center gap-1.5 transition-all cursor-pointer ${
                currentUser.role === 'teacher'
                  ? 'bg-[#E3D7FF] text-[#1A1A1A] neo-shadow-sm'
                  : 'bg-[#FFD1DC] text-[#1A1A1A] neo-shadow-sm'
              }`}
              title="Переключить роль"
            >
              {currentUser.role === 'teacher' ? (
                <>
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Учитель</span>
                </>
              ) : (
                <>
                  <User className="w-3.5 h-3.5" />
                  <span>Ученик</span>
                </>
              )}
            </button>

            {/* User Profile Tag & Logout */}
            <div className="flex items-center gap-2 pl-2 border-l border-[#1A1A1A]/20">
              <div
                className="w-8 h-8 rounded-full neo-border-thin flex items-center justify-center font-bold text-xs shrink-0"
                style={{ backgroundColor: currentUser.avatarBg || '#C7F9CC' }}
              >
                {currentUser.name.charAt(0)}
              </div>
              <span className="text-xs font-bold text-[#1A1A1A] hidden md:inline truncate max-w-[120px]">
                {currentUser.name}
              </span>
              <button
                onClick={handleLogout}
                className="p-1.5 rounded-lg text-[#1A1A1A]/60 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                title="Выйти"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── MAIN CONTENT AREA ── */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-8 py-8">
        {currentUser.role === 'teacher' ? (
          <TeacherDashboard
            user={currentUser}
            students={students}
            words={words}
            categories={categories}
            selectedStudentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
            onAddPhrases={handleAddPhrases}
            onDeleteWord={handleDeleteWord}
            onUpdateWordCategory={handleUpdateWordCategory}
            onOpenCategoryModal={() => setIsCategoryModalOpen(true)}
            onStartTraining={handleStartTraining}
            onAddStudent={handleAddStudent}
          />
        ) : (
          <StudentDashboard
            user={currentUser}
            words={words}
            categories={categories}
            streakData={streakData}
            onUpdateStreakData={handleUpdateStreakData}
            onAddPhrases={entries => handleAddPhrases(entries, currentUser.uid)}
            onUpdateWordCategory={handleUpdateWordCategory}
            onUpdateWord={handleUpdateWord}
            onDeleteWord={handleDeleteWord}
            onOpenCategoryModal={() => setIsCategoryModalOpen(true)}
            onStartTraining={handleStartTraining}
          />
        )}
      </main>

      {/* ── FOOTER ── */}
      <footer className="w-full bg-[#FAF8F5] border-t-[1.5px] border-[#1A1A1A] py-6 text-center text-xs font-semibold text-[#1A1A1A]/70">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-serif-headline text-lg font-bold text-[#1A1A1A]">voc up!</span>
            <span className="text-[11px] font-mono-code text-[#1A1A1A]/50">v2.5</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs">Botanical Neo-Brutalist Vocabulary & Spaced Repetition Lab</span>
            <SmileyIcon size={18} color="#DFFF00" />
          </div>
        </div>
      </footer>

      {/* ── TRAINING WORKOUT MODAL ── */}
      {trainingState.isOpen && (
        <TrainingArena
          words={trainingState.words}
          categories={categories}
          initialMode={trainingState.mode}
          titlePrefix={trainingState.title}
          onUpdateWord={handleUpdateWord}
          onCompleteDailyWorkout={handleCompleteDailyWorkout}
          onClose={() => setTrainingState(prev => ({ ...prev, isOpen: false }))}
        />
      )}

      {/* ── CATEGORY CREATION MODAL ── */}
      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        onAddCategory={handleAddCategory}
        existingCategories={categories}
      />
    </div>
  );
}
