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
  FolderPlus,
  Tag,
  ChevronDown,
} from 'lucide-react';
import { Category, ExerciseType, UserProfile, WordEntry } from '../types';
import { PhraseAddBox } from './PhraseAddBox';
import { SmileyIcon } from './SmileyIcon';
import { speakPhrase } from '../lib/speech';
import { getSRSStatus } from '../lib/srs';
import { CandyCategoryDropdown } from './CandyCategoryDropdown';
import { CandyCategorySelector } from './CandyCategorySelector';
import { Sparkle4Point, Starburst8Point } from './CandyPillBadge';

interface TeacherDashboardProps {
  user: UserProfile;
  students: UserProfile[];
  words: WordEntry[];
  categories: Category[];
  selectedStudentId: string | null;
  onSelectStudent: (studentId: string | null) => void;
  onAddPhrases: (entries: { en: string; ru: string; cat: string }[], targetStudentId?: string) => void;
  onDeleteWord: (wordId: string) => void;
  onUpdateWordCategory: (wordId: string, newCategory: string) => void;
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
  onUpdateWordCategory,
  onOpenCategoryModal,
  onStartTraining,
  onAddStudent,
}) => {
  const [selectedCat, setSelectedCat] = useState<string>('');
  const [tableSearch, setTableSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string>('All');
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentEmail, setNewStudentEmail] = useState('');

  const selectedStudent = useMemo(() => {
    return students.find(s => s.uid === selectedStudentId) || null;
  }, [students, selectedStudentId]);

  // Words filtered for current view in unified vocabulary
  const displayedWords = useMemo(() => {
    return words.filter(w => {
      // If a student is selected, show their words; otherwise show all words in the single master dictionary
      const matchesStudent = selectedStudentId ? w.studentId === selectedStudentId : true;

      let matchesCat = true;
      if (filterCat === 'All') {
        matchesCat = true;
      } else if (filterCat === 'Uncategorized') {
        matchesCat = !w.cat || w.cat.trim() === '';
      } else {
        matchesCat = (w.cat || '') === filterCat;
      }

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
      <div className="bg-[#1A1A1A] text-white neo-border rounded-3xl p-6 sm:p-8 neo-shadow-lg relative overflow-hidden">
        {/* Background decorative vector shapes */}
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full border-[3px] border-white/10 pointer-events-none" />
        <div className="absolute right-12 bottom-6 opacity-20 pointer-events-none hidden md:block">
          <SmileyIcon size={120} color="#DFFF00" />
        </div>

        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-[#DFFF00] text-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-4">
            <Zap className="w-3.5 h-3.5" />
            Кабинет преподавателя
          </div>

          <h2 className="font-serif-headline text-3xl sm:text-4xl font-bold tracking-tight text-white mb-2">
            Студия лексики и <span className="italic text-[#DFFF00]">тренировок</span>
          </h2>
          <p className="text-sm text-white/70 leading-relaxed mb-6 font-normal">
            Единый словарь всей группы. Запускайте тренировки с учениками, добавляйте выражения с автопереводом и распределяйте категории вручную.
          </p>

          {/* Quick 4 Workout Launchers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                mode: 'listen' as ExerciseType,
                title: 'listen and spell',
                bg: '#FFD1DC',
                icon: <Sparkle4Point size={18} color="#1A1A1A" />,
              },
              {
                mode: 'write' as ExerciseType,
                title: 'translate',
                bg: '#FEF9C3',
                icon: <Starburst8Point size={18} color="#1A1A1A" />,
              },
              {
                mode: 'match' as ExerciseType,
                title: 'match',
                bg: '#C7F9CC',
                icon: <Sparkle4Point size={18} color="#1A1A1A" />,
              },
              {
                mode: 'talk' as ExerciseType,
                title: '1-min talk',
                bg: '#E3D7FF',
                icon: <Starburst8Point size={18} color="#1A1A1A" />,
              },
            ].map(ex => (
              <button
                key={ex.mode}
                type="button"
                onClick={() => {
                  const targetList = selectedStudentId
                    ? words.filter(w => w.studentId === selectedStudentId)
                    : words;
                  const title = selectedStudent
                    ? `Тренировка: ${selectedStudent.name}`
                    : 'Общая тренировка словаря';
                  onStartTraining(ex.mode, targetList, title);
                }}
                style={{ backgroundColor: ex.bg }}
                className="p-4 sm:p-5 rounded-2xl text-[#1A1A1A] text-left flex flex-col justify-between min-h-[96px] border-0 transition-all duration-200 cursor-pointer hover:scale-[1.03] active:scale-[0.98] shadow-xs select-none group"
              >
                <div className="flex items-center justify-start mb-3">
                  <div className="p-1 rounded-full group-hover:scale-110 transition-transform">
                    {ex.icon}
                  </div>
                </div>
                <div className="font-bold text-sm sm:text-base text-[#1A1A1A] tracking-tight leading-snug">
                  {ex.title}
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
              Список учеников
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
              Все ученики ({words.length} слов)
            </button>
            <button
              onClick={() => setShowAddStudentModal(true)}
              className="neo-btn px-3 py-1.5 rounded-xl bg-[#DFFF00] text-[#1A1A1A] text-xs font-bold uppercase tracking-wider flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              + Добавить ученика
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
                    {studentWordCount} слов
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#1A1A1A]/70 pt-2 border-t border-[#1A1A1A]/10">
                  <span>{isSelected ? '✓ Выбран' : 'Нажмите для просмотра'}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── WORD ADDING BOX (with Smart Auto-Translate & Optional Manual Category) ── */}
      <PhraseAddBox
        categories={categories}
        selectedCategory={selectedCat}
        onSelectCategory={setSelectedCat}
        onAddPhrases={handleAddSubmit}
        onOpenCategoryModal={onOpenCategoryModal}
        targetStudentName={selectedStudent ? selectedStudent.name : 'Единый словарь всей группы'}
      />

      {/* ── VOCABULARY MANAGEMENT TABLE ── */}
      <div className="bg-white neo-border rounded-2xl p-6 sm:p-8 neo-shadow">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="font-serif-headline text-2xl font-bold text-[#1A1A1A]">
              Единый словарь выражений ({displayedWords.length})
            </h3>
            <p className="text-xs text-[#1A1A1A]/60 font-semibold uppercase tracking-wider">
              {selectedStudent ? `Карточки ученика: ${selectedStudent.name}` : 'Все слова и фразы в базе'}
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
                placeholder="Поиск слова или перевода..."
                className="bg-[#FAF8F5] neo-border-thin rounded-xl pl-9 pr-3 py-1.5 text-xs font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#DFFF00]"
              />
            </div>
          </div>
        </div>

        {/* Category Filter Pills (Modern Candy Pills) */}
        <div className="mb-5 pb-4 border-b border-[#1A1A1A]/10">
          <CandyCategorySelector
            categories={categories}
            selectedCategory={filterCat === 'All' ? '' : filterCat === 'Uncategorized' ? '__none__' : filterCat}
            onSelectCategory={(catName) => {
              if (!catName) {
                setFilterCat('All');
              } else if (catName === '__none__') {
                setFilterCat('Uncategorized');
              } else {
                setFilterCat(catName);
              }
            }}
            onOpenCategoryModal={onOpenCategoryModal}
            allLabel="Все категории"
            showAllOption={true}
            showAddButton={true}
            size="sm"
          />
        </div>

        {/* Table Content */}
        {displayedWords.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-[#1A1A1A]/20 rounded-2xl">
            <SmileyIcon size={40} color="#FFD1DC" className="mx-auto mb-2" />
            <p className="text-sm font-bold text-[#1A1A1A]">Слова не найдены</p>
            <p className="text-xs text-[#1A1A1A]/60 mt-1">
              Добавьте новые выражения в форме выше.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-6 sm:mx-0 px-6 sm:px-0">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b-2 border-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest text-[#1A1A1A]/60">
                  <th className="py-3 px-4 min-w-[180px]">Английское выражение</th>
                  <th className="py-3 px-4 min-w-[180px]">Русский перевод</th>
                  <th className="py-3 px-4 whitespace-nowrap min-w-[150px]">Категория</th>
                  <th className="py-3 px-4 whitespace-nowrap min-w-[140px]">Интервал (SRS)</th>
                  <th className="py-3 px-4 whitespace-nowrap min-w-[130px]">Ученик</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap w-16">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A1A]/10 text-sm">
                {displayedWords.map(w => {
                  const assigned = students.find(s => s.uid === w.studentId);
                  const srsStatus = getSRSStatus(w);
                  return (
                    <tr key={w.id} className="hover:bg-[#FAF8F5] transition-colors group">
                      {/* English Phrase */}
                      <td className="py-3.5 px-4 font-bold text-[#1A1A1A]">
                        <div className="flex items-center gap-2">
                          <span className="leading-snug">{w.en}</span>
                          <button
                            onClick={() => speakPhrase(w.en)}
                            className="p-1 rounded-md hover:bg-[#DFFF00] text-[#1A1A1A]/60 hover:text-[#1A1A1A] transition-colors shrink-0"
                            title="Послушать произношение"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      {/* Russian Translation with Pleasant Typography */}
                      <td className="py-3.5 px-4 font-serif text-base text-[#1A1A1A]/85 italic leading-snug">
                        {w.ru}
                      </td>

                      {/* Manual Category Selector (Candy Pill Dropdown) */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <CandyCategoryDropdown
                          currentCategory={w.cat}
                          categories={categories}
                          onSelectCategory={(newCat) => onUpdateWordCategory(w.id, newCat)}
                          onOpenCategoryModal={onOpenCategoryModal}
                          size="sm"
                        />
                      </td>

                      {/* SRS Interval Pill */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="px-2 py-0.5 rounded-md neo-border-thin font-extrabold text-[10px] uppercase tracking-wider"
                            style={{ backgroundColor: srsStatus.badgeColor }}
                          >
                            {srsStatus.label}
                          </span>
                          <span className="text-[11px] text-[#1A1A1A]/60 font-semibold">
                            {srsStatus.nextDueText}
                          </span>
                        </div>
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
                          <span className="text-xs text-[#1A1A1A]/50 italic whitespace-nowrap">Общий словарь</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => onDeleteWord(w.id)}
                          className="p-1.5 rounded-lg text-[#1A1A1A]/40 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Удалить слово"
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
              Добавить нового ученика
            </h3>
            <p className="text-xs text-[#1A1A1A]/60 mb-5">
              Создайте профиль ученика, чтобы назначать ему персональные карточки лексики.
            </p>

            <form onSubmit={handleStudentCreate} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 block mb-1">
                  Имя и фамилия
                </label>
                <input
                  type="text"
                  required
                  value={newStudentName}
                  onChange={e => setNewStudentName(e.target.value)}
                  placeholder="например: Дарья Романова"
                  className="w-full bg-white neo-border rounded-xl p-3 text-sm font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#DFFF00]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 block mb-1">
                  Email адрес
                </label>
                <input
                  type="email"
                  required
                  value={newStudentEmail}
                  onChange={e => setNewStudentEmail(e.target.value)}
                  placeholder="например: daria@example.com"
                  className="w-full bg-white neo-border rounded-xl p-3 text-sm font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#DFFF00]"
                />
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="submit"
                  className="neo-btn flex-1 py-3 bg-[#DFFF00] font-bold text-sm text-[#1A1A1A] rounded-xl"
                >
                  Создать профиль
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
                  className="neo-btn flex-1 py-3 bg-white font-bold text-sm text-[#1A1A1A] rounded-xl hover:bg-[#FAF8F5]"
                >
                  Отмена
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
