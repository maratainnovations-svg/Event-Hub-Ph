interface BrandLogoProps {
  size?: 'sm' | 'lg';
}

export function BrandLogo({ size = 'sm' }: BrandLogoProps) {
  const darkLogoSrc = '/assets/aistudio/11d7d6bb-141a-458d-aafa-ffa9125d393c_7cae9cde.png';
  const heightClass = size === 'lg' ? 'h-16 sm:h-20' : 'h-9';

  return (
    <span className="inline-flex items-center whitespace-nowrap shrink-0 select-none">
      {/* Light mode wordmark SVG matching EventHub PH editorial palette (#1C1917 + #A82848) */}
      <svg
        viewBox="0 0 360 88"
        className={`${heightClass} w-auto dark:hidden`}
        role="img"
        aria-label="EventHub PH"
      >
        <path
          d="M16 74 C60 82, 130 62, 188 30 C216 14, 240 8, 258 14 C236 18, 210 28, 178 46 C116 78, 52 86, 16 74 Z"
          fill="#A82848"
        />
        <text
          x="32"
          y="60"
          fontFamily="'Fraunces', Georgia, serif"
          fontWeight="600"
          fontStyle="italic"
          fontSize="44"
          fill="#1C1917"
        >
          Event
        </text>
        <text
          x="156"
          y="60"
          fontFamily="'Fraunces', Georgia, serif"
          fontWeight="700"
          fontSize="44"
          fill="#A82848"
        >
          Hub
        </text>
        <text
          x="252"
          y="60"
          fontFamily="'Fraunces', Georgia, serif"
          fontWeight="600"
          fontStyle="italic"
          fontSize="26"
          fill="#1C1917"
        >
          PH
        </text>
        {/* Minimal calendar emblem */}
        <rect
          x="266"
          y="6"
          width="46"
          height="32"
          rx="6"
          fill="none"
          stroke="#1C1917"
          strokeWidth="3.2"
        />
        <line x1="278" y1="2" x2="278" y2="10" stroke="#1C1917" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="300" y1="2" x2="300" y2="10" stroke="#1C1917" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="275" y="16" width="7" height="6" rx="1.5" fill="#A82848" />
        <rect x="286" y="16" width="7" height="6" rx="1.5" fill="#A82848" />
        <rect x="297" y="16" width="7" height="6" rx="1.5" fill="#A82848" />
        <rect x="275" y="25" width="7" height="6" rx="1.5" fill="#A82848" />
        <rect x="286" y="25" width="7" height="6" rx="1.5" fill="#A82848" />
        <path d="M332 10 L335 20 L345 23 L335 26 L332 36 L329 26 L319 23 L329 20 Z" fill="#A82848" />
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
