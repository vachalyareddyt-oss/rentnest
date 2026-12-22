import React from 'react';

export function BrandLogo({ variant = 'light', size = 'md' }) {
  const isDarkBg = variant === 'dark';
  const iconSize = size === 'sm' ? 30 : size === 'lg' ? 42 : 36;
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <rect
          width="40"
          height="40"
          rx="11"
          fill={isDarkBg ? '#0d9488' : '#0f2942'}
        />
        <path
          d="M10 19.5L20 11L30 19.5"
          stroke="#ffffff"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13.5 18V28C13.5 28.8284 14.1716 29.5 15 29.5H25C25.8284 29.5 26.5 28.8284 26.5 28V18"
          stroke={isDarkBg ? '#ccfbf1' : '#2dd4bf'}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M17.5 29.5V23.5C17.5 22.6716 18.1716 22 19 22H21C21.8284 22 22.5 22.6716 22.5 23.5V29.5"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`font-display font-extrabold tracking-tight ${textSize} leading-none`}>
        <span className={isDarkBg ? 'text-white' : 'text-[#0f2942]'}>Rent</span>
        <span className="text-[#0d9488]">Nest</span>
      </span>
    </span>
  );
}
