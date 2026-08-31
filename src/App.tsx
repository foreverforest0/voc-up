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
import {
  Category,
  ExerciseType,
  StreakData,
  UserProfile,
  WordEntry,
} from './types';
import {
  getActiveUser,
  getStoredCategories,
  getStoredStudents,
  getStoredWords,
  saveStoredCategories,
  saveStoredStudents,
  saveStoredWords,
  setActiveUser,
} from './lib/storage';
import {
  getStoredStreakData,
  recordDailyWorkoutCompletion,
  saveStoredStreakData,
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

  // Load Initial Data from Storage
  useEffect(() => {
    const user = getActiveUser();
    const storedWords = getStoredWords();
    const storedStudents = getStoredStudents();
    const storedCategories = getStoredCategories();

    setCurrentUserState(user);
    setWords(storedWords);
    setStudents(storedStudents);
    setCategories(storedCategories);

    if (user) {
      const sData = getStoredStreakData(user.uid);
      setStreakData(sData);

      // Check if notifications are enabled and words need review
      if (sData.notificationsEnabled && 'Notification' in window && Notification.permission === 'granted') {
        const studentWords = storedWords.filter(w => w.studentId === user.uid || !w.studentId);
        const dueCount = studentWords.filter(w => {
          const srs = (w as any).srs;
          return srs && srs.nextReviewDate <= Date.now();
        }).length;
        if (dueCount > 0) {
          sendDailyReminderNotification(dueCount);
        }
      }
    }
  }, []);

  const handleLogin = (user: UserProfile) => {
    setCurrentUserState(user);
    setActiveUser(user);
    const sData = getStoredStreakData(user.uid);
    setStreakData(sData);

    // If a new student logged in, ensure they are in the students list
    if (user.role === 'student') {
      setStudents(prev => {
        if (prev.some(s => s.uid === user.uid)) return prev;
        const updated = [...prev, user];
        saveStoredStudents(updated);
        return updated;
      });
    }
  };

  const handleLogout = () => {
    setCurrentUserState(null);
    setActiveUser(null);
    setSelectedStudentId(null);
  };

  // Switch role on the fly for effortless testing
  const handleToggleRole = () => {
    if (!currentUser) return;
    const nextRole = currentUser.role === 'teacher' ? 'student' : 'teacher';
    const updated: UserProfile = {
      ...currentUser,
      role: nextRole,
    };
    setCurrentUserState(updated);
    setActiveUser(updated);
  };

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

    const updated = [...newWords, ...words];
    setWords(updated);
    saveStoredWords(updated);
  };

  // Delete a word
  const handleDeleteWord = (wordId: string) => {
    const updated = words.filter(w => w.id !== wordId);
    setWords(updated);
    saveStoredWords(updated);
  };

  // Update a word directly (for SRS Spaced Repetition reviews)
  const handleUpdateWord = (updatedWord: WordEntry) => {
    const updated = words.map(w => (w.id === updatedWord.id ? updatedWord : w));
    setWords(updated);
    saveStoredWords(updated);
  };

  // Update a word's category manually
  const handleUpdateWordCategory = (wordId: string, newCategory: string) => {
    const updated = words.map(w => (w.id === wordId ? { ...w, cat: newCategory } : w));
    setWords(updated);
    saveStoredWords(updated);
  };

  // Add Category
  const handleAddCategory = (category: Category) => {
    const updated = [...categories, category];
    setCategories(updated);
    saveStoredCategories(updated);
  };

  // Add Student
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
    const updated = [...students, newStudent];
    setStudents(updated);
    saveStoredStudents(updated);
  };

  // Complete Daily 7 Workout callback
  const handleCompleteDailyWorkout = (completedWordIds: string[]) => {
    const studentId = currentUser?.uid || 'guest';
    const updatedStreak = recordDailyWorkoutCompletion(studentId, completedWordIds);
    setStreakData(updatedStreak);
  };

  const handleUpdateStreakData = (data: StreakData) => {
    setStreakData(data);
    const studentId = currentUser?.uid || 'guest';
    saveStoredStreakData(studentId, data);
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

  if (!currentUser) {
    return <AuthView onLogin={handleLogin} />;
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
