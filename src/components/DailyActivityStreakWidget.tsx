import React, { useState, useEffect } from 'react';
import {
  Flame,
  Zap,
  Bell,
  BellRing,
  Check,
  Calendar,
  Sparkles,
  Award,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { StreakData, WordEntry } from '../types';
import {
  getWeekDaysActivity,
  requestNotificationPermission,
  sendDailyReminderNotification,
} from '../lib/srs';
import { SmileyIcon } from './SmileyIcon';

interface DailyActivityStreakWidgetProps {
  streakData: StreakData;
  studentWords: WordEntry[];
  daily7Words: WordEntry[];
  onStartDailyWorkout: () => void;
  onUpdateStreakData: (updated: StreakData) => void;
}

export const DailyActivityStreakWidget: React.FC<DailyActivityStreakWidgetProps> = ({
  streakData,
  studentWords,
  daily7Words,
  onStartDailyWorkout,
  onUpdateStreakData,
}) => {
  const [hasNotifPermission, setHasNotifPermission] = useState<boolean>(false);
  const [notifMessage, setNotifMessage] = useState<string | null>(null);

  // Check browser notification permission on mount
  useEffect(() => {
    if ('Notification' in window) {
      setHasNotifPermission(Notification.permission === 'granted');
    }
  }, []);

  const handleToggleNotifications = async () => {
    if (!('Notification' in window)) {
      setNotifMessage('Браузер не поддерживает системные уведомления');
      setTimeout(() => setNotifMessage(null), 3500);
      return;
    }

    if (Notification.permission === 'granted') {
      // Send a test reminder
      sendDailyReminderNotification(daily7Words.length || 7, streakData.currentStreak);
      setNotifMessage('Уведомления активны! Мы прислали вам тестовое напоминание 🔥');
      setTimeout(() => setNotifMessage(null), 4000);
      return;
    }

    const granted = await requestNotificationPermission();
    setHasNotifPermission(granted);
    const updated = { ...streakData, notificationsEnabled: granted };
    onUpdateStreakData(updated);

    if (granted) {
      sendDailyReminderNotification(daily7Words.length || 7, streakData.currentStreak);
      setNotifMessage('Уведомления включены! Вы будете получать напоминания о словах 🔔');
    } else {
      setNotifMessage('Разрешите уведомления в настройках браузера');
    }
    setTimeout(() => setNotifMessage(null), 4000);
  };

  const weekDays = getWeekDaysActivity(streakData.historyDays);

  // Calculate today's completion
  const completedTodayCount = streakData.dailyCompletedWordIds.length;
  const targetCount = 7;
  const progressPercent = Math.min(100, Math.round((completedTodayCount / targetCount) * 100));
  const isGoalCompletedToday = completedTodayCount >= targetCount;

  return (
    <div className="bg-[#FAF8F5] neo-border rounded-3xl p-6 sm:p-8 neo-shadow relative overflow-hidden">
      {/* Top Bar: Streak Flame + XP + Notifications */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#1A1A1A]/10">
        <div className="flex items-center gap-3">
          {/* Flame Icon with Duolingo style pulse */}
          <div className="relative">
            <div className="w-13 h-13 rounded-2xl bg-[#FFD1DC] neo-border flex items-center justify-center neo-shadow-sm transform hover:scale-105 transition-transform">
              <Flame className="w-7 h-7 text-rose-600 fill-rose-500 animate-bounce" />
            </div>
            <span className="absolute -top-1.5 -right-1.5 bg-[#DFFF00] text-[#1A1A1A] font-extrabold text-[10px] px-2 py-0.5 rounded-full neo-border-thin">
              STREAK
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-serif-headline text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
                {streakData.currentStreak} {streakData.currentStreak === 1 ? 'день' : streakData.currentStreak < 5 ? 'дня' : 'дней'} подряд!
              </h2>
              <span className="bg-[#DFFF00] text-[#1A1A1A] text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full neo-border-thin">
                🔥 Ударный режим
              </span>
            </div>
            <p className="text-xs text-[#1A1A1A]/70 font-semibold mt-0.5">
              {isGoalCompletedToday
                ? '🎉 Дневная цель выполнена! Ударный режим продлен на сегодня.'
                : 'Повторите 7 слов сегодня, чтобы не потерять стрик и закрепить память!'}
            </p>
          </div>
        </div>

        {/* XP and Notification Controls */}
        <div className="flex items-center gap-2.5">
          {/* XP Pill */}
          <div className="bg-white neo-border px-3.5 py-2 rounded-2xl flex items-center gap-2 neo-shadow-sm">
            <Sparkles className="w-4 h-4 text-amber-500 fill-amber-400" />
            <div className="text-left">
              <div className="text-[10px] font-extrabold text-[#1A1A1A]/50 uppercase tracking-widest leading-none">
                Опыт
              </div>
              <div className="text-sm font-extrabold font-mono-code text-[#1A1A1A]">
                {streakData.xp || 0} XP
              </div>
            </div>
          </div>

          {/* Browser Notification Button */}
          <button
            type="button"
            onClick={handleToggleNotifications}
            className={`neo-btn px-3.5 py-2 rounded-2xl flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider neo-shadow-sm cursor-pointer transition-all ${
              hasNotifPermission
                ? 'bg-[#C7F9CC] text-emerald-950 hover:bg-[#b0f5b8]'
                : 'bg-white text-[#1A1A1A] hover:bg-[#FEF9C3]'
            }`}
            title="Включить напоминания о ежедневной тренировке слов"
          >
            {hasNotifPermission ? (
              <>
                <BellRing className="w-4 h-4 text-emerald-700 animate-pulse" />
                <span className="hidden sm:inline">Напоминания активны</span>
              </>
            ) : (
              <>
                <Bell className="w-4 h-4 text-[#1A1A1A]" />
                <span className="hidden sm:inline">Включить уведомления</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Notification Toast Message if toggled */}
      {notifMessage && (
        <div className="mt-4 p-3 bg-[#DFFF00] neo-border rounded-2xl text-xs font-bold text-[#1A1A1A] flex items-center justify-between animate-fadeIn">
          <span>{notifMessage}</span>
          <button
            onClick={() => setNotifMessage(null)}
            className="text-xs font-mono-code hover:underline cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── DUOLINGO WEEKLY ACTIVITY TIMELINE ── */}
      <div className="pt-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1A1A1A]">
            <Calendar className="w-4 h-4 text-[#1A1A1A]" />
            <span>Шкала активности недели</span>
          </div>
          <div className="text-xs font-bold text-[#1A1A1A]/60">
            Рекорд: <span className="text-[#1A1A1A] font-extrabold">{streakData.bestStreak} дн.</span>
          </div>
        </div>

        {/* 7 Day Bubbles (Mon - Sun) */}
        <div className="grid grid-cols-7 gap-2 sm:gap-3">
          {weekDays.map(day => {
            let bgStyle = 'bg-white text-[#1A1A1A]/50 border-[#1A1A1A]/20';
            let icon = null;

            if (day.isCompleted) {
              bgStyle = 'bg-[#DFFF00] text-[#1A1A1A] border-[#1A1A1A] neo-shadow-sm font-black';
              icon = <Flame className="w-4 h-4 text-rose-600 fill-rose-500" />;
            } else if (day.isToday) {
              bgStyle = 'bg-[#FFD1DC] text-[#1A1A1A] border-[#1A1A1A] ring-2 ring-[#1A1A1A] neo-shadow font-extrabold';
              icon = <Zap className="w-4 h-4 text-[#1A1A1A] fill-[#1A1A1A]" />;
            } else if (day.isPast) {
              bgStyle = 'bg-[#F6F5EE] text-[#1A1A1A]/30 border-[#1A1A1A]/10';
            }

            return (
              <div
                key={day.dateStr}
                className={`flex flex-col items-center justify-center p-2.5 sm:p-3 rounded-2xl neo-border transition-transform hover:scale-103 ${bgStyle}`}
              >
                <span className="text-[11px] font-extrabold uppercase tracking-wider mb-1">
                  {day.dayShort}
                </span>
                <div className="w-7 h-7 rounded-full flex items-center justify-center bg-white/70 neo-border-thin my-0.5">
                  {icon || (
                    <span className="text-[10px] font-bold text-[#1A1A1A]/40">
                      {day.dateStr.split('-')[2]}
                    </span>
                  )}
                </div>
                <span className="text-[9px] font-mono-code font-bold mt-1">
                  {day.isCompleted ? '✓ 7/7' : day.isToday ? 'Сегодня' : '—'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── DAILY GOAL PROGRESS BAR ── */}
      <div className="mt-6 pt-5 border-t border-[#1A1A1A]/10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="w-full sm:w-2/3 space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-[#1A1A1A] uppercase tracking-wider flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              Цель на сегодня: {completedTodayCount} из {targetCount} слов
            </span>
            <span className="font-mono-code text-[#1A1A1A]">
              {progressPercent}%
            </span>
          </div>

          {/* Progress track */}
          <div className="w-full h-3.5 bg-white neo-border-thin rounded-full overflow-hidden p-0.5">
            <div
              className="h-full bg-gradient-to-r from-[#DFFF00] to-[#C7F9CC] rounded-full transition-all duration-700 ease-out"
              style={{ width: `${Math.max(5, progressPercent)}%` }}
            />
          </div>
        </div>

        {/* Action Button */}
        <button
          type="button"
          onClick={onStartDailyWorkout}
          className="w-full sm:w-auto neo-btn bg-[#DFFF00] hover:bg-[#d4f200] text-[#1A1A1A] px-6 py-3 rounded-2xl font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 neo-shadow cursor-pointer shrink-0 transition-transform hover:scale-102"
        >
          <Zap className="w-4 h-4 fill-[#1A1A1A]" />
          <span>{isGoalCompletedToday ? 'Повторить 7 слов еще раз' : 'Начать 7 слов на сегодня'}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
