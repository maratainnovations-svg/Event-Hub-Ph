import { useEffect, useState } from 'react';
import type { Supplier } from '../types';

interface SupplierLogoAvatarProps {
  supplier?: Pick<Supplier, 'name' | 'businessLogo' | 'hue'> | null;
  fallbackName?: string;
  sizeClass?: string;
  roundedClass?: string;
}

export function SupplierLogoAvatar({
  supplier,
  fallbackName = 'EH',
  sizeClass = 'w-11 h-11',
  roundedClass = 'rounded-xl',
}: SupplierLogoAvatarProps) {
  const [failed, setFailed] = useState(false);
  const logoSrc = supplier?.businessLogo;
  const displayName = supplier?.name || fallbackName;
  const hue = supplier?.hue ?? 330;

  useEffect(() => {
    setFailed(false);
  }, [logoSrc]);

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div
      className={`${sizeClass} ${roundedClass} border border-[var(--eh-line)] bg-white dark:bg-[var(--eh-elevated)] overflow-hidden shrink-0 flex items-center justify-center shadow-xs p-0.5`}
    >
      {logoSrc && !failed ? (
        <img
          src={logoSrc}
          alt={`${displayName} business logo`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain"
        />
      ) : (
        <span
          className={`w-full h-full ${roundedClass} flex items-center justify-center text-white font-display text-xs font-bold tracking-tight`}
          style={{
            background: `linear-gradient(135deg, hsl(${hue}, 50%, 35%), hsl(${hue + 40}, 60%, 50%))`,
          }}
        >
          {initials || 'EH'}
        </span>
      )}
    </div>
  );
}
