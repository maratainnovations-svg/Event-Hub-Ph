interface BrandLogoProps {
  size?: 'sm' | 'lg';
}

export function BrandLogo({ size = 'sm' }: BrandLogoProps) {
  const darkLogoSrc = '/assets/aistudio/11d7d6bb-141a-458d-aafa-ffa9125d393c_7cae9cde.png';
  const heightClass = size === 'lg' ? 'h-16 sm:h-20' : 'h-9';

  return (
    <span className="inline-flex items-center whitespace-nowrap shrink-0 select-none">
      {/* Light mode wordmark SVG matching the dark mode EventHub PH brand asset */}
      <svg
        viewBox="0 0 430 118"
        className={`${heightClass} w-auto dark:hidden`}
        role="img"
        aria-label="EventHub PH"
      >
        {/* Bottom-left to top-right pink swoosh framing EventHub without crossing the text */}
        <path
          d="M12 88 C62 110, 146 104, 206 82 C136 108, 48 118, 8 92 C2 88, 12 72, 46 58 C24 72, 10 82, 12 88 Z"
          fill="#F02678"
        />
        <path
          d="M158 38 C214 14, 272 6, 304 18 C318 24, 314 38, 294 44 C306 34, 304 24, 286 22 C252 18, 204 26, 158 38 Z"
          fill="#F02678"
        />

        {/* Bold italic modern sans-serif wordmark */}
        <text
          x="36"
          y="82"
          fontFamily="'Plus Jakarta Sans', 'Manrope', system-ui, sans-serif"
          fontWeight="800"
          fontStyle="italic"
          fontSize="52"
          letterSpacing="-1.5"
          fill="#14181F"
        >
          Event
        </text>
        <text
          x="182"
          y="82"
          fontFamily="'Plus Jakarta Sans', 'Manrope', system-ui, sans-serif"
          fontWeight="800"
          fontStyle="italic"
          fontSize="52"
          letterSpacing="-1.5"
          fill="#F02678"
        >
          Hub
        </text>
        <text
          x="302"
          y="82"
          fontFamily="'Plus Jakarta Sans', 'Manrope', system-ui, sans-serif"
          fontWeight="800"
          fontStyle="italic"
          fontSize="28"
          letterSpacing="0.5"
          fill="#14181F"
        >
          PH
        </text>

        {/* Calendar emblem matching dark mode asset */}
        <rect
          x="318"
          y="10"
          width="62"
          height="42"
          rx="8"
          fill="none"
          stroke="#14181F"
          strokeWidth="3.8"
          transform="rotate(8 349 31)"
        />
        <line x1="335" y1="4" x2="334" y2="14" stroke="#14181F" strokeWidth="4.2" strokeLinecap="round" />
        <line x1="365" y1="8" x2="364" y2="18" stroke="#14181F" strokeWidth="4.2" strokeLinecap="round" />
        <g transform="rotate(8 349 31)">
          <path d="M329 22 L338 22 L338 29 L329 29 Z" fill="#F02678" />
          <rect x="344" y="21" width="10" height="8" rx="2" fill="#F02678" />
          <rect x="359" y="21" width="10" height="8" rx="2" fill="#F02678" />
          <rect x="329" y="33" width="10" height="8" rx="2" fill="#F02678" />
          <rect x="344" y="33" width="10" height="8" rx="2" fill="#F02678" />
          <rect x="359" y="33" width="10" height="8" rx="2" fill="#F02678" />
        </g>

        {/* 4-point sparkle star */}
        <path
          d="M405 18 L409 30 L421 34 L409 38 L405 50 L401 38 L389 34 L401 30 Z"
          fill="#F02678"
        />
      </svg>

      {/* Dark mode brand asset provided by user */}
      <img
        src={darkLogoSrc}
        alt="EventHub PH"
        referrerPolicy="no-referrer"
        className={`${heightClass} w-auto hidden dark:block object-contain`}
      />
    </span>
  );
}
