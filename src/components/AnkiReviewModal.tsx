import React, { useState, useEffect } from 'react';
import {
  X,
  Volume2,
  RotateCcw,
  Sparkles,
  Award,
  CheckCircle,
  Clock,
  Layers,
  Zap,
  ArrowRight,
  Flame,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { WordEntry, Category } from '../types';
import {
  getWordSRS,
  advanceWordSRS,
  getSRSStatus,
} from '../lib/srs';
import { speakPhrase } from '../lib/speech';
import { SmileyIcon } from './SmileyIcon';

interface AnkiReviewModalProps {
  words: WordEntry[];
  categories: Category[];
  onClose: () => void;
  onUpdateWord: (updatedWord: WordEntry) => void;
  title?: string;
}

export const AnkiReviewModal: React.FC<AnkiReviewModalProps> = ({
  words,
  categories,
  onClose,
  onUpdateWord,
  title = 'Интервальное повторение',
}) => {
  // Queue of words to review in this session
  const [queue, setQueue] = useState<WordEntry[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [sessionHistory, setSessionHistory] = useState<
    Array<{ en: string; ru: string; success: boolean; nextInterval: number }>
  >([]);

  // Initialize queue on mount
  useEffect(() => {
    if (words && words.length > 0) {
      setQueue([...words]);
    }
  }, [words]);

  const currentWord = queue[currentIndex];

  // Keyboard navigation (Space to flip / Enter to proceed)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isFinished || !currentWord) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped(prev => !prev);
      } else if (isFlipped) {
        if (e.key === '1' || e.key === 'ArrowLeft') handleNext(false);
        if (e.key === '2' || e.key === 'ArrowRight' || e.key === 'Enter') handleNext(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFlipped, currentIndex, isFinished, currentWord]);

  const handleNext = (success: boolean) => {
    if (!currentWord) return;

    const updated = advanceWordSRS(currentWord, success);
    onUpdateWord(updated);

    const srs = getWordSRS(updated);
    setSessionHistory(prev => [
      ...prev,
      {
        en: currentWord.en,
        ru: currentWord.ru,
        success,
        nextInterval: srs.intervalDays,
      },
    ]);

    setCompletedCount(prev => prev + 1);
    setIsFlipped(false);

    if (!success && queue.length < 40) {
      // Re-append for reinforcement
      setQueue(prev => [...prev, updated]);
    }

    if (currentIndex + 1 < queue.length) {
      setCurrentIndex(prev => prev + 1);
    } else {
      setIsFinished(true);
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    }
  };

  const handleAudio = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (currentWord) {
      speakPhrase(currentWord.en);
    }
  };

  const currentSRS = currentWord ? getWordSRS(currentWord) : null;
  const status = currentWord ? getSRSStatus(currentWord) : null;

  return (
    <div className="fixed inset-0 z-50 bg-[#1A1A1A]/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fadeIn">
      <div className="bg-[#FAF8F5] neo-border rounded-3xl p-5 sm:p-8 max-w-2xl w-full neo-shadow-lg relative my-auto flex flex-col max-h-[92vh]">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#1A1A1A]/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#DFFF00] neo-border flex items-center justify-center font-bold text-[#1A1A1A] neo-shadow-sm">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif-headline text-lg sm:text-xl font-bold tracking-tight text-[#1A1A1A]">
                {title}
              </h3>
              <p className="text-[11px] font-semibold text-[#1A1A1A]/60 uppercase tracking-wider">
                {isFinished
                  ? 'Сессия завершена'
                  : `Карточка ${currentIndex + 1} из ${queue.length}`}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white neo-border-thin hover:bg-[#FFD1DC] text-[#1A1A1A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        {isFinished ? (
          /* Finished State */
          <div className="py-8 text-center space-y-6 animate-fadeIn">
            <div className="w-16 h-16 rounded-3xl bg-[#C7F9CC] neo-border flex items-center justify-center mx-auto neo-shadow">
              <Award className="w-8 h-8 text-emerald-800" />
            </div>

            <div>
              <span className="inline-block bg-[#DFFF00] text-[#1A1A1A] font-extrabold text-[11px] uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-2">
                СЛОВА ПОВТОРЕНЫ
              </span>
              <h3 className="font-serif-headline text-3xl font-bold text-[#1A1A1A]">
                Отличная память!
              </h3>
              <p className="text-xs text-[#1A1A1A]/70 max-w-md mx-auto mt-1">
                Все слова в очереди повторены. Система автоматически рассчитала следующие даты повторений: 1д → 3д → 7д → 10д → 14д → 30д → 60д.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
              <div className="bg-[#C7F9CC] neo-border-thin rounded-xl p-3 text-center">
                <div className="text-[10px] uppercase font-bold text-emerald-900/70">Закреплено</div>
                <div className="text-xl font-extrabold text-emerald-900 mt-0.5">
                  {sessionHistory.filter(h => h.success).length}
                </div>
              </div>
              <div className="bg-[#FFD1DC] neo-border-thin rounded-xl p-3 text-center">
                <div className="text-[10px] uppercase font-bold text-rose-900/70">Повторить снова</div>
                <div className="text-xl font-extrabold text-rose-900 mt-0.5">
                  {sessionHistory.filter(h => !h.success).length}
                </div>
              </div>
            </div>

            <button
              onClick={onClose}
              className="neo-btn px-8 py-3 bg-[#1A1A1A] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl cursor-pointer"
            >
              Вернуться в кабинет
            </button>
          </div>
        ) : !currentWord ? (
          /* Empty state */
          <div className="py-12 text-center space-y-4">
            <SmileyIcon size={48} color="#C7F9CC" className="mx-auto" />
            <h3 className="font-serif-headline text-xl font-bold text-[#1A1A1A]">
              Нет слов для повторения
            </h3>
            <p className="text-xs text-[#1A1A1A]/65">
              Все слова уже повторены! Новые появятся согласно интервалам.
            </p>
            <button
              onClick={onClose}
              className="neo-btn px-6 py-2.5 bg-[#DFFF00] font-bold text-xs uppercase tracking-wider rounded-xl"
            >
              Закрыть
            </button>
          </div>
        ) : (
          /* Active Flashcard Review */
          <div className="flex-1 flex flex-col justify-between py-2 space-y-4 overflow-y-auto">
            {/* Flashcard Box */}
            <div
              onClick={() => setIsFlipped(!isFlipped)}
              className="bg-white neo-border rounded-3xl p-6 sm:p-10 neo-shadow cursor-pointer transition-all hover:border-[#1A1A1A] relative min-h-[260px] flex flex-col justify-between select-none"
            >
              {/* Card Header: Category & Interval Badge */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider bg-[#F6F5EE] px-2.5 py-1 rounded-full neo-border-thin text-[#1A1A1A]">
                    {currentWord.cat || 'Общий словарь'}
                  </span>
                  {status && (
                    <span
                      className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full neo-border-thin text-[#1A1A1A]"
                      style={{ backgroundColor: status.badgeColor }}
                    >
                      {status.label}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleAudio}
                  className="p-2 rounded-xl bg-[#FAF8F5] neo-border-thin hover:bg-[#DFFF00] text-[#1A1A1A] transition-colors"
                  title="Произнести"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              {/* Main Content (Front / Back) */}
              <div className="text-center py-6">
                {/* English Word (Always on Front) */}
                <div className="font-serif-headline text-3xl sm:text-4xl font-bold tracking-tight text-[#1A1A1A] mb-3">
                  {currentWord.en}
                </div>

                {/* Back of Card: Russian Translation */}
                {isFlipped ? (
                  <div className="animate-fadeIn space-y-2 pt-3 border-t border-[#1A1A1A]/10">
                    <div className="font-serif text-2xl sm:text-3xl text-[#1A1A1A] italic font-medium">
                      {currentWord.ru}
                    </div>
                    {currentWord.notes && (
                      <p className="text-xs text-[#1A1A1A]/60 italic max-w-md mx-auto">
                        {currentWord.notes}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/40 flex items-center justify-center gap-1.5 pt-4">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Нажмите на карточку или Пробел, чтобы показать перевод</span>
                  </div>
                )}
              </div>

              {/* Card Footer: Current Stage */}
              <div className="flex items-center justify-between text-[11px] text-[#1A1A1A]/50 pt-2 border-t border-[#1A1A1A]/5">
                <span>Интервал: {currentSRS?.intervalDays || 0} дн.</span>
                <span>{currentIndex + 1} из {queue.length}</span>
              </div>
            </div>

            {/* Simple 2-Action Controls */}
            {isFlipped ? (
              <div className="grid grid-cols-2 gap-3 animate-fadeIn">
                <button
                  type="button"
                  onClick={() => handleNext(false)}
                  className="p-3.5 rounded-2xl neo-border bg-[#FFD1DC] text-rose-950 font-extrabold text-xs uppercase tracking-wider neo-shadow-sm hover:scale-102 transition-transform cursor-pointer text-center"
                >
                  🔄 Повторить ещё (1 дн)
                </button>
                <button
                  type="button"
                  onClick={() => handleNext(true)}
                  className="p-3.5 rounded-2xl neo-border bg-[#DFFF00] text-[#1A1A1A] font-extrabold text-xs uppercase tracking-wider neo-shadow hover:scale-102 transition-transform cursor-pointer text-center"
                >
                  ✅ Знаю! (Следующий интервал)
                </button>
              </div>
            ) : (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setIsFlipped(true)}
                  className="neo-btn w-full max-w-sm py-3.5 bg-[#DFFF00] text-[#1A1A1A] font-extrabold text-xs uppercase tracking-wider rounded-2xl neo-shadow cursor-pointer flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Показать перевод (Пробел)</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
