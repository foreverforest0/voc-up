import React from 'react';
import { SmileyIcon } from './SmileyIcon';

interface MarqueeTickerProps {
  bg?: string;
  className?: string;
  items?: string[];
}

export const MarqueeTicker: React.FC<MarqueeTickerProps> = ({
  bg = 'bg-[#DFFF00]',
  className = '',
  items = [
    'VOC UP! VOCABULARY LAB',
    'MASTER PHRASAL VERBS & IDIOMS',
    'PLAYFUL TRAINING STUDIO',
    'TEACHER & STUDENT SYNC',
    'AUDIO DRILLS & ACTIVE RECALL',
    'EXPAND YOUR LEXICON DAILY'
  ],
}) => {
  const repeated = [...items, ...items, ...items, ...items];

  return (
    <div
      className={`w-full overflow-hidden border-y-[1.5px] border-[#1A1A1A] py-2 ${bg} select-none ${className}`}
    >
      <div className="animate-marquee flex items-center gap-6 whitespace-nowrap">
        {repeated.map((item, idx) => (
          <div key={idx} className="flex items-center gap-4 text-xs font-extrabold uppercase tracking-widest text-[#1A1A1A]">
            <span>{item}</span>
            <SmileyIcon
              size={18}
              color={idx % 2 === 0 ? '#FFD1DC' : '#E3D7FF'}
              variant={idx % 3 === 0 ? 'wink' : 'smile'}
            />
            <span className="text-black/40 font-bold">/</span>
          </div>
        ))}
      </div>
    </div>
  );
};
