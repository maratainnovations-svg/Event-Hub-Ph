import { useMemo, useRef, useState } from 'react';
import { Calendar, Check, ChevronDown, MapPin, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import {
  CATEGORIES,
  getLocationLabel,
  getMaxBookingsPerDay,
  getMockVenueDistance,
  matchesCategory,
  matchesLocation,
  PENINSULA_LOCATION_GROUPS,
} from '../data/suppliers';
import type { AdCampaign, Booking, Supplier } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { AllCategoryIcon, CATEGORY_ICON_MAP } from './CategoryIcons';
import { SpringSheet } from './SpringSheet';
import { SupplierCard } from './SupplierCard';

export type PriceRangeKey = 'all' | 'under10k' | '10k-25k' | '25k-50k' | '50k-100k' | '100k+';
export type SortOption = 'recommended' | 'price_asc' | 'price_desc' | 'rating_desc' | 'reviews_desc';

export interface FilterState {
  town: string;
  priceRange: PriceRangeKey;
  minRating: number;
  eventDate: string;
  sortBy: SortOption;
  verifiedOnly: boolean;
}

export const DEFAULT_FILTERS: FilterState = {
  town: 'All',
  priceRange: 'all',
  minRating: 0,
  eventDate: '',
  sortBy: 'recommended',
  verifiedOnly: false,
};

const PRICE_RANGE_OPTIONS: readonly { value: PriceRangeKey; label: string; shortLabel: string }[] = [
  { value: 'all', label: 'Any budget', shortLabel: 'Any' },
  { value: 'under10k', label: 'Under ₱10,000', shortLabel: 'Under ₱10k' },
  { value: '10k-25k', label: '₱10,000 – ₱25,000', shortLabel: '₱10k–₱25k' },
  { value: '25k-50k', label: '₱25,000 – ₱50,000', shortLabel: '₱25k–₱50k' },
  { value: '50k-100k', label: '₱50,000 – ₱100,000', shortLabel: '₱50k–₱100k' },
  { value: '100k+', label: '₱100,000 and up', shortLabel: '₱100k+' },
];

const SORT_OPTIONS: readonly { value: SortOption; label: string }[] = [
  { value: 'recommended', label: 'Fair rotation (default)' },
  { value: 'price_asc', label: 'Lowest starting price' },
  { value: 'price_desc', label: 'Highest starting price' },
  { value: 'rating_desc', label: 'Highest rated' },
  { value: 'reviews_desc', label: 'Most reviewed' },
];

interface ExploreViewProps {
  suppliers: Supplier[];
  existingBookings?: Booking[];
  categories: readonly string[];
  favorites: Set<string>;
  ads: AdCampaign[];
  isSupplierViewer?: boolean;
  shouldHidePricing?: (supplier: Supplier) => boolean;
  query: string;
  onQueryChange: (q: string) => void;
  filterOpen: boolean;
  onSetFilterOpen: (open: boolean) => void;
  category: string;
  onCategoryChange: (cat: string) => void;
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  getRatingStats: (supplier: Supplier) => { rating: number; reviewCount: number };
  onOpenSupplier: (supplierId: string) => void;
  onToggleFavorite: (supplierId: string) => void;
  onOpenSupplierPortal: () => void;
}

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  All: 'All',
  'Photo & Video': 'Photo & Vid',
  Photographer: 'Photo',
  Videographer: 'Video',
  Photoman: 'Photoman',
  Planners: 'Planners',
  Caterers: 'Caterers',
  Venues: 'Venues',
  'Hair & Makeup': 'HMUA',
  'Florists & Styling': 'Florists',
  'Lights and Sounds': 'Lights & Sounds',
  Hosts: 'Hosts',
  'Cakes & Sweets': 'Cakes & Sweets',
  Gowns: 'Gowns',
  Photobooth: 'Booths',
  Rentals: 'Rentals',
};

const SPOTLIGHT_BANNERS = [
  {
    id: 'deposit-safe',
    kicker: '5% Date-Lock Deposit',
    title: 'Reserve venues & teams across Zamboanga with full decline protection',
    actionLabel: 'Explore Venues',
    categoryTarget: 'Venues',
    townTarget: 'All',
    image: '/src/assets/images/supplier_dipolog_resort_1795796659780.jpg',
  },
  {
    id: 'feast-menus',
    kicker: 'December 2026 Peak Dates',
    title: 'Book Zamboangueño caterers & reception teams before slots fill up',
    actionLabel: 'Browse Caterers',
    categoryTarget: 'Caterers',
    townTarget: 'All',
    image: '/src/assets/images/supplier_mesa_lola_1795796660086.jpg',
  },
  {
    id: 'florals-styling',
    kicker: 'Zamboanga Peninsula Verified',
    title: 'Tropical florists, ceremony styling & bridal glam from City to Basilan',
    actionLabel: 'View Florists',
    categoryTarget: 'Florists & Styling',
    townTarget: 'All',
    image: '/src/assets/images/supplier_petal_palma_1795796661140.jpg',
  },
];

function matchesPriceRange(supplier: Supplier, range: PriceRangeKey): boolean {
  if (range === 'all') return true;
  if (!supplier.packages.length) return false;
  switch (range) {
    case 'under10k':
      return supplier.packages.some((p) => p.price < 10000);
    case '10k-25k':
      return supplier.packages.some((p) => p.price >= 10000 && p.price <= 25000);
    case '25k-50k':
      return supplier.packages.some((p) => p.price >= 25000 && p.price <= 50000);
    case '50k-100k':
      return supplier.packages.some((p) => p.price >= 50000 && p.price <= 100000);
    case '100k+':
      return supplier.packages.some((p) => p.price >= 100000);
    default:
      return true;
  }
}

function formatEventDateDisplay(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const [y, m, d] = parts;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ExploreView({
  suppliers,
  existingBookings = [],
  categories,
  favorites,
  ads,
  isSupplierViewer = false,
  shouldHidePricing,
  query,
  onQueryChange,
  filterOpen,
  onSetFilterOpen,
  category,
  onCategoryChange,
  filters,
  onFiltersChange,
  getRatingStats,
  onOpenSupplier,
  onToggleFavorite,
  onOpenSupplierPortal,
}: ExploreViewProps) {
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [loadedBanners, setLoadedBanners] = useState<Record<string, boolean>>({});
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [returnToFilterOnClose, setReturnToFilterOnClose] = useState(false);
  const [locationSearch, setLocationSearch] = useState('');
  const [locationGroupTab, setLocationGroupTab] = useState<'all' | 'cities' | 'zdn' | 'zds' | 'zsib'>('all');
  const carouselRef = useRef<HTMLDivElement>(null);
  const todayIso = useMemo(() => getTodayIso(), []);

  const approvedAds = useMemo(
    () => ads.filter((a) => a.status === 'Approved' || a.status === 'Active'),
    [ads]
  );
  const combinedBanners = useMemo(() => {
    const adBanners = approvedAds.map((ad) => ({
      id: ad.id,
      kicker: 'Sponsored Partner',
      title: ad.headline,
      actionLabel: `View ${ad.supplierName}`,
      supplierId: ad.supplierId,
      image: ad.creatives[0] || SPOTLIGHT_BANNERS[0].image,
    }));
    return [...adBanners, ...SPOTLIGHT_BANNERS];
  }, [approvedAds]);

  const effectivePriceRange = isSupplierViewer ? 'all' : filters.priceRange;
  const effectiveSortBy =
    isSupplierViewer && (filters.sortBy === 'price_asc' || filters.sortBy === 'price_desc')
      ? 'recommended'
      : filters.sortBy;

  const activeFilterCount =
    (category !== 'All' ? 1 : 0) +
    (filters.town !== 'All' ? 1 : 0) +
    (effectivePriceRange !== 'all' ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.eventDate ? 1 : 0) +
    (effectiveSortBy !== 'recommended' ? 1 : 0) +
    (filters.verifiedOnly ? 1 : 0);

  const selectedDateParts = useMemo(() => {
    if (!filters.eventDate) return null;
    const parts = filters.eventDate.split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
    const [year, monthOneBased, day] = parts;
    return {
      iso: filters.eventDate,
      year,
      monthIndex: monthOneBased - 1,
      day,
      label: formatEventDateDisplay(filters.eventDate),
    };
  }, [filters.eventDate]);

  const unavailableSupplierIdsForDate = useMemo(() => {
    const blockedIds = new Set<string>();
    if (!selectedDateParts) return blockedIds;
    const counts = new Map<string, number>();
    for (const b of existingBookings) {
      if (
        (b.status === 'Pending' || b.status === 'Confirmed') &&
        b.eventDate === selectedDateParts.label
      ) {
        counts.set(b.supplierId, (counts.get(b.supplierId) || 0) + 1);
      }
    }
    for (const s of suppliers) {
      const maxAllowed = getMaxBookingsPerDay(s);
      const count = counts.get(s.id) || 0;
      if (count >= maxAllowed) {
        blockedIds.add(s.id);
      }
    }
    return blockedIds;
  }, [existingBookings, selectedDateParts, suppliers]);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredSuppliers = useMemo(() => {
    const matched = suppliers.filter((s) => {
      const stats = getRatingStats(s);
      const catOk = matchesCategory(s.categories, category);
      const qOk =
        !normalizedQuery ||
        `${s.name} ${s.categories} ${s.city}`.toLowerCase().includes(normalizedQuery);
      const townOk = matchesLocation(s.city, filters.town);
      const priceOk = matchesPriceRange(s, effectivePriceRange);
      const rateOk = stats.rating >= filters.minRating;
      const verifiedOk = !filters.verifiedOnly || s.isActive;

      let dateOk = true;
      if (selectedDateParts) {
        const blockedExplicit = s.blockedDates?.includes(selectedDateParts.iso);
        const legacyBlocked =
          selectedDateParts.year === 2026 &&
          selectedDateParts.monthIndex === 11 &&
          s.bookedDays.includes(selectedDateParts.day);
        const bookedActive = unavailableSupplierIdsForDate.has(s.id);
        dateOk = !blockedExplicit && !legacyBlocked && !bookedActive;
      }

      return catOk && qOk && townOk && priceOk && rateOk && verifiedOk && dateOk;
    });

    if (effectiveSortBy === 'recommended') return matched;

    const getMinPrice = (s: Supplier) =>
      s.packages.length ? Math.min(...s.packages.map((p) => p.price)) : Number.MAX_SAFE_INTEGER;

    return [...matched].sort((a, b) => {
      const statsA = getRatingStats(a);
      const statsB = getRatingStats(b);
      switch (effectiveSortBy) {
        case 'price_asc':
          return getMinPrice(a) - getMinPrice(b);
        case 'price_desc':
          return getMinPrice(b) - getMinPrice(a);
        case 'rating_desc':
          return statsB.rating - statsA.rating || statsB.reviewCount - statsA.reviewCount;
        case 'reviews_desc':
          return statsB.reviewCount - statsA.reviewCount || statsB.rating - statsA.rating;
        default:
          return 0;
      }
    });
  }, [
    suppliers,
    getRatingStats,
    category,
    normalizedQuery,
    filters.town,
    filters.minRating,
    filters.verifiedOnly,
    effectivePriceRange,
    effectiveSortBy,
    selectedDateParts,
    unavailableSupplierIdsForDate,
  ]);

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; onClear: () => void }[] = [];
    if (category !== 'All') {
      chips.push({
        key: 'cat',
        label: category,
        onClear: () => onCategoryChange('All'),
      });
    }
    if (filters.town !== 'All') {
      chips.push({
        key: 'town',
        label: getLocationLabel(filters.town),
        onClear: () => onFiltersChange({ ...filters, town: 'All' }),
      });
    }
    if (filters.eventDate) {
      chips.push({
        key: 'date',
        label: `Open ${formatEventDateDisplay(filters.eventDate)}`,
        onClear: () => onFiltersChange({ ...filters, eventDate: '' }),
      });
    }
    if (effectivePriceRange !== 'all') {
      const match = PRICE_RANGE_OPTIONS.find((p) => p.value === effectivePriceRange);
      chips.push({
        key: 'price',
        label: match?.shortLabel || effectivePriceRange,
        onClear: () => onFiltersChange({ ...filters, priceRange: 'all' }),
      });
    }
    if (filters.minRating > 0) {
      chips.push({
        key: 'rating',
        label: `${filters.minRating}★+`,
        onClear: () => onFiltersChange({ ...filters, minRating: 0 }),
      });
    }
    if (filters.verifiedOnly) {
      chips.push({
        key: 'verified',
        label: 'Verified only',
        onClear: () => onFiltersChange({ ...filters, verifiedOnly: false }),
      });
    }
    if (effectiveSortBy !== 'recommended') {
      const sortLabel = SORT_OPTIONS.find((o) => o.value === effectiveSortBy)?.label || effectiveSortBy;
      chips.push({
        key: 'sort',
        label: sortLabel,
        onClear: () => onFiltersChange({ ...filters, sortBy: 'recommended' }),
      });
    }
    return chips;
  }, [category, filters, effectivePriceRange, effectiveSortBy, onCategoryChange, onFiltersChange]);

  const filteredLocationGroups = useMemo(() => {
    const q = locationSearch
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    return PENINSULA_LOCATION_GROUPS.filter((g) => {
      if (locationGroupTab === 'all') return true;
      return g.id === locationGroupTab;
    })
      .map((group) => {
        if (!q) return group;
        const groupLabelMatch = group.label.toLowerCase().includes(q);
        const matchingOptions = groupLabelMatch
          ? group.options
          : group.options.filter((opt) => {
              const normLabel = opt.label
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase();
              const normVal = opt.value
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase();
              return normLabel.includes(q) || normVal.includes(q);
            });
        return { ...group, options: matchingOptions };
      })
      .filter((g) => g.options.length > 0);
  }, [locationSearch, locationGroupTab]);

  const openLocationPicker = (fromFilterSheet: boolean) => {
    triggerHaptic(6);
    setLocationSearch('');
    setLocationGroupTab('all');
    if (fromFilterSheet) {
      setReturnToFilterOnClose(true);
      onSetFilterOpen(false);
    } else {
      setReturnToFilterOnClose(false);
    }
    setLocationSheetOpen(true);
  };

  const closeLocationPicker = () => {
    setLocationSheetOpen(false);
    if (returnToFilterOnClose) {
      setReturnToFilterOnClose(false);
      onSetFilterOpen(true);
    }
  };

  const handleResetAll = () => {
    triggerHaptic(6);
    onCategoryChange('All');
    onFiltersChange(DEFAULT_FILTERS);
  };

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || !el.clientWidth) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== spotlightIndex) {
      setSpotlightIndex(Math.max(0, Math.min(SPOTLIGHT_BANNERS.length - 1, idx)));
    }
  };

  return (
    <div className="space-y-4">
      {/* Luxury Floating Search & Filter Capsule */}
      <div className="space-y-1.5">
        <div className="w-full h-12 rounded-full border border-[var(--eh-glass-border-prominent)] bg-[var(--eh-card)] shadow-[0_6px_24px_-6px_rgba(18,20,23,0.08)] dark:shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45)] flex items-center pl-4 pr-1.5 gap-2.5 focus-within:border-[var(--eh-ink)]/35 transition-colors">
          <Search
            strokeWidth={1.6}
            className="w-4 h-4 text-[var(--eh-ink)] shrink-0 pointer-events-none"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search photographers, venues, towns..."
            aria-label="Search suppliers"
            className="flex-1 min-w-0 h-full bg-transparent text-sm text-[var(--eh-ink)] placeholder:text-[var(--eh-mute)] focus:outline-none"
          />
          <span aria-hidden="true" className="h-5 w-px bg-[var(--eh-line)] shrink-0" />
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onSetFilterOpen(true);
            }}
            aria-label="Open filters"
            className={`relative shrink-0 w-10 h-10 min-w-[44px] min-h-[44px] rounded-full inline-flex items-center justify-center active:scale-95 transition-colors cursor-pointer ${
              activeFilterCount > 0
                ? 'bg-[var(--eh-brand)] text-white'
                : 'text-[var(--eh-icon-muted)] hover:bg-[var(--eh-elevated)]'
            }`}
          >
            <SlidersHorizontal strokeWidth={1.6} className="w-4 h-4" />
            {activeFilterCount > 0 && (
              <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[var(--eh-accent)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-[var(--eh-card)]">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Quick Location Selector */}
        <div className="flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => openLocationPicker(false)}
            aria-label="Choose Zamboanga Peninsula city, municipality, or province"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--eh-mute)] hover:text-[var(--eh-ink)] min-h-[44px] max-w-[75%] py-1 pr-2 cursor-pointer transition-colors"
          >
            <MapPin strokeWidth={1.5} className="w-3.5 h-3.5 text-[var(--eh-icon-muted)] shrink-0" />
            <span className="truncate">{getLocationLabel(filters.town)}</span>
            <ChevronDown strokeWidth={1.5} className="w-3.5 h-3.5 text-[var(--eh-icon-muted)] shrink-0" />
          </button>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={handleResetAll}
              className="min-h-[44px] px-2 text-xs font-medium text-[var(--eh-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset ({activeFilterCount})
            </button>
          )}
        </div>
      </div>

      {/* Active Filter Controls Strip */}
      {activeFilterChips.length > 0 && (
        <div
          aria-label="Active filters"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
        >
          {activeFilterChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => {
                triggerHaptic(6);
                chip.onClear();
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-[var(--eh-glass-border-prominent)] bg-[var(--eh-card)] hover:border-[var(--eh-ink)]/30 px-3.5 py-2 text-xs font-medium text-[var(--eh-ink)] whitespace-nowrap shrink-0 cursor-pointer transition-all"
            >
              <span>{chip.label}</span>
              <X strokeWidth={1.75} className="w-3.5 h-3.5 text-[var(--eh-mute)]" />
            </button>
          ))}
          {activeFilterChips.length > 1 && (
            <button
              type="button"
              onClick={handleResetAll}
              className="min-h-[44px] px-3 text-xs font-semibold text-[var(--eh-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear all
            </button>
          )}
        </div>
      )}

      {/* Swipeable Editorial Spotlight Carousel */}
      <section aria-label="Featured collections" className="relative">
        <div
          ref={carouselRef}
          onScroll={handleCarouselScroll}
          className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar rounded-2xl"
        >
          {combinedBanners.map((banner) => (
            <button
              key={banner.id}
              type="button"
              onClick={() => {
                triggerHaptic(8);
                if ('supplierId' in banner && banner.supplierId) {
                  onOpenSupplier(banner.supplierId);
                } else if ('categoryTarget' in banner && banner.categoryTarget) {
                  onCategoryChange(banner.categoryTarget);
                }
              }}
              className="relative w-full shrink-0 snap-start aspect-[16/8.2] rounded-2xl overflow-hidden border border-[var(--eh-glass-border)] bg-[var(--eh-card)] text-left group cursor-pointer active:scale-[0.99] transition-transform shadow-[0_12px_32px_-12px_rgba(18,20,23,0.22)]"
            >
              {!loadedBanners[banner.id] && (
                <div aria-hidden="true" className="absolute inset-0 eh-shimmer" />
              )}
              <img
                src={banner.image}
                alt={banner.title}
                referrerPolicy="no-referrer"
                onLoad={() => setLoadedBanners((prev) => ({ ...prev, [banner.id]: true }))}
                onError={() => setLoadedBanners((prev) => ({ ...prev, [banner.id]: true }))}
                className={`w-full h-full object-cover transition-[opacity,transform] duration-500 group-hover:scale-[1.03] ${
                  loadedBanners[banner.id] ? 'opacity-100' : 'opacity-0'
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D]/90 via-[#090A0D]/40 to-transparent p-4 flex flex-col justify-end">
                <span className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#FF8EC4]">
                  {banner.kicker}
                </span>
                <h2 className="font-display text-[17px] font-semibold text-white leading-snug line-clamp-2 mt-1">
                  {banner.title}
                </h2>
                <span className="mt-1.5 text-[11px] font-medium text-white/85 underline underline-offset-4 decoration-white/40">
                  {banner.actionLabel}
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="flex justify-center gap-1.5 mt-2.5" aria-hidden="true">
          {combinedBanners.map((b, i) => (
            <span
              key={b.id}
              className={`h-1 rounded-full transition-all ${
                spotlightIndex === i ? 'w-4 bg-[var(--eh-brand)]' : 'w-1.5 bg-[var(--eh-line)]'
              }`}
            />
          ))}
        </div>
      </section>

      {/* 2-Row Custom Monoline Category Navigation */}
      <section aria-label="Service categories" className="-mx-4">
        <div
          role="tablist"
          aria-label="Supplier categories"
          className="grid grid-rows-2 grid-flow-col auto-cols-[calc((100%-56px)/4)] gap-x-2 gap-y-2.5 overflow-x-auto px-4 pb-1.5 no-scrollbar scroll-px-4"
        >
          {(categories.length > 0 ? categories : CATEGORIES).map((cat) => {
            const active = category === cat;
            const Icon = CATEGORY_ICON_MAP[cat] || AllCategoryIcon;
            const label = SHORT_CATEGORY_LABELS[cat] || cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={cat}
                onClick={() => {
                  triggerHaptic(6);
                  onCategoryChange(cat);
                }}
                className="flex flex-col items-center justify-start gap-1.5 py-0.5 px-0.5 rounded-xl transition-transform active:scale-95 cursor-pointer group min-h-[74px]"
              >
                <span
                  className={`w-12 h-12 rounded-2xl border flex items-center justify-center transition-all ${
                    active
                      ? 'bg-[var(--eh-cat-active-bg)] border-[var(--eh-cat-active-border)] text-[var(--eh-cat-active-accent)] shadow-[0_4px_12px_-4px_rgba(225,29,116,0.18)]'
                      : 'bg-[var(--eh-cat-bg)] border-[var(--eh-cat-border)] text-[var(--eh-cat-icon)] group-hover:border-[var(--eh-glass-border-hover)]'
                  }`}
                >
                  <Icon className="w-[22px] h-[22px]" />
                </span>
                <span
                  className={`text-[11px] tracking-[0.01em] leading-[1.2] text-center line-clamp-2 min-h-[26px] w-full transition-colors ${
                    active
                      ? 'text-[var(--eh-cat-active-accent)] font-semibold'
                      : 'text-[var(--eh-cat-label)] font-medium'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Single-Column Portrait Discovery Feed */}
      {filteredSuppliers.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {filteredSuppliers.map((supplier) => {
            const stats = getRatingStats(supplier);
            const distance = getMockVenueDistance(supplier, filters.town);
            return (
              <SupplierCard
                key={supplier.id}
                supplier={supplier}
                isSaved={favorites.has(supplier.id)}
                rating={stats.rating}
                reviewCount={stats.reviewCount}
                hidePricing={shouldHidePricing?.(supplier)}
                distanceLabel={distance.label}
                isNearbyVenue={distance.isNearby}
                onOpen={onOpenSupplier}
                onToggleSave={onToggleFavorite}
              />
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-8 text-center shadow-lg shadow-black/10">
          <p className="text-sm text-[var(--eh-mute)]">
            No suppliers match your current filters. Try another town, date, or category.
          </p>
          {(activeFilterCount > 0 || normalizedQuery.length > 0) && (
            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                handleResetAll();
              }}
              className="mt-4 min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/80 px-4 py-2 text-sm font-semibold text-[var(--eh-ink)] cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      <footer className="pt-5 pb-2 border-t border-[var(--eh-line)] text-center text-sm text-[var(--eh-mute)]">
        Offer wedding or event services?{' '}
        <button
          type="button"
          onClick={onOpenSupplierPortal}
          className="inline-flex items-center min-h-[44px] px-1 underline text-[var(--eh-ink)] hover:text-[var(--eh-brand)] font-medium cursor-pointer"
        >
          Become a supplier
        </button>
      </footer>

      {/* Spring Filter Sheet */}
      <SpringSheet open={filterOpen} onClose={() => onSetFilterOpen(false)} title="Filters">
        <div className="space-y-4">
          <div>
            <span className="block text-sm text-[var(--eh-mute)] mb-1.5">
              City, municipality, or province (Zamboanga Peninsula)
            </span>
            <button
              type="button"
              onClick={() => openLocationPicker(true)}
              className="w-full min-h-[44px] flex items-center justify-between gap-3 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 backdrop-blur-[16px] px-3.5 py-2.5 text-sm text-[var(--eh-ink)] hover:border-[var(--eh-glass-border-hover)] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <MapPin strokeWidth={1.5} className="w-4 h-4 text-[var(--eh-icon-muted)] shrink-0" />
                <span className="truncate font-medium">{getLocationLabel(filters.town)}</span>
              </span>
              <ChevronDown strokeWidth={1.5} className="w-4 h-4 text-[var(--eh-icon-muted)] shrink-0" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div>
              <label htmlFor="filter-service" className="block text-sm text-[var(--eh-mute)] mb-1.5">
                Service
              </label>
              <select
                id="filter-service"
                value={category}
                onChange={(e) => onCategoryChange(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 backdrop-blur-[16px] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All services' : c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-date" className="block text-sm text-[var(--eh-mute)] mb-1.5">
                Target event date
              </label>
              <div className="relative flex items-center gap-2">
                <div className="relative flex-1">
                  <Calendar
                    strokeWidth={1.5}
                    className="w-4 h-4 text-[var(--eh-icon-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    id="filter-date"
                    type="date"
                    min={todayIso}
                    value={filters.eventDate}
                    onChange={(e) => onFiltersChange({ ...filters, eventDate: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 backdrop-blur-[16px] pl-9 pr-3 py-2 text-sm text-[var(--eh-ink)] tabular-nums"
                  />
                </div>
                {filters.eventDate && (
                  <button
                    type="button"
                    onClick={() => onFiltersChange({ ...filters, eventDate: '' })}
                    aria-label="Clear event date"
                    className="min-h-[44px] px-3 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 text-xs font-medium text-[var(--eh-mute)] hover:text-[var(--eh-ink)] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {!isSupplierViewer && (
              <div>
                <label htmlFor="filter-price" className="block text-sm text-[var(--eh-mute)] mb-1.5">
                  Package budget
                </label>
                <select
                  id="filter-price"
                  value={filters.priceRange}
                  onChange={(e) =>
                    onFiltersChange({ ...filters, priceRange: e.target.value as PriceRangeKey })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 backdrop-blur-[16px] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
                >
                  {PRICE_RANGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="filter-rating" className="block text-sm text-[var(--eh-mute)] mb-1.5">
                Minimum rating
              </label>
              <select
                id="filter-rating"
                value={filters.minRating}
                onChange={(e) => onFiltersChange({ ...filters, minRating: Number(e.target.value) })}
                className="w-full min-h-[44px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 backdrop-blur-[16px] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
              >
                <option value={0}>Any rating</option>
                <option value={4.5}>4.5★ and up</option>
                <option value={4.8}>4.8★ and up</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-sm text-[var(--eh-mute)] mb-1.5">
              Sort results
            </label>
            <select
              id="filter-sort"
              value={effectiveSortBy}
              onChange={(e) => onFiltersChange({ ...filters, sortBy: e.target.value as SortOption })}
              className="w-full min-h-[44px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 backdrop-blur-[16px] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
            >
              {SORT_OPTIONS.filter(
                (opt) => !isSupplierViewer || (opt.value !== 'price_asc' && opt.value !== 'price_desc')
              ).map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={filters.verifiedOnly}
            onClick={() => {
              triggerHaptic(6);
              onFiltersChange({ ...filters, verifiedOnly: !filters.verifiedOnly });
            }}
            className={`w-full min-h-[48px] flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
              filters.verifiedOnly
                ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)]/15 backdrop-blur-[16px]'
                : 'border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 backdrop-blur-[16px]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck
                strokeWidth={1.5}
                className={`w-4 h-4 shrink-0 ${
                  filters.verifiedOnly ? 'text-[var(--eh-brand)]' : 'text-[var(--eh-icon-muted)]'
                }`}
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--eh-ink)]">Verified suppliers only</p>
                <p className="text-xs text-[var(--eh-mute)] truncate">
                  Active, admin-approved Zamboanga Peninsula teams
                </p>
              </div>
            </div>
            <span
              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                filters.verifiedOnly
                  ? 'bg-[var(--eh-brand)] border-[var(--eh-brand)] text-white'
                  : 'border-[var(--eh-line)] bg-[var(--eh-card)] text-transparent'
              }`}
            >
              <Check className="w-3.5 h-3.5" strokeWidth={2.25} />
            </span>
          </button>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={handleResetAll}
              className="flex-1 min-h-[46px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] font-semibold text-sm px-4 py-2 active:scale-[0.98] cursor-pointer"
            >
              Clear all
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                onSetFilterOpen(false);
              }}
              className="flex-1 min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2 active:scale-[0.98] transition-all cursor-pointer tabular-nums"
            >
              Show results ({filteredSuppliers.length})
            </button>
          </div>
        </div>
      </SpringSheet>

      {/* Searchable Location Picker Sheet (All Cities & Provinces in Region IX) */}
      <SpringSheet
        open={locationSheetOpen}
        onClose={closeLocationPicker}
        title="Select Zamboanga Peninsula area"
      >
        <div className="space-y-3">
          <div className="relative">
            <Search
              strokeWidth={1.5}
              className="w-4 h-4 text-[var(--eh-icon-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={locationSearch}
              onChange={(e) => setLocationSearch(e.target.value)}
              placeholder="Search city, municipality, or province..."
              aria-label="Search Zamboanga Peninsula locations"
              className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] pl-10 pr-11 py-2 text-sm text-[var(--eh-ink)] placeholder:text-[var(--eh-mute)]"
            />
            {locationSearch && (
              <button
                type="button"
                onClick={() => setLocationSearch('')}
                aria-label="Clear location search"
                className="absolute right-0.5 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-lg text-[var(--eh-mute)] hover:text-[var(--eh-ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter locations by province"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          >
            {(
              [
                { id: 'all', label: 'All areas' },
                { id: 'cities', label: 'Cities' },
                { id: 'zdn', label: 'Del Norte' },
                { id: 'zds', label: 'Del Sur' },
                { id: 'zsib', label: 'Sibugay' },
              ] as const
            ).map((tab) => {
              const active = locationGroupTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    triggerHaptic(6);
                    setLocationGroupTab(tab.id);
                  }}
                  className={`min-h-[44px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--eh-brand)] border-[var(--eh-brand)] text-white'
                      : 'bg-[var(--eh-bg)] border-[var(--eh-line)] text-[var(--eh-mute)] hover:text-[var(--eh-ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="max-h-[52dvh] overflow-y-auto space-y-4 pr-1">
            {filteredLocationGroups.length === 0 ? (
              <p className="text-sm text-[var(--eh-mute)] text-center py-8">
                No city or municipality matches &ldquo;{locationSearch}&rdquo;.
              </p>
            ) : (
              filteredLocationGroups.map((group) => (
                <div key={group.id} className="space-y-1">
                  <p className="text-xs font-semibold text-[var(--eh-mute)] px-1 sticky top-0 bg-[var(--eh-card)] py-1">
                    {group.label}
                  </p>
                  <div className="divide-y divide-[var(--eh-line)]/50 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] overflow-hidden">
                    {group.options.map((loc) => {
                      const selected = filters.town === loc.value;
                      return (
                        <button
                          key={loc.value}
                          type="button"
                          onClick={() => {
                            triggerHaptic(8);
                            onFiltersChange({ ...filters, town: loc.value });
                            closeLocationPicker();
                          }}
                          className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[var(--eh-brand)]/12 text-[var(--eh-brand)] font-semibold'
                              : 'text-[var(--eh-ink)] hover:bg-[var(--eh-card)]'
                          }`}
                        >
                          <span className="truncate">{loc.label}</span>
                          {selected && <Check className="w-4 h-4 shrink-0 text-[var(--eh-brand)]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </SpringSheet>
    </div>
  );
}
