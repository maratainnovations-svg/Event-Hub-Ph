import { useState } from 'react';
import { Heart, Star } from 'lucide-react';
import { formatPhp } from '../data/suppliers';
import type { Supplier } from '../types';
import { triggerHaptic } from '../utils/haptics';

interface SupplierCardProps {
  supplier: Supplier;
  isSaved: boolean;
  rating: number;
  reviewCount: number;
  hidePricing?: boolean;
  onOpen: (supplierId: string) => void;
  onToggleSave: (supplierId: string) => void;
}

export function SupplierCard({
  supplier,
  isSaved,
  rating,
  reviewCount,
  hidePricing = false,
  onOpen,
  onToggleSave,
}: SupplierCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const startingPrice = supplier.packages[0]?.price ?? 0;
  const initials = supplier.name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('');

  return (
    <article className="group bg-[var(--eh-card)]/75 backdrop-blur-[16px] border border-[var(--eh-glass-border)] rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--eh-glass-border-hover)] hover:shadow-xl hover:shadow-black/25 active:scale-[0.98] flex flex-col shadow-md shadow-black/10">
      <div className="relative aspect-[16/11] sm:aspect-[4/3] w-full overflow-hidden bg-[var(--eh-elevated)]">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onOpen(supplier.id);
          }}
          className="w-full h-full block text-left cursor-pointer focus-visible:outline-none"
        >
          {supplier.imageUrl && !imgFailed ? (
            <img
              src={supplier.imageUrl}
              alt={`${supplier.name} — ${supplier.categories} in ${supplier.city}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div
              className="w-full h-full flex items-end p-3 sm:p-4 text-white font-display text-2xl sm:text-3xl font-semibold"
              style={{
                background: `linear-gradient(135deg, hsl(${supplier.hue}, 38%, 26%), hsl(${
                  supplier.hue + 35
                }, 46%, 44%))`,
              }}
            >
              {initials}
            </div>
          )}
        </button>



        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            triggerHaptic(10);
            onToggleSave(supplier.id);
          }}
          aria-label={isSaved ? `Remove ${supplier.name} from saved` : `Save ${supplier.name}`}
          className="absolute top-0.5 right-0.5 w-10 h-10 sm:w-11 sm:h-11 inline-flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
        >
          <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#0D0F13]/55 backdrop-blur-[12px] border border-white/15 flex items-center justify-center hover:bg-[#0D0F13]/75 transition-colors">
            <Heart
              strokeWidth={1.5}
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                isSaved ? 'text-[var(--eh-accent)]' : 'text-[#F4F5F7]'
              }`}
              fill={isSaved ? 'currentColor' : 'none'}
            />
          </span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          triggerHaptic(6);
          onOpen(supplier.id);
        }}
        className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2 text-left cursor-pointer"
      >
        <div className="space-y-0.5">
          <h3 className="font-display text-[15px] sm:text-[18px] font-semibold text-[var(--eh-ink)] group-hover:text-[var(--eh-accent)] transition-colors leading-snug line-clamp-1">
            {supplier.name}
          </h3>
          <p className="text-[11px] sm:text-xs text-[var(--eh-mute)] line-clamp-1">
            {supplier.categories} · {supplier.city}
          </p>
        </div>

        <div className="pt-1.5 sm:pt-2 border-t border-[var(--eh-glass-border)] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 tabular-nums text-[11px] sm:text-xs text-[var(--eh-ink)] font-medium whitespace-nowrap">
            <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[var(--eh-sun)] fill-[var(--eh-sun)] shrink-0" />
            <span>{rating.toFixed(1)}</span>
            <span className="text-[var(--eh-mute)] font-normal">({reviewCount})</span>
          </span>
          {!hidePricing && (
            <span className="font-semibold tabular-nums text-[13px] sm:text-[15px] text-[var(--eh-accent)] whitespace-nowrap">
              {formatPhp(startingPrice)}
            </span>
          )}
        </div>
      </button>
    </article>
  );
}
