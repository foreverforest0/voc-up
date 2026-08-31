import React, { useState, useMemo } from 'react';
import {
  Volume2,
  Play,
  Search,
  Layers,
  Sparkles,
  Award,
  CheckCircle,
  Plus,
  BookOpen,
  Trash2,
  Tag,
  FolderPlus,
  ChevronDown,
  Wand2,
  RotateCcw,
  Clock,
  Zap,
  Calendar,
  AlertCircle,
  Info,
  Flame,
} from 'lucide-react';
import { Category, ExerciseType, StreakData, UserProfile, WordEntry } from '../types';
import { PhraseAddBox } from './PhraseAddBox';
import { SmileyIcon } from './SmileyIcon';
import { AnkiReviewModal } from './AnkiReviewModal';
import { DailyActivityStreakWidget } from './DailyActivityStreakWidget';
import { Daily7WordSprint } from './Daily7WordSprint';
import { speakPhrase } from '../lib/speech';
import { CandyCategoryDropdown } from './CandyCategoryDropdown';
import { CandyCategorySelector } from './CandyCategorySelector';
import { Sparkle4Point, Starburst8Point } from './CandyPillBadge';
import {
  getWordSRS,
  isWordDueForReview,
  getSRSStatus,
  SRS_INTERVAL_LADDER,
  getDaily7Words,
  getStoredStreakData,
} from '../lib/srs';

interface StudentDashboardProps {
  user: UserProfile;
  words: WordEntry[];
  categories: Category[];
  streakData?: StreakData;
  onUpdateStreakData?: (data: StreakData) => void;
  onAddPhrases: (entries: { en: string; ru: string; cat: string }[]) => void;
  onUpdateWordCategory: (wordId: string, newCategory: string) => void;
  onUpdateWord: (updatedWord: WordEntry) => void;
  onDeleteWord: (wordId: string) => void;
  onOpenCategoryModal: () => void;
  onStartTraining: (mode: ExerciseType, filteredWords?: WordEntry[], title?: string) => void;
}

type SRSFilter = 'all' | 'due' | 'learning' | 'mastered';

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  user,
  words,
  categories,
  streakData: propsStreakData,
  onUpdateStreakData,
  onAddPhrases,
  onUpdateWordCategory,
  onUpdateWord,
  onDeleteWord,
  onOpenCategoryModal,
  onStartTraining,
}) => {
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [srsFilter, setSrsFilter] = useState<SRSFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddBox, setShowAddBox] = useState(false);
  const [activeMenuWordId, setActiveMenuWordId] = useState<string | null>(null);
  const [isAnkiModalOpen, setIsAnkiModalOpen] = useState(false);
  const [ankiPool, setAnkiPool] = useState<WordEntry[]>([]);

  // Internal fallback streak data if not passed
  const streakData = propsStreakData || getStoredStreakData(user.uid);

  // Student's words (unified dictionary)
  const studentWords = useMemo(() => {
    return words.filter(w => w.studentId === user.uid || !w.studentId);
  }, [words, user.uid]);

  // Daily 7 prioritized words for spaced repetition workout
  const daily7Words = useMemo(() => {
    return getDaily7Words(studentWords, streakData.dailyCompletedWordIds || []);
  }, [studentWords, streakData.dailyCompletedWordIds]);

  // SRS Stats calculations
  const dueWords = useMemo(() => {
    return studentWords.filter(w => isWordDueForReview(w));
  }, [studentWords]);

  const learningWords = useMemo(() => {
    return studentWords.filter(w => {
      const srs = getWordSRS(w);
      return srs.stage > 0 && srs.intervalDays < 14;
    });
  }, [studentWords]);

  const masteredWords = useMemo(() => {
    return studentWords.filter(w => {
      const srs = getWordSRS(w);
      return srs.intervalDays >= 14 || w.mastered;
    });
  }, [studentWords]);

  // Filtered words for the dictionary list/cards
  const filteredWords = useMemo(() => {
    return studentWords.filter(w => {
      // Category filter
      let matchCat = true;
      if (selectedCat === 'All') {
        matchCat = true;
      } else if (selectedCat === 'Uncategorized') {
        matchCat = !w.cat || w.cat.trim() === '';
      } else {
        matchCat = (w.cat || '') === selectedCat;
      }

      // SRS Filter
      let matchSrs = true;
      if (srsFilter === 'due') {
        matchSrs = isWordDueForReview(w);
      } else if (srsFilter === 'learning') {
        const srs = getWordSRS(w);
        matchSrs = srs.stage > 0 && srs.intervalDays < 14;
      } else if (srsFilter === 'mastered') {
        const srs = getWordSRS(w);
        matchSrs = srs.intervalDays >= 14 || !!w.mastered;
      }

      // Search filter
      const matchSearch =
        searchQuery.trim() === '' ||
        w.en.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.ru.toLowerCase().includes(searchQuery.toLowerCase());

      return matchCat && matchSrs && matchSearch;
    });
  }, [studentWords, selectedCat, srsFilter, searchQuery]);

  // Launch Anki review for due words or custom list
  const startAnkiReview = (customList?: WordEntry[]) => {
    const listToReview =
      customList && customList.length > 0
        ? customList
        : dueWords.length > 0
        ? dueWords
        : studentWords;
    setAnkiPool(listToReview);
    setIsAnkiModalOpen(true);
  };

  // Launch Automated 3-in-1 Daily Workout on 7 words
  const handleStartDaily7Workout = () => {
    onStartTraining('daily7', daily7Words, '⚡ Ежедневная тренировка (7 слов)');
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* ── HERO BANNER ── */}
      <div className="bg-[#1A1A1A] text-white neo-border rounded-3xl p-6 sm:p-10 neo-shadow-lg relative overflow-hidden">
        {/* Floating Pills and Stickers */}
        <div className="absolute top-6 right-6 flex items-center gap-2">
          <span className="hidden sm:inline-block bg-[#DFFF00] text-[#1A1A1A] text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin transform -rotate-2">
            ANKI SPACED REPETITION
          </span>
          <SmileyIcon size={36} color="#FFD1DC" variant="wink" />
        </div>

        <div className="max-w-xl relative z-10">
          <div className="inline-flex items-center gap-2 bg-[#C7F9CC] text-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Личный кабинет ученика
          </div>

          <h1 className="font-serif-headline text-3xl sm:text-5xl font-bold tracking-tight text-white mb-3">
            Привет, <span className="italic text-[#DFFF00]">{user.name}</span>!
          </h1>
          <p className="text-sm sm:text-base text-white/75 leading-relaxed mb-6 font-normal">
            Интервальное повторение слов как в Anki: <span className="text-[#DFFF00] font-semibold">1 день → 3 дня → 7 дней → 10 дней → 14 дней → 30 дней → 60 дней</span>.
          </p>

          <div className="flex flex-wrap items-center gap-3 text-xs font-mono-code text-white/70">
            <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl">
              <RotateCcw className="w-4 h-4 text-[#DFFF00]" />
              <span>{dueWords.length} слов к повторению сегодня</span>
            </div>
            <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl">
              <Award className="w-4 h-4 text-[#C7F9CC]" />
              <span>{masteredWords.length} усвоено в долговременную память</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── DUOLINGO-STYLE ACTIVITY & STREAK PROGRESS WIDGET ── */}
      <DailyActivityStreakWidget
        streakData={streakData}
        studentId={user.uid}
        onUpdateStreakData={onUpdateStreakData}
      />

      {/* ── DAILY 7 WORDS SPRINT (TODAY'S PRIORITIZED 7 WORDS) ── */}
      <Daily7WordSprint
        words={daily7Words}
        streakData={streakData}
        onStartDailyWorkout={handleStartDaily7Workout}
        onStartAnkiReview={startAnkiReview}
      />

      {/* ── SPACED REPETITION (ANKI) DASHBOARD OVERVIEW ── */}
      <div className="bg-[#FAF8F5] neo-border rounded-3xl p-6 sm:p-8 neo-shadow relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#DFFF00] neo-border flex items-center justify-center font-bold text-[#1A1A1A] neo-shadow-sm">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif-headline text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
                Шкала памяти и статистика повторений
              </h2>
              <p className="text-xs text-[#1A1A1A]/70 font-semibold">
                Автоматическое распределение слов по этапам долгосрочной памяти
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => startAnkiReview()}
            className="neo-btn bg-[#DFFF00] hover:bg-[#d4f200] text-[#1A1A1A] px-5 py-3 rounded-2xl font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 neo-shadow cursor-pointer transition-transform hover:scale-102"
          >
            <Zap className="w-4 h-4 fill-[#1A1A1A]" />
            <span>
              {dueWords.length > 0
                ? `Повторить слова сегодня (${dueWords.length})`
                : 'Повторить все слова'}
            </span>
          </button>
        </div>

        {/* 4 Anki Status Boxes */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-6">
          {/* Card 1: Due Today */}
          <div
            onClick={() => setSrsFilter('due')}
            className={`p-4 rounded-2xl neo-border cursor-pointer transition-all ${
              srsFilter === 'due'
                ? 'bg-[#FFD1DC] neo-shadow ring-2 ring-[#1A1A1A]'
                : 'bg-white hover:bg-[#FFD1DC]/40 neo-shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-rose-950 mb-1">
              <span>К повторению</span>
              <Clock className="w-4 h-4 text-rose-700" />
            </div>
            <div className="text-3xl font-serif-headline font-bold text-[#1A1A1A]">
              {dueWords.length}
            </div>
            <div className="text-[11px] text-[#1A1A1A]/60 font-semibold mt-1">
              {dueWords.length > 0 ? 'Ждут повторения сегодня' : 'Все повторено на сегодня!'}
            </div>
          </div>

          {/* Card 2: Learning / In Progress */}
          <div
            onClick={() => setSrsFilter('learning')}
            className={`p-4 rounded-2xl neo-border cursor-pointer transition-all ${
              srsFilter === 'learning'
                ? 'bg-[#FEF9C3] neo-shadow ring-2 ring-[#1A1A1A]'
                : 'bg-white hover:bg-[#FEF9C3]/40 neo-shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber-950 mb-1">
              <span>Изучаются</span>
              <Calendar className="w-4 h-4 text-amber-700" />
            </div>
            <div className="text-3xl font-serif-headline font-bold text-[#1A1A1A]">
              {learningWords.length}
            </div>
            <div className="text-[11px] text-[#1A1A1A]/60 font-semibold mt-1">
              Интервал 1, 3, 7, 10 дней
            </div>
          </div>

          {/* Card 3: Mastered */}
          <div
            onClick={() => setSrsFilter('mastered')}
            className={`p-4 rounded-2xl neo-border cursor-pointer transition-all ${
              srsFilter === 'mastered'
                ? 'bg-[#C7F9CC] neo-shadow ring-2 ring-[#1A1A1A]'
                : 'bg-white hover:bg-[#C7F9CC]/40 neo-shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-950 mb-1">
              <span>Усвоено</span>
              <CheckCircle className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="text-3xl font-serif-headline font-bold text-[#1A1A1A]">
              {masteredWords.length}
            </div>
            <div className="text-[11px] text-[#1A1A1A]/60 font-semibold mt-1">
              Интервал 14, 30, 60+ дней
            </div>
          </div>

          {/* Card 4: Total */}
          <div
            onClick={() => setSrsFilter('all')}
            className={`p-4 rounded-2xl neo-border cursor-pointer transition-all ${
              srsFilter === 'all'
                ? 'bg-[#E3D7FF] neo-shadow ring-2 ring-[#1A1A1A]'
                : 'bg-white hover:bg-[#E3D7FF]/40 neo-shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-indigo-950 mb-1">
              <span>Всего в словаре</span>
              <BookOpen className="w-4 h-4 text-indigo-700" />
            </div>
            <div className="text-3xl font-serif-headline font-bold text-[#1A1A1A]">
              {studentWords.length}
            </div>
            <div className="text-[11px] text-[#1A1A1A]/60 font-semibold mt-1">
              Единый личный словарь
            </div>
          </div>
        </div>

        {/* Interval Ladder Timeline */}
        <div className="bg-white neo-border-thin rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1A1A1A]/70 uppercase tracking-wider shrink-0">
            <Info className="w-4 h-4 text-[#1A1A1A]" />
            <span>Шкала интервалов:</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-bold">
            {SRS_INTERVAL_LADDER.map((days, idx) => {
              const label =
                days === 1
                  ? '1 день'
                  : days === 3
                  ? '3 дня'
                  : days === 7
                  ? '7 дней (нед)'
                  : days === 10
                  ? '10 дней'
                  : days === 14
                  ? '14 дней (2 нед)'
                  : days === 30
                  ? '1 месяц'
                  : days === 60
                  ? '2 месяца'
                  : `${days} дн`;

              return (
                <div key={days} className="flex items-center gap-1">
                  <span className="bg-[#FAF8F5] neo-border-thin px-2.5 py-1 rounded-lg text-[#1A1A1A] text-[11px] whitespace-nowrap">
                    Этап {idx + 1}: <strong>{label}</strong>
                  </span>
                  {idx < SRS_INTERVAL_LADDER.length - 1 && (
                    <span className="text-[#1A1A1A]/40 font-black">→</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── 5 INTERACTIVE TRAINING WORKOUT CARDS ── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif-headline text-2xl font-bold text-[#1A1A1A]">
            Интерактивные тренировки
          </h2>
          <span className="text-xs text-[#1A1A1A]/60 font-semibold uppercase tracking-wider">
            5 режимов тренировки
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Card 0: Daily 7 3-in-1 Workout */}
          <div
            onClick={handleStartDaily7Workout}
            className="bg-[#DFFF00] neo-border rounded-2xl p-5 neo-shadow cursor-pointer hover:-translate-y-1 hover:shadow-[5px_5px_0px_#1A1A1A] transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="p-1.5 rounded-full bg-black/5 group-hover:scale-110 transition-transform">
                  <Zap className="w-5 h-5 fill-[#1A1A1A] text-[#1A1A1A]" />
                </div>
                <span className="text-[9px] font-extrabold uppercase tracking-wider bg-[#1A1A1A] text-[#DFFF00] px-2 py-0.5 rounded-full">
                  3-in-1
                </span>
              </div>
              <div className="font-bold text-base text-[#1A1A1A] mb-1">
                7 words sprint
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between pt-3 border-t border-[#1A1A1A]/15 text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A]">
              <span>start</span>
              <Sparkle4Point size={14} color="#1A1A1A" />
            </div>
          </div>

          {/* Card 1: Listen & Spell */}
          <div
            onClick={() => onStartTraining('listen', studentWords, 'listen and spell')}
            className="bg-[#FFD1DC] neo-border rounded-2xl p-5 neo-shadow cursor-pointer hover:-translate-y-1 hover:shadow-[5px_5px_0px_#1A1A1A] transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="mb-4">
                <div className="p-1.5 inline-flex rounded-full bg-black/5 group-hover:scale-110 transition-transform">
                  <Sparkle4Point size={20} color="#1A1A1A" />
                </div>
              </div>
              <div className="font-bold text-base text-[#1A1A1A] mb-1">
                listen and spell
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between pt-3 border-t border-[#1A1A1A]/15 text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A]">
              <span>start</span>
              <Sparkle4Point size={14} color="#1A1A1A" />
            </div>
          </div>

          {/* Card 2: Translate */}
          <div
            onClick={() => onStartTraining('write', studentWords, 'translate')}
            className="bg-[#FEF9C3] neo-border rounded-2xl p-5 neo-shadow cursor-pointer hover:-translate-y-1 hover:shadow-[5px_5px_0px_#1A1A1A] transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="mb-4">
                <div className="p-1.5 inline-flex rounded-full bg-black/5 group-hover:scale-110 transition-transform">
                  <Starburst8Point size={20} color="#1A1A1A" />
                </div>
              </div>
              <div className="font-bold text-base text-[#1A1A1A] mb-1">
                translate
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between pt-3 border-t border-[#1A1A1A]/15 text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A]">
              <span>start</span>
              <Starburst8Point size={14} color="#1A1A1A" />
            </div>
          </div>

          {/* Card 3: Match */}
          <div
            onClick={() => onStartTraining('match', studentWords, 'match')}
            className="bg-[#C7F9CC] neo-border rounded-2xl p-5 neo-shadow cursor-pointer hover:-translate-y-1 hover:shadow-[5px_5px_0px_#1A1A1A] transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="mb-4">
                <div className="p-1.5 inline-flex rounded-full bg-black/5 group-hover:scale-110 transition-transform">
                  <Sparkle4Point size={20} color="#1A1A1A" />
                </div>
              </div>
              <div className="font-bold text-base text-[#1A1A1A] mb-1">
                match
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between pt-3 border-t border-[#1A1A1A]/15 text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A]">
              <span>start</span>
              <Sparkle4Point size={14} color="#1A1A1A" />
            </div>
          </div>

          {/* Card 4: 1-Min Talk */}
          <div
            onClick={() => onStartTraining('talk', studentWords, '1-min talk')}
            className="bg-[#E3D7FF] neo-border rounded-2xl p-5 neo-shadow cursor-pointer hover:-translate-y-1 hover:shadow-[5px_5px_0px_#1A1A1A] transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="mb-4">
                <div className="p-1.5 inline-flex rounded-full bg-black/5 group-hover:scale-110 transition-transform">
                  <Starburst8Point size={20} color="#1A1A1A" />
                </div>
              </div>
              <div className="font-bold text-base text-[#1A1A1A] mb-1">
                1-min talk
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between pt-3 border-t border-[#1A1A1A]/15 text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A]">
              <span>start</span>
              <Starburst8Point size={14} color="#1A1A1A" />
            </div>
          </div>
        </div>
      </div>

      {/* ── UNIFIED VOCABULARY SECTION & ADD PHRASE ── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-serif-headline text-2xl font-bold text-[#1A1A1A]">
              Единый словарь лексики ({studentWords.length})
            </h2>
            <p className="text-xs text-[#1A1A1A]/60 font-semibold uppercase tracking-wider">
              Все слова сохраняются в один словарь с интервалами памяти
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenCategoryModal}
              className="neo-btn px-3 py-1.5 rounded-xl bg-[#E3D7FF] text-[#1A1A1A] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Создать категорию</span>
            </button>

            <button
              onClick={() => setShowAddBox(!showAddBox)}
              className="neo-btn px-3.5 py-1.5 rounded-xl bg-[#DFFF00] text-[#1A1A1A] text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddBox ? 'Скрыть форму' : '+ Добавить слова'}</span>
            </button>
          </div>
        </div>

        {showAddBox && (
          <div className="mb-6 animate-fadeIn">
            <PhraseAddBox
              categories={categories}
              onAddPhrases={onAddPhrases}
              onOpenCategoryModal={onOpenCategoryModal}
              targetStudentName="Мой личный словарь"
            />
          </div>
        )}

        {/* Filters & Search in Unified Vocabulary */}
        <div className="bg-white neo-border rounded-2xl p-6 neo-shadow">
          {/* Dual Filtering: SRS Status Pills + Categories */}
          <div className="space-y-4 mb-6">
            {/* SRS Stage Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#1A1A1A]/10">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A1A1A]/50 mr-1">
                Статус повторения:
              </span>
              <button
                onClick={() => setSrsFilter('all')}
                className={`text-xs font-bold px-3 py-1.5 rounded-xl neo-border-thin transition-all ${
                  srsFilter === 'all'
                    ? 'bg-[#1A1A1A] text-white neo-shadow-sm'
                    : 'bg-[#FAF8F5] text-[#1A1A1A] hover:bg-[#F6F5EE]'
                }`}
              >
                Все слова ({studentWords.length})
              </button>

              <button
                onClick={() => setSrsFilter('due')}
                className={`text-xs font-bold px-3 py-1.5 rounded-xl neo-border-thin transition-all flex items-center gap-1.5 ${
                  srsFilter === 'due'
                    ? 'bg-[#1A1A1A] text-[#FFD1DC] neo-shadow-sm'
                    : 'bg-[#FFD1DC]/60 text-rose-950 hover:bg-[#FFD1DC]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-rose-700" />
                <span>К повторению ({dueWords.length})</span>
              </button>

              <button
                onClick={() => setSrsFilter('learning')}
                className={`text-xs font-bold px-3 py-1.5 rounded-xl neo-border-thin transition-all flex items-center gap-1.5 ${
                  srsFilter === 'learning'
                    ? 'bg-[#1A1A1A] text-[#FEF9C3] neo-shadow-sm'
                    : 'bg-[#FEF9C3]/60 text-amber-950 hover:bg-[#FEF9C3]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-amber-700" />
                <span>Изучаются 1-10 дн ({learningWords.length})</span>
              </button>

              <button
                onClick={() => setSrsFilter('mastered')}
                className={`text-xs font-bold px-3 py-1.5 rounded-xl neo-border-thin transition-all flex items-center gap-1.5 ${
                  srsFilter === 'mastered'
                    ? 'bg-[#1A1A1A] text-[#C7F9CC] neo-shadow-sm'
                    : 'bg-[#C7F9CC]/60 text-emerald-950 hover:bg-[#C7F9CC]'
                }`}
              >
                <CheckCircle className="w-3.5 h-3.5 text-emerald-700" />
                <span>Усвоено 14+ дн ({masteredWords.length})</span>
              </button>
            </div>

            {/* Category Filter Pills & Search */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <CandyCategorySelector
                categories={categories}
                selectedCategory={selectedCat === 'All' ? '' : selectedCat === 'Uncategorized' ? '__none__' : selectedCat}
                onSelectCategory={(catName) => {
                  if (!catName) {
                    setSelectedCat('All');
                  } else if (catName === '__none__') {
                    setSelectedCat('Uncategorized');
                  } else {
                    setSelectedCat(catName);
                  }
                }}
                onOpenCategoryModal={onOpenCategoryModal}
                allLabel="Все категории"
                showAllOption={true}
                showAddButton={false}
                size="sm"
              />

              {/* Search */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#1A1A1A]/50" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Поиск слова или перевода..."
                  className="bg-[#FAF8F5] neo-border-thin rounded-xl pl-9 pr-3 py-1.5 text-xs font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#DFFF00]"
                />
              </div>
            </div>
          </div>

          {/* Phrase Cards Grid with SRS Metadata */}
          {filteredWords.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-[#1A1A1A]/15 rounded-2xl">
              <SmileyIcon size={36} color="#E3D7FF" className="mx-auto mb-2" />
              <p className="text-sm font-bold text-[#1A1A1A]">Слова не найдены</p>
              <p className="text-xs text-[#1A1A1A]/60 mt-1">
                Измените фильтр или добавьте новые слова через форму выше.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredWords.map(w => {
                const isMenuOpen = activeMenuWordId === w.id;
                const srsStatus = getSRSStatus(w);
                const srsData = getWordSRS(w);

                return (
                  <div
                    key={w.id}
                    className="bg-[#FAF8F5] neo-border rounded-2xl p-4 sm:p-5 neo-shadow-sm hover:-translate-y-0.5 hover:bg-white transition-all flex flex-col justify-between relative group"
                  >
                    <div>
                      {/* Top Bar: Manual Category Tag + SRS Interval Pill + Audio */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        {/* Interactive Category Selector Pill (Candy Dropdown) */}
                        <CandyCategoryDropdown
                          currentCategory={w.cat}
                          categories={categories}
                          onSelectCategory={(newCat) => onUpdateWordCategory(w.id, newCat)}
                          onOpenCategoryModal={onOpenCategoryModal}
                          size="sm"
                        />

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => speakPhrase(w.en)}
                            className="p-1.5 rounded-lg hover:bg-[#DFFF00] text-[#1A1A1A]/60 hover:text-[#1A1A1A] transition-colors shrink-0"
                            title="Произнести"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteWord(w.id)}
                            className="p-1.5 rounded-lg hover:bg-rose-100 text-[#1A1A1A]/40 hover:text-rose-600 transition-colors shrink-0"
                            title="Удалить из словаря"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* English Phrase */}
                      <div className="font-bold text-base sm:text-lg text-[#1A1A1A] leading-snug mb-1 break-words">
                        {w.en}
                      </div>

                      {/* Russian Translation with Serif Craft Typography */}
                      <div className="font-serif text-base text-[#1A1A1A]/85 italic leading-snug break-words mb-3">
                        {w.ru}
                      </div>
                    </div>

                    {/* SRS Repetition Interval Footer */}
                    <div className="pt-2.5 border-t border-[#1A1A1A]/10 flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="px-2 py-0.5 rounded-md neo-border-thin font-extrabold text-[10px] uppercase tracking-wider whitespace-nowrap"
                          style={{ backgroundColor: srsStatus.badgeColor }}
                        >
                          {srsStatus.label}
                        </span>
                        <span className="text-[#1A1A1A]/60 font-semibold truncate">
                          {srsStatus.nextDueText}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => startAnkiReview([w])}
                        className="px-2.5 py-1 bg-white hover:bg-[#DFFF00] text-[#1A1A1A] neo-border-thin rounded-lg font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
                        title="Повторить эту карточку"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Повтор</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── ANKI REVIEW MODAL ── */}
      {isAnkiModalOpen && (
        <AnkiReviewModal
          words={ankiPool}
          categories={categories}
          onClose={() => setIsAnkiModalOpen(false)}
          onUpdateWord={onUpdateWord}
        />
      )}
    </div>
  );
};
