import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Volume2,
  ArrowRight,
  RotateCcw,
  Check,
  X,
  Sparkles,
  Layers,
  Clock,
  Play,
  Pause,
  ChevronLeft,
  Award,
  Zap,
  Shuffle,
  VolumeX,
  Mic,
  Calendar,
  CheckCircle,
  Flame,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ExerciseType, WordEntry, Category } from '../types';
import {
  speakPhrase,
  getAvailableEnglishVoices,
  getPreferredVoice,
  setPreferredVoice,
} from '../lib/speech';
import {
  getWordSRS,
  advanceWordSRS,
  getSRSStatus,
} from '../lib/srs';
import { SmileyIcon } from './SmileyIcon';

interface TrainingArenaProps {
  words: WordEntry[];
  categories: Category[];
  initialMode?: ExerciseType;
  onClose: () => void;
  onUpdateWord?: (word: WordEntry) => void;
  onCompleteDailyWorkout?: (completedWordIds: string[]) => void;
  titlePrefix?: string;
}

// Talk Prompts for speaking practice
const TALK_PROMPTS = [
  {
    title: 'Make Sentences',
    prompt: 'Make as many different sentences as you can with this word/phrase!',
    tip: 'Try using it in past, present, and question forms.',
    badgeBg: 'bg-[#C7F9CC]',
  },
  {
    title: 'Describe Your Day',
    prompt: 'Describe your day (or yesterday) using this word or phrase.',
    tip: 'Connect it to something that happened to you recently.',
    badgeBg: 'bg-[#FFD1DC]',
  },
  {
    title: 'Think of Synonyms',
    prompt: 'Think of synonyms, related words, or antonyms for this expression.',
    tip: 'How else could you express this exact idea in English?',
    badgeBg: 'bg-[#FEF9C3]',
  },
  {
    title: 'Describe & Explain',
    prompt: 'Describe what this phrase means in simple words without saying the word itself!',
    tip: 'Like a word-guessing game: explain the definition & context.',
    badgeBg: 'bg-[#E3D7FF]',
  },
  {
    title: 'Tell a Mini-Story',
    prompt: 'Create a 30-second funny or dramatic mini-story featuring this expression.',
    tip: 'Introduce two characters or a surprising situation.',
    badgeBg: 'bg-[#BEE1E6]',
  },
];

type Daily7Phase = 1 | 2 | 3 | 'completed'; // 1: Listen & Spell, 2: Translate Recall, 3: Match Connect

export const TrainingArena: React.FC<TrainingArenaProps> = ({
  words,
  categories,
  initialMode = 'daily7',
  onClose,
  onUpdateWord: propsOnUpdateWord,
  onCompleteDailyWorkout,
  titlePrefix = 'Ежедневная тренировка (7 слов)',
}) => {
  const [activeMode, setActiveMode] = useState<ExerciseType>(initialMode);
  const [selectedCat, setSelectedCat] = useState<string>('All');

  // Daily 7 multi-phase progression state
  const [dailyPhase, setDailyPhase] = useState<Daily7Phase>(1);

  // Available voices for voiceover selection
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [currentVoiceName, setCurrentVoiceName] = useState<string>('');

  // Load voices on mount
  useEffect(() => {
    const voices = getAvailableEnglishVoices();
    setAvailableVoices(voices);
    const pref = getPreferredVoice();
    if (pref) setCurrentVoiceName(pref.name);
  }, []);

  const handleVoiceChange = (voiceName: string) => {
    setCurrentVoiceName(voiceName);
    setPreferredVoice(voiceName);
    if (currentWord) {
      speakPhrase(currentWord.en, { voiceName });
    }
  };

  // Current session pool
  const pool = useMemo(() => {
    if (activeMode === 'daily7') {
      return words.slice(0, 7);
    }
    if (selectedCat === 'All') return words;
    return words.filter(w => (w.cat || 'General') === selectedCat);
  }, [words, selectedCat, activeMode]);

  // Exercise State: Current item index
  const [currentIndex, setCurrentIndex] = useState(0);
  const [shuffledPool, setShuffledPool] = useState<WordEntry[]>([]);

  // Input & Feedback state
  const [userInput, setUserInput] = useState('');
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [attempts, setAttempts] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [streak, setStreak] = useState(0);

  // Match Game State
  const [matchEnglishCards, setMatchEnglishCards] = useState<{ id: string; en: string; ru: string }[]>([]);
  const [matchRussianCards, setMatchRussianCards] = useState<{ id: string; en: string; ru: string }[]>([]);
  const [selectedEnglishId, setSelectedEnglishId] = useState<string | null>(null);
  const [selectedRussianId, setSelectedRussianId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPair, setWrongPair] = useState<boolean>(false);

  // Talk Timer State
  const [talkSeconds, setTalkSeconds] = useState(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [promptIndex, setPromptIndex] = useState(0);
  const timerRef = useRef<any>(null);

  // Anki card state
  const [isAnkiFlipped, setIsAnkiFlipped] = useState(false);

  // Initialize and shuffle pool whenever category or words change
  useEffect(() => {
    if (pool.length > 0) {
      const shuffled = [...pool];
      setShuffledPool(shuffled);
      setCurrentIndex(0);
      resetQuestionState();
    }
  }, [pool]);

  // Setup match mode cards when entering match phase or match mode
  useEffect(() => {
    const isMatching = activeMode === 'match' || (activeMode === 'daily7' && dailyPhase === 3);
    if (isMatching && pool.length > 0) {
      initMatchGame();
    }
  }, [activeMode, dailyPhase, pool]);

  const initMatchGame = () => {
    const sample = pool.slice(0, 7);
    const en = sample.map(w => ({ id: w.id, en: w.en, ru: w.ru })).sort(() => Math.random() - 0.5);
    const ru = sample.map(w => ({ id: w.id, en: w.en, ru: w.ru })).sort(() => Math.random() - 0.5);
    setMatchEnglishCards(en);
    setMatchRussianCards(ru);
    setSelectedEnglishId(null);
    setSelectedRussianId(null);
    setMatchedIds([]);
    setWrongPair(false);
  };

  const currentWord = shuffledPool[currentIndex] || pool[0] || null;

  const resetQuestionState = () => {
    setUserInput('');
    setFeedback('idle');
    setAttempts(0);
    setShowAnswer(false);
    setIsAnkiFlipped(false);
    setTalkSeconds(60);
    setIsTimerRunning(false);
    if (timerRef.current) clearInterval(timerRef.current);
    setPromptIndex(Math.floor(Math.random() * TALK_PROMPTS.length));
  };

  // Auto-play pronunciation in Listen mode or Phase 1 of Daily 7
  useEffect(() => {
    const shouldAutoSpeak =
      (activeMode === 'listen' || (activeMode === 'daily7' && dailyPhase === 1)) &&
      currentWord;

    if (shouldAutoSpeak) {
      const t = setTimeout(() => {
        speakPhrase(currentWord.en, { voiceName: currentVoiceName });
      }, 300);
      return () => clearTimeout(t);
    }
  }, [activeMode, dailyPhase, currentIndex, currentWord, currentVoiceName]);

  // Talk Timer interval
  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        setTalkSeconds(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setIsTimerRunning(false);
            try {
              confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
            } catch {}
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning]);

  // Check Answer Handler for Listen (phase 1) and Translate (phase 2)
  const handleCheck = () => {
    if (!currentWord || !userInput.trim()) return;

    const isPhase2 = activeMode === 'write' || (activeMode === 'daily7' && dailyPhase === 2);

    const normalizedUser = userInput.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '');
    const normalizedTarget = currentWord.en.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '');

    // In Translate mode, we check if they wrote the English target expression
    if (normalizedUser === normalizedTarget) {
      setFeedback('correct');
      setStreak(prev => prev + 1);
      try {
        confetti({ particleCount: 35, spread: 50, origin: { y: 0.6 } });
      } catch {}
    } else {
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      setFeedback('wrong');
      if (nextAttempts >= 2) {
        setShowAnswer(true);
      }
    }
  };

  // Next word in current phase / queue
  const handleNextWord = () => {
    if (currentIndex < shuffledPool.length - 1) {
      setCurrentIndex(prev => prev + 1);
      resetQuestionState();
    } else {
      // Reached the end of this phase
      if (activeMode === 'daily7') {
        if (dailyPhase === 1) {
          // Transition to Phase 2: Translate Recall
          setDailyPhase(2);
          const reshuffled = [...pool].sort(() => Math.random() - 0.5);
          setShuffledPool(reshuffled);
          setCurrentIndex(0);
          resetQuestionState();
          try {
            confetti({ particleCount: 40, spread: 60, origin: { y: 0.5 } });
          } catch {}
        } else if (dailyPhase === 2) {
          // Transition to Phase 3: Match Connect
          setDailyPhase(3);
          initMatchGame();
          try {
            confetti({ particleCount: 40, spread: 60, origin: { y: 0.5 } });
          } catch {}
        }
      } else {
        // Reshuffle for standalone mode
        const reshuffled = [...pool].sort(() => Math.random() - 0.5);
        setShuffledPool(reshuffled);
        setCurrentIndex(0);
        resetQuestionState();
      }
    }
  };

  // Match Game Tile Click
  const handleEnglishTileClick = (id: string) => {
    if (matchedIds.includes(id)) return;
    setSelectedEnglishId(id);

    if (selectedRussianId) {
      checkMatchPair(id, selectedRussianId);
    }
  };

  const handleRussianTileClick = (id: string) => {
    if (matchedIds.includes(id)) return;
    setSelectedRussianId(id);

    if (selectedEnglishId) {
      checkMatchPair(selectedEnglishId, id);
    }
  };

  const checkMatchPair = (enId: string, ruId: string) => {
    if (enId === ruId) {
      // Correct match!
      const newMatched = [...matchedIds, enId];
      setMatchedIds(newMatched);
      setSelectedEnglishId(null);
      setSelectedRussianId(null);
      setWrongPair(false);

      if (newMatched.length === matchEnglishCards.length && matchEnglishCards.length > 0) {
        try {
          confetti({ particleCount: 90, spread: 80, origin: { y: 0.5 } });
        } catch {}

        if (activeMode === 'daily7') {
          handleCompleteDailyCircuit();
        }
      }
    } else {
      // Wrong pair!
      setWrongPair(true);
      setTimeout(() => {
        setSelectedEnglishId(null);
        setSelectedRussianId(null);
        setWrongPair(false);
      }, 650);
    }
  };

  // Complete the entire Daily 7 Circuit (All 3 steps completed)
  const handleCompleteDailyCircuit = () => {
    setDailyPhase('completed');

    // Automatically advance all 7 words in SRS Spaced Repetition (1d -> 3d -> 7d -> 10d -> 14d -> 30d -> 60d)
    const completedIds = pool.map(w => w.id);

    if (propsOnUpdateWord) {
      pool.forEach(w => {
        const advanced = advanceWordSRS(w, true);
        propsOnUpdateWord(advanced);
      });
    }

    if (onCompleteDailyWorkout) {
      onCompleteDailyWorkout(completedIds);
    }

    try {
      confetti({ particleCount: 120, spread: 100, origin: { y: 0.4 } });
    } catch {}
  };

  // Simplified Anki review action (auto-advances interval or keeps 1d)
  const handleAnkiSimpleNext = (remembered: boolean) => {
    if (!currentWord) return;

    const updated = advanceWordSRS(currentWord, remembered);
    if (propsOnUpdateWord) {
      propsOnUpdateWord(updated);
    }

    setStreak(prev => (remembered ? prev + 1 : prev));
    if (remembered) {
      try {
        confetti({ particleCount: 30, spread: 50, origin: { y: 0.7 } });
      } catch {}
    }
    handleNextWord();
  };

  const activePrompt = TALK_PROMPTS[promptIndex] || TALK_PROMPTS[0];

  return (
    <div className="fixed inset-0 z-50 bg-[#1A1A1A]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-[#FAF8F5] neo-border rounded-3xl w-full max-w-2xl neo-shadow-lg overflow-hidden my-auto animate-fadeIn">
        {/* ── TOP HEADER ── */}
        <div className="bg-[#1A1A1A] text-white px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#DFFF00] neo-border flex items-center justify-center text-[#1A1A1A] shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-headline text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                {titlePrefix}
              </h2>
              <p className="text-[11px] text-white/70 font-mono-code">
                {activeMode === 'daily7'
                  ? `Ежедневный спринт: ${pool.length} слов`
                  : `${pool.length} слов в подборке`}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-[#FFD1DC] hover:text-[#1A1A1A] text-white transition-colors cursor-pointer"
            title="Закрыть"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── DAILY 7 STEP BANNER (when in daily7 mode) ── */}
        {activeMode === 'daily7' && dailyPhase !== 'completed' && (
          <div className="bg-white border-b border-[#1A1A1A]/15 px-6 py-3">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A1A1A]/70">
                Цепочка ежедневной тренировки
              </span>
              <span className="text-[11px] font-mono-code font-bold text-[#1A1A1A]">
                Шаг {dailyPhase} из 3
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div
                className={`py-1.5 px-2 rounded-xl text-center text-[10px] font-extrabold uppercase tracking-wider neo-border-thin ${
                  dailyPhase === 1
                    ? 'bg-[#FFD1DC] text-rose-950 ring-2 ring-[#1A1A1A]'
                    : dailyPhase > 1
                    ? 'bg-[#C7F9CC] text-emerald-950'
                    : 'bg-[#F6F5EE] text-[#1A1A1A]/40'
                }`}
              >
                1. 🎧 Послушай
              </div>
              <div
                className={`py-1.5 px-2 rounded-xl text-center text-[10px] font-extrabold uppercase tracking-wider neo-border-thin ${
                  dailyPhase === 2
                    ? 'bg-[#FEF9C3] text-amber-950 ring-2 ring-[#1A1A1A]'
                    : dailyPhase > 2
                    ? 'bg-[#C7F9CC] text-emerald-950'
                    : 'bg-[#F6F5EE] text-[#1A1A1A]/40'
                }`}
              >
                2. ✍️ Перевод
              </div>
              <div
                className={`py-1.5 px-2 rounded-xl text-center text-[10px] font-extrabold uppercase tracking-wider neo-border-thin ${
                  dailyPhase === 3
                    ? 'bg-[#C7F9CC] text-emerald-950 ring-2 ring-[#1A1A1A]'
                    : 'bg-[#F6F5EE] text-[#1A1A1A]/40'
                }`}
              >
                3. 🧩 Мэтч
              </div>
            </div>
          </div>
        )}

        {/* ── MODE SWITCHER (for standalone workout navigation) ── */}
        {activeMode !== 'daily7' && (
          <div className="bg-white border-b border-[#1A1A1A]/15 px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'anki' as ExerciseType, label: 'flashcards', bg: 'bg-[#DFFF00]' },
                { id: 'listen' as ExerciseType, label: 'listen and spell', bg: 'bg-[#FFD1DC]' },
                { id: 'write' as ExerciseType, label: 'translate', bg: 'bg-[#FEF9C3]' },
                { id: 'match' as ExerciseType, label: 'match', bg: 'bg-[#C7F9CC]' },
                { id: 'talk' as ExerciseType, label: '1-min talk', bg: 'bg-[#E3D7FF]' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveMode(tab.id);
                    resetQuestionState();
                  }}
                  className={`px-3 py-1.5 rounded-xl font-extrabold text-[11px] uppercase tracking-wider neo-border-thin cursor-pointer transition-all ${
                    activeMode === tab.id
                      ? `${tab.bg} text-[#1A1A1A] neo-shadow-sm scale-102`
                      : 'bg-white text-[#1A1A1A]/70 hover:bg-[#FAF8F5]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── CONTENT AREA ── */}
        <div className="p-6 sm:p-8">
          {pool.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 rounded-full bg-[#FEF9C3] neo-border flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-6 h-6 text-amber-800" />
              </div>
              <h3 className="font-serif-headline text-2xl font-bold text-[#1A1A1A]">
                В этой категории пока нет слов
              </h3>
            </div>
          ) : activeMode === 'daily7' && dailyPhase === 'completed' ? (
            /* ──────────────── CELEBRATION COMPLETED SCREEN ──────────────── */
            <div className="text-center py-6 space-y-6 animate-fadeIn">
              <div className="w-20 h-20 rounded-3xl bg-[#DFFF00] neo-border flex items-center justify-center mx-auto neo-shadow">
                <Flame className="w-10 h-10 text-rose-600 fill-rose-500 animate-bounce" />
              </div>

              <div>
                <span className="inline-block bg-[#C7F9CC] text-emerald-950 font-extrabold text-xs uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-2">
                  🎉 ТРЕНИРОВКА ЗАВЕРШЕНА!
                </span>
                <h3 className="font-serif-headline text-3xl sm:text-4xl font-bold text-[#1A1A1A] mb-2">
                  Отличная работа!
                </h3>
                <p className="text-sm text-[#1A1A1A]/75 max-w-md mx-auto">
                  Все 7 слов повторены через аудио, перевод и мэтч. Их интервал в памяти повышен, а стрик продлен!
                </p>
              </div>

              {/* Reward stats */}
              <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
                <div className="bg-white p-4 rounded-2xl neo-border text-center neo-shadow-sm">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#1A1A1A]/50">
                    Опыт
                  </div>
                  <div className="text-2xl font-mono-code font-bold text-amber-600">
                    +50 XP
                  </div>
                </div>
                <div className="bg-white p-4 rounded-2xl neo-border text-center neo-shadow-sm">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#1A1A1A]/50">
                    Слов закреплено
                  </div>
                  <div className="text-2xl font-mono-code font-bold text-emerald-600">
                    {pool.length} слов
                  </div>
                </div>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                className="neo-btn w-full max-w-sm py-4 bg-[#DFFF00] text-[#1A1A1A] font-black text-sm uppercase tracking-wider rounded-2xl neo-shadow cursor-pointer mx-auto block hover:scale-102 transition-transform"
              >
                Вернуться в словарь
              </button>
            </div>
          ) : (
            <>
              {/* ──────────────── MODE / PHASE: LISTEN & SPELL ──────────────── */}
              {(activeMode === 'listen' || (activeMode === 'daily7' && dailyPhase === 1)) && currentWord && (
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="inline-flex items-center gap-1.5 bg-[#FFD1DC] text-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-3">
                      <Volume2 className="w-3.5 h-3.5" />
                      1. Послушай и впиши по буквам
                    </div>
                    <h3 className="font-serif-headline text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
                      Прослушайте выражение и напишите его
                    </h3>
                  </div>

                  {/* Audio Card */}
                  <div className="bg-white neo-border rounded-3xl p-6 sm:p-8 neo-shadow text-center space-y-4">
                    <button
                      type="button"
                      onClick={() => speakPhrase(currentWord.en, { voiceName: currentVoiceName })}
                      className="neo-btn w-20 h-20 rounded-3xl bg-[#DFFF00] hover:bg-[#d4f200] neo-border flex items-center justify-center mx-auto neo-shadow cursor-pointer transform hover:scale-105 active:scale-95 transition-all"
                      title="Нажмите чтобы прослушать фразу"
                    >
                      <Volume2 className="w-10 h-10 text-[#1A1A1A]" />
                    </button>

                    <div className="text-xs text-[#1A1A1A]/60 font-bold uppercase tracking-wider">
                      Нажмите, чтобы прослушать снова
                    </div>

                    {showAnswer && (
                      <div className="p-3 bg-[#FEF9C3] neo-border rounded-2xl text-center text-sm font-bold text-[#1A1A1A] animate-fadeIn">
                        Подсказка: <span className="underline font-serif-headline text-base">{currentWord.en}</span>
                      </div>
                    )}

                    {/* Text Input */}
                    <div className="space-y-2 pt-2">
                      <input
                        type="text"
                        value={userInput}
                        onChange={e => setUserInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            if (feedback === 'correct') handleNextWord();
                            else handleCheck();
                          }
                        }}
                        placeholder="Напечатайте фразу на английском..."
                        autoFocus
                        className="w-full text-center text-lg sm:text-xl font-bold py-3.5 px-4 bg-[#FAF8F5] neo-border rounded-2xl outline-none focus:bg-white focus:ring-2 focus:ring-[#1A1A1A] transition-all"
                      />

                      {/* Feedback message */}
                      {feedback === 'correct' && (
                        <div className="p-3 bg-[#C7F9CC] neo-border rounded-2xl text-xs font-bold text-emerald-950 flex items-center justify-center gap-2 animate-fadeIn">
                          <Check className="w-4 h-4 text-emerald-700" />
                          <span>Правильно! Отличный слух!</span>
                        </div>
                      )}
                      {feedback === 'wrong' && (
                        <div className="p-3 bg-[#FFD1DC] neo-border rounded-2xl text-xs font-bold text-rose-950 flex items-center justify-center gap-2 animate-fadeIn">
                          <X className="w-4 h-4 text-rose-700" />
                          <span>Попробуйте еще раз или нажмите подсказку</span>
                        </div>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowAnswer(true)}
                        className="text-xs font-bold text-[#1A1A1A]/50 hover:text-[#1A1A1A] underline cursor-pointer"
                      >
                        Показать ответ
                      </button>

                      {feedback === 'correct' ? (
                        <button
                          type="button"
                          onClick={handleNextWord}
                          className="neo-btn px-6 py-3 bg-[#DFFF00] text-[#1A1A1A] font-extrabold text-xs uppercase tracking-wider rounded-2xl neo-shadow cursor-pointer flex items-center gap-2"
                        >
                          <span>Дальше</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleCheck}
                          className="neo-btn px-6 py-3 bg-[#1A1A1A] text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl neo-shadow cursor-pointer flex items-center gap-2"
                        >
                          <span>Проверить</span>
                          <Check className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="text-center text-xs text-[#1A1A1A]/50 font-mono-code">
                    Слово {currentIndex + 1} из {shuffledPool.length}
                  </div>
                </div>
              )}

              {/* ──────────────── MODE / PHASE: TRANSLATE RECALL ──────────────── */}
              {(activeMode === 'write' || (activeMode === 'daily7' && dailyPhase === 2)) && currentWord && (
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="inline-flex items-center gap-1.5 bg-[#FEF9C3] text-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-3">
                      <Sparkles className="w-3.5 h-3.5" />
                      2. Вспомни и напиши перевод
                    </div>
                    <h3 className="font-serif-headline text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
                      Напишите английский перевод выражения
                    </h3>
                  </div>

                  {/* Russian prompt box */}
                  <div className="bg-white neo-border rounded-3xl p-6 sm:p-8 neo-shadow text-center space-y-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/50">
                      Русское значение:
                    </div>
                    <div className="font-serif text-2xl sm:text-3xl font-bold text-[#1A1A1A] italic">
                      «{currentWord.ru}»
                    </div>

                    {showAnswer && (
                      <div className="p-3 bg-[#FEF9C3] neo-border rounded-2xl text-center text-sm font-bold text-[#1A1A1A] animate-fadeIn">
                        Ответ: <span className="font-serif-headline text-base underline">{currentWord.en}</span>
                      </div>
                    )}

                    {/* Text Input */}
                    <div className="space-y-2 pt-2">
                      <input
                        type="text"
                        value={userInput}
                        onChange={e => setUserInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            if (feedback === 'correct') handleNextWord();
                            else handleCheck();
                          }
                        }}
                        placeholder="Напишите выражение на английском..."
                        autoFocus
                        className="w-full text-center text-lg sm:text-xl font-bold py-3.5 px-4 bg-[#FAF8F5] neo-border rounded-2xl outline-none focus:bg-white focus:ring-2 focus:ring-[#1A1A1A] transition-all"
                      />

                      {/* Feedback */}
                      {feedback === 'correct' && (
                        <div className="p-3 bg-[#C7F9CC] neo-border rounded-2xl text-xs font-bold text-emerald-950 flex items-center justify-center gap-2 animate-fadeIn">
                          <Check className="w-4 h-4 text-emerald-700" />
                          <span>Верно! Выражение закреплено!</span>
                        </div>
                      )}
                      {feedback === 'wrong' && (
                        <div className="p-3 bg-[#FFD1DC] neo-border rounded-2xl text-xs font-bold text-rose-950 flex items-center justify-center gap-2 animate-fadeIn">
                          <X className="w-4 h-4 text-rose-700" />
                          <span>Не совсем точно, попробуйте еще раз</span>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowAnswer(true)}
                        className="text-xs font-bold text-[#1A1A1A]/50 hover:text-[#1A1A1A] underline cursor-pointer"
                      >
                        Показать ответ
                      </button>

                      {feedback === 'correct' ? (
                        <button
                          type="button"
                          onClick={handleNextWord}
                          className="neo-btn px-6 py-3 bg-[#DFFF00] text-[#1A1A1A] font-extrabold text-xs uppercase tracking-wider rounded-2xl neo-shadow cursor-pointer flex items-center gap-2"
                        >
                          <span>Дальше</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleCheck}
                          className="neo-btn px-6 py-3 bg-[#1A1A1A] text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl neo-shadow cursor-pointer flex items-center gap-2"
                        >
                          <span>Проверить</span>
                          <Check className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="text-center text-xs text-[#1A1A1A]/50 font-mono-code">
                    Слово {currentIndex + 1} из {shuffledPool.length}
                  </div>
                </div>
              )}

              {/* ──────────────── MODE / PHASE: MATCH CONNECT ──────────────── */}
              {(activeMode === 'match' || (activeMode === 'daily7' && dailyPhase === 3)) && (
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="inline-flex items-center gap-1.5 bg-[#C7F9CC] text-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-3">
                      <Layers className="w-3.5 h-3.5" />
                      3. Соедини пары (Мэтч)
                    </div>
                    <h3 className="font-serif-headline text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
                      Найдите соответствия между словами
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {/* Left Column: English */}
                    <div className="space-y-2.5">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/60 text-center mb-1">
                        English
                      </div>
                      {matchEnglishCards.map(item => {
                        const isMatched = matchedIds.includes(item.id);
                        const isSelected = selectedEnglishId === item.id;
                        return (
                          <button
                            key={`en-${item.id}`}
                            disabled={isMatched}
                            onClick={() => handleEnglishTileClick(item.id)}
                            className={`w-full p-3.5 rounded-2xl neo-border text-left font-bold text-sm transition-all cursor-pointer ${
                              isMatched
                                ? 'bg-[#C7F9CC]/40 text-[#1A1A1A]/40 line-through border-emerald-400'
                                : isSelected
                                ? 'bg-[#DFFF00] text-[#1A1A1A] neo-shadow ring-2 ring-[#1A1A1A] -translate-y-0.5'
                                : 'bg-white hover:bg-[#FAF8F5] neo-shadow-sm text-[#1A1A1A]'
                            } ${wrongPair && isSelected ? 'bg-[#FFD1DC] border-rose-500 animate-shake' : ''}`}
                          >
                            {item.en}
                          </button>
                        );
                      })}
                    </div>

                    {/* Right Column: Russian */}
                    <div className="space-y-2.5">
                      <div className="text-xs font-bold uppercase tracking-wider text-[#1A1A1A]/60 text-center mb-1">
                        Русский
                      </div>
                      {matchRussianCards.map(item => {
                        const isMatched = matchedIds.includes(item.id);
                        const isSelected = selectedRussianId === item.id;
                        return (
                          <button
                            key={`ru-${item.id}`}
                            disabled={isMatched}
                            onClick={() => handleRussianTileClick(item.id)}
                            className={`w-full p-3.5 rounded-2xl neo-border text-left font-bold text-sm italic transition-all cursor-pointer ${
                              isMatched
                                ? 'bg-[#C7F9CC]/40 text-[#1A1A1A]/40 line-through border-emerald-400'
                                : isSelected
                                ? 'bg-[#DFFF00] text-[#1A1A1A] neo-shadow ring-2 ring-[#1A1A1A] -translate-y-0.5'
                                : 'bg-white hover:bg-[#FAF8F5] neo-shadow-sm text-[#1A1A1A]'
                            } ${wrongPair && isSelected ? 'bg-[#FFD1DC] border-rose-500 animate-shake' : ''}`}
                          >
                            {item.ru}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="text-center text-xs text-[#1A1A1A]/50 font-mono-code">
                    Соединено {matchedIds.length} из {matchEnglishCards.length} пар
                  </div>
                </div>
              )}

              {/* ──────────────── MODE: SIMPLIFIED ANKI FLASHCARDS ──────────────── */}
              {activeMode === 'anki' && currentWord && (
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="inline-flex items-center gap-1.5 bg-[#DFFF00] text-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-3">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Интервальные флеш-карточки памяти
                    </div>
                    <h3 className="font-serif-headline text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
                      Повторение слов
                    </h3>
                  </div>

                  {/* Flashcard Box */}
                  <div
                    onClick={() => setIsAnkiFlipped(!isAnkiFlipped)}
                    className="bg-white neo-border rounded-3xl p-6 sm:p-10 neo-shadow cursor-pointer transition-all hover:border-[#1A1A1A] relative min-h-[240px] flex flex-col justify-between select-none"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider bg-[#F6F5EE] px-2.5 py-1 rounded-full neo-border-thin text-[#1A1A1A]">
                        {currentWord.cat || 'Общий словарь'}
                      </span>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          speakPhrase(currentWord.en, { voiceName: currentVoiceName });
                        }}
                        className="p-2 rounded-xl bg-[#FAF8F5] neo-border-thin hover:bg-[#DFFF00] text-[#1A1A1A] transition-colors"
                        title="Произнести"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-center py-6">
                      <div className="font-serif-headline text-3xl sm:text-4xl font-bold tracking-tight text-[#1A1A1A] mb-3">
                        {currentWord.en}
                      </div>

                      {isAnkiFlipped ? (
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
                          <span>Нажмите на карточку, чтобы открыть перевод</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#1A1A1A]/50 pt-2 border-t border-[#1A1A1A]/5">
                      <span>Карточка {currentIndex + 1} из {pool.length}</span>
                      <span>Интервал: {getWordSRS(currentWord).intervalDays || 0} дн.</span>
                    </div>
                  </div>

                  {/* Clean 2-action control (Auto SRS) */}
                  {isAnkiFlipped ? (
                    <div className="grid grid-cols-2 gap-3 animate-fadeIn">
                      <button
                        type="button"
                        onClick={() => handleAnkiSimpleNext(false)}
                        className="p-4 rounded-2xl neo-border bg-[#FFD1DC] text-rose-950 font-extrabold text-xs uppercase tracking-wider neo-shadow-sm hover:scale-102 transition-transform cursor-pointer text-center"
                      >
                        🔄 Повторить ещё раз (1 дн.)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAnkiSimpleNext(true)}
                        className="p-4 rounded-2xl neo-border bg-[#DFFF00] text-[#1A1A1A] font-extrabold text-xs uppercase tracking-wider neo-shadow hover:scale-102 transition-transform cursor-pointer text-center"
                      >
                        ✅ Помню! (Следующий интервал)
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={() => setIsAnkiFlipped(true)}
                        className="neo-btn w-full max-w-sm py-3.5 bg-[#DFFF00] text-[#1A1A1A] font-extrabold text-xs uppercase tracking-wider rounded-2xl neo-shadow cursor-pointer flex items-center justify-center gap-2"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>Показать перевод</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ──────────────── MODE: TALK 60 SEC ──────────────── */}
              {activeMode === 'talk' && currentWord && (
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="inline-flex items-center gap-1.5 bg-[#E3D7FF] text-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-3">
                      <Mic className="w-3.5 h-3.5" />
                      Разговорная практика 60 секунд
                    </div>
                    <h3 className="font-serif-headline text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
                      Говорите вслух на английском
                    </h3>
                  </div>

                  <div className="bg-white neo-border rounded-3xl p-6 sm:p-8 neo-shadow text-center space-y-4">
                    <div className="font-serif-headline text-3xl font-bold text-[#1A1A1A]">
                      {currentWord.en}
                    </div>
                    <div className="text-sm text-[#1A1A1A]/70 italic">
                      «{currentWord.ru}»
                    </div>

                    <div className="p-4 bg-[#FAF8F5] neo-border-thin rounded-2xl text-left space-y-1">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#1A1A1A]/50">
                        {activePrompt.title}:
                      </div>
                      <div className="text-sm font-bold text-[#1A1A1A]">
                        {activePrompt.prompt}
                      </div>
                      <div className="text-xs text-[#1A1A1A]/60 italic">
                        Совет: {activePrompt.tip}
                      </div>
                    </div>

                    {/* Timer */}
                    <div className="py-4">
                      <div className="text-4xl font-mono-code font-bold text-[#1A1A1A] mb-3">
                        00:{talkSeconds < 10 ? `0${talkSeconds}` : talkSeconds}
                      </div>
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => setIsTimerRunning(!isTimerRunning)}
                          className={`neo-btn px-6 py-3 rounded-2xl font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 neo-shadow cursor-pointer ${
                            isTimerRunning ? 'bg-[#FFD1DC] text-rose-950' : 'bg-[#DFFF00] text-[#1A1A1A]'
                          }`}
                        >
                          {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          <span>{isTimerRunning ? 'Пауза' : 'Старт таймера'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleNextWord}
                          className="neo-btn px-5 py-3 bg-[#FAF8F5] text-[#1A1A1A] font-extrabold text-xs uppercase tracking-wider rounded-2xl neo-border-thin hover:bg-white cursor-pointer"
                        >
                          Следующая фраза →
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
