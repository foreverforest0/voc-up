import React, { useState } from 'react';
import { X, Check, Tag } from 'lucide-react';
import { Category } from '../types';
import { CANDY_COLOR_LIST, CandyPillBadge, Sparkle4Point, Starburst8Point } from './CandyPillBadge';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCategory: (category: Category) => void;
  existingCategories: Category[];
}

export const CategoryModal: React.FC<CategoryModalProps> = ({
  isOpen,
  onClose,
  onAddCategory,
  existingCategories,
}) => {
  const [name, setName] = useState('');
  const [selectedColorHex, setSelectedColorHex] = useState(CANDY_COLOR_LIST[0].hex);
  const [selectedIcon, setSelectedIcon] = useState<'sparkle' | 'starburst'>('sparkle');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Введите название категории.');
      return;
    }

    if (existingCategories.some(c => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('Категория с таким названием уже существует.');
      return;
    }

    const newCat: Category = {
      id: `cat-${Date.now()}`,
      name: trimmed,
      color: 'lime',
    };

    onAddCategory(newCat);
    setName('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1A1A1A]/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF8F5] neo-border rounded-3xl p-6 sm:p-8 max-w-md w-full neo-shadow-lg animate-fadeIn">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#DFFF00] neo-border flex items-center justify-center">
              <Tag className="w-4 h-4 text-[#1A1A1A]" />
            </div>
            <h3 className="font-serif-headline text-2xl font-bold text-[#1A1A1A]">
              Новая категория
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-[#1A1A1A]/10 flex items-center justify-center text-[#1A1A1A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 block mb-1.5">
              Название категории
            </label>
            <input
              type="text"
              value={name}
              onChange={e => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="например: Путешествия, Phrasal Verbs, IT"
              autoFocus
              className="w-full bg-white neo-border rounded-xl p-3.5 text-sm font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#DFFF00]"
            />
            {error && <p className="text-xs text-rose-600 font-bold mt-1.5">{error}</p>}
          </div>

          {/* Live Preview */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 block mb-2">
              Предпросмотр стикера (Candy Pill):
            </label>
            <div className="p-4 bg-white neo-border-thin rounded-2xl flex items-center justify-center">
              <CandyPillBadge
                label={name.trim() || 'Ваша категория'}
                bgColor={selectedColorHex}
                icon={
                  selectedIcon === 'sparkle' ? (
                    <Sparkle4Point size={14} />
                  ) : (
                    <Starburst8Point size={14} />
                  )
                }
                size="md"
              />
            </div>
          </div>

          {/* Color Palette Selector */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 block mb-2">
              Палитра леденцовых оттенков:
            </label>
            <div className="grid grid-cols-7 gap-1.5">
              {CANDY_COLOR_LIST.map((col, idx) => (
                <button
                  key={col.hex}
                  type="button"
                  onClick={() => {
                    setSelectedColorHex(col.hex);
                    setSelectedIcon(idx % 2 === 0 ? 'sparkle' : 'starburst');
                  }}
                  style={{ backgroundColor: col.hex }}
                  className={`w-full aspect-square rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    selectedColorHex === col.hex
                      ? 'ring-2 ring-[#1A1A1A] ring-offset-2 scale-110'
                      : 'hover:scale-105 opacity-85 hover:opacity-100'
                  }`}
                  title={`${col.label} (${col.hex})`}
                >
                  {selectedColorHex === col.hex && <Check className="w-3.5 h-3.5 text-[#1A1A1A]" />}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="neo-btn flex-1 py-3 bg-[#DFFF00] font-bold text-sm text-[#1A1A1A] rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              Создать категорию
            </button>
            <button
              type="button"
              onClick={onClose}
              className="neo-btn flex-1 py-3 bg-white font-bold text-sm text-[#1A1A1A] rounded-xl flex items-center justify-center hover:bg-[#FAF8F5] cursor-pointer"
            >
              Отмена
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
