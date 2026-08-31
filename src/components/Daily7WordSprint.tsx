import React from 'react';
import {
  Zap,
  Volume2,
  Calendar,
  Sparkles,
  ArrowRight,
  RotateCcw,
  CheckCircle,
  Clock,
  BookOpen,
} from 'lucide-react';
import { WordEntry, Category, StreakData } from '../types';
import { getWordSRS, getSRSStatus } from '../lib/srs';
import { speakPhrase } from '../lib/speech';
import { SmileyIcon } from './SmileyIcon';

interface Daily7WordSprintProps {
  words: WordEntry[];
  streakData: StreakData;
  onStartDailyWorkout: () => void;
  onStartAnkiReview: (words: WordEntry[]) => void;
}

export const Daily7WordSprint: React.FC<Daily7WordSprintProps> = ({
  words,
  streakData,
  onStartDailyWorkout,
  onStartAnkiReview,
}) => {
  const completedSet = new Set(streakData.dailyCompletedWordIds || []);

  if (words.length === 0) {
    return (
      <div className="bg-white neo-border rounded-3xl p-8 neo-shadow text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#FEF9C3] neo-border flex items-center justify-center mx-auto mb-3">
          <BookOpen className="w-6 h-6 text-amber-800" />
        </div>
        <h3 className="font-serif-headline text-2xl font-bold text-[#1A1A1A] mb-1">
          В словаре пока нет слов
        </h3>
        <p className="text-xs text-[#1A1A1A]/70 max-w-sm mx-auto">
          Добавьте первые фразы или дождитесь выражений от преподавателя, чтобы сформировать ежедневный список из 7 слов!
        </p>
      </div>
    );
  }

  const allCompletedToday = words.every(w => completedSet.has(w.id));

  return (
    <div className="bg-white neo-border rounded-3xl p-6 sm:p-8 neo-shadow relative overflow-hidden">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 bg-[#FFD1DC] text-rose-950 text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-2">
            <Zap className="w-3 h-3 fill-rose-950" />
            Интервальный спринт Anki на сегодня
          </div>
          <h2 className="font-serif-headline text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
            7 слов на сегодня
          </h2>
          <p className="text-xs text-[#1A1A1A]/70 font-semibold mt-0.5">
            Слова автоматически распределены по дням памяти: 1д → 3д → 7д → 10д → 14д → 30д → 60д
          </p>
        </div>

        {/* Big CTA Button */}
        <button
          type="button"
          onClick={onStartDailyWorkout}
          className="neo-btn bg-[#DFFF00] hover:bg-[#d4f200] text-[#1A1A1A] px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center gap-2.5 neo-shadow cursor-pointer transition-transform hover:scale-102"
        >
          <Zap className="w-4 h-4 fill-[#1A1A1A]" />
          <span>Начать супер-тренировку (3 в 1)</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Workout format helper banner */}
      <div className="bg-[#FAF8F5] neo-border-thin rounded-2xl p-3.5 mb-6 flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-[#1A1A1A]">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>Автоматическая цепочка тренировки:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="bg-[#FFD1DC] px-2.5 py-1 rounded-xl neo-border-thin">
            1. 🎧 Послушай и впиши
          </span>
          <span className="text-[#1A1A1A]/40">→</span>
          <span className="bg-[#FEF9C3] px-2.5 py-1 rounded-xl neo-border-thin">
            2. ✍️ Напиши перевод
          </span>
          <span className="text-[#1A1A1A]/40">→</span>
          <span className="bg-[#C7F9CC] px-2.5 py-1 rounded-xl neo-border-thin">
            3. 🧩 Соедини пары (Мэтч)
          </span>
        </div>
      </div>

      {/* 7 Words Grid / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {words.map((word, idx) => {
          const srs = getWordSRS(word);
          const status = getSRSStatus(word);
          const isDoneToday = completedSet.has(word.id);

          return (
            <div
              key={word.id}
              className={`p-4 rounded-2xl neo-border flex flex-col justify-between transition-all ${
                isDoneToday
                  ? 'bg-[#C7F9CC]/30 border-emerald-800/40 neo-shadow-sm'
                  : 'bg-[#FAF8F5] hover:bg-white neo-shadow-sm hover:border-[#1A1A1A]'
              }`}
            >
              <div>
                {/* Top Row: Index + Category + Audio */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-5 h-5 rounded-full bg-[#1A1A1A] text-white text-[10px] font-mono-code font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white px-2 py-0.5 rounded-md neo-border-thin text-[#1A1A1A] truncate">
                      {word.cat || 'Общий'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => speakPhrase(word.en)}
                    className="p-1.5 rounded-lg bg-white neo-border-thin hover:bg-[#DFFF00] text-[#1A1A1A] transition-colors shrink-0 cursor-pointer"
                    title="Прослушать"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* English Phrase */}
                <div className="font-serif-headline text-lg font-bold text-[#1A1A1A] leading-snug mb-1">
                  {word.en}
                </div>

                {/* Russian Translation */}
                <div className="text-xs text-[#1A1A1A]/75 italic mb-3">
                  {word.ru}
                </div>
              </div>

              {/* Bottom: Interval stage badge + Today Status */}
              <div className="pt-2 border-t border-[#1A1A1A]/10 flex items-center justify-between gap-2">
                <span
                  className="px-2 py-0.5 rounded-md neo-border-thin font-extrabold text-[10px] uppercase tracking-wider"
                  style={{ backgroundColor: status.badgeColor }}
                >
                  {srs.intervalDays === 0 ? 'Новое' : `${srs.intervalDays} дн. этап`}
                </span>

                {isDoneToday ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-800 uppercase tracking-wider">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    Повторено
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-rose-800 uppercase tracking-wider">
                    <Clock className="w-3 h-3 text-rose-600" />
                    К повтору
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
