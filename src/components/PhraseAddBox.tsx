import React, { useState, useMemo } from 'react';
import { Plus, Sparkles, Check, Volume2, HelpCircle, Layers } from 'lucide-react';
import { Category, WordEntry } from '../types';
import { parseBulkPhrases, parsePhraseLine } from '../lib/phraseParser';
import { speakPhrase } from '../lib/speech';
import { SmileyIcon } from './SmileyIcon';

interface PhraseAddBoxProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  onAddPhrases: (entries: { en: string; ru: string; cat: string }[]) => void;
  onOpenCategoryModal: () => void;
  targetStudentName?: string;
  className?: string;
}

export const PhraseAddBox: React.FC<PhraseAddBoxProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
  onAddPhrases,
  onOpenCategoryModal,
  targetStudentName,
  className = '',
}) => {
  const [inputText, setInputText] = useState('');
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Live parsed result for the current input
  const parsedPreview = useMemo(() => {
    if (!inputText.trim()) return [];
    return parseBulkPhrases(inputText);
  }, [inputText]);

  const validCount = parsedPreview.filter(p => p.isValid).length;

  const handleAdd = () => {
    if (validCount === 0) return;

    const toAdd = parsedPreview
      .filter(p => p.isValid)
      .map(p => ({
        en: p.en,
        ru: p.ru,
        cat: selectedCategory,
      }));

    onAddPhrases(toAdd);
    setInputText('');
    setSuccessToast(`Added ${toAdd.length} phrase${toAdd.length > 1 ? 's' : ''}!`);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const handleQuickInsert = (sample: string) => {
    if (isBulkMode) {
      setInputText(prev => (prev ? `${prev}\n${sample}` : sample));
    } else {
      setInputText(sample);
    }
  };

  return (
    <div className={`bg-white neo-border rounded-2xl p-6 sm:p-8 neo-shadow ${className}`}>
      {/* Header with Title & Student target */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#DFFF00] neo-border flex items-center justify-center font-bold text-lg">
            <Plus className="w-5 h-5 text-[#1A1A1A]" />
          </div>
          <div>
            <h3 className="font-serif-headline text-2xl font-bold tracking-tight text-[#1A1A1A]">
              Add Vocabulary & Phrases
            </h3>
            <p className="text-xs text-[#1A1A1A]/70 uppercase tracking-wider font-semibold">
              {targetStudentName ? `Adding for: ${targetStudentName}` : 'Master Deck Builder'}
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
            Single Phrase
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
            Bulk Paste (Multi-line)
          </button>
        </div>
      </div>

      {/* Category Pills Bar */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-2">
          <label className="text-[11px] font-bold uppercase tracking-widest text-[#1A1A1A]/60 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            Select Deck Category
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {categories.map(cat => {
            const isSelected = selectedCategory === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.name)}
                className={`text-xs font-bold px-3.5 py-1.5 rounded-full neo-border-thin transition-all select-none whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#1A1A1A] text-[#DFFF00] neo-shadow-sm -translate-y-0.5'
                    : 'bg-[#FAF8F5] text-[#1A1A1A] hover:bg-[#F6F5EE]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenCategoryModal}
            className="text-xs font-bold px-3.5 py-1.5 rounded-full neo-border-thin bg-[#DFFF00] text-[#1A1A1A] hover:bg-[#d0f000] flex items-center gap-1 transition-transform active:scale-95 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Category
          </button>
        </div>
      </div>

      {/* Text Area with Craft Typography for Russian & English */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[11px] font-bold uppercase tracking-widest text-[#1A1A1A]/60">
            {isBulkMode ? 'Paste List (1 phrase per line)' : 'Phrase & Russian Translation'}
          </label>
          <span className="text-xs text-[#1A1A1A]/60 italic whitespace-nowrap">
            English phrase counts as 1 card (e.g. "to look for - искать")
          </span>
        </div>

        <div className="relative">
          <textarea
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            rows={isBulkMode ? 5 : 2}
            placeholder={
              isBulkMode
                ? "to look for - искать\ncome up with - придумывать\nbreak the ice - растопить лед\ntake into account - принимать во внимание"
                : "e.g. to look for - искать"
            }
            className="w-full bg-[#FAF8F5] neo-border rounded-xl p-4 text-[15px] sm:text-base leading-relaxed text-[#1A1A1A] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#DFFF00] transition-all font-sans font-medium placeholder-[#1A1A1A]/35"
            style={{
              fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif",
              letterSpacing: '0.01em',
            }}
          />
        </div>
      </div>

      {/* Quick Example Chips */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/50 mr-1 whitespace-nowrap">
          Quick Suggestions:
        </span>
        {[
          'to look for - искать',
          'come up with - придумывать',
          'run out of - заканчиваться',
          'break the ice - разрядить обстановку',
        ].map((sample, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleQuickInsert(sample)}
            className="text-[11px] font-medium bg-[#F6F5EE] hover:bg-[#E3D7FF] text-[#1A1A1A] px-3 py-1.5 rounded-lg neo-border-thin transition-colors whitespace-nowrap shrink-0"
          >
            + {sample}
          </button>
        ))}
      </div>

      {/* Live Preview Card (Shows that multi-word expressions are grouped as 1 single card) */}
      {parsedPreview.length > 0 && (
        <div className="mb-6 bg-[#F6F5EE] neo-border-thin rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/70 flex items-center gap-1.5 whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5 text-[#1A1A1A]" />
              Live Phrase Card Preview ({validCount} valid)
            </span>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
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
                          title="Listen to phrase"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-xs text-[#1A1A1A]/75 mt-0.5 font-serif italic text-base">
                        {item.ru}
                      </div>
                    </div>
                    <span className="text-[10px] uppercase font-extrabold tracking-wider bg-[#DFFF00] px-2.5 py-1 rounded-full neo-border-thin whitespace-nowrap shrink-0">
                      1 Card
                    </span>
                  </>
                ) : (
                  <div className="text-xs text-[#1A1A1A]/70 flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-red-500 shrink-0" />
                    <span>
                      Include English phrase and Russian translation separated by " - " or space (e.g. <b>to look for - искать</b>)
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#1A1A1A]/10">
        <div className="text-xs text-[#1A1A1A]/60 flex items-center gap-2">
          <SmileyIcon size={18} color="#C7F9CC" />
          <span>Category: <strong className="text-[#1A1A1A]">{selectedCategory}</strong></span>
        </div>

        <div className="flex items-center gap-3">
          {successToast && (
            <span className="text-xs font-bold text-emerald-800 bg-[#C7F9CC] px-3 py-1.5 rounded-lg neo-border-thin flex items-center gap-1.5 animate-fadeIn">
              <Check className="w-3.5 h-3.5" />
              {successToast}
            </span>
          )}

          <button
            type="button"
            onClick={handleAdd}
            disabled={validCount === 0}
            className={`neo-btn px-6 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 ${
              validCount > 0
                ? 'bg-[#DFFF00] text-[#1A1A1A] cursor-pointer'
                : 'bg-gray-200 text-gray-400 border-gray-400 shadow-none cursor-not-allowed'
            }`}
          >
            <Plus className="w-4 h-4" />
            Add {validCount > 1 ? `${validCount} Phrases` : 'Phrase Card'}
          </button>
        </div>
      </div>
    </div>
  );
};
