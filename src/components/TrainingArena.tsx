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
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ExerciseType, WordEntry, Category } from '../types';
import {
  speakPhrase,
  getAvailableEnglishVoices,
  getPreferredVoice,
  setPreferredVoice,
} from '../lib/speech';
import { SmileyIcon } from './SmileyIcon';

interface TrainingArenaProps {
  words: WordEntry[];
  categories: Category[];
  initialMode?: ExerciseType;
  onClose: () => void;
  titlePrefix?: string;
}

// Upgraded general, intuitive and engaging speaking tasks requested by user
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
  {
    title: 'Give Advice',
    prompt: 'Use this phrase to give friendly advice to someone facing a challenge.',
    tip: '"If you ever find yourself in this situation, remember to..."',
    badgeBg: 'bg-[#FDE2E4]',
  },
  {
    title: '3 Real-Life Situations',
    prompt: 'Name 3 realistic real-life situations where you would naturally use this.',
    tip: 'At work, at a restaurant, talking with friends, or traveling.',
    badgeBg: 'bg-[#DFFF00]',
  },
];

export const TrainingArena: React.FC<TrainingArenaProps> = ({
  words,
  categories,
  initialMode = 'listen',
  onClose,
  titlePrefix = 'Vocabulary Workout',
}) => {
  const [activeMode, setActiveMode] = useState<ExerciseType>(initialMode);
  const [selectedCat, setSelectedCat] = useState<string>('All');
  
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

  // Current session pool filtered by category
  const pool = useMemo(() => {
    if (selectedCat === 'All') return words;
    return words.filter(w => (w.cat || 'General') === selectedCat);
  }, [words, selectedCat]);

  // Exercise State: Current item index
  const [currentIndex, setCurrentIndex] = useState(0);
  const [shuffledPool, setShuffledPool] = useState<WordEntry[]>([]);
  
  // Listen & Write / Translate input state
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

  // Initialize and shuffle pool whenever category or words change
  useEffect(() => {
    if (pool.length > 0) {
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      setShuffledPool(shuffled);
      setCurrentIndex(0);
      resetQuestionState();
    }
  }, [pool]);

  // Setup match mode cards
  useEffect(() => {
    if (activeMode === 'match' && pool.length > 0) {
      initMatchGame();
    }
  }, [activeMode, pool]);

  const initMatchGame = () => {
    const sample = [...pool].sort(() => Math.random() - 0.5).slice(0, 6);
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
    setTalkSeconds(60);
    setIsTimerRunning(false);
    if (timerRef.current) clearInterval(timerRef.current);
    setPromptIndex(Math.floor(Math.random() * TALK_PROMPTS.length));
  };

  // Auto-play pronunciation in Listen mode when word changes
  useEffect(() => {
    if (activeMode === 'listen' && currentWord) {
      const t = setTimeout(() => {
        speakPhrase(currentWord.en, { voiceName: currentVoiceName });
      }, 250);
      return () => clearTimeout(t);
    }
  }, [activeMode, currentIndex, currentWord, currentVoiceName]);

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

  // Check Answer Handler for Listen and Translate modes
  const handleCheck = () => {
    if (!currentWord || !userInput.trim()) return;

    const normalizedUser = userInput.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '');
    const normalizedTarget = currentWord.en.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '');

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
      if (nextAttempts >= 3) {
        setShowAnswer(true);
      }
    }
  };

  const handleNextWord = () => {
    if (currentIndex < shuffledPool.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      // reshuffle
      const reshuffled = [...pool].sort(() => Math.random() - 0.5);
      setShuffledPool(reshuffled);
      setCurrentIndex(0);
    }
    resetQuestionState();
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
          confetti({ particleCount: 70, spread: 80, origin: { y: 0.5 } });
        } catch {}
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

  // Unique categories in the current word list
  const availableCategories = useMemo(() => {
    const list = Array.from(new Set(words.map(w => w.cat || 'General')));
    return ['All', ...list];
  }, [words]);

  const activePrompt = TALK_PROMPTS[promptIndex] || TALK_PROMPTS[0];

  return (
    <div className="fixed inset-0 z-50 bg-[#1A1A1A]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-[#FAF8F5] neo-border rounded-3xl w-full max-w-2xl neo-shadow-lg overflow-hidden my-auto animate-fadeIn">
        {/* Top Header */}
        <div className="bg-[#1A1A1A] text-white px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#DFFF00] neo-border flex items-center justify-center text-[#1A1A1A] shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif-headline text-xl font-bold tracking-tight text-white truncate">
                {titlePrefix}
              </h2>
              <p className="text-[11px] uppercase tracking-widest text-white/60 font-semibold whitespace-nowrap">
                Interactive Phrase Training
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Voiceover Quick Selector */}
            {availableVoices.length > 0 && (
              <div className="hidden sm:flex items-center gap-1 bg-white/10 px-2.5 py-1 rounded-xl text-xs text-white">
                <Volume2 className="w-3.5 h-3.5 text-[#DFFF00] shrink-0" />
                <select
                  value={currentVoiceName}
                  onChange={e => handleVoiceChange(e.target.value)}
                  className="bg-transparent text-xs text-white focus:outline-none cursor-pointer max-w-[120px] truncate"
                  title="Choose voiceover style"
                >
                  {availableVoices.map(v => (
                    <option key={v.name} value={v.name} className="bg-[#1A1A1A] text-white">
                      {v.name.replace(/Google|Microsoft|Apple|Desktop|Natural/gi, '').trim() || v.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-1 bg-white/10 px-3 py-1 rounded-full text-xs font-mono-code text-[#DFFF00] whitespace-nowrap shrink-0">
              <Award className="w-3.5 h-3.5" />
              <span>Streak: {streak}</span>
            </div>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors shrink-0"
              title="Close Workout"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="bg-white border-b border-[#1A1A1A]/15 px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'listen' as ExerciseType, label: 'Listen & Spell', bg: 'bg-[#FFD1DC]' },
              { id: 'write' as ExerciseType, label: 'Translate Recall', bg: 'bg-[#FEF9C3]' },
              { id: 'match' as ExerciseType, label: 'Match Connect', bg: 'bg-[#C7F9CC]' },
              { id: 'talk' as ExerciseType, label: '1-Min Talk', bg: 'bg-[#E3D7FF]' },
            ].map(m => {
              const isActive = activeMode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    setActiveMode(m.id);
                    resetQuestionState();
                  }}
                  className={`whitespace-nowrap shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-wider neo-border-thin transition-all ${
                    isActive
                      ? `${m.bg} text-[#1A1A1A] neo-shadow-sm -translate-y-0.5`
                      : 'bg-[#FAF8F5] text-[#1A1A1A]/60 hover:text-[#1A1A1A]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-mono-code text-[#1A1A1A]/60 whitespace-nowrap shrink-0">
            {pool.length} phrases loaded
          </span>
        </div>

        {/* Category Filter Bar */}
        <div className="bg-[#F6F5EE] px-6 py-2.5 border-b border-[#1A1A1A]/10 flex items-center gap-2 overflow-x-auto">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#1A1A1A]/50 shrink-0 flex items-center gap-1 whitespace-nowrap">
            <Layers className="w-3 h-3" />
            Deck Category:
          </span>
          {availableCategories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCat(cat)}
              className={`whitespace-nowrap shrink-0 inline-flex items-center text-[11px] font-bold px-3 py-1 rounded-full neo-border-thin transition-all ${
                selectedCat === cat
                  ? 'bg-[#1A1A1A] text-[#DFFF00]'
                  : 'bg-white text-[#1A1A1A]/70 hover:bg-[#FAF8F5]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Main Workout Body */}
        <div className="p-6 sm:p-8">
          {pool.length === 0 ? (
            <div className="text-center py-12">
              <SmileyIcon size={48} color="#FFD1DC" className="mx-auto mb-3" />
              <h3 className="font-serif-headline text-2xl font-bold mb-2">No phrases in this deck</h3>
              <p className="text-sm text-[#1A1A1A]/60 max-w-sm mx-auto mb-6">
                Add vocabulary cards first or switch to "All" categories to begin training.
              </p>
              <button
                onClick={onClose}
                className="neo-btn px-6 py-2.5 rounded-xl bg-[#DFFF00] text-[#1A1A1A] font-bold text-sm"
              >
                Return to Dashboard
              </button>
            </div>
          ) : (
            <>
              {/* ──────────────── MODE 1: LISTEN & SPELL ──────────────── */}
              {activeMode === 'listen' && currentWord && (
                <div>
                  <div className="text-center mb-6">
                    <div className="inline-flex items-center gap-1.5 bg-[#FFD1DC] text-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-3 whitespace-nowrap">
                      <Volume2 className="w-3.5 h-3.5" />
                      Listen & Spell Drill
                    </div>
                    <h3 className="font-serif-headline text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
                      Type what you hear
                    </h3>
                    <div className="mt-2 flex items-center justify-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 bg-white px-2.5 py-0.5 rounded-full neo-border-thin whitespace-nowrap">
                        Category: {currentWord.cat || 'General'}
                      </span>
                    </div>
                  </div>

                  {/* Big Audio Play Button */}
                  <div className="bg-white neo-border rounded-2xl p-8 text-center neo-shadow-sm mb-6">
                    <button
                      type="button"
                      onClick={() => speakPhrase(currentWord.en, { voiceName: currentVoiceName })}
                      className="neo-btn w-20 h-20 rounded-2xl bg-[#DFFF00] text-[#1A1A1A] mx-auto flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
                      title="Play Pronunciation"
                    >
                      <Volume2 className="w-10 h-10" />
                    </button>
                    <p className="text-xs uppercase font-bold tracking-wider text-[#1A1A1A]/60 mt-3">
                      Click to replay natural voiceover
                    </p>
                  </div>

                  {/* Input Box */}
                  <div className="space-y-3 mb-6">
                    <input
                      type="text"
                      value={userInput}
                      onChange={e => {
                        setUserInput(e.target.value);
                        if (feedback !== 'idle') setFeedback('idle');
                      }}
                      onKeyDown={e => e.key === 'Enter' && handleCheck()}
                      placeholder="Type the full English phrase..."
                      autoFocus
                      className={`w-full text-center text-lg sm:text-xl font-bold p-4 rounded-xl neo-border focus:outline-none transition-all ${
                        feedback === 'correct'
                          ? 'bg-[#C7F9CC] border-emerald-800 text-emerald-900'
                          : feedback === 'wrong'
                          ? 'bg-[#FFD1DC] border-rose-800 text-rose-900'
                          : 'bg-white text-[#1A1A1A] focus:ring-2 focus:ring-[#DFFF00]'
                      }`}
                    />

                    {/* Feedback Messages */}
                    {feedback === 'correct' && (
                      <div className="p-3 bg-[#C7F9CC] neo-border-thin rounded-xl text-center text-sm font-bold text-emerald-900 flex items-center justify-center gap-2">
                        <Check className="w-4 h-4" />
                        <span>Spot on! That is correct.</span>
                      </div>
                    )}

                    {feedback === 'wrong' && (
                      <div className="p-3 bg-[#FFD1DC] neo-border-thin rounded-xl text-center text-xs font-bold text-rose-900">
                        Try again ({3 - attempts > 0 ? `${3 - attempts} tries left` : 'Answer revealed below'})
                      </div>
                    )}

                    {showAnswer && (
                      <div className="p-4 bg-[#FEF9C3] neo-border rounded-xl text-center">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-[#1A1A1A]/60 block mb-1">
                          Correct Phrase:
                        </span>
                        <span className="text-xl font-extrabold text-[#1A1A1A] block">
                          {currentWord.en}
                        </span>
                        <span className="text-sm font-serif italic text-[#1A1A1A]/80 mt-1 block">
                          {currentWord.ru}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-3">
                    {feedback !== 'correct' && (
                      <button
                        onClick={handleCheck}
                        disabled={!userInput.trim()}
                        className="neo-btn flex-1 py-3 bg-[#DFFF00] font-bold text-sm text-[#1A1A1A] rounded-xl flex items-center justify-center gap-2"
                      >
                        <Check className="w-4 h-4" />
                        Check Answer
                      </button>
                    )}
                    <button
                      onClick={handleNextWord}
                      className="neo-btn flex-1 py-3 bg-white font-bold text-sm text-[#1A1A1A] rounded-xl flex items-center justify-center gap-2 hover:bg-[#FAF8F5]"
                    >
                      <span>Next Phrase</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* ──────────────── MODE 2: TRANSLATE / ACTIVE RECALL ──────────────── */}
              {activeMode === 'write' && currentWord && (
                <div>
                  <div className="text-center mb-6">
                    <div className="inline-flex items-center gap-1.5 bg-[#FEF9C3] text-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-3 whitespace-nowrap">
                      <Sparkles className="w-3.5 h-3.5" />
                      Translate & Recall
                    </div>
                    <h3 className="font-serif-headline text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
                      Recall the English Phrase
                    </h3>
                  </div>

                  {/* Russian Prompt Card */}
                  <div className="bg-white neo-border rounded-2xl p-8 text-center neo-shadow-sm mb-6">
                    <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#1A1A1A]/50 block mb-2">
                      Russian Meaning:
                    </span>
                    <h2 className="font-serif-headline text-3xl sm:text-4xl font-bold text-[#1A1A1A] italic tracking-tight">
                      "{currentWord.ru}"
                    </h2>
                    <span className="inline-block mt-3 text-xs bg-[#FAF8F5] neo-border-thin px-3 py-1 rounded-full text-[#1A1A1A]/70 font-semibold whitespace-nowrap">
                      Category: {currentWord.cat || 'General'}
                    </span>
                  </div>

                  {/* English Input */}
                  <div className="space-y-3 mb-6">
                    <input
                      type="text"
                      value={userInput}
                      onChange={e => {
                        setUserInput(e.target.value);
                        if (feedback !== 'idle') setFeedback('idle');
                      }}
                      onKeyDown={e => e.key === 'Enter' && handleCheck()}
                      placeholder="Type the English expression..."
                      autoFocus
                      className={`w-full text-center text-lg sm:text-xl font-bold p-4 rounded-xl neo-border focus:outline-none transition-all ${
                        feedback === 'correct'
                          ? 'bg-[#C7F9CC] border-emerald-800 text-emerald-900'
                          : feedback === 'wrong'
                          ? 'bg-[#FFD1DC] border-rose-800 text-rose-900'
                          : 'bg-white text-[#1A1A1A] focus:ring-2 focus:ring-[#DFFF00]'
                      }`}
                    />

                    {feedback === 'correct' && (
                      <div className="p-3 bg-[#C7F9CC] neo-border-thin rounded-xl text-center text-sm font-bold text-emerald-900 flex items-center justify-center gap-2">
                        <Check className="w-4 h-4" />
                        <span>Brilliant! Full points.</span>
                      </div>
                    )}

                    {feedback === 'wrong' && (
                      <div className="p-3 bg-[#FFD1DC] neo-border-thin rounded-xl text-center text-xs font-bold text-rose-900">
                        Incorrect. ({3 - attempts > 0 ? `${3 - attempts} tries remaining` : 'Answer revealed'})
                      </div>
                    )}

                    {showAnswer && (
                      <div className="p-4 bg-[#FEF9C3] neo-border rounded-xl text-center">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-[#1A1A1A]/60 block mb-1">
                          Correct Phrase:
                        </span>
                        <div className="flex items-center justify-center gap-2">
                          <span className="text-xl font-extrabold text-[#1A1A1A]">
                            {currentWord.en}
                          </span>
                          <button
                            onClick={() => speakPhrase(currentWord.en, { voiceName: currentVoiceName })}
                            className="p-1.5 rounded-lg hover:bg-[#DFFF00] text-[#1A1A1A] transition-colors"
                            title="Listen"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-3">
                    {feedback !== 'correct' && (
                      <button
                        onClick={handleCheck}
                        disabled={!userInput.trim()}
                        className="neo-btn flex-1 py-3 bg-[#DFFF00] font-bold text-sm text-[#1A1A1A] rounded-xl flex items-center justify-center gap-2"
                      >
                        <Check className="w-4 h-4" />
                        Check Answer
                      </button>
                    )}
                    <button
                      onClick={handleNextWord}
                      className="neo-btn flex-1 py-3 bg-white font-bold text-sm text-[#1A1A1A] rounded-xl flex items-center justify-center gap-2 hover:bg-[#FAF8F5]"
                    >
                      <span>Next Word</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* ──────────────── MODE 3: MATCH & CONNECT ──────────────── */}
              {activeMode === 'match' && (
                <div>
                  <div className="text-center mb-5">
                    <div className="inline-flex items-center gap-1.5 bg-[#C7F9CC] text-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-2 whitespace-nowrap">
                      <Sparkles className="w-3.5 h-3.5" />
                      Match & Connect
                    </div>
                    <h3 className="font-serif-headline text-2xl font-bold text-[#1A1A1A]">
                      Pair English Phrases with Russian Meanings
                    </h3>
                    <p className="text-xs text-[#1A1A1A]/60 mt-1">
                      Tap one card from each column to link them together
                    </p>
                  </div>

                  {/* Matching Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    {/* Left Column: English Phrases */}
                    <div className="space-y-2.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 px-1 whitespace-nowrap">
                        English Expressions:
                      </div>
                      {matchEnglishCards.map(item => {
                        const isMatched = matchedIds.includes(item.id);
                        const isSelected = selectedEnglishId === item.id;
                        return (
                          <button
                            key={item.id}
                            disabled={isMatched}
                            onClick={() => handleEnglishTileClick(item.id)}
                            className={`w-full text-left p-3.5 rounded-xl neo-border font-bold text-sm transition-all select-none ${
                              isMatched
                                ? 'bg-[#C7F9CC] text-emerald-900 border-emerald-700 opacity-60 cursor-default line-through'
                                : isSelected
                                ? 'bg-[#DFFF00] text-[#1A1A1A] neo-shadow scale-102 ring-2 ring-[#1A1A1A]'
                                : wrongPair && isSelected
                                ? 'bg-[#FFD1DC] text-rose-900 border-rose-700 animate-shake'
                                : 'bg-white hover:bg-[#FAF8F5] text-[#1A1A1A] neo-shadow-sm'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="leading-snug">{item.en}</span>
                              {isMatched && <Check className="w-4 h-4 text-emerald-800 shrink-0" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Right Column: Russian Meanings */}
                    <div className="space-y-2.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 px-1 whitespace-nowrap">
                        Russian Meanings:
                      </div>
                      {matchRussianCards.map(item => {
                        const isMatched = matchedIds.includes(item.id);
                        const isSelected = selectedRussianId === item.id;
                        return (
                          <button
                            key={item.id}
                            disabled={isMatched}
                            onClick={() => handleRussianTileClick(item.id)}
                            className={`w-full text-left p-3.5 rounded-xl neo-border font-serif text-sm italic transition-all select-none ${
                              isMatched
                                ? 'bg-[#C7F9CC] text-emerald-900 border-emerald-700 opacity-60 cursor-default line-through'
                                : isSelected
                                ? 'bg-[#DFFF00] text-[#1A1A1A] neo-shadow scale-102 ring-2 ring-[#1A1A1A]'
                                : wrongPair && isSelected
                                ? 'bg-[#FFD1DC] text-rose-900 border-rose-700 animate-shake'
                                : 'bg-white hover:bg-[#FAF8F5] text-[#1A1A1A] neo-shadow-sm'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-base not-italic leading-snug">{item.ru}</span>
                              {isMatched && <Check className="w-4 h-4 text-emerald-800 shrink-0" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Match Completion state */}
                  {matchedIds.length === matchEnglishCards.length && matchEnglishCards.length > 0 && (
                    <div className="p-4 bg-[#C7F9CC] neo-border rounded-xl text-center mb-6 animate-fadeIn">
                      <div className="flex items-center justify-center gap-2 text-emerald-900 font-extrabold text-base mb-1">
                        <Sparkles className="w-5 h-5 text-emerald-900" />
                        <span>Outstanding! All pairs matched.</span>
                      </div>
                      <p className="text-xs text-emerald-800">
                        You have conquered this connector round!
                      </p>
                    </div>
                  )}

                  {/* Reset/New Round Action */}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={initMatchGame}
                      className="neo-btn flex-1 py-3 bg-[#DFFF00] font-bold text-sm text-[#1A1A1A] rounded-xl flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Shuffle New Pairs
                    </button>
                  </div>
                </div>
              )}

              {/* ──────────────── MODE 4: 1-MINUTE GENERAL SPEAKING SPRINT ──────────────── */}
              {activeMode === 'talk' && currentWord && (
                <div>
                  <div className="text-center mb-5">
                    <div className="inline-flex items-center gap-1.5 bg-[#E3D7FF] text-[#1A1A1A] text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full neo-border-thin mb-2 whitespace-nowrap">
                      <Mic className="w-3.5 h-3.5" />
                      1-Minute Fluency Sprint
                    </div>
                    <h3 className="font-serif-headline text-2xl font-bold text-[#1A1A1A]">
                      Speak on the Target Phrase
                    </h3>
                  </div>

                  {/* Target Phrase Box */}
                  <div className="bg-white neo-border rounded-2xl p-6 text-center neo-shadow-sm mb-4">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-[#1A1A1A]/50 block mb-1">
                      Active Target Phrase:
                    </span>
                    <div className="flex items-center justify-center gap-3">
                      <h2 className="font-serif-headline text-3xl sm:text-4xl font-bold text-[#1A1A1A]">
                        {currentWord.en}
                      </h2>
                      <button
                        type="button"
                        onClick={() => speakPhrase(currentWord.en, { voiceName: currentVoiceName })}
                        className="p-2 rounded-xl bg-[#DFFF00] neo-border-thin hover:scale-105 transition-transform"
                        title="Hear pronunciation"
                      >
                        <Volume2 className="w-4 h-4 text-[#1A1A1A]" />
                      </button>
                    </div>
                    <p className="text-base font-serif italic text-[#1A1A1A]/75 mt-1.5">
                      "{currentWord.ru}"
                    </p>
                  </div>

                  {/* Speaking Challenge Mission Box (Upgraded with General & Easy Tasks) */}
                  <div className="bg-[#FAF8F5] neo-border rounded-2xl p-5 mb-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-extrabold uppercase tracking-wider ${activePrompt.badgeBg} text-[#1A1A1A] px-2.5 py-0.5 rounded-full neo-border-thin whitespace-nowrap`}>
                          Task: {activePrompt.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPromptIndex((promptIndex + 1) % TALK_PROMPTS.length)}
                        className="neo-btn text-xs font-bold bg-white text-[#1A1A1A] px-2.5 py-1 rounded-lg neo-border-thin flex items-center gap-1 hover:bg-[#DFFF00] transition-colors"
                        title="Switch to another easy task"
                      >
                        <Shuffle className="w-3 h-3" />
                        <span>Switch Task</span>
                      </button>
                    </div>

                    <div className="bg-white neo-border-thin rounded-xl p-4">
                      <p className="text-base sm:text-lg font-bold text-[#1A1A1A] leading-snug">
                        {activePrompt.prompt}
                      </p>
                      <p className="text-xs text-[#1A1A1A]/60 font-medium mt-1.5">
                        Tip: {activePrompt.tip}
                      </p>
                    </div>

                    {/* Quick Task Selection Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1A1A1A]/50 mr-1">
                        Choose Task:
                      </span>
                      {TALK_PROMPTS.map((p, idx) => (
                        <button
                          key={p.title}
                          type="button"
                          onClick={() => setPromptIndex(idx)}
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg transition-all whitespace-nowrap ${
                            promptIndex === idx
                              ? 'bg-[#1A1A1A] text-white neo-shadow-sm'
                              : 'bg-white neo-border-thin text-[#1A1A1A]/70 hover:bg-[#F6F5EE]'
                          }`}
                        >
                          {p.title}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 60-Second Timer Display */}
                  <div className="bg-white neo-border rounded-2xl p-6 text-center neo-shadow-sm mb-6 flex flex-col items-center justify-center">
                    <div className="flex items-center gap-2 text-[11px] uppercase font-bold tracking-wider text-[#1A1A1A]/60 mb-2">
                      <Clock className="w-4 h-4" />
                      <span>Countdown Timer</span>
                    </div>

                    <div
                      className={`font-mono-code text-5xl sm:text-6xl font-extrabold tracking-tight ${
                        talkSeconds <= 10 && talkSeconds > 0
                          ? 'text-rose-600 animate-pulse'
                          : talkSeconds === 0
                          ? 'text-emerald-600'
                          : 'text-[#1A1A1A]'
                      }`}
                    >
                      00:{String(talkSeconds).padStart(2, '0')}
                    </div>

                    <div className="flex items-center gap-3 mt-4">
                      <button
                        onClick={() => setIsTimerRunning(!isTimerRunning)}
                        className={`neo-btn px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 ${
                          isTimerRunning ? 'bg-[#FFD1DC] text-[#1A1A1A]' : 'bg-[#DFFF00] text-[#1A1A1A]'
                        }`}
                      >
                        {isTimerRunning ? (
                          <>
                            <Pause className="w-4 h-4" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4" />
                            <span>{talkSeconds === 60 ? 'Start Timer' : 'Resume'}</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          setIsTimerRunning(false);
                          setTalkSeconds(60);
                        }}
                        className="neo-btn px-4 py-2.5 rounded-xl bg-white text-[#1A1A1A] font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#FAF8F5]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>

                  {/* Next Phrase Button */}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleNextWord}
                      className="neo-btn w-full py-3 bg-[#DFFF00] font-bold text-sm text-[#1A1A1A] rounded-xl flex items-center justify-center gap-2"
                    >
                      <span>New Target Phrase</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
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

