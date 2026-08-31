export interface ParsedPhrase {
  en: string;
  ru: string;
  original: string;
  isValid: boolean;
}

const CYRILLIC_REGEX = /[а-яёА-ЯЁ]/;

/**
 * Parses a single line or text entry into an English phrase and Russian translation.
 * Handles multi-word English expressions (e.g. "to look for - искать", "come up with — придумывать")
 * as a single unified phrase card.
 */
export function parsePhraseLine(line: string): ParsedPhrase {
  const trimmed = line.trim();
  if (!trimmed) {
    return { en: '', ru: '', original: line, isValid: false };
  }

  // 1. Check for explicit delimiters: "-", "—", "–", ":", "=", "/", "\t"
  const delimiterRegex = /\s*(?:—|–|-|:|=|—|\/|\t)\s*/;
  
  if (delimiterRegex.test(trimmed)) {
    const parts = trimmed.split(delimiterRegex);
    if (parts.length >= 2) {
      const enCandidate = parts[0].trim();
      const ruCandidate = parts.slice(1).join(' ').trim();
      if (enCandidate && ruCandidate) {
        return {
          en: enCandidate,
          ru: ruCandidate,
          original: line,
          isValid: true,
        };
      }
    }
  }

  // 2. Fallback: Find the index of the first Cyrillic character.
  // Everything before the first Cyrillic char is treated as the entire English multi-word phrase!
  const firstCyrillicIndex = trimmed.search(CYRILLIC_REGEX);
  
  if (firstCyrillicIndex > 0) {
    const en = trimmed.substring(0, firstCyrillicIndex).trim();
    const ru = trimmed.substring(firstCyrillicIndex).trim();
    if (en && ru) {
      return {
        en,
        ru,
        original: line,
        isValid: true,
      };
    }
  }

  // 3. If only English or only Russian is provided
  if (CYRILLIC_REGEX.test(trimmed)) {
    return {
      en: '',
      ru: trimmed,
      original: line,
      isValid: false,
    };
  }

  return {
    en: trimmed,
    ru: '',
    original: line,
    isValid: false,
  };
}

/**
 * Parses multi-line text input into an array of phrase objects
 */
export function parseBulkPhrases(rawText: string): ParsedPhrase[] {
  const lines = rawText.split('\n');
  const results: ParsedPhrase[] = [];

  for (const line of lines) {
    const parsed = parsePhraseLine(line);
    if (parsed.isValid || parsed.original.trim().length > 0) {
      results.push(parsed);
    }
  }

  return results;
}
