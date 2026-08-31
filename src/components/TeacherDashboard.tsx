import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Volume2,
  Trash2,
  Zap,
  Layers,
  Plus,
  ArrowUpRight,
  BookOpen,
  Sparkles,
  Award,
  Play,
} from 'lucide-react';
import { Category, ExerciseType, UserProfile, WordEntry } from '../types';
import { PhraseAddBox } from './PhraseAddBox';
import { SmileyIcon } from './SmileyIcon';
import { speakPhrase } from '../lib/speech';

interface TeacherDashboardProps {
  user: UserProfile;
  students: UserProfile[];
  words: WordEntry[];
  categories: Category[];
  selectedStudentId: string | null;
  onSelectStudent: (studentId: string | null) => void;
  onAddPhrases: (entries: { en: string; ru: string; cat: string }[], targetStudentId?: string) => void;
  onDeleteWord: (wordId: string) => void;
  onOpenCategoryModal: () => void;
  onStartTraining: (mode: ExerciseType, filteredWords?: WordEntry[], title?: string) => void;
  onAddStudent: (name: string, email: string) => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  user,
  students,
  words,
  categories,
  selectedStudentId,
  onSelectStudent,
  onAddPhrases,
  onDeleteWord,
  onOpenCategoryModal,
  onStartTraining,
  onAddStudent,
}) => {
  const [selectedCat, setSelectedCat] = useState<string>('Phrasal Verbs');
  const [tableSearch, setTableSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string>('All');
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentEmail, setNewStudentEmail] = useState('');

  const selectedStudent = useMemo(() => {
    return students.find(s => s.uid === selectedStudentId) || null;
  }, [students, selectedStudentId]);

  // Words filtered for current view
  const displayedWords = useMemo(() => {
    return words.filter(w => {
      // If a student is selected, show their words; otherwise show all words
      const matchesStudent = selectedStudentId ? w.studentId === selectedStudentId : true;
      const matchesCat = filterCat === 'All' ? true : (w.cat || 'General') === filterCat;
      const matchesSearch =
        tableSearch.trim() === '' ||
        w.en.toLowerCase().includes(tableSearch.toLowerCase()) ||
        w.ru.toLowerCase().includes(tableSearch.toLowerCase());

      return matchesStudent && matchesCat && matchesSearch;
    });
  }, [words, selectedStudentId, filterCat, tableSearch]);

  const handleAddSubmit = (entries: { en: string; ru: string; cat: string }[]) => {
    onAddPhrases(entries, selectedStudentId || undefined);
  };

  const handleStudentCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim() || !newStudentEmail.trim()) return;
    onAddStudent(newStudentName.trim(), newStudentEmail.trim());
    setNewStudentName('');
    setNewStudentEmail('');
    setShowAddStudentModal(false);
  };

  return (
    <div className="space-y-8">
      {/* ── TEACHER WORKOUT / TRAINING ARENA HERO BANNER ── */}
      {/* "добавь режими тренировок и в учительскую версию" */}
      <div className="bg-[#1A1A1A] text-white neo-border rounded-3xl p-6 sm:p-8 neo-shadow-lg relative overflow-hidden">
        {/* Background decorative vector shapes (No emojis!) */}
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full border-[3px] border-white/10 pointer-events-none" />
        <div className="absolute right-12 bottom-6 opacity-20 pointer-events-none hidden md:block">
          <SmileyIcon size={120} color="#DFFF00" />
        </div>

        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-[#DFFF00] text-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-4">
            <Zap className="w-3.5 h-3.5" />
            Teacher Mode Active
          </div>

          <h2 className="font-serif-headline text-3xl sm:text-4xl font-bold tracking-tight text-white mb-2">
            Classroom & Training <span className="italic text-[#DFFF00]">Studio</span>
          </h2>
          <p className="text-sm text-white/70 leading-relaxed mb-6 font-normal">
            Run interactive vocabulary workouts with students or test your phrase decks live.
            Select any exercise to launch full-screen training mode.
          </p>

          {/* Quick 4 Workout Launchers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                mode: 'listen' as ExerciseType,
                title: 'Listen & Spell',
                bg: 'bg-[#FFD1DC]',
                desc: 'Audio pronunciation drill',
              },
              {
                mode: 'write' as ExerciseType,
                title: 'Translate Recall',
                bg: 'bg-[#FEF9C3]',
                desc: 'Russian to English recall',
              },
              {
                mode: 'match' as ExerciseType,
                title: 'Match Connect',
                bg: 'bg-[#C7F9CC]',
                desc: 'Tile pairing challenge',
              },
              {
                mode: 'talk' as ExerciseType,
                title: '1-Min Talk',
                bg: 'bg-[#E3D7FF]',
                desc: '60s speaking prompt',
              },
            ].map(ex => (
              <button
                key={ex.mode}
                onClick={() => {
                  const targetList = selectedStudentId
                    ? words.filter(w => w.studentId === selectedStudentId)
                    : words;
                  const title = selectedStudent
                    ? `${selectedStudent.name}'s Workout`
                    : 'Master Library Workout';
                  onStartTraining(ex.mode, targetList, title);
                }}
                className={`neo-btn p-3.5 rounded-2xl ${ex.bg} text-[#1A1A1A] text-left flex flex-col justify-between group transition-all`}
              >
                <div>
                  <div className="w-7 h-7 rounded-lg bg-white neo-border-thin flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                    <Play className="w-3.5 h-3.5 text-[#1A1A1A] fill-[#1A1A1A]" />
                  </div>
                  <div className="font-extrabold text-xs uppercase tracking-tight leading-tight">
                    {ex.title}
                  </div>
                </div>
                <div className="text-[10px] text-[#1A1A1A]/70 font-semibold mt-2">
                  {ex.desc}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── STUDENT ROSTER BAR ── */}
      <div className="bg-white neo-border rounded-2xl p-6 neo-shadow">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#1A1A1A]" />
            <h3 className="font-serif-headline text-2xl font-bold text-[#1A1A1A]">
              Student Roster
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onSelectStudent(null)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider neo-border-thin transition-all ${
                selectedStudentId === null
                  ? 'bg-[#1A1A1A] text-[#DFFF00] neo-shadow-sm'
                  : 'bg-[#FAF8F5] text-[#1A1A1A] hover:bg-[#F6F5EE]'
              }`}
            >
              All Students ({words.length} words)
            </button>
            <button
              onClick={() => setShowAddStudentModal(true)}
              className="neo-btn px-3 py-1.5 rounded-xl bg-[#DFFF00] text-[#1A1A1A] text-xs font-bold uppercase tracking-wider flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Student
            </button>
          </div>
        </div>

        {/* Student Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {students.map(s => {
            const studentWordCount = words.filter(w => w.studentId === s.uid).length;
            const isSelected = selectedStudentId === s.uid;

            return (
              <div
                key={s.uid}
                onClick={() => onSelectStudent(isSelected ? null : s.uid)}
                className={`p-4 rounded-xl neo-border cursor-pointer transition-all select-none ${
                  isSelected
                    ? 'bg-[#FEF9C3] neo-shadow scale-102 ring-2 ring-[#1A1A1A]'
                    : 'bg-[#FAF8F5] hover:bg-white neo-shadow-sm hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-2.5">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div
                      className="w-8 h-8 rounded-full neo-border-thin flex items-center justify-center font-bold text-xs shrink-0"
                      style={{ backgroundColor: s.avatarBg || '#FFD1DC' }}
                    >
                      {s.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-sm text-[#1A1A1A] leading-tight truncate">
                        {s.name}
                      </div>
                      <div className="text-[11px] text-[#1A1A1A]/60 font-medium truncate">
                        {s.email}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-extrabold uppercase bg-white px-2.5 py-1 rounded-full neo-border-thin whitespace-nowrap shrink-0">
                    {studentWordCount} {studentWordCount === 1 ? 'word' : 'words'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#1A1A1A]/70 pt-2 border-t border-[#1A1A1A]/10">
                  <span>{isSelected ? '✓ Currently Selected' : 'Click to view & add'}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── WORD ADDING BOX (with Pleasant Russian Font & Multi-word Single Card Engine) ── */}
      <PhraseAddBox
        categories={categories}
        selectedCategory={selectedCat}
        onSelectCategory={setSelectedCat}
        onAddPhrases={handleAddSubmit}
        onOpenCategoryModal={onOpenCategoryModal}
        targetStudentName={selectedStudent ? selectedStudent.name : 'Master Class Library'}
      />

      {/* ── VOCABULARY MANAGEMENT TABLE ── */}
      <div className="bg-white neo-border rounded-2xl p-6 sm:p-8 neo-shadow">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="font-serif-headline text-2xl font-bold text-[#1A1A1A]">
              Phrases & Vocabulary Library
            </h3>
            <p className="text-xs text-[#1A1A1A]/60 font-semibold uppercase tracking-wider">
              {selectedStudent ? `Showing cards for: ${selectedStudent.name}` : 'Showing all cards in database'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#1A1A1A]/50" />
              <input
                type="text"
                value={tableSearch}
                onChange={e => setTableSearch(e.target.value)}
                placeholder="Search phrase or Russian..."
                className="bg-[#FAF8F5] neo-border-thin rounded-xl pl-9 pr-3 py-1.5 text-xs font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#DFFF00]"
              />
            </div>

            {/* Category Filter */}
            <select
              value={filterCat}
              onChange={e => setFilterCat(e.target.value)}
              className="bg-[#FAF8F5] neo-border-thin rounded-xl px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#1A1A1A] focus:outline-none cursor-pointer"
            >
              <option value="All">All Categories</option>
              {categories.map(c => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table Content */}
        {displayedWords.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-[#1A1A1A]/20 rounded-2xl">
            <SmileyIcon size={40} color="#FFD1DC" className="mx-auto mb-2" />
            <p className="text-sm font-bold text-[#1A1A1A]">No phrases found</p>
            <p className="text-xs text-[#1A1A1A]/60 mt-1">
              Add phrases above to expand this vocabulary collection.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-6 sm:mx-0 px-6 sm:px-0">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b-2 border-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest text-[#1A1A1A]/60">
                  <th className="py-3 px-4 min-w-[200px]">English Expression</th>
                  <th className="py-3 px-4 min-w-[200px]">Russian Translation</th>
                  <th className="py-3 px-4 whitespace-nowrap min-w-[160px]">Deck Category</th>
                  <th className="py-3 px-4 whitespace-nowrap min-w-[140px]">Assigned Student</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap w-20">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A1A]/10 text-sm">
                {displayedWords.map(w => {
                  const assigned = students.find(s => s.uid === w.studentId);
                  return (
                    <tr key={w.id} className="hover:bg-[#FAF8F5] transition-colors group">
                      {/* English Phrase */}
                      <td className="py-3.5 px-4 font-bold text-[#1A1A1A]">
                        <div className="flex items-center gap-2">
                          <span className="leading-snug">{w.en}</span>
                          <button
                            onClick={() => speakPhrase(w.en)}
                            className="p-1 rounded-md hover:bg-[#DFFF00] text-[#1A1A1A]/60 hover:text-[#1A1A1A] transition-colors shrink-0"
                            title="Pronounce phrase"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      {/* Russian Translation with Pleasant Typography */}
                      <td className="py-3.5 px-4 font-serif text-base text-[#1A1A1A]/85 italic leading-snug">
                        {w.ru}
                      </td>

                      {/* Category Badge - Single Line Pill */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full neo-border-thin bg-[#FAF8F5] text-[#1A1A1A] whitespace-nowrap">
                          {w.cat || 'General'}
                        </span>
                      </td>

                      {/* Student Badge */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {assigned ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A1A1A] whitespace-nowrap">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: assigned.avatarBg || '#DFFF00' }}
                            />
                            {assigned.name}
                          </span>
                        ) : (
                          <span className="text-xs text-[#1A1A1A]/50 italic whitespace-nowrap">Master Deck</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => onDeleteWord(w.id)}
                          className="p-1.5 rounded-lg text-[#1A1A1A]/40 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete phrase"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── ADD STUDENT MODAL ── */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 bg-[#1A1A1A]/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF8F5] neo-border rounded-3xl p-6 sm:p-8 max-w-md w-full neo-shadow-lg animate-fadeIn">
            <h3 className="font-serif-headline text-2xl font-bold text-[#1A1A1A] mb-2">
              Add New Student
            </h3>
            <p className="text-xs text-[#1A1A1A]/60 mb-5">
              Register a student profile to assign custom vocabulary cards.
            </p>

            <form onSubmit={handleStudentCreate} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={newStudentName}
                  onChange={e => setNewStudentName(e.target.value)}
                  placeholder="e.g. Maria Ivanova"
                  className="w-full bg-white neo-border rounded-xl p-3 text-sm font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#DFFF00]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 block mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={newStudentEmail}
                  onChange={e => setNewStudentEmail(e.target.value)}
                  placeholder="e.g. maria@example.com"
                  className="w-full bg-white neo-border rounded-xl p-3 text-sm font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#DFFF00]"
                />
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="submit"
                  className="neo-btn flex-1 py-3 bg-[#DFFF00] font-bold text-sm text-[#1A1A1A] rounded-xl"
                >
                  Create Student
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
                  className="neo-btn flex-1 py-3 bg-white font-bold text-sm text-[#1A1A1A] rounded-xl hover:bg-[#FAF8F5]"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
