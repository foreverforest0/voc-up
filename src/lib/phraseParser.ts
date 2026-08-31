export interface ParsedPhrase {
  en: string;
  ru: string;
  original: string;
  isValid: boolean;
}

const CYRILLIC_REGEX = /[а-яёА-ЯЁ]/;
const LATIN_REGEX = /[a-zA-Z]/;

/**
 * Parses a single line or text entry into an English phrase and Russian translation.
 * 
 * Rules:
 * 1. Hyphenated English words (e.g. "self-conscious", "well-being", "out-of-the-box")
 *    are counted as ONE single English expression/card and NEVER split into two words.
 * 2. Everything written in English is automatically treated as ONE unified lexical unit.
 * 3. Everything written in Russian is placed in the translation field.
 */
export function parsePhraseLine(line: string): ParsedPhrase {
  const trimmed = line.trim();
  if (!trimmed) {
    return { en: '', ru: '', original: line, isValid: false };
  }

  // Find where Russian (Cyrillic) begins
  const firstCyrillicIndex = trimmed.search(CYRILLIC_REGEX);

  // Case 1: Line contains Cyrillic characters
  if (firstCyrillicIndex > 0) {
    let enPart = trimmed.slice(0, firstCyrillicIndex);
    // Strip only the separator between the English phrase and the Russian translation
    // (e.g. trailing " - ", " — ", " – ", " : ", " = ", " / ", "\t" or whitespace)
    // Internal word hyphens (like in "self-conscious") are fully preserved!
    enPart = enPart.replace(/\s*[-—–:=/|\t]\s*$/, '').trim();
    const ruPart = trimmed.slice(firstCyrillicIndex).trim();

    if (enPart && ruPart) {
      return {
        en: enPart,
        ru: ruPart,
        original: line,
        isValid: true,
      };
    }
  }

  // Case 2: Explicit delimiter when both parts exist (e.g. English tab Russian, or colon)
  const tabOrColon = trimmed.match(/^([^:\t]+)[:\t](.+)$/);
  if (tabOrColon && tabOrColon[1] && tabOrColon[2]) {
    const left = tabOrColon[1].trim();
    const right = tabOrColon[2].trim();
    const leftHasLatin = LATIN_REGEX.test(left);
    const rightHasCyrillic = CYRILLIC_REGEX.test(right);
    if (leftHasLatin && rightHasCyrillic) {
      return {
        en: left,
        ru: right,
        original: line,
        isValid: true,
      };
    }
  }

  // Case 3: Only Cyrillic (Russian only)
  if (firstCyrillicIndex === 0 || (CYRILLIC_REGEX.test(trimmed) && !LATIN_REGEX.test(trimmed))) {
    return {
      en: '',
      ru: trimmed,
      original: line,
      isValid: false,
    };
  }

  // Case 4: English only (entire string treated as 1 single lexical unit)
  // Ready for smart auto-translation!
  return {
    en: trimmed,
    ru: '',
    original: line,
    isValid: false,
  };
}

/**
 * Parses multi-line text input into an array of phrase objects.
 * Each line containing an English phrase is treated as a distinct lexical card.
 */
export function parseBulkPhrases(rawText: string): ParsedPhrase[] {
  const lines = rawText.split('\n');
  const results: ParsedPhrase[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const parsed = parsePhraseLine(trimmed);
    results.push(parsed);
  }

  return results;
}
