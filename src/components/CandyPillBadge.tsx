import React from 'react';

// The 13 Sorbet / Candy palette colors requested
export const CANDY_PALETTE = {
  orange: '#F97A47',
  lavender: '#AC64FA',
  cornflower: '#9FB6FC',
  lime: '#DFFF4F',
  mint: '#94E4D3',
  skyBlue: '#A6D1FF',
  nude: '#D8BCAE',
  pistachio: '#ACDA35',
  peach: '#FBA9A3',
  pink: '#F68DBF',
  azure: '#43A6ED',
  mustard: '#F8C82B',
  sage: '#A0C5A0',
} as const;

export const CANDY_COLOR_LIST = [
  { name: 'orange', hex: '#F97A47', label: 'Оранжевый' },
  { name: 'lavender', hex: '#AC64FA', label: 'Лавандово-фиолетовый' },
  { name: 'cornflower', hex: '#9FB6FC', label: 'Васильковый' },
  { name: 'lime', hex: '#DFFF4F', label: 'Неоновый лайм' },
  { name: 'mint', hex: '#94E4D3', label: 'Мятный' },
  { name: 'skyBlue', hex: '#A6D1FF', label: 'Голубой' },
  { name: 'nude', hex: '#D8BCAE', label: 'Песочный / нюдовый' },
  { name: 'pistachio', hex: '#ACDA35', label: 'Фисташковый' },
  { name: 'peach', hex: '#FBA9A3', label: 'Персиковый' },
  { name: 'pink', hex: '#F68DBF', label: 'Розовый' },
  { name: 'azure', hex: '#43A6ED', label: 'Насыщенный лазурный' },
  { name: 'mustard', hex: '#F8C82B', label: 'Горчично-желтый' },
  { name: 'sage', hex: '#A0C5A0', label: 'Шалфейный' },
];

/**
 * 4-Point Sparkle Icon (Diamond / Star 4-point)
 */
export const Sparkle4Point: React.FC<{ size?: number; className?: string; color?: string }> = ({
  size = 14,
  className = '',
  color = '#1A1A1A',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={color}
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
  >
    {/* Geometric 4-point sparkle with curved concave edges */}
    <path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" />
  </svg>
);

/**
 * 8-Point Starburst / Asterisk Icon
 */
export const Starburst8Point: React.FC<{ size?: number; className?: string; color?: string }> = ({
  size = 14,
  className = '',
  color = '#1A1A1A',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={color}
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
  >
    {/* Sharp 8-pointed starburst / asterisk */}
    <path d="M12 0L13.8 8.2L22 4.2L15.8 12L22 19.8L13.8 15.8L12 24L10.2 15.8L2 19.8L8.2 12L2 4.2L10.2 8.2L12 0Z" />
  </svg>
);

/**
 * Deterministic color and icon helper based on string or index
 */
export function getCandyStyle(strOrIndex: string | number) {
  const colors = CANDY_COLOR_LIST;
  let idx = 0;
  if (typeof strOrIndex === 'number') {
    idx = Math.abs(strOrIndex) % colors.length;
  } else {
    // simple string hash
    let hash = 0;
    for (let i = 0; i < strOrIndex.length; i++) {
      hash = (hash << 5) - hash + strOrIndex.charCodeAt(i);
      hash |= 0;
    }
    idx = Math.abs(hash) % colors.length;
  }

  const isEven = idx % 2 === 0;
  return {
    bgColor: colors[idx].hex,
    colorName: colors[idx].name,
    iconType: isEven ? ('sparkle' as const) : ('starburst' as const),
  };
}

export interface CandyPillBadgeProps {
  label: string;
  bgColor?: string;
  icon?: 'sparkle' | 'starburst' | 'none' | React.ReactNode;
  iconIndex?: number;
  isSelected?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  disabled?: boolean;
  title?: string;
}

/**
 * Modern Pop / Candy Branding Pill Badge
 * - Form: `rounded-full`, `px-4.5 py-2` (or `px-3.5 py-1.5`), borderless or subtle matched border
 * - Icon: 4-pointed sparkle or 8-pointed starburst in `#1A1A1A`
 * - Typography: sans-serif `font-semibold` or `font-medium`, text `#1A1A1A`
 * - Interaction: smooth hover lift and active feedback
 */
export const CandyPillBadge: React.FC<CandyPillBadgeProps> = ({
  label,
  bgColor,
  icon,
  iconIndex,
  isSelected = false,
  onClick,
  onRemove,
  size = 'md',
  className = '',
  disabled = false,
  title,
}) => {
  // Determine color if not explicitly supplied
  const autoStyle = getCandyStyle(iconIndex ?? label);
  const finalBg = bgColor || autoStyle.bgColor;

  // Determine icon
  let renderIcon: React.ReactNode = null;
  const iconChoice = icon || (iconIndex !== undefined ? (iconIndex % 2 === 0 ? 'sparkle' : 'starburst') : autoStyle.iconType);

  if (iconChoice === 'sparkle') {
    renderIcon = <Sparkle4Point size={size === 'sm' ? 12 : size === 'lg' ? 16 : 14} />;
  } else if (iconChoice === 'starburst') {
    renderIcon = <Starburst8Point size={size === 'sm' ? 12 : size === 'lg' ? 16 : 14} />;
  } else if (iconChoice !== 'none' && React.isValidElement(iconChoice)) {
    renderIcon = iconChoice;
  }

  const sizeClasses = {
    sm: 'px-3 py-1 text-xs gap-1.5',
    md: 'px-4.5 py-2 text-sm gap-2',
    lg: 'px-6 py-2.5 text-base gap-2.5',
  }[size];

  const Comp = onClick ? 'button' : 'span';

  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      disabled={disabled}
      title={title || label}
      style={{
        backgroundColor: finalBg,
        color: '#1A1A1A',
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
      className={`inline-flex items-center justify-center rounded-full font-semibold tracking-normal transition-all duration-150 select-none whitespace-nowrap border-0 ${sizeClasses} ${
        onClick
          ? 'cursor-pointer hover:scale-[1.03] hover:opacity-95 active:scale-[0.98]'
          : ''
      } ${
        isSelected
          ? 'ring-2 ring-[#1A1A1A] ring-offset-2 ring-offset-[#F6F5EE] font-bold shadow-xs'
          : 'opacity-90 hover:opacity-100'
      } ${disabled ? 'opacity-40 cursor-not-allowed hover:scale-100' : ''} ${className}`}
    >
      {renderIcon}
      <span className="leading-none pt-0.5">{label}</span>
      {onRemove && (
        <span
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="ml-1 -mr-1 p-0.5 rounded-full hover:bg-black/15 transition-colors cursor-pointer"
          title="Удалить"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </span>
      )}
    </Comp>
  );
};

/**
 * Centered Flexible Tag Cloud component
 * `flex flex-wrap justify-center gap-2.5 max-w-2xl`
 */
export const CandyTagCloud: React.FC<{
  tags: Array<{ id: string | number; label: string; bgColor?: string }>;
  selectedTagId?: string | number | null;
  onSelectTag?: (tag: { id: string | number; label: string }) => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({
  tags,
  selectedTagId,
  onSelectTag,
  className = '',
  size = 'md',
}) => {
  return (
    <div className={`flex flex-wrap items-center justify-center gap-2.5 max-w-2xl mx-auto ${className}`}>
      {tags.map((tag, idx) => (
        <CandyPillBadge
          key={tag.id}
          label={tag.label}
          bgColor={tag.bgColor}
          iconIndex={idx}
          size={size}
          isSelected={selectedTagId === tag.id}
          onClick={onSelectTag ? () => onSelectTag(tag) : undefined}
        />
      ))}
    </div>
  );
};
