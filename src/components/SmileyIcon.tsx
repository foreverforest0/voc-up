import React from 'react';

interface SmileyIconProps {
  size?: number;
  color?: string; // Fill color (e.g. '#DFFF00', '#FFD1DC', '#E3D7FF', '#C7F9CC')
  strokeColor?: string;
  className?: string;
  variant?: 'smile' | 'wink' | 'open';
}

export const SmileyIcon: React.FC<SmileyIconProps> = ({
  size = 24,
  color = '#DFFF00',
  strokeColor = '#1A1A1A',
  className = '',
  variant = 'smile',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block select-none shrink-0 ${className}`}
    >
      {/* Circle Face Background */}
      <circle
        cx="24"
        cy="24"
        r="21"
        fill={color}
        stroke={strokeColor}
        strokeWidth="3"
      />
      
      {/* Eyes */}
      {variant === 'wink' ? (
        <>
          {/* Left Eye: dot */}
          <circle cx="16" cy="18" r="2.5" fill={strokeColor} />
          {/* Right Eye: wink arc */}
          <path
            d="M29 20C30.5 17.5 33.5 17.5 35 20"
            stroke={strokeColor}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="16" cy="18" r="2.5" fill={strokeColor} />
          <circle cx="32" cy="18" r="2.5" fill={strokeColor} />
        </>
      )}

      {/* Mouth */}
      {variant === 'open' ? (
        <path
          d="M15 27C17 33 31 33 33 27C33 31 30 35 24 35C18 35 15 31 15 27Z"
          fill={strokeColor}
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M15 27C18 33 30 33 33 27"
          stroke={strokeColor}
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
};
