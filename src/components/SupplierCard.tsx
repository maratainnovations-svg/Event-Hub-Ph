import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Award, Heart, ShieldCheck, Star } from 'lucide-react';
import { getSatisfactionStats } from '../data/suppliers';
import type { Review, Supplier } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { SupplierLogoAvatar } from './SupplierLogoAvatar';

export function SupplierCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="bg-[var(--eh-card)] border border-[var(--eh-line)] rounded-2xl overflow-hidden flex flex-col shadow-[0_2px_14px_-4px_rgba(18,20,23,0.06)] dark:shadow-[0_4px_18px_-4px_rgba(0,0,0,0.35)]"
    >
      <div className="aspect-[16/9] w-full eh-shimmer" />
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl eh-shimmer shrink-0" />
          <div className="space-y-1.5 flex-1">
            <div className="h-4 w-3/4 rounded-md eh-shimmer" />
            <div className="h-3 w-1/2 rounded-md eh-shimmer" />
          </div>
        </div>
        <div className="pt-2.5 border-t border-[var(--eh-line)] flex items-center justify-between gap-2">
          <div className="h-3.5 w-24 rounded-md eh-shimmer" />
          <div className="h-8 w-28 rounded-xl eh-shimmer" />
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
  reviews?: Review[];
  featuredLabel?: string;
  compact?: boolean;
  onOpen: (supplierId: string) => void;
  onToggleSave: (supplierId: string) => void;
}

export function SupplierCard({
  supplier,
  isSaved,
  rating,
  reviewCount,
  reviews = [],
  featuredLabel,
  compact = false,
  onOpen,
  onToggleSave,
}: SupplierCardProps) {
  const coverSrc = supplier.coverPhoto || supplier.imageUrl;
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  const satisfaction = getSatisfactionStats(
    rating,
    reviewCount,
    reviews,
    supplier.ownerUid === 'system'
  );

  const initials = supplier.name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  useEffect(() => {
    setImgFailed(false);
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [coverSrc]);

  return (
    <article className="group bg-[var(--eh-card)] border border-[var(--eh-line)] rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--eh-glass-border-hover)] hover:shadow-[0_12px_32px_-10px_rgba(18,20,23,0.12)] dark:hover:shadow-[0_14px_32px_-10px_rgba(0,0,0,0.55)] active:scale-[0.985] flex flex-col shadow-[0_2px_14px_-4px_rgba(18,20,23,0.06)] dark:shadow-[0_4px_18px_-4px_rgba(0,0,0,0.35)]">
      {/* 16:9 Portfolio / Cover Photography */}
      <div className={`relative ${compact ? 'aspect-[16/9.5]' : 'aspect-[16/9]'} w-full overflow-hidden bg-[var(--eh-elevated)]`}>
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onOpen(supplier.id);
          }}
          className="w-full h-full block text-left cursor-pointer focus-visible:outline-none"
        >
          {coverSrc && !imgFailed ? (
            <>
              {!imgLoaded && <div aria-hidden="true" className="absolute inset-0 eh-shimmer" />}
              <img
                ref={imgRef}
                src={coverSrc}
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
              className="w-full h-full flex items-end p-4 text-white font-display text-3xl font-semibold"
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

        {/* Top-left Featured / Satisfaction indicator */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5 max-w-[75%]">
          {featuredLabel && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-[var(--eh-brand)] text-white shadow-md">
              <Award className="w-3 h-3 shrink-0" />
              <span>{featuredLabel}</span>
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold backdrop-blur-[12px] shadow-md border ${
              satisfaction.isNewSupplier
                ? 'bg-sky-600/90 border-sky-300/30 text-white'
                : 'bg-[#121417]/80 border-white/15 text-white'
            }`}
          >
            {satisfaction.isNewSupplier
              ? 'New Supplier'
              : `${satisfaction.percentage}% Client Satisfaction`}
          </span>
        </div>

        {/* Top-right Save Heart Button */}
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

      {/* Card Body: Branding + Reputation + View Portfolio CTA (Zero Prices) */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onOpen(supplier.id);
          }}
          className="text-left cursor-pointer space-y-2 w-full"
        >
          <div className="flex items-start gap-3 min-w-0">
            <SupplierLogoAvatar
              supplier={supplier}
              sizeClass="w-12 h-12"
              roundedClass="rounded-xl"
            />
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="font-display text-[17px] font-semibold text-[var(--eh-ink)] group-hover:text-[var(--eh-accent)] transition-colors leading-snug truncate">
                  {supplier.name}
                </h3>
                {supplier.isActive && (
                  <ShieldCheck
                    className="w-4 h-4 text-[var(--eh-ok)] shrink-0"
                    strokeWidth={2}
                    aria-label="Verified Supplier"
                  />
                )}
              </div>
              <p className="text-xs font-medium text-[var(--eh-mute)] truncate">
                {supplier.categories}
              </p>
              <p className="text-xs text-[var(--eh-mute)]/90 truncate">{supplier.city}</p>
            </div>
          </div>

          {/* Reputation Metrics Row */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pt-0.5 pb-0.5">
            <span className="inline-flex items-center gap-1 tabular-nums font-semibold text-[var(--eh-ink)]">
              <Star className="w-3.5 h-3.5 text-[var(--eh-sun)] fill-[var(--eh-sun)] shrink-0" />
              <span>{rating.toFixed(1)}/5</span>
            </span>
            <span className="text-[var(--eh-mute)] tabular-nums">
              {satisfaction.verifiedCount}{' '}
              {satisfaction.verifiedCount === 1 ? 'verified review' : 'verified reviews'}
            </span>
          </div>
        </button>

        <div className="pt-2.5 border-t border-[var(--eh-line)] flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[var(--eh-mute)] truncate">
            {supplier.isActive ? 'Verified Partner' : 'Supplier'}
          </span>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onOpen(supplier.id);
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--eh-brand)]/10 text-[var(--eh-brand)] hover:bg-[var(--eh-brand)] hover:text-white text-xs font-semibold transition-all duration-150 ease-out cursor-pointer"
          >
            <span>View Portfolio</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
