import React from 'react';

export function BrandLogo({ variant = 'light', size = 'md' }) {
  const isDarkBg = variant === 'dark';
  const iconSize = size === 'sm' ? 32 : size === 'lg' ? 44 : 38;
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 select-none rn-logo-hover transition-transform active:scale-95">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-sm"
      >
        <rect
          width="40"
          height="40"
          rx="13"
          fill={isDarkBg ? '#f59e0b' : '#1c1917'}
        />
        {/* Warm roof */}
        <path
          d="M9.5 19.5L20 10.5L30.5 19.5"
          stroke={isDarkBg ? '#1c1917' : '#facc15'}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Cozy house walls */}
        <path
          d="M13.5 18.5V27.5C13.5 28.8807 14.6193 30 16 30H24C25.3807 30 26.5 28.8807 26.5 27.5V18.5"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Friendly warm smile curve */}
        <path
          d="M16.5 23.8C17.4 25.3 18.6 26 20 26C21.4 26 22.6 25.3 23.5 23.8"
          stroke={isDarkBg ? '#1c1917' : '#fde047'}
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        {/* Cute window dots */}
        <circle cx="17.2" cy="20.4" r="1.2" fill={isDarkBg ? '#1c1917' : '#fde047'} />
        <circle cx="22.8" cy="20.4" r="1.2" fill={isDarkBg ? '#1c1917' : '#fde047'} />
      </svg>
      <span className={`font-display font-extrabold tracking-tight ${textSize} leading-none`}>
        <span className={isDarkBg ? 'text-white' : 'text-[#1c1917]'}>Rent</span>
        <span className={isDarkBg ? 'text-[#fde047]' : 'text-[#ca8a04]'}>Nest</span>
      </span>
    </span>
  );
}
