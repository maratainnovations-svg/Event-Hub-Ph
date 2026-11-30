import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Expand,
  Flag,
  Heart,
  Images,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  formatPhp,
  getMaxBookingsPerDay,
  getSatisfactionStats,
  getSupplierCompletedBookings,
  getSupplierEventCategories,
  getSupplierJoinedLabel,
  SAMPLE_SUPPLIER_REVIEWS,
} from '../data/suppliers';
import type {
  Booking,
  EventCategory,
  IdStatus,
  Review,
  Supplier,
  SupplierMediaItem,
  SupplierPackage,
} from '../types';
import { getSupplierResponseStats } from '../utils/formatTime';
import { triggerHaptic } from '../utils/haptics';
import { RecentWorksGalleryModal } from './RecentWorksGalleryModal';
import { SpringSheet } from './SpringSheet';
import { SupplierLogoAvatar } from './SupplierLogoAvatar';

interface SupplierProfileViewProps {
  supplier: Supplier;
  isSaved: boolean;
  rating: number;
  reviewCount: number;
  reviews: Review[];
  mediaItems: SupplierMediaItem[];
  mediaLoading?: boolean;
  existingBookings?: Booking[];
  preferredDateIso?: string;
  isIdVerified?: boolean;
  idStatus?: IdStatus;
  hasOpenReport?: boolean;
  hidePricing?: boolean;
  onBack: () => void;
  onToggleSave: (supplierId: string) => void;
  onStartBooking: (
    supplierId: string,
    initialPkgIndex?: number,
    initialEventDate?: string
  ) => void;
  onOpenChat: (supplierId: string, initialDraft?: string) => void;
  onOpenIdVerification?: () => void;
  onReportSupplier: (supplier: Supplier) => void;
  onEnsureMediaLoaded?: (supplierId: string) => void;
}

interface GallerySlide {
  id: string;
  mediaType: 'image';
  src: string;
  caption: string;
  eventCategory?: EventCategory;
}

export function SupplierProfileView({
  supplier,
  isSaved,
  rating,
  reviewCount,
  reviews,
  mediaItems,
  mediaLoading = false,
  existingBookings = [],
  preferredDateIso,
  isIdVerified = true,
  idStatus = 'verified',
  hasOpenReport = false,
  hidePricing = false,
  onBack,
  onToggleSave,
  onStartBooking,
  onOpenChat,
  onOpenIdVerification,
  onReportSupplier,
  onEnsureMediaLoaded,
}: SupplierProfileViewProps) {
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});
  const [loadedSlides, setLoadedSlides] = useState<Record<string, boolean>>({});
  const [loadedLightboxSrc, setLoadedLightboxSrc] = useState<string | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [recentWorksOpen, setRecentWorksOpen] = useState(false);
  const [packageSheetOpen, setPackageSheetOpen] = useState(false);
  const [selectedPkgIndex, setSelectedPkgIndex] = useState(0);
  const [detailPkgEntry, setDetailPkgEntry] = useState<{
    pkg: SupplierPackage;
    originalIndex: number;
  } | null>(null);
  const [selectedEventTab, setSelectedEventTab] = useState<'All' | EventCategory>('All');
  const [pickedPreviewDateIso, setPickedPreviewDateIso] = useState<string | undefined>(preferredDateIso);
  const galleryRef = useRef<HTMLDivElement>(null);

  const responseStats = useMemo(() => getSupplierResponseStats(supplier), [supplier]);
  const joinedLabel = useMemo(() => getSupplierJoinedLabel(supplier), [supplier]);
  const completedBookingsCount = useMemo(
    () => getSupplierCompletedBookings(supplier, existingBookings),
    [existingBookings, supplier]
  );

  const satisfaction = useMemo(
    () =>
      getSatisfactionStats(
        rating,
        reviewCount,
        reviews,
        supplier.ownerUid === 'system'
      ),
    [rating, reviewCount, reviews, supplier.ownerUid]
  );

  const supplierEventCategories = useMemo(
    () => getSupplierEventCategories(supplier),
    [supplier]
  );

  useEffect(() => {
    setSelectedEventTab('All');
    setActiveSlide(0);
    setRecentWorksOpen(false);
    onEnsureMediaLoaded?.(supplier.id);
  }, [supplier.id, onEnsureMediaLoaded]);

  const recentWorksPhotos = useMemo(() => {
    return mediaItems.filter(
      (m) =>
        m.supplierId === supplier.id &&
        m.kind === 'recentWork' &&
        m.mediaType === 'image'
    );
  }, [mediaItems, supplier.id]);

  const activePackageEntries = useMemo(() => {
    return supplier.packages
      .map((pkg, originalIndex) => ({ pkg, originalIndex }))
      .filter(({ pkg }) => pkg.isActive !== false);
  }, [supplier.packages]);

  const filteredPackageEntries = useMemo(() => {
    if (selectedEventTab === 'All') return activePackageEntries;
    return activePackageEntries.filter(
      ({ pkg }) => pkg.eventCategory === selectedEventTab
    );
  }, [activePackageEntries, selectedEventTab]);

  const displayReviews = useMemo(() => {
    const sample = SAMPLE_SUPPLIER_REVIEWS[supplier.id] || [];
    if (reviews.length === 0) return sample;
    const liveIds = new Set(reviews.map((r) => r.id));
    return [...reviews, ...sample.filter((s) => !liveIds.has(s.id))];
  }, [reviews, supplier.id]);

  const initials = supplier.name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('');

  const slides: GallerySlide[] = useMemo(() => {
    const list: GallerySlide[] = [];
    const coverSrc = supplier.coverPhoto || supplier.imageUrl;
    if (coverSrc) {
      list.push({
        id: `hero-${supplier.id}`,
        mediaType: 'image',
        src: coverSrc,
        caption: `${supplier.name} · Cover Showcase`,
      });
    }

    const supplierMedia = mediaItems
      .filter(
        (m) =>
          m.supplierId === supplier.id &&
          m.mediaType === 'image' &&
          m.kind !== 'recentWork'
      )
      .slice()
      .sort((a, b) => (a.displayOrder ?? 9999) - (b.displayOrder ?? 9999));

    for (const m of supplierMedia) {
      const linkedPkg = supplier.packages[m.packageIndex];
      const itemEventCat = m.eventCategory || linkedPkg?.eventCategory;
      if (selectedEventTab !== 'All' && itemEventCat && itemEventCat !== selectedEventTab) {
        continue;
      }
      list.push({
        id: m.id,
        mediaType: 'image',
        src: m.dataUrl,
        caption: m.imageDescription || m.label || linkedPkg?.name || 'Portfolio',
        eventCategory: itemEventCat,
      });
    }

    // Include uploaded package sample photos for the active filter if not already present
    for (const { pkg } of filteredPackageEntries) {
      for (let i = 0; i < (pkg.packageImages || []).length; i++) {
        const src = pkg.packageImages![i];
        if (!src) continue;
        list.push({
          id: `pkg-img-${pkg.id || pkg.name}-${i}`,
          mediaType: 'image',
          src,
          caption: `${pkg.name} · Sample ${i + 1}`,
          eventCategory: pkg.eventCategory,
        });
      }
    }

    return list;
  }, [
    mediaItems,
    supplier.id,
    supplier.coverPhoto,
    supplier.imageUrl,
    supplier.name,
    supplier.packages,
    selectedEventTab,
    filteredPackageEntries,
  ]);

  const scrollToSlide = (idx: number) => {
    const bounded = Math.max(0, Math.min(slides.length - 1, idx));
    setActiveSlide(bounded);
    const el = galleryRef.current;
    if (el) {
      el.scrollTo({ left: bounded * el.clientWidth, behavior: 'smooth' });
    }
  };

  const handleGalleryScroll = () => {
    const el = galleryRef.current;
    if (!el || !el.clientWidth) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeSlide) {
      setActiveSlide(Math.max(0, Math.min(slides.length - 1, idx)));
    }
  };

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight' && slides.length > 1) {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % slides.length));
      } else if (e.key === 'ArrowLeft' && slides.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + slides.length) % slides.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, slides.length]);

  const openPackagePicker = (preselectIdx?: number, dateIso?: string) => {
    triggerHaptic(8);
    const fallbackIdx = activePackageEntries[0]?.originalIndex ?? 0;
    const targetIdx =
      preselectIdx !== undefined &&
      preselectIdx >= 0 &&
      preselectIdx < supplier.packages.length &&
      supplier.packages[preselectIdx]?.isActive !== false
        ? preselectIdx
        : fallbackIdx;
    setSelectedPkgIndex(targetIdx);
    setPickedPreviewDateIso(dateIso ?? preferredDateIso);
    setPackageSheetOpen(true);
  };

  const selectedPackage = supplier.packages[selectedPkgIndex] ?? activePackageEntries[0]?.pkg ?? supplier.packages[0];
  const selectedDeposit = selectedPackage ? Math.round(selectedPackage.price * 0.05) : 0;

  const handleRequestQuoteForPackage = (pkg: SupplierPackage) => {
    triggerHaptic(8);
    setDetailPkgEntry(null);
    const quoteDraft = `Hi ${supplier.name}! I'd like to request a custom quote based on your "${pkg.name}" package${
      pkg.eventCategory ? ` for my ${pkg.eventCategory} event` : ''
    }.`;
    onOpenChat(supplier.id, quoteDraft);
  };

  return (
    <div className="space-y-5 pb-24">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onBack();
          }}
          className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-[var(--eh-ink)] hover:text-[var(--eh-brand)] active:scale-[0.98] transition-all cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
          <span>Back to suppliers</span>
        </button>

        <button
          type="button"
          disabled={hasOpenReport}
          onClick={() => {
            triggerHaptic(6);
            onReportSupplier(supplier);
          }}
          aria-label={hasOpenReport ? `Report open for ${supplier.name}` : `Report ${supplier.name}`}
          className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-all ${
            hasOpenReport
              ? 'border-[var(--eh-brand)]/40 bg-[var(--eh-brand)]/10 text-[var(--eh-brand)] cursor-default'
              : 'border-[var(--eh-line)] bg-[var(--eh-card)] text-[var(--eh-mute)] hover:border-[var(--eh-brand)] hover:text-[var(--eh-brand)] active:scale-95 cursor-pointer'
          }`}
        >
          <Flag className="w-4 h-4" strokeWidth={1.5} />
          <span>{hasOpenReport ? 'Reported' : 'Report'}</span>
        </button>
      </div>

      <div className="space-y-6">
        <div className="space-y-5">
          {/* Portfolio Hero Carousel + Supplier Branding Header Card */}
          <div className="rounded-2xl overflow-hidden border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] shadow-lg shadow-black/15">
            <div className="relative aspect-[16/9.5] w-full bg-[var(--eh-bg)] group">
              {slides.length > 0 ? (
                <>
                  <div
                    ref={galleryRef}
                    onScroll={handleGalleryScroll}
                    className="flex w-full h-full overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth"
                  >
                    {slides.map((slide, idx) => {
                      const hasFailed = failedSlides[slide.id];
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          onClick={() => {
                            triggerHaptic(6);
                            setLightboxIndex(idx);
                          }}
                          aria-label={`View ${slide.caption} fullscreen`}
                          className="relative w-full h-full shrink-0 snap-center cursor-zoom-in focus:outline-none"
                        >
                          {!hasFailed ? (
                            <>
                              {!loadedSlides[slide.id] && (
                                <div aria-hidden="true" className="absolute inset-0 eh-shimmer" />
                              )}
                              <img
                                src={slide.src}
                                alt={slide.caption}
                                referrerPolicy="no-referrer"
                                onLoad={() =>
                                  setLoadedSlides((prev) => ({ ...prev, [slide.id]: true }))
                                }
                                onError={() => {
                                  setFailedSlides((prev) => ({ ...prev, [slide.id]: true }));
                                  setLoadedSlides((prev) => ({ ...prev, [slide.id]: true }));
                                }}
                                className={`w-full h-full object-cover transition-opacity duration-300 ease-out ${
                                  loadedSlides[slide.id] ? 'opacity-100' : 'opacity-0'
                                }`}
                              />
                            </>
                          ) : (
                            <div
                              className="w-full h-full flex items-end p-6 text-white font-display text-4xl font-bold"
                              style={{
                                background: `linear-gradient(135deg, hsl(${supplier.hue}, 55%, 30%), hsl(${
                                  supplier.hue + 45
                                }, 65%, 52%))`,
                              }}
                            >
                              {initials}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {slides.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => scrollToSlide(activeSlide - 1)}
                        disabled={activeSlide === 0}
                        aria-label="Previous photo"
                        className="flex absolute left-2.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/50 text-white items-center justify-center disabled:opacity-0 transition-opacity cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollToSlide(activeSlide + 1)}
                        disabled={activeSlide === slides.length - 1}
                        aria-label="Next photo"
                        className="flex absolute right-2.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/50 text-white items-center justify-center disabled:opacity-0 transition-opacity cursor-pointer"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}

                  <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#141210]/70 backdrop-blur-sm text-[#FAF7F2] text-xs font-medium tabular-nums px-2.5 py-1">
                      <Expand className="w-3 h-3" />
                      <span>
                        {activeSlide + 1} / {slides.length}
                      </span>
                    </span>
                  </div>
                </>
              ) : (
                <div
                  className="w-full h-full flex items-end p-6 text-white font-display text-4xl font-semibold"
                  style={{
                    background: `linear-gradient(135deg, hsl(${supplier.hue}, 38%, 26%), hsl(${
                      supplier.hue + 35
                    }, 46%, 44%))`,
                  }}
                >
                  {initials}
                </div>
              )}
            </div>

            <div className="p-4 space-y-4">
              {/* Branding Header: Business Logo + Name + Verified Badge */}
              <div className="flex items-start gap-3.5">
                <SupplierLogoAvatar
                  supplier={supplier}
                  sizeClass="w-16 h-16"
                  roundedClass="rounded-2xl"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <h1 className="text-xl font-bold text-[var(--eh-ink)] leading-snug">
                    {supplier.name}
                  </h1>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {supplier.isActive && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--eh-ok)]/30 bg-[var(--eh-ok)]/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--eh-ok)]">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                        <span>Verified on EventHub PH</span>
                      </span>
                    )}
                    {supplier.isFeatured && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--eh-brand)]/10 border border-[var(--eh-brand)]/25 px-2 py-0.5 text-[11px] font-semibold text-[var(--eh-brand)]">
                        <Sparkles className="w-3 h-3 shrink-0" />
                        <span>Featured Partner</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--eh-mute)]">
                    {supplier.categories} · {supplier.city}
                  </p>
                </div>
              </div>

              <p className="text-[14px] text-[var(--eh-ink)] leading-relaxed">{supplier.bio}</p>

              {/* Client Satisfaction Rating System Metrics */}
              <div
                aria-label="Client satisfaction metrics"
                className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/75 p-3 text-center"
              >
                <div className="space-y-0.5 px-1">
                  <p
                    className={`text-sm font-bold tabular-nums leading-tight ${
                      satisfaction.isNewSupplier ? 'text-sky-600 dark:text-sky-400' : 'text-[var(--eh-ok)]'
                    }`}
                  >
                    {satisfaction.isNewSupplier ? 'New Supplier' : `${satisfaction.percentage}%`}
                  </p>
                  <p className="text-[10px] text-[var(--eh-mute)] font-medium">
                    Client Satisfaction
                  </p>
                </div>
                <div className="space-y-0.5 px-1 border-x border-[var(--eh-line)]">
                  <p className="text-sm font-bold tabular-nums text-[var(--eh-ink)] inline-flex items-center justify-center gap-1 leading-tight">
                    <Star className="w-3.5 h-3.5 text-[var(--eh-sun)] fill-[var(--eh-sun)] shrink-0" />
                    <span>{rating.toFixed(1)}/5</span>
                  </p>
                  <p className="text-[10px] text-[var(--eh-mute)] font-medium">
                    Average Rating
                  </p>
                </div>
                <div className="space-y-0.5 px-1">
                  <p className="text-sm font-bold tabular-nums text-[var(--eh-ink)] leading-tight">
                    {satisfaction.verifiedCount}
                  </p>
                  <p className="text-[10px] text-[var(--eh-mute)] font-medium">
                    Verified Reviews
                  </p>
                </div>
              </div>

              {/* Clean, noticeable "See Recent Works" trigger */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  onEnsureMediaLoaded?.(supplier.id);
                  setRecentWorksOpen(true);
                }}
                className="w-full min-h-[46px] rounded-xl border border-[var(--eh-brand)]/35 bg-[var(--eh-brand)]/10 hover:bg-[var(--eh-brand)] text-[var(--eh-brand)] hover:text-white px-4 py-2.5 flex items-center justify-between gap-3 text-sm font-semibold transition-colors active:scale-[0.99] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Images className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                  <span>See Recent Works</span>
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums opacity-90">
                  <span>
                    {recentWorksPhotos.length > 0
                      ? `${recentWorksPhotos.length} ${recentWorksPhotos.length === 1 ? 'photo' : 'photos'}`
                      : 'View gallery'}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>

              {/* Trust & Credentials */}
              <div className="rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/65 p-3 grid grid-cols-1 gap-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[var(--eh-mute)]">
                    <CalendarCheck2 className="w-3.5 h-3.5 text-[var(--eh-brand)] shrink-0" />
                    <span>Joined EventHub PH</span>
                  </span>
                  <span className="font-semibold text-[var(--eh-ink)]">{joinedLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[var(--eh-mute)]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--eh-ok)] shrink-0" />
                    <span>Completed events</span>
                  </span>
                  <span className="font-semibold text-[var(--eh-ink)] tabular-nums">
                    {completedBookingsCount} {completedBookingsCount === 1 ? 'event' : 'events'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[var(--eh-mute)]">
                    <Clock className="w-3.5 h-3.5 text-[var(--eh-ok)] shrink-0" />
                    <span>Response</span>
                  </span>
                  <span className="font-semibold text-[var(--eh-ink)] text-right">
                    {responseStats.replySpeedLabel} · {responseStats.responseRate}%
                  </span>
                </div>
              </div>

              {supplier.allowsDoubleBooking && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 backdrop-blur-[16px] px-3.5 py-2.5 flex items-start gap-3 text-xs text-[var(--eh-ink)]">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 mt-1 animate-pulse" />
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-bold text-amber-700 dark:text-amber-300">
                      Accepts Double Booking ({getMaxBookingsPerDay(supplier)} events / day max)
                    </p>
                    <p className="text-[var(--eh-mute)] leading-relaxed">
                      {supplier.doubleBookingNote ||
                        'Operates multiple dedicated crews and equipment sets to accommodate simultaneous events across the peninsula.'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {!isIdVerified && !hidePricing && (
            <div className="rounded-2xl border border-[var(--eh-sun)]/35 bg-[var(--eh-sun)]/10 backdrop-blur-[16px] p-4 flex items-start gap-3 shadow-sm">
              <ShieldAlert className="w-5 h-5 text-[var(--eh-sun)] shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs font-semibold text-[var(--eh-ink)]">
                  ID verification {idStatus === 'rejected' ? 'needs re-upload' : 'pending review'}
                </p>
                <p className="text-xs text-[var(--eh-mute)] leading-relaxed">
                  You can save and message {supplier.name} now. Sending a booking deposit unlocks once an admin verifies your ID.
                </p>
                {onOpenIdVerification && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(6);
                      onOpenIdVerification();
                    }}
                    className="min-h-[40px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-glass-border-prominent)] bg-[var(--eh-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] cursor-pointer"
                  >
                    {idStatus === 'rejected' ? 'Re-upload ID & check status' : 'Check ID verification'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Dynamic Event Category Filter Tabs + Packages */}
          <section className="space-y-3">
            <div>
              <h2 className="text-xl font-bold text-[var(--eh-ink)]">Event Packages</h2>
              <p className="text-xs text-[var(--eh-mute)] mt-0.5">
                {hidePricing
                  ? 'Competitor pricing is hidden for supplier accounts. Ratings, reviews, and inclusions remain visible.'
                  : 'Explore packages tailored by event type. Every booking needs a 5% reservation deposit.'}
              </p>
            </div>

            {/* Only categories offered by this supplier */}
            {supplierEventCategories.length > 0 && (
              <div
                role="tablist"
                aria-label="Filter supplier portfolio and packages by event category"
                className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedEventTab === 'All'}
                  onClick={() => {
                    triggerHaptic(4);
                    setSelectedEventTab('All');
                    scrollToSlide(0);
                  }}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    selectedEventTab === 'All'
                      ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
                      : 'bg-[var(--eh-card)] text-[var(--eh-ink)] border-[var(--eh-line)] hover:border-[var(--eh-brand)]'
                  }`}
                >
                  All ({activePackageEntries.length})
                </button>
                {supplierEventCategories.map((cat) => {
                  const countForCat = activePackageEntries.filter(
                    ({ pkg }) => pkg.eventCategory === cat
                  ).length;
                  const active = selectedEventTab === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        triggerHaptic(4);
                        setSelectedEventTab(cat);
                        scrollToSlide(0);
                      }}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
                          : 'bg-[var(--eh-card)] text-[var(--eh-ink)] border-[var(--eh-line)] hover:border-[var(--eh-brand)]'
                      }`}
                    >
                      {cat}
                      {countForCat > 0 ? ` (${countForCat})` : ''}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-3">
              {filteredPackageEntries.length > 0 ? (
                filteredPackageEntries.map(({ pkg, originalIndex }) => {
                  const pkgMedia = mediaItems.filter(
                    (m) => m.supplierId === supplier.id && m.packageIndex === originalIndex
                  );
                  const previewThumb =
                    pkg.packageImages?.[0] ||
                    (pkgMedia[0]?.mediaType === 'image' ? pkgMedia[0].dataUrl : undefined);
                  const pkgDeposit = Math.round(pkg.price * 0.05);
                  const inclusionsPreview =
                    pkg.inclusions && pkg.inclusions.length > 0 ? pkg.inclusions.slice(0, 3) : [];

                  return (
                    <div
                      key={pkg.id || `${pkg.name}-${originalIndex}`}
                      className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-4 space-y-3 hover:border-[var(--eh-glass-border-hover)] transition-all shadow-sm"
                    >
                      <div className="flex items-start gap-3">
                        {previewThumb && (
                          <img
                            src={previewThumb}
                            alt={pkg.name}
                            referrerPolicy="no-referrer"
                            className="w-16 h-16 rounded-xl object-cover border border-[var(--eh-line)] shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-base font-bold text-[var(--eh-ink)]">{pkg.name}</h3>
                            {pkg.eventCategory && (
                              <span className="px-2 py-0.5 rounded-md bg-[var(--eh-brand)]/10 text-[var(--eh-brand)] text-[10px] font-semibold">
                                {pkg.eventCategory}
                              </span>
                            )}
                          </div>
                          {pkg.duration && (
                            <p className="text-[11px] font-medium text-[var(--eh-mute)] flex items-center gap-1">
                              <Clock className="w-3 h-3 shrink-0" />
                              <span>{pkg.duration}</span>
                            </p>
                          )}
                          <p className="text-xs text-[var(--eh-mute)] leading-relaxed">
                            {pkg.description}
                          </p>
                        </div>

                        {!hidePricing && (
                          <div className="text-right shrink-0">
                            <span className="block text-base font-bold tabular-nums text-[var(--eh-ink)]">
                              {formatPhp(pkg.price)}
                            </span>
                            <span className="block text-[10px] text-[var(--eh-brand)] font-semibold tabular-nums mt-0.5">
                              {formatPhp(pkgDeposit)} deposit
                            </span>
                          </div>
                        )}
                      </div>

                      {inclusionsPreview.length > 0 && (
                        <ul className="space-y-1 rounded-xl bg-[var(--eh-bg)]/60 border border-[var(--eh-line)] p-2.5 text-xs text-[var(--eh-ink)]">
                          {inclusionsPreview.map((inc, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <Check className="w-3.5 h-3.5 text-[var(--eh-ok)] shrink-0 mt-0.5" />
                              <span>{inc}</span>
                            </li>
                          ))}
                          {pkg.inclusions && pkg.inclusions.length > 3 && (
                            <li className="text-[11px] text-[var(--eh-mute)] pl-5">
                              +{pkg.inclusions.length - 3} more inclusions
                            </li>
                          )}
                        </ul>
                      )}

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic(6);
                            setDetailPkgEntry({ pkg, originalIndex });
                          }}
                          className="flex-1 min-h-[42px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] cursor-pointer transition-colors"
                        >
                          View Details
                        </button>
                        {!hidePricing && (
                          <button
                            type="button"
                            onClick={() => openPackagePicker(originalIndex)}
                            className="flex-1 min-h-[42px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-xs font-semibold cursor-pointer transition-colors shadow-xs"
                          >
                            Book Now
                          </button>
                        )}
                      </div>

                      {pkgMedia.length > 0 && (
                        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                          {pkgMedia.map((m) => {
                            const slideIdx = slides.findIndex((s) => s.id === m.id);
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  if (slideIdx >= 0) {
                                    triggerHaptic(6);
                                    setLightboxIndex(slideIdx);
                                  }
                                }}
                                aria-label={`Open ${pkg.name} media`}
                                className="w-20 h-20 rounded-xl overflow-hidden border border-[var(--eh-glass-border)] shrink-0 relative bg-[var(--eh-bg)] cursor-zoom-in active:scale-95 transition-transform"
                              >
                                <>
                                  {!loadedSlides[m.id] && (
                                    <div aria-hidden="true" className="absolute inset-0 eh-shimmer" />
                                  )}
                                  <img
                                    src={m.thumbnailUrl || m.dataUrl}
                                    alt={`${pkg.name} sample`}
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    onLoad={() =>
                                      setLoadedSlides((prev) => ({ ...prev, [m.id]: true }))
                                    }
                                    onError={() =>
                                      setLoadedSlides((prev) => ({ ...prev, [m.id]: true }))
                                    }
                                    className={`w-full h-full object-cover transition-opacity duration-300 ease-out ${
                                      loadedSlides[m.id] ? 'opacity-100' : 'opacity-0'
                                    }`}
                                  />
                                </>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)]/70 p-5 text-center space-y-2">
                  <p className="text-xs text-[var(--eh-mute)]">
                    No standalone packages tagged under {selectedEventTab} yet.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenChat(
                        supplier.id,
                        `Hi ${supplier.name}! Do you offer custom packages for a ${selectedEventTab} celebration?`
                      )
                    }
                    className="min-h-[40px] px-4 rounded-xl border border-[var(--eh-brand)] text-xs font-semibold text-[var(--eh-brand)] hover:bg-[var(--eh-brand)] hover:text-white cursor-pointer transition-colors"
                  >
                    Request a {selectedEventTab} Quote
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Client Reviews (Always Visible) */}
          <section className="space-y-3" aria-label="Client Reviews">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-[var(--eh-ink)]">Client Reviews</h2>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--eh-ink)] tabular-nums">
                <Star className="w-3.5 h-3.5 text-[var(--eh-sun)] fill-[var(--eh-sun)] shrink-0" />
                <span>{rating.toFixed(1)}/5</span>
                <span className="text-[var(--eh-mute)] font-normal">
                  ({satisfaction.verifiedCount} verified)
                </span>
              </span>
            </div>

            <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/85 backdrop-blur-[16px] p-4 flex items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3 min-w-0">
                <div className="px-3 py-2 rounded-xl bg-[var(--eh-bg)] border border-[var(--eh-line)] text-center shrink-0">
                  <p className="text-xl font-bold font-display tabular-nums text-[var(--eh-ink)] leading-none">
                    {rating.toFixed(1)}
                  </p>
                  <p className="text-[10px] text-[var(--eh-mute)] mt-1">out of 5</p>
                </div>
                <div className="min-w-0">
                  <div
                    className="flex items-center gap-0.5 text-[var(--eh-sun)]"
                    aria-label={`Rated ${rating.toFixed(1)} out of 5 stars`}
                  >
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < Math.round(rating)
                            ? 'fill-[var(--eh-sun)] text-[var(--eh-sun)]'
                            : 'text-[var(--eh-line)]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs font-medium text-[var(--eh-ink)] mt-1">
                    {satisfaction.isNewSupplier
                      ? 'New Supplier · Building verified reviews'
                      : `${satisfaction.percentage}% client satisfaction · ${satisfaction.verifiedCount} verified reviews`}
                  </p>
                </div>
              </div>
            </div>

            {displayReviews.length > 0 ? (
              <div className="space-y-2.5">
                {displayReviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-4 space-y-2 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--eh-ink)] truncate">
                        {rev.clientName}
                      </span>
                      <span className="text-xs text-[var(--eh-mute)] shrink-0 tabular-nums">
                        {rev.eventDate}
                      </span>
                    </div>
                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`${rev.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < rev.rating
                              ? 'fill-[var(--eh-sun)] text-[var(--eh-sun)]'
                              : 'text-[var(--eh-line)]'
                          }`}
                        />
                      ))}
                    </div>
                    {rev.comment && (
                      <p className="text-sm text-[var(--eh-ink)] leading-relaxed">{rev.comment}</p>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 p-4 text-center">
                <p className="text-xs text-[var(--eh-mute)] leading-relaxed">
                  No client reviews yet. Book and complete an event with {supplier.name} to leave the first review.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Thumb-Friendly Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 mx-auto w-full max-w-[430px] z-30 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] bg-[var(--eh-card)]/85 backdrop-blur-[16px] border-t md:border-x border-[var(--eh-glass-border)] shadow-lg flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onOpenChat(supplier.id);
          }}
          aria-label="Chat supplier"
          className={`min-h-[48px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] px-3 active:scale-95 transition-transform cursor-pointer ${
            hidePricing ? 'flex-1 gap-2 flex-row' : 'min-w-[56px] flex-col gap-0.5'
          }`}
        >
          <MessageSquare className="w-4 h-4 text-[var(--eh-brand)]" />
          <span className={hidePricing ? 'text-sm font-semibold' : 'text-[10px] font-semibold'}>
            {hidePricing ? 'Chat supplier' : 'Chat'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(8);
            onToggleSave(supplier.id);
          }}
          aria-label={isSaved ? 'Remove from saved' : 'Save supplier'}
          className={`group/save min-h-[48px] min-w-[56px] inline-flex flex-col items-center justify-center gap-0.5 rounded-xl border px-3 active:scale-[0.94] transition-all duration-150 ease-out cursor-pointer ${
            isSaved
              ? 'border-[var(--eh-cat-active-border)] bg-[var(--eh-cat-active-bg)] text-[var(--eh-brand)]'
              : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          <Heart
            className={`w-4 h-4 transition-transform duration-150 ease-out group-active/save:scale-90 ${
              isSaved ? 'text-[var(--eh-brand)] scale-105' : 'text-[var(--eh-ink)]'
            }`}
            fill={isSaved ? 'currentColor' : 'none'}
          />
          <span className="text-[10px] font-semibold">{isSaved ? 'Saved' : 'Save'}</span>
        </button>

        {!hidePricing && (
          <button
            type="button"
            onClick={() => openPackagePicker()}
            className="flex-1 min-h-[48px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 active:scale-[0.97] active:brightness-95 transition-all duration-150 ease-out shadow-sm shadow-[var(--eh-brand)]/20 cursor-pointer"
          >
            Select Package & Book
          </button>
        )}
      </div>

      {/* Package Details SpringSheet Modal */}
      <SpringSheet
        open={Boolean(detailPkgEntry)}
        onClose={() => setDetailPkgEntry(null)}
        title={detailPkgEntry ? detailPkgEntry.pkg.name : 'Package details'}
      >
        {detailPkgEntry && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--eh-line)]">
              <div className="flex items-center gap-2.5 min-w-0">
                <SupplierLogoAvatar supplier={supplier} sizeClass="w-10 h-10" roundedClass="rounded-xl" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--eh-ink)] truncate">{supplier.name}</p>
                  <p className="text-[11px] text-[var(--eh-mute)]">
                    {detailPkgEntry.pkg.eventCategory || 'Event Package'}
                    {detailPkgEntry.pkg.duration ? ` · ${detailPkgEntry.pkg.duration}` : ''}
                  </p>
                </div>
              </div>
              {!hidePricing && (
                <div className="text-right shrink-0">
                  <p className="text-base font-bold tabular-nums text-[var(--eh-ink)]">
                    {formatPhp(detailPkgEntry.pkg.price)}
                  </p>
                  <p className="text-[11px] text-[var(--eh-brand)] font-semibold tabular-nums">
                    {formatPhp(Math.round(detailPkgEntry.pkg.price * 0.05))} deposit
                  </p>
                </div>
              )}
            </div>

            {detailPkgEntry.pkg.packageImages && detailPkgEntry.pkg.packageImages.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {detailPkgEntry.pkg.packageImages.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`${detailPkgEntry.pkg.name} sample ${i + 1}`}
                    className="w-36 h-24 rounded-xl object-cover border border-[var(--eh-line)] shrink-0"
                  />
                ))}
              </div>
            )}

            <p className="text-sm text-[var(--eh-ink)] leading-relaxed">
              {detailPkgEntry.pkg.description}
            </p>

            {detailPkgEntry.pkg.inclusions && detailPkgEntry.pkg.inclusions.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--eh-mute)]">
                  Package Inclusions
                </h4>
                <ul className="space-y-1.5 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/70 p-3 text-xs text-[var(--eh-ink)]">
                  {detailPkgEntry.pkg.inclusions.map((inc, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--eh-ok)] shrink-0 mt-0.5" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {detailPkgEntry.pkg.addons && detailPkgEntry.pkg.addons.length > 0 && !hidePricing && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--eh-mute)]">
                  Optional Add-ons
                </h4>
                <div className="space-y-1.5 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/70 p-3 text-xs">
                  {detailPkgEntry.pkg.addons.map((addon, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2 text-[var(--eh-ink)]">
                      <span>{addon.name}</span>
                      <span className="font-semibold tabular-nums">+{formatPhp(addon.price)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2.5 pt-2">
              {!hidePricing && (
                <button
                  type="button"
                  onClick={() => {
                    const origIdx = detailPkgEntry.originalIndex;
                    setDetailPkgEntry(null);
                    if (!isIdVerified) {
                      openPackagePicker(origIdx);
                    } else {
                      triggerHaptic(10);
                      onStartBooking(supplier.id, origIdx, preferredDateIso);
                    }
                  }}
                  className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 cursor-pointer shadow-sm"
                >
                  Book Now · {formatPhp(detailPkgEntry.pkg.price)}
                </button>
              )}

              {detailPkgEntry.pkg.customQuoteEnabled !== false && (
                <button
                  type="button"
                  onClick={() => handleRequestQuoteForPackage(detailPkgEntry.pkg)}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--eh-brand)] text-[var(--eh-brand)] hover:bg-[var(--eh-brand)]/10 font-semibold text-xs px-4 py-2 cursor-pointer"
                >
                  Request a Custom Quote
                </button>
              )}
            </div>
          </div>
        )}
      </SpringSheet>

      {/* Package Selector SpringSheet */}
      <SpringSheet
        open={packageSheetOpen && !hidePricing}
        onClose={() => setPackageSheetOpen(false)}
        title="Select package"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-[var(--eh-mute)] border-b border-[var(--eh-line)] pb-3">
            <span>{supplier.name}</span>
            <span className="tabular-nums">5% date-lock deposit</span>
          </div>

          <div className="space-y-2.5" role="radiogroup" aria-label="Packages">
            {activePackageEntries.map(({ pkg, originalIndex }) => {
              const active = selectedPkgIndex === originalIndex;
              const deposit = Math.round(pkg.price * 0.05);
              return (
                <button
                  key={pkg.id || `${pkg.name}-${originalIndex}`}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    triggerHaptic(6);
                    setSelectedPkgIndex(originalIndex);
                  }}
                  className={`w-full text-left rounded-2xl border-2 p-3.5 transition-all active:scale-[0.99] cursor-pointer ${
                    active
                      ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)]/5'
                      : 'border-[var(--eh-line)] bg-[var(--eh-bg)] hover:border-[var(--eh-mute)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                          active
                            ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)] text-white'
                            : 'border-[var(--eh-line)] bg-[var(--eh-card)]'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" strokeWidth={3} />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--eh-ink)]">{pkg.name}</p>
                        {pkg.eventCategory && (
                          <p className="text-[11px] font-semibold text-[var(--eh-brand)]">
                            {pkg.eventCategory}{pkg.duration ? ` · ${pkg.duration}` : ''}
                          </p>
                        )}
                        <p className="text-xs text-[var(--eh-mute)] mt-0.5 leading-relaxed">
                          {pkg.description}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold tabular-nums text-[var(--eh-ink)]">
                        {formatPhp(pkg.price)}
                      </p>
                      <p className="text-[11px] text-[var(--eh-brand)] font-semibold tabular-nums mt-0.5">
                        {formatPhp(deposit)} deposit
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedPackage && (
            <div className="pt-2 border-t border-[var(--eh-line)] space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--eh-mute)]">
                <span>Reservation deposit (5%)</span>
                <span className="font-bold text-sm tabular-nums text-[var(--eh-ink)]">
                  {formatPhp(selectedDeposit)}
                </span>
              </div>
              {!isIdVerified ? (
                <div className="rounded-xl border border-[var(--eh-sun)]/35 bg-[var(--eh-sun)]/10 p-3 space-y-2">
                  <p className="text-xs text-[var(--eh-ink)] leading-relaxed">
                    Wait for admin ID approval before paying a deposit. You can message {supplier.name} in the meantime.
                  </p>
                  {onOpenIdVerification && (
                    <button
                      type="button"
                      onClick={() => {
                        setPackageSheetOpen(false);
                        onOpenIdVerification();
                      }}
                      className="w-full min-h-[44px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-xs px-4 py-2 active:scale-[0.97] active:brightness-95 transition-all duration-150 ease-out cursor-pointer"
                    >
                      Open ID Verification
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(10);
                    setPackageSheetOpen(false);
                    onStartBooking(supplier.id, selectedPkgIndex, pickedPreviewDateIso);
                  }}
                  className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 active:scale-[0.97] active:brightness-95 transition-all duration-150 ease-out shadow-sm shadow-[var(--eh-brand)]/20 cursor-pointer"
                >
                  Continue to Date · {formatPhp(selectedPackage.price)}
                </button>
              )}
            </div>
          )}
        </div>
      </SpringSheet>

      {/* Fullscreen OLED Media Lightbox */}
      {lightboxIndex !== null && slides[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Supplier media viewer"
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between pt-safe pb-safe"
        >
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{slides[lightboxIndex].caption}</p>
              <p className="text-xs text-white/70 tabular-nums">
                {lightboxIndex + 1} / {slides.length}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close media viewer"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white active:scale-95 transition-transform cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center px-4 overflow-hidden">
            <>
              {loadedLightboxSrc !== slides[lightboxIndex].src && (
                <div
                  aria-hidden="true"
                  className="w-full max-w-[380px] aspect-[16/10] rounded-xl eh-shimmer opacity-25"
                />
              )}
              <img
                src={slides[lightboxIndex].src}
                alt={slides[lightboxIndex].caption}
                referrerPolicy="no-referrer"
                onLoad={() => setLoadedLightboxSrc(slides[lightboxIndex].src)}
                className={`max-w-full max-h-[78vh] object-contain rounded-xl select-none transition-opacity duration-200 ${
                  loadedLightboxSrc === slides[lightboxIndex].src
                    ? 'opacity-100'
                    : 'opacity-0 absolute'
                }`}
              />
            </>

            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    setLightboxIndex((lightboxIndex - 1 + slides.length) % slides.length);
                  }}
                  aria-label="Previous media"
                  className="absolute left-3 sm:left-6 w-11 h-11 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    setLightboxIndex((lightboxIndex + 1) % slides.length);
                  }}
                  aria-label="Next media"
                  className="absolute right-3 sm:right-6 w-11 h-11 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>

          <div className="px-4 py-3 flex justify-center gap-1.5 overflow-x-auto no-scrollbar">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                aria-label={`Go to item ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  lightboxIndex === idx ? 'w-6 bg-[var(--eh-brand)]' : 'w-2 bg-white/35'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Supplier Recent Works Gallery Modal (JPEG Photos Only, Customer Read-Only) */}
      <RecentWorksGalleryModal
        open={recentWorksOpen}
        supplier={supplier}
        photos={recentWorksPhotos}
        loading={mediaLoading}
        onClose={() => setRecentWorksOpen(false)}
      />
    </div>
  );
}
