import { useEffect, useRef, useState } from 'react';
import { Heart, MapPin, Star } from 'lucide-react';
import { formatPhp } from '../data/suppliers';
import type { Supplier } from '../types';
import { triggerHaptic } from '../utils/haptics';

export function SupplierCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="bg-[var(--eh-card)] border border-[var(--eh-line)] rounded-2xl overflow-hidden flex flex-col shadow-[0_2px_14px_-4px_rgba(18,20,23,0.06)] dark:shadow-[0_4px_18px_-4px_rgba(0,0,0,0.35)]"
    >
      <div className="aspect-[16/10] w-full eh-shimmer" />
      <div className="p-4 space-y-3">
        <div className="space-y-1.5">
          <div className="h-4 w-3/4 rounded-md eh-shimmer" />
          <div className="h-3 w-1/2 rounded-md eh-shimmer" />
        </div>
        <div className="pt-2.5 border-t border-[var(--eh-line)] flex items-center justify-between gap-2">
          <div className="h-3.5 w-16 rounded-md eh-shimmer" />
          <div className="h-4 w-24 rounded-md eh-shimmer" />
        </div>
      </div>
    </div>
  );
}

interface SupplierCardProps {
  supplier: Supplier;
  isSaved: boolean;
  rating: number;
  reviewCount: number;
  hidePricing?: boolean;
  distanceLabel?: string;
  isNearbyVenue?: boolean;
  onOpen: (supplierId: string) => void;
  onToggleSave: (supplierId: string) => void;
}

export function SupplierCard({
  supplier,
  isSaved,
  rating,
  reviewCount,
  hidePricing = false,
  distanceLabel,
  isNearbyVenue = false,
  onOpen,
  onToggleSave,
}: SupplierCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const startingPrice = supplier.packages[0]?.price ?? 0;
  const initials = supplier.name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('');

  useEffect(() => {
    setImgFailed(false);
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [supplier.imageUrl]);

  return (
    <article className="group bg-[var(--eh-card)] border border-[var(--eh-line)] rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--eh-glass-border-hover)] hover:shadow-[0_12px_32px_-10px_rgba(18,20,23,0.12)] dark:hover:shadow-[0_14px_32px_-10px_rgba(0,0,0,0.55)] active:scale-[0.985] flex flex-col shadow-[0_2px_14px_-4px_rgba(18,20,23,0.06)] dark:shadow-[0_4px_18px_-4px_rgba(0,0,0,0.35)]">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--eh-elevated)]">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onOpen(supplier.id);
          }}
          className="w-full h-full block text-left cursor-pointer focus-visible:outline-none"
        >
          {supplier.imageUrl && !imgFailed ? (
            <>
              {!imgLoaded && (
                <div aria-hidden="true" className="absolute inset-0 eh-shimmer" />
              )}
              <img
                ref={imgRef}
                src={supplier.imageUrl}
                alt={`${supplier.name} — ${supplier.categories} in ${supplier.city}`}
                referrerPolicy="no-referrer"
                onLoad={() => setImgLoaded(true)}
                onError={() => {
                  setImgFailed(true);
                  setImgLoaded(true);
                }}
                className={`w-full h-full object-cover transition-[opacity,transform] duration-300 ease-out group-hover:scale-[1.03] ${
                  imgLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </>
          ) : (
            <div
              className="w-full h-full flex items-end p-4 text-white font-display text-3xl font-medium"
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
          className="group/save absolute top-2 right-2 w-11 h-11 inline-flex items-center justify-center active:scale-[0.9] transition-transform duration-150 ease-out cursor-pointer"
        >
          <span className="w-9 h-9 rounded-full bg-[#121417]/55 backdrop-blur-[12px] border border-white/20 flex items-center justify-center group-hover/save:bg-[#121417]/75 transition-all duration-150 ease-out">
            <Heart
              strokeWidth={1.6}
              className={`w-4 h-4 transition-transform duration-150 ease-out group-active/save:scale-90 ${
                isSaved ? 'text-[var(--eh-accent)] scale-105' : 'text-white'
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
        className="p-4 flex-1 flex flex-col justify-between gap-3 text-left cursor-pointer"
      >
        <div className="space-y-0.5">
          <h3 className="font-display text-[18px] font-medium text-[var(--eh-ink)] group-hover:text-[var(--eh-accent)] transition-colors leading-snug line-clamp-1">
            {supplier.name}
          </h3>
          <p className="text-xs text-[var(--eh-mute)] line-clamp-1">
            {supplier.categories} · {supplier.city}
          </p>
          {distanceLabel && (
            <p className="inline-flex items-center gap-1 text-xs font-medium text-[var(--eh-ink)]/80 pt-0.5 max-w-full">
              <MapPin
                strokeWidth={1.6}
                className={`w-3.5 h-3.5 shrink-0 ${
                  isNearbyVenue ? 'text-[var(--eh-accent)]' : 'text-[var(--eh-icon-muted)]'
                }`}
              />
              <span className="truncate tabular-nums">{distanceLabel}</span>
            </p>
          )}
        </div>

        <div className="pt-2.5 border-t border-[var(--eh-line)] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 tabular-nums text-xs text-[var(--eh-ink)] font-medium whitespace-nowrap">
            <Star className="w-3.5 h-3.5 text-[var(--eh-sun)] fill-[var(--eh-sun)] shrink-0" />
            <span>{rating.toFixed(1)}</span>
            <span className="text-[var(--eh-mute)] font-normal">({reviewCount})</span>
          </span>
          {!hidePricing && (
            <span className="tabular-nums text-[14px] font-semibold text-[var(--eh-ink)] whitespace-nowrap">
              <span className="text-[11px] font-normal text-[var(--eh-mute)] mr-1">From</span>
              {formatPhp(startingPrice)}
            </span>
          )}
        </div>
      </button>
    </article>
  );
}
