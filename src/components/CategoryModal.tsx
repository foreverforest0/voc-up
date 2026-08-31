import React, { useState } from 'react';
import { X, Check, Tag } from 'lucide-react';
import { Category } from '../types';

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCategory: (category: Category) => void;
  existingCategories: Category[];
}

const COLOR_OPTIONS: { id: Category['color']; label: string; bg: string }[] = [
  { id: 'lime', label: 'Electric Lime', bg: 'bg-[#DFFF00]' },
  { id: 'pink', label: 'Blush Pink', bg: 'bg-[#FFD1DC]' },
  { id: 'lavender', label: 'Lavender', bg: 'bg-[#E3D7FF]' },
  { id: 'mint', label: 'Mint Green', bg: 'bg-[#C7F9CC]' },
  { id: 'blue', label: 'Baby Blue', bg: 'bg-[#BEE1E6]' },
  { id: 'yellow', label: 'Pale Yellow', bg: 'bg-[#FEF9C3]' },
  { id: 'peach', label: 'Soft Peach', bg: 'bg-[#FDE2E4]' },
];

export const CategoryModal: React.FC<CategoryModalProps> = ({
  isOpen,
  onClose,
  onAddCategory,
  existingCategories,
}) => {
  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState<Category['color']>('lime');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please provide a category title.');
      return;
    }

    if (existingCategories.some(c => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('A category with this name already exists.');
      return;
    }

    const newCat: Category = {
      id: `cat-${Date.now()}`,
      name: trimmed,
      color: selectedColor,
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
              New Deck Category
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-[#1A1A1A]/10 flex items-center justify-center text-[#1A1A1A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 block mb-1.5">
              Category Name
            </label>
            <input
              type="text"
              value={name}
              onChange={e => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="e.g. Travel & Transport, Phrasal Verbs"
              autoFocus
              className="w-full bg-white neo-border rounded-xl p-3.5 text-sm font-semibold text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#DFFF00]"
            />
            {error && <p className="text-xs text-rose-600 font-bold mt-1.5">{error}</p>}
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60 block mb-2">
              Pastel Badge Accent
            </label>
            <div className="grid grid-cols-4 gap-2">
              {COLOR_OPTIONS.map(col => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setSelectedColor(col.id)}
                  className={`p-2 rounded-xl neo-border-thin flex flex-col items-center gap-1 transition-all ${col.bg} ${
                    selectedColor === col.id ? 'ring-2 ring-[#1A1A1A] neo-shadow-sm scale-105' : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-tight text-[#1A1A1A] truncate w-full text-center">
                    {col.label.split(' ')[0]}
                  </span>
                  {selectedColor === col.id && <Check className="w-3 h-3 text-[#1A1A1A]" />}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="neo-btn flex-1 py-3 bg-[#DFFF00] font-bold text-sm text-[#1A1A1A] rounded-xl flex items-center justify-center gap-2"
            >
              Create Category
            </button>
            <button
              type="button"
              onClick={onClose}
              className="neo-btn flex-1 py-3 bg-white font-bold text-sm text-[#1A1A1A] rounded-xl flex items-center justify-center hover:bg-[#FAF8F5]"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
