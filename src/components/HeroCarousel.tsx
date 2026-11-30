import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

export interface HeroCarouselSlide {
  id: string;
  kicker: string;
  title: string;
  actionLabel: string;
  image: string;
  supplierId?: string;
  categoryTarget?: string;
}

interface HeroCarouselProps {
  slides: HeroCarouselSlide[];
  intervalMs?: number;
  onOpenSupplier: (supplierId: string) => void;
  onSelectCategory: (category: string) => void;
}

export function HeroCarousel({
  slides,
  intervalMs = 8000,
  onOpenSupplier,
  onSelectCategory,
}: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [loadedSlides, setLoadedSlides] = useState<Record<string, boolean>>({});
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);

  const slideCount = slides.length;
  const safeIndex = slideCount > 0 ? Math.min(activeIndex, slideCount - 1) : 0;

  const scrollToSlide = (targetIndex: number) => {
    if (slideCount === 0) return;
    const next = ((targetIndex % slideCount) + slideCount) % slideCount;
    setActiveIndex(next);
    const track = trackRef.current;
    const child = track?.children[next] as HTMLElement | undefined;
    if (track && child) {
      track.scrollTo({ left: child.offsetLeft, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (slideCount <= 1) return;
    const timer = window.setInterval(() => {
      if (pausedRef.current) return;
      const next = (safeIndex + 1) % slideCount;
      setActiveIndex(next);
      const track = trackRef.current;
      const child = track?.children[next] as HTMLElement | undefined;
      if (track && child) {
        track.scrollTo({ left: child.offsetLeft, behavior: 'smooth' });
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [slideCount, intervalMs, safeIndex]);

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track || !track.clientWidth) return;
    const idx = Math.round(track.scrollLeft / track.clientWidth);
    const bounded = Math.max(0, Math.min(slideCount - 1, idx));
    if (bounded !== safeIndex) {
      setActiveIndex(bounded);
    }
  };

  if (slideCount === 0) return null;

  return (
    <section
      aria-label="HeroCarousel featured suppliers and promotions"
      aria-roledescription="carousel"
      className="space-y-2"
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      onTouchStart={() => {
        pausedRef.current = true;
      }}
      onTouchEnd={() => {
        pausedRef.current = false;
      }}
    >
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar rounded-2xl"
        >
          {slides.map((slide) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => {
                triggerHaptic(8);
                if (slide.supplierId) {
                  onOpenSupplier(slide.supplierId);
                } else if (slide.categoryTarget) {
                  onSelectCategory(slide.categoryTarget);
                }
              }}
              className="relative w-full shrink-0 snap-start aspect-[16/8.2] rounded-2xl overflow-hidden border border-[var(--eh-glass-border)] bg-[var(--eh-card)] text-left group cursor-pointer active:scale-[0.99] transition-transform shadow-[0_12px_32px_-12px_rgba(18,20,23,0.22)]"
            >
              {!loadedSlides[slide.id] && (
                <div aria-hidden="true" className="absolute inset-0 eh-shimmer" />
              )}
              <img
                src={slide.image}
                alt={slide.title}
                referrerPolicy="no-referrer"
                onLoad={() => setLoadedSlides((prev) => ({ ...prev, [slide.id]: true }))}
                onError={() => setLoadedSlides((prev) => ({ ...prev, [slide.id]: true }))}
                className={`w-full h-full object-cover transition-[opacity,transform] duration-500 group-hover:scale-[1.03] ${
                  loadedSlides[slide.id] ? 'opacity-100' : 'opacity-0'
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D]/90 via-[#090A0D]/40 to-transparent p-4 flex flex-col justify-end">
                <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#FF8EC4]">
                  {slide.kicker}
                </span>
                <h3 className="font-display text-[17px] font-semibold text-white leading-snug line-clamp-2 mt-1">
                  {slide.title}
                </h3>
                <span className="mt-1.5 text-[11px] font-medium text-white/85 underline underline-offset-4 decoration-white/40">
                  {slide.actionLabel}
                </span>
              </div>
            </button>
          ))}
        </div>

        {slideCount > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => {
                triggerHaptic(4);
                scrollToSlide(safeIndex - 1);
              }}
              className="hidden sm:inline-flex absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 text-white items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => {
                triggerHaptic(4);
                scrollToSlide(safeIndex + 1);
              }}
              className="hidden sm:inline-flex absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 text-white items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {slideCount > 1 && (
        <div className="flex justify-center gap-1.5">
          {slides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Show slide ${idx + 1} of ${slideCount}`}
              aria-current={safeIndex === idx ? 'true' : undefined}
              onClick={() => {
                triggerHaptic(4);
                scrollToSlide(idx);
              }}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                safeIndex === idx ? 'w-5 bg-[var(--eh-brand)]' : 'w-1.5 bg-[var(--eh-line)]'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
