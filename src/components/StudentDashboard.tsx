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
} from 'lucide-react';
import { Category, ExerciseType, UserProfile, WordEntry } from '../types';
import { PhraseAddBox } from './PhraseAddBox';
import { SmileyIcon } from './SmileyIcon';
import { speakPhrase } from '../lib/speech';

interface StudentDashboardProps {
  user: UserProfile;
  words: WordEntry[];
  categories: Category[];
  onAddPhrases: (entries: { en: string; ru: string; cat: string }[]) => void;
  onOpenCategoryModal: () => void;
  onStartTraining: (mode: ExerciseType, filteredWords?: WordEntry[], title?: string) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  user,
  words,
  categories,
  onAddPhrases,
  onOpenCategoryModal,
  onStartTraining,
}) => {
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddBox, setShowAddBox] = useState(false);
  const [boxCat, setBoxCat] = useState('Phrasal Verbs');

  // Filter student words
  const studentWords = useMemo(() => {
    return words.filter(w => w.studentId === user.uid || !w.studentId);
  }, [words, user.uid]);

  const filteredWords = useMemo(() => {
    return studentWords.filter(w => {
      const matchCat = selectedCat === 'All' ? true : (w.cat || 'General') === selectedCat;
      const matchSearch =
        searchQuery.trim() === '' ||
        w.en.toLowerCase().includes(searchQuery.toLowerCase()) ||
        w.ru.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [studentWords, selectedCat, searchQuery]);

  return (
    <div className="space-y-8">
      {/* ── HERO BANNER ── */}
      <div className="bg-[#1A1A1A] text-white neo-border rounded-3xl p-6 sm:p-10 neo-shadow-lg relative overflow-hidden">
        {/* Floating Pills and Stickers */}
        <div className="absolute top-6 right-6 flex items-center gap-2">
          <span className="hidden sm:inline-block bg-[#DFFF00] text-[#1A1A1A] text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin transform -rotate-2">
            VOC UP! STUDIO
          </span>
          <SmileyIcon size={36} color="#FFD1DC" variant="wink" />
        </div>

        <div className="max-w-xl relative z-10">
          <div className="inline-flex items-center gap-2 bg-[#C7F9CC] text-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Active Vocabulary Garden
          </div>

          <h1 className="font-serif-headline text-3xl sm:text-5xl font-bold tracking-tight text-white mb-3">
            Welcome back, <span className="italic text-[#DFFF00]">{user.name}</span>
          </h1>
          <p className="text-sm sm:text-base text-white/75 leading-relaxed mb-6 font-normal">
            You have <strong className="text-white font-bold">{studentWords.length} phrases</strong> ready in your training deck. Pick a workout below to sharpen your recall.
          </p>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono-code text-white/70">
            <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl">
              <Award className="w-4 h-4 text-[#DFFF00]" />
              <span>{studentWords.length} Total Phrases</span>
            </div>
            <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl">
              <CheckCircle className="w-4 h-4 text-[#C7F9CC]" />
              <span>4 Interactive Workout Modes</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 4 TRAINING WORKOUT CARDS ── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif-headline text-2xl font-bold text-[#1A1A1A]">
            Daily Training Workouts
          </h2>
          <span className="text-xs text-[#1A1A1A]/60 font-semibold uppercase tracking-wider">
            Choose an exercise
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Listen & Spell */}
          <div
            onClick={() => onStartTraining('listen', studentWords, 'Listen & Spell Workout')}
            className="bg-[#FFD1DC] neo-border rounded-2xl p-6 neo-shadow cursor-pointer hover:-translate-y-1 hover:shadow-[5px_5px_0px_#1A1A1A] transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-white neo-border flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Volume2 className="w-5 h-5 text-[#1A1A1A]" />
              </div>
              <div className="font-serif-headline text-xl font-bold text-[#1A1A1A] mb-1">
                Listen & Spell
              </div>
              <p className="text-xs text-[#1A1A1A]/75 leading-relaxed">
                Hear natural phrase audio and test your spelling accuracy.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between pt-3 border-t border-[#1A1A1A]/15 text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A]">
              <span>Start Workout</span>
              <Play className="w-3.5 h-3.5 fill-[#1A1A1A]" />
            </div>
          </div>

          {/* Card 2: Translate Recall */}
          <div
            onClick={() => onStartTraining('write', studentWords, 'Translate Recall Workout')}
            className="bg-[#FEF9C3] neo-border rounded-2xl p-6 neo-shadow cursor-pointer hover:-translate-y-1 hover:shadow-[5px_5px_0px_#1A1A1A] transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-white neo-border flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <BookOpen className="w-5 h-5 text-[#1A1A1A]" />
              </div>
              <div className="font-serif-headline text-xl font-bold text-[#1A1A1A] mb-1">
                Translate Recall
              </div>
              <p className="text-xs text-[#1A1A1A]/75 leading-relaxed">
                See the Russian meaning and actively recall the English expression.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between pt-3 border-t border-[#1A1A1A]/15 text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A]">
              <span>Start Workout</span>
              <Play className="w-3.5 h-3.5 fill-[#1A1A1A]" />
            </div>
          </div>

          {/* Card 3: Match Connect */}
          <div
            onClick={() => onStartTraining('match', studentWords, 'Match Connect Challenge')}
            className="bg-[#C7F9CC] neo-border rounded-2xl p-6 neo-shadow cursor-pointer hover:-translate-y-1 hover:shadow-[5px_5px_0px_#1A1A1A] transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-white neo-border flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Sparkles className="w-5 h-5 text-[#1A1A1A]" />
              </div>
              <div className="font-serif-headline text-xl font-bold text-[#1A1A1A] mb-1">
                Match Connect
              </div>
              <p className="text-xs text-[#1A1A1A]/75 leading-relaxed">
                Fast-paced tile matching game connecting phrases with translations.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between pt-3 border-t border-[#1A1A1A]/15 text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A]">
              <span>Play Game</span>
              <Play className="w-3.5 h-3.5 fill-[#1A1A1A]" />
            </div>
          </div>

          {/* Card 4: 1-Minute Talk */}
          <div
            onClick={() => onStartTraining('talk', studentWords, '1-Minute Fluency Sprint')}
            className="bg-[#E3D7FF] neo-border rounded-2xl p-6 neo-shadow cursor-pointer hover:-translate-y-1 hover:shadow-[5px_5px_0px_#1A1A1A] transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-white neo-border flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <SmileyIcon size={24} color="#DFFF00" />
              </div>
              <div className="font-serif-headline text-xl font-bold text-[#1A1A1A] mb-1">
                1-Min Fluency
              </div>
              <p className="text-xs text-[#1A1A1A]/75 leading-relaxed">
                Timed 60-second speech challenge to use the phrase naturally.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between pt-3 border-t border-[#1A1A1A]/15 text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A]">
              <span>Start Timer</span>
              <Play className="w-3.5 h-3.5 fill-[#1A1A1A]" />
            </div>
          </div>
        </div>
      </div>

      {/* ── OPTIONAL SELF-ADD PHRASE COLLAPSIBLE ── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif-headline text-2xl font-bold text-[#1A1A1A]">
            My Phrase Collection
          </h2>

          <button
            onClick={() => setShowAddBox(!showAddBox)}
            className="neo-btn px-3.5 py-1.5 rounded-xl bg-[#DFFF00] text-[#1A1A1A] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAddBox ? 'Hide Adder' : 'Add Custom Phrase'}</span>
          </button>
        </div>

        {showAddBox && (
          <div className="mb-6 animate-fadeIn">
            <PhraseAddBox
              categories={categories}
              selectedCategory={boxCat}
              onSelectCategory={setBoxCat}
              onAddPhrases={onAddPhrases}
              onOpenCategoryModal={onOpenCategoryModal}
              targetStudentName="My Personal Deck"
            />
          </div>
        )}

        {/* Filters & Search */}
        <div className="bg-white neo-border rounded-2xl p-6 neo-shadow">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            {/* Category Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {['All', ...categories.map(c => c.name)].map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCat(cat)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-full neo-border-thin transition-all select-none ${
                    selectedCat === cat
                      ? 'bg-[#1A1A1A] text-[#DFFF00] neo-shadow-sm'
                      : 'bg-[#FAF8F5] text-[#1A1A1A] hover:bg-[#F6F5EE]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#1A1A1A]/50" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search my phrases..."
                className="bg-[#FAF8F5] neo-border-thin rounded-xl pl-9 pr-3 py-1.5 text-xs font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#DFFF00]"
              />
            </div>
          </div>

            {/* Phrase Cards Grid */}
          {filteredWords.length === 0 ? (
            <div className="text-center py-10 border-2 border-dashed border-[#1A1A1A]/15 rounded-2xl">
              <SmileyIcon size={36} color="#E3D7FF" className="mx-auto mb-2" />
              <p className="text-sm font-bold text-[#1A1A1A]">No phrases found</p>
              <p className="text-xs text-[#1A1A1A]/60 mt-1">
                Your teacher or you can add new phrase cards above.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredWords.map(w => (
                <div
                  key={w.id}
                  className="bg-[#FAF8F5] neo-border rounded-2xl p-4 sm:p-5 neo-shadow-sm hover:-translate-y-0.5 hover:bg-white transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white px-2.5 py-1 rounded-full neo-border-thin text-[#1A1A1A]/70 whitespace-nowrap shrink-0">
                        {w.cat || 'General'}
                      </span>
                      <button
                        onClick={() => speakPhrase(w.en)}
                        className="p-1.5 rounded-lg hover:bg-[#DFFF00] text-[#1A1A1A]/60 hover:text-[#1A1A1A] transition-colors shrink-0"
                        title="Pronounce phrase"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="font-bold text-base text-[#1A1A1A] leading-snug mb-1 break-words">
                      {w.en}
                    </div>
                    <div className="font-serif text-base text-[#1A1A1A]/80 italic leading-snug break-words">
                      {w.ru}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
