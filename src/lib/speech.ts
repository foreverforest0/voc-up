/**
 * High-Quality Voiceover Engine for English phrases and words.
 * Supports Web Speech API with prioritised natural voices, rate/pitch tuning,
 * audio fallbacks, and user voice selection.
 */

export interface VoiceOption {
  id: string;
  name: string;
  lang: string;
  gender?: 'female' | 'male';
}

let cachedVoices: SpeechSynthesisVoice[] = [];

// Pre-load voices
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const loadVoices = () => {
    cachedVoices = window.speechSynthesis.getVoices();
  };
  loadVoices();
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
}

export function getAvailableEnglishVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  if (cachedVoices.length === 0) {
    cachedVoices = window.speechSynthesis.getVoices();
  }
  return cachedVoices.filter(v => v.lang.startsWith('en'));
}

export function getPreferredVoice(): SpeechSynthesisVoice | null {
  const enVoices = getAvailableEnglishVoices();
  if (enVoices.length === 0) return null;

  // 1. Check user preference from localStorage
  const savedVoiceName = typeof localStorage !== 'undefined' ? localStorage.getItem('vocup_voice_name') : null;
  if (savedVoiceName) {
    const saved = enVoices.find(v => v.name === savedVoiceName);
    if (saved) return saved;
  }

  // 2. High quality voice prioritization order
  const priorityPatterns = [
    /Google US English/i,
    /Google UK English Female/i,
    /Google UK English Male/i,
    /Natural/i,
    /Samantha/i,
    /Victoria/i,
    /Karen/i,
    /Daniel/i,
    /Arthur/i,
    /Jenny/i,
    /Guy/i,
    /en-US/i,
    /en-GB/i,
  ];

  for (const pattern of priorityPatterns) {
    const match = enVoices.find(v => pattern.test(v.name) || pattern.test(v.voiceURI));
    if (match) return match;
  }

  return enVoices[0] || null;
}

export function setPreferredVoice(voiceName: string): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('vocup_voice_name', voiceName);
  }
}

/**
 * Pronounces English phrases using optimized speech parameters.
 */
export function speakPhrase(
  text: string,
  options?: {
    rate?: number;
    pitch?: number;
    voiceName?: string;
    onEnd?: () => void;
  }
): void {
  if (!text) return;
  const clean = text.trim();

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = 'en-US';
      utterance.rate = options?.rate ?? 0.92; // Slightly paced for crisp learner articulation
      utterance.pitch = options?.pitch ?? 1.0;

      // Select Voice
      let voice: SpeechSynthesisVoice | null = null;
      if (options?.voiceName) {
        const enVoices = getAvailableEnglishVoices();
        voice = enVoices.find(v => v.name === options.voiceName) || null;
      }
      if (!voice) {
        voice = getPreferredVoice();
      }

      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }

      if (options?.onEnd) {
        utterance.onend = options.onEnd;
      }

      window.speechSynthesis.speak(utterance);
      return;
    } catch {
      // Fall through to fallback
    }
  }

  // Audio Fallback
  try {
    const audioUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(clean)}&tl=en&client=tw-ob`;
    const audio = new Audio(audioUrl);
    if (options?.onEnd) {
      audio.onended = options.onEnd;
    }
    audio.play().catch(() => {});
  } catch {
    // Ignore autoplay limits
  }
}

