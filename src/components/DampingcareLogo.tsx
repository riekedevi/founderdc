import React from 'react';

export function DampingcareLogo({
  sizeClass = 'w-10 h-10',
  showWordmark = false,
}: {
  sizeClass?: string;
  showWordmark?: boolean;
}) {
  return (
    <div
      className={`${sizeClass} rounded-xl bg-white border border-[#f5cee0] shadow-xs flex flex-col items-center justify-center p-1 shrink-0`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 96"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Figur Biru (kanan, sedikit di belakang figur pink) */}
        <circle cx="67" cy="24" r="11.5" fill="#78AEFF" />
        <path
          d="M46 61C46 47.5 55.2 39 67 39C78.8 39 88 47.5 88 61V81C88 84.3 85.3 87 82 87H76C72.7 87 70 84.3 70 81V65.5C70 61.4 67.6 58.8 64.5 58.8C61.4 58.8 59 61.4 59 65.5V81C59 84.3 56.3 87 53 87H52C48.7 87 46 84.3 46 81V61Z"
          fill="#78AEFF"
        />

        {/* Figur Pink (kiri, di depan) */}
        <circle cx="33" cy="24" r="11.5" fill="#FF85B8" />
        <path
          d="M12 61C12 47.5 21.2 39 33 39C44.8 39 54 47.5 54 61V81C54 84.3 51.3 87 48 87H42.5C39.2 87 36.5 84.3 36.5 81V65.5C36.5 61.4 34.4 58.8 31.5 58.8C28.6 58.8 26.5 61.4 26.5 65.5V81C26.5 84.3 23.8 87 20.5 87H18C14.7 87 12 84.3 12 81V61Z"
          fill="#FF85B8"
        />

        {showWordmark && (
          <text
            x="50"
            y="95"
            textAnchor="middle"
            fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            fontWeight="800"
            fontSize="14"
            fill="#111827"
          >
            Dampingcare
          </text>
        )}
      </svg>
    </div>
  );
}
