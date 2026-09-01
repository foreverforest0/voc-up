import React, { useState } from 'react';
import { ArrowRight, Sparkles, BookOpen, GraduationCap, User, Check, ShieldCheck } from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { UserRole } from '../types';
import { SmileyIcon } from './SmileyIcon';
import { MarqueeTicker } from './MarqueeTicker';
import { auth } from '../lib/firebase';
import { upsertProfile } from '../lib/cloudStore';

interface AuthViewProps {}

function firebaseErrorMessage(error: any): string {
  const code = error?.code || '';
  const messages: Record<string, string> = {
    'auth/invalid-credential': 'Неверный email или пароль.',
    'auth/invalid-login-credentials': 'Неверный email или пароль.',
    'auth/user-not-found': 'Пользователь с таким email не найден.',
    'auth/wrong-password': 'Неверный пароль.',
    'auth/email-already-in-use': 'Этот email уже зарегистрирован. Попробуйте войти.',
    'auth/weak-password': 'Пароль должен содержать минимум 6 символов.',
    'auth/invalid-email': 'Проверьте формат email.',
    'auth/too-many-requests': 'Слишком много попыток. Попробуйте позже.',
    'auth/network-request-failed': 'Нет соединения с Firebase.',
  };
  return messages[code] || error?.message || 'Не удалось выполнить вход. Попробуйте снова.';
}

export const AuthView: React.FC<AuthViewProps> = () => {
  const [tab, setTab] = useState<'signin' | 'signup'>('signup');
  const [role, setRole] = useState<UserRole>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!email.trim() || !password.trim()) {
      setError('Please fill in all required fields.');
      return;
    }

    if (tab === 'signup' && !name.trim()) {
      setError('Please provide your name.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (tab === 'signup') {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(credential.user, { displayName: name.trim() });
        await upsertProfile({
          uid: credential.user.uid,
          name: name.trim(),
          email: email.trim(),
          role,
          avatarBg: role === 'teacher' ? '#DFFF00' : '#FFD1DC',
          createdAt: Date.now(),
        });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      // onAuthStateChanged in App.tsx picks up the session from here.
    } catch (err: any) {
      setError(firebaseErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    setError('');
    setInfo('');
    if (!email.trim()) {
      setError('Введите email, чтобы сбросить пароль.');
      return;
    }
    setIsSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfo('Письмо для сброса пароля отправлено на ' + email.trim() + '. Проверьте почту.');
    } catch (err: any) {
      setError(firebaseErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemo = async (demoRole: UserRole) => {
    setError('');
    setInfo('');
    setIsSubmitting(true);
    const demoEmail = demoRole === 'teacher' ? 'demo-teacher@vocup.io' : 'demo-student@vocup.io';
    const demoPassword = 'vocup-demo-2026';
    const demoName = demoRole === 'teacher' ? 'Demo Teacher' : 'Demo Student';
    try {
      try {
        await signInWithEmailAndPassword(auth, demoEmail, demoPassword);
      } catch (signInErr: any) {
        if (signInErr?.code === 'auth/user-not-found' || signInErr?.code === 'auth/invalid-credential') {
          const credential = await createUserWithEmailAndPassword(auth, demoEmail, demoPassword);
          await updateProfile(credential.user, { displayName: demoName });
          await upsertProfile({
            uid: credential.user.uid,
            name: demoName,
            email: demoEmail,
            role: demoRole,
            avatarBg: demoRole === 'teacher' ? '#DFFF00' : '#FFD1DC',
            createdAt: Date.now(),
          });
        } else {
          throw signInErr;
        }
      }
    } catch (err: any) {
      setError(firebaseErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoTeacher = () => handleDemo('teacher');
  const handleDemoStudent = () => handleDemo('student');

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F6F5EE]">
      {/* Top Ticker Banner */}
      <MarqueeTicker bg="bg-[#DFFF00]" />

      {/* Main Split Hero & Auth Card */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-8 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Column: Brand & Editorial Showcase */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="bg-[#1A1A1A] text-[#DFFF00] text-xs font-extrabold uppercase tracking-widest px-3.5 py-1.5 rounded-full neo-border-thin transform -rotate-1">
              VOC UP! STUDIO
            </span>
            <span className="bg-[#FFD1DC] text-[#1A1A1A] text-xs font-extrabold uppercase tracking-widest px-3.5 py-1.5 rounded-full neo-border-thin transform rotate-1">
              VOCABULARY LAB
            </span>
            <SmileyIcon size={28} color="#C7F9CC" variant="wink" />
          </div>

          <h1 className="font-serif-headline text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-[#1A1A1A] leading-[1.05]">
            Words that <span className="italic underline decoration-[#DFFF00] decoration-wavy decoration-3">stick</span>, naturally.
          </h1>

          <p className="text-base sm:text-lg text-[#1A1A1A]/75 max-w-xl font-normal leading-relaxed">
            The playful vocabulary lab built for students and educators. Multi-word phrase grouping, active audio drills, 1-minute fluency sprints, and zero boring memorization.
          </p>

          {/* Feature Highlights Bento */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
            <div className="bg-white neo-border rounded-2xl p-4 neo-shadow-sm">
              <div className="w-8 h-8 rounded-xl bg-[#DFFF00] neo-border flex items-center justify-center mb-2">
                <BookOpen className="w-4 h-4 text-[#1A1A1A]" />
              </div>
              <div className="font-serif-headline text-lg font-bold text-[#1A1A1A]">
                Multi-word
              </div>
              <p className="text-[11px] text-[#1A1A1A]/60 font-semibold">
                Phrases as unified cards
              </p>
            </div>

            <div className="bg-white neo-border rounded-2xl p-4 neo-shadow-sm">
              <div className="w-8 h-8 rounded-xl bg-[#C7F9CC] neo-border flex items-center justify-center mb-2">
                <Sparkles className="w-4 h-4 text-[#1A1A1A]" />
              </div>
              <div className="font-serif-headline text-lg font-bold text-[#1A1A1A]">
                4 Workouts
              </div>
              <p className="text-[11px] text-[#1A1A1A]/60 font-semibold">
                Audio, recall & talk
              </p>
            </div>

            <div className="bg-white neo-border rounded-2xl p-4 neo-shadow-sm col-span-2 sm:col-span-1">
              <div className="w-8 h-8 rounded-xl bg-[#E3D7FF] neo-border flex items-center justify-center mb-2">
                <GraduationCap className="w-4 h-4 text-[#1A1A1A]" />
              </div>
              <div className="font-serif-headline text-lg font-bold text-[#1A1A1A]">
                Teacher Hub
              </div>
              <p className="text-[11px] text-[#1A1A1A]/60 font-semibold">
                Live workouts & rosters
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Authentication Card with "I am a teacher" toggle */}
        <div className="lg:col-span-5">
          <div className="bg-white neo-border rounded-3xl p-6 sm:p-8 neo-shadow-lg relative">
            {/* Header / Logo mark */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#DFFF00] neo-border flex items-center justify-center font-extrabold text-sm tracking-tighter text-[#1A1A1A]">
                  V!
                </div>
                <span className="font-serif-headline text-2xl font-bold tracking-tight text-[#1A1A1A]">
                  voc up!
                </span>
              </div>
              <SmileyIcon size={32} color={role === 'teacher' ? '#DFFF00' : '#FFD1DC'} />
            </div>

            {/* "I am a teacher" Button / Selector (Explicit User Requirement) */}
            <div className="mb-5 bg-[#FAF8F5] p-1.5 rounded-2xl neo-border">
              <div className="text-[10px] uppercase font-extrabold tracking-widest text-[#1A1A1A]/50 px-2 pt-1 pb-1 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Select Account Type:
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                    role === 'student'
                      ? 'bg-[#1A1A1A] text-white neo-shadow-sm'
                      : 'text-[#1A1A1A]/70 hover:text-[#1A1A1A]'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>I am a Student</span>
                </button>

                <button
                  type="button"
                  id="teacher-register-btn"
                  onClick={() => setRole('teacher')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                    role === 'teacher'
                      ? 'bg-[#DFFF00] text-[#1A1A1A] neo-border-thin neo-shadow-sm'
                      : 'text-[#1A1A1A]/70 hover:text-[#1A1A1A]'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>I am a Teacher</span>
                </button>
              </div>
            </div>

            {/* Sign In / Sign Up Tab Toggle */}
            <div className="flex gap-2 mb-5 p-1 bg-[#FAF8F5] rounded-xl neo-border-thin">
              <button
                type="button"
                onClick={() => { setTab('signin'); setError(''); setInfo(''); }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  tab === 'signin' ? 'bg-[#1A1A1A] text-white' : 'text-[#1A1A1A]/60'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setTab('signup'); setError(''); setInfo(''); }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  tab === 'signup' ? 'bg-[#1A1A1A] text-white' : 'text-[#1A1A1A]/60'
                }`}
              >
                Sign Up
              </button>
            </div>

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {tab === 'signup' && (
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 block mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder={role === 'teacher' ? 'e.g. Professor Smith' : 'e.g. Anna Smith'}
                    className="w-full bg-[#FAF8F5] neo-border-thin rounded-xl p-3 text-sm font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#DFFF00]"
                  />
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 block mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full bg-[#FAF8F5] neo-border-thin rounded-xl p-3 text-sm font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#DFFF00]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 block mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#FAF8F5] neo-border-thin rounded-xl p-3 text-sm font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#DFFF00]"
                />
              </div>

              {error && (
                <div className="p-2.5 bg-[#FFD1DC] text-rose-900 text-xs font-bold rounded-xl neo-border-thin">
                  {error}
                </div>
              )}

              {info && (
                <div className="p-2.5 bg-[#C7F9CC] text-green-900 text-xs font-bold rounded-xl neo-border-thin">
                  {info}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="neo-btn w-full py-3 rounded-xl bg-[#DFFF00] text-[#1A1A1A] font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span>{isSubmitting ? 'Connecting…' : tab === 'signup' ? `Join as ${role}` : 'Enter Studio'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {tab === 'signin' && (
                <button
                  type="button"
                  onClick={handleResetPassword}
                  disabled={isSubmitting}
                  className="w-full text-center text-xs font-semibold text-[#1A1A1A]/60 hover:text-[#1A1A1A] underline underline-offset-2 mt-1 disabled:opacity-60"
                >
                  Забыли пароль?
                </button>
              )}
            </form>

            {/* Quick Demo Logins for Instant Exploring */}
            <div className="mt-6 pt-5 border-t border-[#1A1A1A]/10">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#1A1A1A]/50 block mb-2.5 text-center">
                Instant Demo Access
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleDemoTeacher}
                  className="neo-btn py-2 px-3 rounded-xl bg-[#E3D7FF] text-[#1A1A1A] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Try as Teacher</span>
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleDemoStudent}
                  className="neo-btn py-2 px-3 rounded-xl bg-[#C7F9CC] text-[#1A1A1A] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Try as Student</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="w-full bg-[#1A1A1A] text-white py-6 border-t-[1.5px] border-[#1A1A1A] text-center text-xs font-semibold">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-serif-headline text-lg font-bold">
            <span>voc up!</span>
            <span className="text-xs text-white/50 font-sans font-normal">vocabulary laboratory</span>
          </div>
          <div className="text-white/60 text-xs">
            Designed with playful botanical minimalism & craft typography
          </div>
        </div>
      </footer>
    </div>
  );
};
