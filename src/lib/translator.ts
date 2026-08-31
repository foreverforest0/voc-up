/**
 * Smart Translator utility
 * Supports instant bilingual translation for vocabulary learning.
 * Connects to server-side Gemini API (/api/translate) with instant local fallback cache.
 */

// Local fallback dictionary for instant common phrases and compound words
const LOCAL_DICTIONARY: Record<string, string> = {
  'self-conscious': 'застенчивый, смущенный, стеснительный',
  'well-being': 'благополучие, самочувствие',
  'out-of-the-box': 'готовый, нестандартный, из коробки',
  'state-of-the-art': 'новейший, передовой, ультрасовременный',
  'open-minded': 'открытый новому, непредубежденный',
  'matter-of-fact': 'деловой, сухой, констатирующий факты',
  'easy-going': 'легкий на подъем, добродушный',
  'good-looking': 'привлекательный, красивый',
  'short-term': 'краткосрочный',
  'long-term': 'долгосрочный',
  'part-time': 'неполный рабочий день',
  'full-time': 'полный рабочий день',
  'to look for': 'искать, подыскивать',
  'come up with': 'придумывать, находить идею',
  'break the ice': 'растопить лед, разрядить обстановку',
  'run out of': 'заканчиваться (о времени, ресурсах)',
  'keep an eye on': 'присматривать, следить за',
  'call it a day': 'закругляться, закончить работу',
  'take into account': 'принимать во внимание, учитывать',
  'flourish and thrive': 'процветать и пышно расти',
  'once in a blue moon': 'очень редко, раз в сто лет',
  'put off': 'откладывать на потом',
  'get along with': 'хорошо ладить с кем-то',
  'give up': 'сдаваться, бросать',
  'look forward to': 'с нетерпением ждать',
  'make sense': 'иметь смысл, быть понятным',
  'piece of cake': 'проще простого, пара пустяков',
  'bite the bullet': 'стиснуть зубы, решиться',
  'hit the nail on the head': 'попасть прямо в точку',
  'spill the beans': 'выдать секрет, проговориться',
  'cost an arm and a leg': 'стоить целое состояние',
  'under the weather': 'неважно себя чувствовать',
  'figure out': 'выяснить, разобраться',
  'bring up': 'воспитывать, поднимать тему',
  'carry on': 'продолжать',
  'turn down': 'отклонить, убавить',
  'look up to': 'уважать, брать пример',
  'stand out': 'выделяться',
  'catch up': 'догонять, нагонять упущенное',
  'fall behind': 'отставать',
};

export async function translateSmart(phrase: string): Promise<string> {
  const clean = phrase.trim();
  if (!clean) return '';

  const lower = clean.toLowerCase();
  if (LOCAL_DICTIONARY[lower]) {
    return LOCAL_DICTIONARY[lower];
  }

  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.translation) {
        return data.translation;
      }
    }
  } catch (err) {
    console.warn('Network translation failed, using dictionary/fallback:', err);
  }

  // Client-side fallback if server is unreachable
  try {
    const isEnglish = !/[а-яёА-ЯЁ]/.test(clean);
    const langPair = isEnglish ? 'en|ru' : 'ru|en';
    const fallbackRes = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${langPair}`
    );
    if (fallbackRes.ok) {
      const data = await fallbackRes.json();
      const translated = data?.responseData?.translatedText;
      if (translated && typeof translated === 'string') {
        return translated.replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
      }
    }
  } catch {
    // ignore
  }

  return '';
}

export async function translateBulkSmart(
  phrases: string[]
): Promise<Array<{ en: string; ru: string }>> {
  if (!phrases || phrases.length === 0) return [];

  // Try bulk endpoint first
  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phrases }),
    });

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.results) && data.results.length > 0) {
        return data.results;
      }
    }
  } catch (err) {
    console.warn('Bulk server translation error, translating individually:', err);
  }

  // Fallback: translate individually
  const results: Array<{ en: string; ru: string }> = [];
  for (const phrase of phrases) {
    const ru = await translateSmart(phrase);
    results.push({ en: phrase, ru: ru || '' });
  }

  return results;
}
