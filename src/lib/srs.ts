import { WordEntry, SRSData, StreakData } from '../types';

export const SRS_INTERVAL_LADDER = [1, 3, 7, 10, 14, 30, 60, 120];

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Returns formatted YYYY-MM-DD for local date
 */
export function getTodayDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Initializes or normalizes SRS data for a word entry.
 */
export function getWordSRS(word: WordEntry): SRSData {
  if (word.srs) {
    return word.srs;
  }

  // Default state for words without prior SRS history
  return {
    stage: 0,
    intervalDays: 0,
    nextReviewDate: Date.now() - 1000, // Due immediately for initial learning
    lastReviewDate: undefined,
    repetitions: 0,
    easeFactor: 2.5,
    lapses: 0,
  };
}

/**
 * Checks if a word is due for review today.
 */
export function isWordDueForReview(word: WordEntry): boolean {
  const srs = getWordSRS(word);
  if (srs.stage === 0) return true; // Brand new words are ready to learn
  return srs.nextReviewDate <= Date.now();
}

/**
 * Calculates human-readable status for a word in Spaced Repetition.
 */
export function getSRSStatus(word: WordEntry): {
  isDue: boolean;
  stage: number;
  intervalDays: number;
  label: string;
  nextDueText: string;
  badgeColor: string;
} {
  const srs = getWordSRS(word);
  const now = Date.now();
  const isDue = srs.stage === 0 || srs.nextReviewDate <= now;

  let nextDueText = '';
  if (srs.stage === 0) {
    nextDueText = 'Новое слово';
  } else if (isDue) {
    nextDueText = 'Пора повторить!';
  } else {
    const diffMs = srs.nextReviewDate - now;
    const diffDays = Math.ceil(diffMs / ONE_DAY_MS);
    if (diffDays <= 1) {
      nextDueText = 'Завтра';
    } else {
      nextDueText = `через ${diffDays} дн.`;
    }
  }

  let label = 'Новое';
  let badgeColor = '#FEF9C3'; // yellow

  if (srs.stage === 0) {
    label = 'Новое';
    badgeColor = '#FEF9C3';
  } else if (isDue) {
    label = 'Повторить';
    badgeColor = '#FFD1DC'; // pink / alert
  } else if (srs.intervalDays >= 14) {
    label = `Усвоено (${srs.intervalDays} дн)`;
    badgeColor = '#C7F9CC'; // green
  } else {
    label = `${srs.intervalDays} дн интервал`;
    badgeColor = '#E3D7FF'; // lavender
  }

  return {
    isDue,
    stage: srs.stage,
    intervalDays: srs.intervalDays,
    label,
    nextDueText,
    badgeColor,
  };
}

/**
 * Automatically advances or resets a word's SRS level (Anki Spaced Repetition)
 * Stage ladder: 0 (new) -> 1 (1d) -> 2 (3d) -> 3 (7d) -> 4 (10d) -> 5 (14d) -> 6 (30d) -> 7 (60d) -> 8 (120d)
 */
export function advanceWordSRS(word: WordEntry, success: boolean = true): WordEntry {
  const currentSRS = getWordSRS(word);
  const now = Date.now();

  let nextStage: number;
  let intervalDays: number;

  if (success) {
    nextStage = Math.min(currentSRS.stage + 1, SRS_INTERVAL_LADDER.length);
    const ladderIdx = Math.max(0, Math.min(nextStage - 1, SRS_INTERVAL_LADDER.length - 1));
    intervalDays = SRS_INTERVAL_LADDER[ladderIdx];
  } else {
    // On mistake, step down to 1-day interval
    nextStage = 1;
    intervalDays = 1;
  }

  const updatedSRS: SRSData = {
    stage: nextStage,
    intervalDays,
    nextReviewDate: now + intervalDays * ONE_DAY_MS,
    lastReviewDate: now,
    repetitions: currentSRS.repetitions + 1,
    easeFactor: currentSRS.easeFactor,
    lapses: success ? currentSRS.lapses : currentSRS.lapses + 1,
  };

  return {
    ...word,
    mastered: intervalDays >= 14,
    srs: updatedSRS,
  };
}

/**
 * Selects exactly the 7 priority words for today's workout:
 * 1. Words due for review today (oldest due first)
 * 2. Words in early learning stages
 * 3. Any remaining words from the student's vocabulary
 */
export function getDaily7Words(studentWords: WordEntry[], dailyCompletedIds: string[] = []): WordEntry[] {
  if (!studentWords || studentWords.length === 0) return [];

  const completedSet = new Set(dailyCompletedIds);

  // Group 1: Due words not yet reviewed today
  const dueNotDone = studentWords
    .filter(w => !completedSet.has(w.id) && isWordDueForReview(w))
    .sort((a, b) => {
      const srsA = getWordSRS(a);
      const srsB = getWordSRS(b);
      return srsA.nextReviewDate - srsB.nextReviewDate;
    });

  if (dueNotDone.length >= 7) {
    return dueNotDone.slice(0, 7);
  }

  const result: WordEntry[] = [...dueNotDone];
  const chosenIds = new Set(result.map(w => w.id));

  // Group 2: Words currently in learning stage (1-10 days) not yet in result
  const learningNotDone = studentWords
    .filter(w => !chosenIds.has(w.id) && !completedSet.has(w.id) && getWordSRS(w).stage > 0)
    .sort((a, b) => getWordSRS(a).stage - getWordSRS(b).stage);

  for (const w of learningNotDone) {
    if (result.length >= 7) break;
    result.push(w);
    chosenIds.add(w.id);
  }

  // Group 3: Other available words
  const remainingNotDone = studentWords.filter(
    w => !chosenIds.has(w.id) && !completedSet.has(w.id)
  );

  for (const w of remainingNotDone) {
    if (result.length >= 7) break;
    result.push(w);
    chosenIds.add(w.id);
  }

  // If still less than 7 (e.g. user already completed some today), fill with other words
  if (result.length < 7) {
    const alreadyDone = studentWords.filter(w => !chosenIds.has(w.id));
    for (const w of alreadyDone) {
      if (result.length >= 7) break;
      result.push(w);
      chosenIds.add(w.id);
    }
  }

  return result.slice(0, 7);
}

/* ──────────────── STREAK & DUOLINGO-STYLE ACTIVITY TRACKER ──────────────── */

const STREAK_STORAGE_PREFIX = 'vocup_streak_';

export function getStoredStreakData(studentId: string): StreakData {
  const defaultStreak: StreakData = {
    currentStreak: 1,
    bestStreak: 1,
    lastCompletedDateString: '',
    historyDays: {},
    dailyCompletedWordIds: [],
    xp: 0,
    notificationsEnabled: false,
  };

  try {
    const key = `${STREAK_STORAGE_PREFIX}${studentId || 'default'}`;
    const raw = localStorage.getItem(key);
    if (!raw) {
      // Seed initial active state for great onboarding
      const today = getTodayDateString();
      const yesterday = new Date(Date.now() - ONE_DAY_MS);
      const yDay = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
      
      const seeded: StreakData = {
        currentStreak: 1,
        bestStreak: 3,
        lastCompletedDateString: yDay,
        historyDays: { [yDay]: true },
        dailyCompletedWordIds: [],
        xp: 120,
        notificationsEnabled: false,
      };
      localStorage.setItem(key, JSON.stringify(seeded));
      return seeded;
    }
    const parsed: StreakData = JSON.parse(raw);
    
    // Check if dailyCompletedWordIds should reset because it's a new calendar day
    const today = getTodayDateString();
    if (parsed.lastCompletedDateString !== today && !parsed.historyDays[today]) {
      // Different day: clear today's completed word IDs buffer
      parsed.dailyCompletedWordIds = [];
    }
    
    return parsed;
  } catch {
    return defaultStreak;
  }
}

export function saveStoredStreakData(studentId: string, data: StreakData): void {
  try {
    const key = `${STREAK_STORAGE_PREFIX}${studentId || 'default'}`;
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Records completion of the Daily 7 Workout and calculates streak & XP
 */
export function recordDailyWorkoutCompletion(
  studentId: string,
  completedWordIds: string[]
): { streakData: StreakData; streakIncreased: boolean; xpEarned: number } {
  const current = getStoredStreakData(studentId);
  const today = getTodayDateString();

  const isFirstCompletionToday = !current.historyDays[today];
  const newHistory = { ...current.historyDays, [today]: true };

  // Calculate streak continuity
  let newStreak = current.currentStreak;
  let streakIncreased = false;

  if (isFirstCompletionToday) {
    const yesterday = new Date(Date.now() - ONE_DAY_MS);
    const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

    if (current.lastCompletedDateString === yStr) {
      newStreak = current.currentStreak + 1;
      streakIncreased = true;
    } else if (current.lastCompletedDateString === today) {
      newStreak = current.currentStreak;
    } else {
      // Missed a day: start fresh from 1
      newStreak = 1;
      streakIncreased = true;
    }
  }

  const bestStreak = Math.max(newStreak, current.bestStreak || 1);
  const xpEarned = isFirstCompletionToday ? 50 : 20;

  // Merge completed word IDs for today
  const combinedIds = Array.from(
    new Set([...current.dailyCompletedWordIds, ...completedWordIds])
  );

  const updated: StreakData = {
    ...current,
    currentStreak: newStreak,
    bestStreak,
    lastCompletedDateString: today,
    historyDays: newHistory,
    dailyCompletedWordIds: combinedIds,
    xp: (current.xp || 0) + xpEarned,
  };

  saveStoredStreakData(studentId, updated);

  return {
    streakData: updated,
    streakIncreased,
    xpEarned,
  };
}

/**
 * Returns 7 days of the current week (Monday to Sunday) with completion status for Duolingo-style tracker
 */
export function getWeekDaysActivity(historyDays: Record<string, boolean> = {}): Array<{
  dayName: string;
  dayShort: string;
  dateStr: string;
  isCompleted: boolean;
  isToday: boolean;
  isPast: boolean;
}> {
  const now = new Date();
  const currentDayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  // Convert to Mon=0, Tue=1, ... Sun=6
  const monIndex = (currentDayOfWeek + 6) % 7;

  const mondayDate = new Date(now);
  mondayDate.setDate(now.getDate() - monIndex);
  mondayDate.setHours(0, 0, 0, 0);

  const dayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const fullNames = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
  const todayStr = getTodayDateString();

  return dayNames.map((short, idx) => {
    const dayDate = new Date(mondayDate);
    dayDate.setDate(mondayDate.getDate() + idx);

    const year = dayDate.getFullYear();
    const month = String(dayDate.getMonth() + 1).padStart(2, '0');
    const day = String(dayDate.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;

    const isToday = dateStr === todayStr;
    const isPast = dayDate < now && !isToday;
    const isCompleted = !!historyDays[dateStr];

    return {
      dayName: fullNames[idx],
      dayShort: short,
      dateStr,
      isCompleted,
      isToday,
      isPast,
    };
  });
}

/* ──────────────── WEB NOTIFICATIONS ──────────────── */

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    const perm = await Notification.requestPermission();
    return perm === 'granted';
  }

  return false;
}

export function sendDailyReminderNotification(dueCount: number = 7, streak: number = 1): void {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }

  try {
    const title = `🔥 VocUp: ${dueCount} слов ждут повторения!`;
    const body = `Ваш ударный режим: ${streak} дн. Повторите слова сегодня, чтобы не потерять прогресс!`;

    new Notification(title, {
      body,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: 'vocup-daily-reminder',
    });
  } catch {
    // Ignore notification errors in iframe/unsupported contexts
  }
}
