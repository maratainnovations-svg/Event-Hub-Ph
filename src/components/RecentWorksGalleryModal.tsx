import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import { Camera, ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import type { Supplier, SupplierMediaItem } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { SupplierLogoAvatar } from './SupplierLogoAvatar';

interface RecentWorksGalleryModalProps {
  open: boolean;
  supplier: Supplier;
  photos: SupplierMediaItem[];
  loading?: boolean;
  onClose: () => void;
}

function getCreatedAtMillis(item: SupplierMediaItem): number {
  if (typeof item.createdAtMs === 'number' && item.createdAtMs > 0) {
    return item.createdAtMs;
  }
  const raw = item.createdAt as { toMillis?: () => number; seconds?: number } | Date | number | undefined;
  if (!raw) return 0;
  if (typeof raw === 'number') return raw;
  if (raw instanceof Date) return raw.getTime();
  if (typeof raw.toMillis === 'function') return raw.toMillis();
  if (typeof raw.seconds === 'number') return raw.seconds * 1000;
  return 0;
}

function formatPhotoDate(item: SupplierMediaItem): string {
  const ms = getCreatedAtMillis(item);
  if (!ms) return '';
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function RecentWorksGalleryModal({
  open,
  supplier,
  photos,
  loading = false,
  onClose,
}: RecentWorksGalleryModalProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [loadedThumbs, setLoadedThumbs] = useState<Record<string, boolean>>({});
  const [loadedFullSrc, setLoadedFullSrc] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  const sortedPhotos = useMemo(() => {
    return photos
      .filter((p) => p.mediaType === 'image')
      .slice()
      .sort((a, b) => getCreatedAtMillis(b) - getCreatedAtMillis(a));
  }, [photos]);

  useEffect(() => {
    if (!open) {
      setLightboxIndex(null);
      setLoadedFullSrc(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxIndex !== null) {
          setLightboxIndex(null);
        } else {
          onClose();
        }
      } else if (lightboxIndex !== null && sortedPhotos.length > 1) {
        if (e.key === 'ArrowRight') {
          setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % sortedPhotos.length));
        } else if (e.key === 'ArrowLeft') {
          setLightboxIndex((prev) =>
            prev === null ? null : (prev - 1 + sortedPhotos.length) % sortedPhotos.length
          );
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, lightboxIndex, sortedPhotos.length, onClose]);

  if (!open) return null;

  const activePhoto = lightboxIndex !== null ? sortedPhotos[lightboxIndex] ?? null : null;

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || lightboxIndex === null || sortedPhotos.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 44) return;
    triggerHaptic(6);
    if (delta < 0) {
      setLightboxIndex((lightboxIndex + 1) % sortedPhotos.length);
    } else {
      setLightboxIndex((lightboxIndex - 1 + sortedPhotos.length) % sortedPhotos.length);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${supplier.name} Recent Works Gallery`}
      className="fixed inset-0 z-50 bg-[var(--eh-bg)]/98 backdrop-blur-xl flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] animate-[fadeIn_180ms_ease-out]"
    >
      {/* Modal Header */}
      <header className="border-b border-[var(--eh-line)] bg-[var(--eh-card)]/85 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SupplierLogoAvatar
              supplier={supplier}
              sizeClass="w-10 h-10"
              roundedClass="rounded-xl"
            />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[var(--eh-ink)] truncate">
                {supplier.name} · Recent Works
              </h2>
              <p className="text-xs text-[var(--eh-mute)] tabular-nums">
                {loading && sortedPhotos.length === 0
                  ? 'Loading showcase photos...'
                  : `${sortedPhotos.length} ${sortedPhotos.length === 1 ? 'photo' : 'photos'} · Newest first`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onClose();
            }}
            aria-label="Close Recent Works gallery"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] hover:border-[var(--eh-brand)] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Gallery Grid Body */}
      <div className="flex-1 overflow-y-auto px-4 py-5">
        <div className="max-w-5xl mx-auto">
          {loading && sortedPhotos.length === 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="aspect-[4/3] rounded-2xl border border-[var(--eh-line)] eh-shimmer"
                />
              ))}
            </div>
          ) : sortedPhotos.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-3.5">
              {sortedPhotos.map((photo, idx) => {
                const thumbSrc = photo.thumbnailUrl || photo.dataUrl;
                const dateLabel = formatPhotoDate(photo);
                const isLoaded = Boolean(loadedThumbs[photo.id]);
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic(6);
                      setLightboxIndex(idx);
                    }}
                    aria-label={`View recent work photo ${idx + 1}${photo.imageDescription ? `: ${photo.imageDescription}` : ''}`}
                    className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-[var(--eh-glass-border)] bg-[var(--eh-card)] text-left cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-[var(--eh-brand)] shadow-sm"
                  >
                    {!isLoaded && (
                      <div aria-hidden="true" className="absolute inset-0 eh-shimmer" />
                    )}
                    <img
                      src={thumbSrc}
                      alt={photo.imageDescription || photo.label || `${supplier.name} recent work ${idx + 1}`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onLoad={() => setLoadedThumbs((prev) => ({ ...prev, [photo.id]: true }))}
                      onError={() => setLoadedThumbs((prev) => ({ ...prev, [photo.id]: true }))}
                      className={`w-full h-full object-cover transition-all duration-300 ease-out group-hover:scale-[1.03] ${
                        isLoaded ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-2.5 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        {photo.imageDescription && (
                          <p className="text-[11px] font-medium text-white truncate">
                            {photo.imageDescription}
                          </p>
                        )}
                        {dateLabel && (
                          <p className="text-[10px] text-white/75 tabular-nums">{dateLabel}</p>
                        )}
                      </div>
                      <span className="w-7 h-7 rounded-lg bg-black/50 backdrop-blur-sm text-white inline-flex items-center justify-center shrink-0">
                        <Expand className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="max-w-md mx-auto my-10 rounded-3xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-7 text-center space-y-3 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-[var(--eh-brand)]/10 text-[var(--eh-brand)] mx-auto flex items-center justify-center">
                <Camera className="w-7 h-7" strokeWidth={1.6} />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[var(--eh-ink)]">
                  No Recent Works Uploaded Yet
                </h3>
                <p className="text-xs text-[var(--eh-mute)] leading-relaxed">
                  {supplier.name} has not added recent event photos to their showcase yet. Check back soon or explore their packages below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  onClose();
                }}
                className="min-h-[42px] px-5 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] cursor-pointer transition-colors"
              >
                Back to Profile
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Lightbox (Loads full-resolution JPEG only when opened) */}
      {activePhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Recent work photo lightbox"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] animate-[fadeIn_160ms_ease-out]"
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-white">
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {activePhoto.imageDescription || activePhoto.label || `${supplier.name} · Recent Work`}
              </p>
              <p className="text-xs text-white/70 tabular-nums">
                {lightboxIndex + 1} / {sortedPhotos.length}
                {formatPhotoDate(activePhoto) ? ` · ${formatPhotoDate(activePhoto)}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(6);
                setLightboxIndex(null);
              }}
              aria-label="Close fullscreen photo"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white active:scale-95 transition-transform cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center px-4 overflow-hidden">
            {loadedFullSrc !== activePhoto.dataUrl && (
              <div
                aria-hidden="true"
                className="w-full max-w-[420px] aspect-[4/3] rounded-2xl eh-shimmer opacity-30"
              />
            )}
            <img
              key={activePhoto.id}
              src={activePhoto.dataUrl}
              alt={activePhoto.imageDescription || activePhoto.label || `${supplier.name} photo ${lightboxIndex + 1}`}
              referrerPolicy="no-referrer"
              onLoad={() => setLoadedFullSrc(activePhoto.dataUrl)}
              className={`max-w-full max-h-[76vh] object-contain rounded-xl select-none transition-all duration-200 ease-out ${
                loadedFullSrc === activePhoto.dataUrl
                  ? 'opacity-100 scale-100'
                  : 'opacity-0 scale-[0.98] absolute'
              }`}
            />

            {sortedPhotos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    setLightboxIndex((lightboxIndex - 1 + sortedPhotos.length) % sortedPhotos.length);
                  }}
                  aria-label="Previous photo"
                  className="absolute left-3 sm:left-6 w-11 h-11 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center hover:bg-black/80 active:scale-95 transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    setLightboxIndex((lightboxIndex + 1) % sortedPhotos.length);
                  }}
                  aria-label="Next photo"
                  className="absolute right-3 sm:right-6 w-11 h-11 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center hover:bg-black/80 active:scale-95 transition-all cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>

          {sortedPhotos.length > 1 && (
            <div className="px-4 py-3 flex justify-center gap-2 overflow-x-auto no-scrollbar">
              {sortedPhotos.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(4);
                    setLightboxIndex(idx);
                  }}
                  aria-label={`Jump to photo ${idx + 1}`}
                  className={`w-11 h-8 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                    lightboxIndex === idx
                      ? 'border-[var(--eh-brand)] opacity-100 scale-105'
                      : 'border-white/20 opacity-50 hover:opacity-80'
                  }`}
                >
                  <img
                    src={p.thumbnailUrl || p.dataUrl}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
