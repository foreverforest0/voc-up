import React from 'react';
import { FolderPlus } from 'lucide-react';
import { Category } from '../types';
import { CandyPillBadge, getCandyStyle, Sparkle4Point, Starburst8Point } from './CandyPillBadge';

interface CandyCategorySelectorProps {
  categories: Category[];
  selectedCategory: string; // '' means Uncategorized/All
  onSelectCategory: (catName: string) => void;
  onOpenCategoryModal?: () => void;
  allLabel?: string;
  showAllOption?: boolean;
  showAddButton?: boolean;
  centered?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export const CandyCategorySelector: React.FC<CandyCategorySelectorProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
  onOpenCategoryModal,
  allLabel = 'Без категории',
  showAllOption = true,
  showAddButton = true,
  centered = false,
  size = 'sm',
  className = '',
}) => {
  return (
    <div
      className={`flex flex-wrap items-center gap-2.5 ${
        centered ? 'justify-center max-w-2xl mx-auto' : 'justify-start'
      } ${className}`}
    >
      {/* All / Uncategorized Option */}
      {showAllOption && (
        <CandyPillBadge
          label={allLabel}
          bgColor={!selectedCategory ? '#1A1A1A' : '#EAE8E3'}
          icon={<Sparkle4Point size={size === 'sm' ? 12 : 14} color={!selectedCategory ? '#DFFF00' : '#1A1A1A'} />}
          size={size}
          isSelected={!selectedCategory}
          onClick={() => onSelectCategory('')}
          className={!selectedCategory ? '!text-[#DFFF00]' : ''}
        />
      )}

      {/* Category Pills with alternating sorbet colors & sparkle/starburst icons */}
      {categories.map((cat, idx) => {
        const isSelected = selectedCategory === cat.name;
        const style = getCandyStyle(cat.name || idx);
        const iconType = idx % 2 === 0 ? 'sparkle' : 'starburst';

        return (
          <CandyPillBadge
            key={cat.id || idx}
            label={cat.name}
            bgColor={isSelected ? '#1A1A1A' : style.bgColor}
            icon={
              iconType === 'sparkle' ? (
                <Sparkle4Point size={size === 'sm' ? 12 : 14} color={isSelected ? '#DFFF00' : '#1A1A1A'} />
              ) : (
                <Starburst8Point size={size === 'sm' ? 12 : 14} color={isSelected ? '#DFFF00' : '#1A1A1A'} />
              )
            }
            size={size}
            isSelected={isSelected}
            onClick={() => onSelectCategory(cat.name)}
            className={isSelected ? '!text-[#DFFF00]' : ''}
          />
        );
      })}

      {/* Create Category Action Button */}
      {showAddButton && onOpenCategoryModal && (
        <button
          type="button"
          onClick={onOpenCategoryModal}
          style={{
            backgroundColor: '#E3D7FF',
            color: '#1A1A1A',
            fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif",
          }}
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold hover:bg-[#d8cbfa] transition-all hover:scale-[1.03] active:scale-95 cursor-pointer border-0 shadow-2xs whitespace-nowrap"
        >
          <FolderPlus className="w-3.5 h-3.5 text-[#1A1A1A]" />
          <span>+ Создать свою категорию</span>
        </button>
      )}
    </div>
  );
};
