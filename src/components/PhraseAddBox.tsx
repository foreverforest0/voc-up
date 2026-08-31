import React, { useState, useMemo } from 'react';
import {
  Plus,
  Sparkles,
  Check,
  Volume2,
  HelpCircle,
  Layers,
  Wand2,
  Loader2,
  RefreshCw,
  FolderPlus,
} from 'lucide-react';
import { Category, WordEntry } from '../types';
import { parseBulkPhrases, parsePhraseLine } from '../lib/phraseParser';
import { speakPhrase } from '../lib/speech';
import { translateBulkSmart, translateSmart } from '../lib/translator';
import { SmileyIcon } from './SmileyIcon';
import { CandyCategorySelector } from './CandyCategorySelector';

interface PhraseAddBoxProps {
  categories: Category[];
  selectedCategory?: string;
  onSelectCategory?: (cat: string) => void;
  onAddPhrases: (entries: { en: string; ru: string; cat: string }[]) => void;
  onOpenCategoryModal: () => void;
  targetStudentName?: string;
  className?: string;
}

export const PhraseAddBox: React.FC<PhraseAddBoxProps> = ({
  categories,
  selectedCategory = '',
  onSelectCategory,
  onAddPhrases,
  onOpenCategoryModal,
  targetStudentName,
  className = '',
}) => {
  const [inputText, setInputText] = useState('');
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [currentCat, setCurrentCat] = useState<string>(selectedCategory || '');

  // Live parsed result for the current input
  const parsedPreview = useMemo(() => {
    if (!inputText.trim()) return [];
    return parseBulkPhrases(inputText);
  }, [inputText]);

  const validCount = parsedPreview.filter(p => p.isValid).length;
  const untranslatedCount = parsedPreview.filter(p => p.en && !p.ru).length;

  const handleCategoryChange = (catName: string) => {
    setCurrentCat(catName);
    if (onSelectCategory) {
      onSelectCategory(catName);
    }
  };

  // ── SMART AUTO-TRANSLATE HANDLER ──
  const handleSmartTranslate = async () => {
    const trimmed = inputText.trim();
    if (!trimmed || isTranslating) return;

    setIsTranslating(true);
    try {
      if (isBulkMode) {
        const lines = inputText.split('\n').map(l => l.trim()).filter(Boolean);
        const translatedLines: string[] = [];

        for (const line of lines) {
          const parsed = parsePhraseLine(line);
          if (parsed.isValid) {
            // Already has translation
            translatedLines.push(`${parsed.en} - ${parsed.ru}`);
          } else if (parsed.en) {
            // English only -> Smart translate to Russian!
            const ru = await translateSmart(parsed.en);
            translatedLines.push(ru ? `${parsed.en} - ${ru}` : parsed.en);
          } else if (parsed.ru) {
            // Russian only -> Translate to English!
            const en = await translateSmart(parsed.ru);
            translatedLines.push(en ? `${en} - ${parsed.ru}` : parsed.ru);
          } else {
            translatedLines.push(line);
          }
        }

        setInputText(translatedLines.join('\n'));
      } else {
        const parsed = parsePhraseLine(trimmed);
        if (parsed.en && !parsed.ru) {
          const ru = await translateSmart(parsed.en);
          if (ru) {
            setInputText(`${parsed.en} - ${ru}`);
          }
        } else if (parsed.ru && !parsed.en) {
          const en = await translateSmart(parsed.ru);
          if (en) {
            setInputText(`${en} - ${parsed.ru}`);
          }
        } else {
          // Re-translate / enhance
          const ru = await translateSmart(parsed.en || trimmed);
          if (ru) {
            setInputText(`${parsed.en || trimmed} - ${ru}`);
          }
        }
      }
    } catch (err) {
      console.error('Translation failed:', err);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleAdd = () => {
    if (validCount === 0) return;

    const toAdd = parsedPreview
      .filter(p => p.isValid)
      .map(p => ({
        en: p.en,
        ru: p.ru,
        cat: currentCat, // Can be empty / custom category
      }));

    onAddPhrases(toAdd);
    setInputText('');
    setSuccessToast(`Добавлено ${toAdd.length} ${toAdd.length === 1 ? 'слово/выражение' : 'слов/выражений'} в общий словарь!`);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  const handleQuickInsert = (sample: string) => {
    if (isBulkMode) {
      setInputText(prev => (prev ? `${prev}\n${sample}` : sample));
    } else {
      setInputText(sample);
    }
  };

  return (
    <div className={`bg-white neo-border rounded-2xl p-5 sm:p-7 neo-shadow ${className}`}>
      {/* Header with Title & Student target */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#DFFF00] neo-border flex items-center justify-center font-bold text-lg neo-shadow-sm">
            <Plus className="w-5 h-5 text-[#1A1A1A]" />
          </div>
          <div>
            <h3 className="font-serif-headline text-xl sm:text-2xl font-bold tracking-tight text-[#1A1A1A]">
              Добавить в словарь
            </h3>
            <p className="text-[11px] text-[#1A1A1A]/70 uppercase tracking-wider font-semibold">
              {targetStudentName ? `Для: ${targetStudentName}` : 'Единый словарь лексики'}
            </p>
          </div>
        </div>

        {/* Input Mode Toggle */}
        <div className="flex items-center bg-[#F6F5EE] p-1 rounded-xl neo-border-thin text-xs font-bold uppercase tracking-wider">
          <button
            type="button"
            onClick={() => setIsBulkMode(false)}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              !isBulkMode
                ? 'bg-[#1A1A1A] text-white'
                : 'text-[#1A1A1A]/70 hover:text-[#1A1A1A]'
            }`}
          >
            Одно выражение
          </button>
          <button
            type="button"
            onClick={() => setIsBulkMode(true)}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              isBulkMode
                ? 'bg-[#1A1A1A] text-white'
                : 'text-[#1A1A1A]/70 hover:text-[#1A1A1A]'
            }`}
          >
            Списком (Bulk)
          </button>
        </div>
      </div>

      {/* Manual Category Selection (Modern Pop / Candy Branding Pill Badges) */}
      <div className="mb-5 bg-[#FAF8F5] p-3.5 sm:p-4 rounded-2xl neo-border-thin">
        <div className="flex items-center justify-between mb-2.5">
          <label className="text-[11px] font-bold uppercase tracking-widest text-[#1A1A1A]/70 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#1A1A1A]" />
            Категория (по желанию):
          </label>
          <span className="text-[11px] text-[#1A1A1A]/50 italic hidden sm:inline">
            Слова идут в единый словарь. Категорию можно назначить сейчас или позже.
          </span>
        </div>
        <CandyCategorySelector
          categories={categories}
          selectedCategory={currentCat}
          onSelectCategory={handleCategoryChange}
          onOpenCategoryModal={onOpenCategoryModal}
          allLabel="Без категории"
          showAllOption={true}
          showAddButton={true}
          size="sm"
        />
      </div>

      {/* Input Area with Smart Auto-Translate Bar */}
      <div className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <label className="text-[11px] font-bold uppercase tracking-widest text-[#1A1A1A]/70">
            {isBulkMode ? 'Английские выражения (по одному на строку):' : 'Английское слово/фраза и русский перевод:'}
          </label>

          {/* Smart Auto-Translate Button */}
          <button
            type="button"
            onClick={handleSmartTranslate}
            disabled={isTranslating || !inputText.trim()}
            className="neo-btn bg-[#DFFF00] hover:bg-[#d0f000] text-[#1A1A1A] px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer neo-shadow-sm"
            title="Автоматически перевести на русский"
          >
            {isTranslating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Умный перевод...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-3.5 h-3.5 fill-[#1A1A1A]" />
                <span>✨ Умный автоперевод</span>
              </>
            )}
          </button>
        </div>

        <div className="relative">
          <textarea
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            rows={isBulkMode ? 5 : 2}
            placeholder={
              isBulkMode
                ? "self-conscious - застенчивый\nto look for - искать\nwell-being\nbreak the ice"
                : "например: self-conscious - застенчивый  (или введите только по-английски и нажмите Умный автоперевод)"
            }
            className="w-full bg-[#FAF8F5] neo-border rounded-xl p-4 text-[15px] sm:text-base leading-relaxed text-[#1A1A1A] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#DFFF00] transition-all font-sans font-medium placeholder-[#1A1A1A]/35"
            style={{
              fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif",
              letterSpacing: '0.01em',
            }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#1A1A1A]/60 mt-1.5 px-1">
          <span>
            💡 Слова с дефисом (например <code className="font-bold text-[#1A1A1A] bg-[#F6F5EE] px-1 rounded">self-conscious</code>, <code className="font-bold text-[#1A1A1A] bg-[#F6F5EE] px-1 rounded">well-being</code>) считаются <strong>одной лексической единицей</strong>.
          </span>
          {untranslatedCount > 0 && (
            <span className="text-amber-700 font-semibold">
              {untranslatedCount} без перевода (нажмите «✨ Умный автоперевод»)
            </span>
          )}
        </div>
      </div>

      {/* Quick Example Chips */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/50 mr-1 whitespace-nowrap">
          Быстрые примеры:
        </span>
        {[
          'self-conscious - застенчивый',
          'well-being - благополучие',
          'to look for - искать',
          'come up with - придумывать',
          'out-of-the-box - готовый, нестандартный',
        ].map((sample, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleQuickInsert(sample)}
            className="text-[11px] font-medium bg-[#F6F5EE] hover:bg-[#E3D7FF] text-[#1A1A1A] px-2.5 py-1 rounded-lg neo-border-thin transition-colors whitespace-nowrap shrink-0"
          >
            + {sample}
          </button>
        ))}
      </div>

      {/* Live Preview Card */}
      {parsedPreview.length > 0 && (
        <div className="mb-6 bg-[#F6F5EE] neo-border-thin rounded-xl p-4">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/70 flex items-center gap-1.5 whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5 text-[#1A1A1A]" />
              Предпросмотр карточек ({validCount} готово к добавлению)
            </span>
            {untranslatedCount > 0 && (
              <button
                type="button"
                onClick={handleSmartTranslate}
                className="text-[11px] font-extrabold text-[#1A1A1A] bg-[#DFFF00] hover:bg-[#d0f000] px-2.5 py-0.5 rounded-full neo-border-thin flex items-center gap-1"
              >
                <Wand2 className="w-3 h-3" />
                Перевести все {untranslatedCount}
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {parsedPreview.map((item, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg neo-border-thin flex items-center justify-between gap-3 ${
                  item.isValid ? 'bg-white' : 'bg-[#FFD1DC]/40 border-dashed'
                }`}
              >
                {item.isValid ? (
                  <>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#1A1A1A] tracking-tight">
                          {item.en}
                        </span>
                        <button
                          type="button"
                          onClick={() => speakPhrase(item.en)}
                          className="p-1 rounded-md hover:bg-[#F6F5EE] text-[#1A1A1A]/70 hover:text-[#1A1A1A] transition-colors shrink-0"
                          title="Послушать произношение"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-xs text-[#1A1A1A]/80 mt-0.5 font-serif italic text-base">
                        {item.ru}
                      </div>
                    </div>
                    <span className="text-[10px] uppercase font-extrabold tracking-wider bg-[#DFFF00] px-2.5 py-1 rounded-full neo-border-thin whitespace-nowrap shrink-0">
                      1 лексическая единица
                    </span>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-between gap-2">
                    <div className="text-xs text-[#1A1A1A]/80 flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        <strong>{item.en || item.original}</strong> — нет перевода.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const target = item.en || item.original;
                        const translated = await translateSmart(target);
                        if (translated) {
                          if (isBulkMode) {
                            const lines = inputText.split('\n');
                            lines[idx] = `${target} - ${translated}`;
                            setInputText(lines.join('\n'));
                          } else {
                            setInputText(`${target} - ${translated}`);
                          }
                        }
                      }}
                      className="text-[11px] font-bold bg-white hover:bg-[#DFFF00] px-2 py-1 rounded-md neo-border-thin text-[#1A1A1A] shrink-0"
                    >
                      Перевести
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#1A1A1A]/10">
        <div className="text-xs text-[#1A1A1A]/70 flex items-center gap-2">
          <SmileyIcon size={18} color="#C7F9CC" />
          <span>Категория карточки: <strong className="text-[#1A1A1A]">{currentCat || 'Без категории (Общий словарь)'}</strong></span>
        </div>

        <div className="flex items-center gap-3">
          {successToast && (
            <span className="text-xs font-bold text-emerald-900 bg-[#C7F9CC] px-3 py-1.5 rounded-lg neo-border-thin flex items-center gap-1.5 animate-fadeIn">
              <Check className="w-3.5 h-3.5" />
              {successToast}
            </span>
          )}

          <button
            type="button"
            onClick={handleAdd}
            disabled={validCount === 0}
            className={`neo-btn px-6 py-2.5 rounded-xl font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 ${
              validCount > 0
                ? 'bg-[#DFFF00] text-[#1A1A1A] cursor-pointer'
                : 'bg-gray-200 text-gray-400 border-gray-400 shadow-none cursor-not-allowed'
            }`}
          >
            <Plus className="w-4 h-4" />
            Добавить в словарь ({validCount})
          </button>
        </div>
      </div>
    </div>
  );
};
