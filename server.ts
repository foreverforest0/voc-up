import express from 'express';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini client (server-side only)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Fallback high-quality translation via public translation API if Gemini API key is not configured
async function fallbackTranslate(text: string, targetLang = 'ru'): Promise<string> {
  try {
    const isEnglish = !/[а-яёА-ЯЁ]/.test(text);
    const langPair = isEnglish ? 'en|ru' : 'ru|en';
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langPair}`
    );
    if (res.ok) {
      const data = await res.json();
      const translation = data?.responseData?.translatedText;
      if (translation && typeof translation === 'string') {
        // Clean any HTML entities
        return translation
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/&amp;/g, '&')
          .trim();
      }
    }
  } catch (err) {
    console.error('Fallback translation error:', err);
  }
  return '';
}

// ── SMART TRANSLATION API ──
app.post('/api/translate', async (req, res) => {
  try {
    const { text, phrases } = req.body;

    const ai = getGeminiClient();

    // If multiple phrases to translate in bulk
    if (Array.isArray(phrases) && phrases.length > 0) {
      if (ai) {
        try {
          const prompt = `You are a high-level English-Russian vocabulary translator.
Translate each of the following English expressions into natural, idiomatic Russian suitable for language learners.
Treat words with hyphens (like "self-conscious", "well-being", "out-of-the-box") and multi-word expressions as single lexical units.

Phrases to translate:
${JSON.stringify(phrases, null, 2)}

Return a JSON array where each object has:
- "en": the exact original English phrase
- "ru": the natural, concise Russian translation (can include common synonyms separated by comma)

Do not add extra markdown formatting other than pure JSON.`;

          const geminiRes = await ai.models.generateContent({
            model: 'gemini-3.7-flash',
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
            },
          });

          const rawText = geminiRes.text?.trim() || '[]';
          const cleanJson = rawText.replace(/^```json\s*/i, '').replace(/\s*```$/i, '');
          const parsed = JSON.parse(cleanJson);
          return res.json({ success: true, results: parsed });
        } catch (geminiErr) {
          console.warn('Gemini translation failed, using fallback:', geminiErr);
        }
      }

      // Fallback for array of phrases
      const results = await Promise.all(
        phrases.map(async (phrase: string) => {
          const trans = await fallbackTranslate(phrase, 'ru');
          return { en: phrase, ru: trans || phrase };
        })
      );
      return res.json({ success: true, results });
    }

    // Single phrase translation
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Text or phrases array is required' });
    }

    const trimmed = text.trim();
    if (!trimmed) {
      return res.json({ success: true, translation: '' });
    }

    if (ai) {
      try {
        const isEnglish = !/[а-яёА-ЯЁ]/.test(trimmed);
        const prompt = isEnglish
          ? `Translate this English vocabulary unit/phrase into accurate, natural Russian: "${trimmed}". Provide only the natural Russian translation (you may provide 1-2 close synonyms separated by comma). Treat hyphenated terms (e.g. self-conscious) as one whole word.`
          : `Translate this Russian phrase into accurate English: "${trimmed}". Provide only the natural English translation.`;

        const geminiRes = await ai.models.generateContent({
          model: 'gemini-3.7-flash',
          contents: prompt,
        });

        const output = geminiRes.text?.trim().replace(/^["']|["']$/g, '') || '';
        if (output) {
          return res.json({ success: true, translation: output, original: trimmed });
        }
      } catch (geminiErr) {
        console.warn('Single Gemini translation failed, using fallback:', geminiErr);
      }
    }

    // Fallback translation
    const fallback = await fallbackTranslate(trimmed);
    return res.json({
      success: true,
      translation: fallback || trimmed,
      original: trimmed,
    });
  } catch (error: any) {
    console.error('Translation route error:', error);
    res.status(500).json({ error: error.message || 'Internal translation error' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
