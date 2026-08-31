import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, FolderPlus } from 'lucide-react';
import { Category } from '../types';
import { getCandyStyle, Sparkle4Point, Starburst8Point } from './CandyPillBadge';

interface CandyCategoryDropdownProps {
  currentCategory?: string;
  categories: Category[];
  onSelectCategory: (categoryName: string) => void;
  onOpenCategoryModal?: () => void;
  size?: 'sm' | 'md';
  className?: string;
}

export const CandyCategoryDropdown: React.FC<CandyCategoryDropdownProps> = ({
  currentCategory = '',
  categories,
  onSelectCategory,
  onOpenCategoryModal,
  size = 'sm',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const style = currentCategory ? getCandyStyle(currentCategory) : null;
  const bgColor = currentCategory && style ? style.bgColor : '#F1EFEA';
  const isSparkle = currentCategory && style ? style.iconType === 'sparkle' : true;

  return (
    <div className={`relative inline-block ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          backgroundColor: bgColor,
          color: '#1A1A1A',
          fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif",
        }}
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold transition-all duration-150 cursor-pointer border-0 shadow-2xs hover:scale-[1.02] active:scale-98 select-none whitespace-nowrap ${
          size === 'sm' ? 'px-3 py-1 text-xs' : 'px-4 py-1.5 text-sm'
        }`}
        title="Нажмите, чтобы изменить категорию"
      >
        {currentCategory ? (
          isSparkle ? (
            <Sparkle4Point size={size === 'sm' ? 12 : 14} />
          ) : (
            <Starburst8Point size={size === 'sm' ? 12 : 14} />
          )
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-[#1A1A1A]/40" />
        )}
        <span className="truncate max-w-[140px]">
          {currentCategory || 'Без категории'}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1.5 z-40 bg-white neo-border rounded-2xl p-2.5 neo-shadow-md min-w-[210px] animate-fadeIn text-left">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#1A1A1A]/50 px-2.5 py-1 mb-1 border-b border-[#1A1A1A]/10">
            Выбрать категорию:
          </div>

          <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
            {/* Uncategorized option */}
            <button
              type="button"
              onClick={() => {
                onSelectCategory('');
                setIsOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-[#F6F5EE] transition-colors cursor-pointer ${
                !currentCategory ? 'bg-[#DFFF00] font-bold' : ''
              }`}
            >
              <span>— Без категории</span>
              {!currentCategory && <span className="text-[10px] font-extrabold">✓</span>}
            </button>

            {/* Existing Categories */}
            {categories.map((c, idx) => {
              const catStyle = getCandyStyle(c.name || idx);
              const isSelected = currentCategory === c.name;

              return (
                <button
                  key={c.id || idx}
                  type="button"
                  onClick={() => {
                    onSelectCategory(c.name);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold hover:opacity-90 transition-all cursor-pointer ${
                    isSelected ? 'ring-1 ring-[#1A1A1A] font-bold' : ''
                  }`}
                  style={{ backgroundColor: isSelected ? '#FAF8F5' : '#FFFFFF' }}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 flex items-center justify-center"
                    style={{ backgroundColor: catStyle.bgColor }}
                  />
                  <span className="flex-1 text-left truncate">{c.name}</span>
                  {isSelected && <span className="text-[10px] font-extrabold">✓</span>}
                </button>
              );
            })}
          </div>

          {onOpenCategoryModal && (
            <div className="pt-2 mt-1.5 border-t border-[#1A1A1A]/10">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenCategoryModal();
                }}
                className="w-full text-left px-3 py-1.5 rounded-xl text-xs font-bold text-[#1A1A1A] bg-[#E3D7FF]/60 hover:bg-[#E3D7FF] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>+ Создать категорию</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
