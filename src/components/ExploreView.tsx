import { useMemo, useRef, useState } from 'react';
import { Calendar, Check, ChevronDown, MapPin, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import {
  CATEGORIES,
  getLocationLabel,
  matchesCategory,
  matchesLocation,
  PENINSULA_LOCATION_GROUPS,
} from '../data/suppliers';
import type { Booking, Supplier } from '../types';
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
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [returnToFilterOnClose, setReturnToFilterOnClose] = useState(false);
  const [locationSearch, setLocationSearch] = useState('');
  const [locationGroupTab, setLocationGroupTab] = useState<'all' | 'cities' | 'zdn' | 'zds' | 'zsib'>('all');
  const carouselRef = useRef<HTMLDivElement>(null);
  const todayIso = useMemo(() => getTodayIso(), []);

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
      const maxAllowed = s.allowsDoubleBooking ? (s.maxBookingsPerDay || 2) : 1;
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
    <div className="space-y-3 sm:space-y-5">
      {/* Quick Location Selector (mobile) */}
      <div className="flex items-center justify-between gap-2 md:hidden">
        <button
          type="button"
          onClick={() => openLocationPicker(false)}
          aria-label="Choose Zamboanga Peninsula city, municipality, or province"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--eh-ink)] min-h-[34px] max-w-[78%] py-1 pr-1 cursor-pointer active:opacity-80"
        >
          <MapPin strokeWidth={1.5} className="w-3.5 h-3.5 text-[var(--eh-icon-muted)] shrink-0" />
          <span className="truncate">{getLocationLabel(filters.town)}</span>
          <ChevronDown strokeWidth={1.5} className="w-3.5 h-3.5 text-[var(--eh-icon-muted)] shrink-0" />
        </button>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={handleResetAll}
            className="text-xs font-semibold text-[var(--eh-accent)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reset ({activeFilterCount})
          </button>
        )}
      </div>

      {/* Desktop Hero Search & Filters */}
      <section className="hidden md:flex flex-row items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--eh-ink)] leading-tight text-balance">
            Find your event team in Zamboanga Peninsula
          </h1>
        </div>

        <div className="flex items-center gap-2.5 w-auto min-w-[460px]">
          <div className="relative flex-1">
            <Search
              strokeWidth={1.5}
              className="w-4 h-4 text-[var(--eh-icon-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search name, service, city or province"
              aria-label="Search suppliers"
              className="w-full min-h-[44px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/70 backdrop-blur-[16px] pl-10 pr-3.5 py-2.5 text-sm text-[var(--eh-ink)] placeholder:text-[var(--eh-mute)] focus:outline-none focus:border-[var(--eh-glass-border-hover)] shadow-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => onSetFilterOpen(true)}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer backdrop-blur-[16px] shadow-sm ${
              activeFilterCount > 0
                ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)]/15 text-[var(--eh-ink)]'
                : 'border-[var(--eh-glass-border)] bg-[var(--eh-card)]/70 text-[var(--eh-ink)] hover:border-[var(--eh-glass-border-hover)]'
            }`}
          >
            <SlidersHorizontal strokeWidth={1.5} className="w-4 h-4 text-[var(--eh-icon-muted)]" />
            <span>Filters{activeFilterCount ? ` (${activeFilterCount})` : ''}</span>
          </button>
        </div>
      </section>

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
              className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] hover:border-[var(--eh-glass-border-hover)] px-3 py-1 text-xs font-medium text-[var(--eh-ink)] whitespace-nowrap shrink-0 cursor-pointer transition-all shadow-sm"
            >
              <span>{chip.label}</span>
              <X strokeWidth={1.75} className="w-3.5 h-3.5 text-[var(--eh-mute)]" />
            </button>
          ))}
          {activeFilterChips.length > 1 && (
            <button
              type="button"
              onClick={handleResetAll}
              className="min-h-[34px] px-2 text-xs font-semibold text-[var(--eh-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear all
            </button>
          )}
        </div>
      )}

      {/* Swipeable Spotlight Banner Carousel */}
      <section aria-label="Featured collections" className="relative">
        <div
          ref={carouselRef}
          onScroll={handleCarouselScroll}
          className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar rounded-2xl"
        >
          {SPOTLIGHT_BANNERS.map((banner) => (
            <button
              key={banner.id}
              type="button"
              onClick={() => {
                triggerHaptic(8);
                onCategoryChange(banner.categoryTarget);
              }}
              className="relative w-full md:w-[calc(50%-6px)] lg:w-[calc(33.333%-8px)] shrink-0 snap-start aspect-[16/6.4] sm:aspect-[16/8] rounded-2xl overflow-hidden border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] text-left group cursor-pointer active:scale-[0.99] transition-transform shadow-lg shadow-black/25"
            >
              <img
                src={banner.image}
                alt={banner.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090B0E]/92 via-[#090B0E]/48 to-transparent p-3.5 sm:p-4 flex flex-col justify-end">
                <span className="w-fit inline-flex items-center rounded-full bg-black/45 backdrop-blur-[16px] border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.02em] text-[#E5C07B]">
                  {banner.kicker}
                </span>
                <h2 className="font-display text-[15px] sm:text-lg font-bold text-[#F4F5F7] leading-snug line-clamp-2 mt-1.5">
                  {banner.title}
                </h2>
                <span className="mt-1 text-[11px] sm:text-xs font-medium text-[#F4F5F7]/85 underline underline-offset-2">
                  {banner.actionLabel}
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="flex md:hidden justify-center gap-1.5 mt-2" aria-hidden="true">
          {SPOTLIGHT_BANNERS.map((b, i) => (
            <span
              key={b.id}
              className={`h-1 rounded-full transition-all ${
                spotlightIndex === i ? 'w-4 bg-[var(--eh-accent)]' : 'w-1.5 bg-[var(--eh-line)]'
              }`}
            />
          ))}
        </div>
      </section>

      {/* 2-Row Custom Monoline Category Navigation */}
      <section aria-label="Service categories" className="-mx-4 sm:mx-0">
        <div
          role="tablist"
          aria-label="Supplier categories"
          className="grid grid-rows-2 grid-flow-col auto-cols-[calc((100vw-32px-24px)/4)] sm:auto-cols-[88px] gap-x-2 gap-y-2.5 overflow-x-auto px-4 sm:px-0 pb-1.5 no-scrollbar scroll-px-4"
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
                className="flex flex-col items-center justify-start gap-1.5 py-0.5 px-0.5 rounded-xl transition-transform active:scale-95 cursor-pointer group"
              >
                <span
                  className={`w-11 h-11 rounded-[14px] border backdrop-blur-[16px] flex items-center justify-center transition-all ${
                    active
                      ? 'bg-[var(--eh-cat-active-bg)]/80 border-[var(--eh-cat-active-border)] text-[var(--eh-cat-active-accent)] shadow-sm'
                      : 'bg-[var(--eh-cat-bg)]/75 border-[var(--eh-glass-border)] text-[var(--eh-cat-icon)] group-hover:border-[var(--eh-glass-border-hover)]'
                  }`}
                >
                  <Icon className="w-6 h-6" />
                </span>
                <span
                  className={`text-[10.5px] sm:text-[11px] tracking-[0.015em] leading-[1.2] text-center line-clamp-2 min-h-[25px] w-full transition-colors ${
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

      {/* 2-Column Mobile / 3-Column Desktop Discovery Grid */}
      {filteredSuppliers.length > 0 ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {filteredSuppliers.map((supplier) => {
            const stats = getRatingStats(supplier);
            return (
              <SupplierCard
                key={supplier.id}
                supplier={supplier}
                isSaved={favorites.has(supplier.id)}
                rating={stats.rating}
                reviewCount={stats.reviewCount}
                hidePricing={shouldHidePricing?.(supplier)}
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
              className="mt-4 min-h-[42px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/80 px-4 py-2 text-sm font-semibold text-[var(--eh-ink)] cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      <footer className="pt-6 pb-2 border-t border-[var(--eh-line)] text-center text-sm text-[var(--eh-mute)]">
        Offer wedding or event services?{' '}
        <button
          type="button"
          onClick={onOpenSupplierPortal}
          className="underline text-[var(--eh-ink)] hover:text-[var(--eh-brand)] font-medium cursor-pointer"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                    className="min-h-[44px] px-2.5 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 text-xs font-medium text-[var(--eh-mute)] hover:text-[var(--eh-ink)] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className={`grid grid-cols-1 ${isSupplierViewer ? '' : 'sm:grid-cols-2'} gap-3`}>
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
              className="flex-1 min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] font-semibold text-sm px-4 py-2 active:scale-[0.98] cursor-pointer"
            >
              Clear all
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                onSetFilterOpen(false);
              }}
              className="flex-1 min-h-[44px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2 active:scale-[0.98] transition-all cursor-pointer tabular-nums"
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
        maxWidthClass="sm:max-w-lg"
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
              className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] pl-10 pr-9 py-2 text-sm text-[var(--eh-ink)] placeholder:text-[var(--eh-mute)]"
            />
            {locationSearch && (
              <button
                type="button"
                onClick={() => setLocationSearch('')}
                aria-label="Clear location search"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded-lg text-[var(--eh-mute)] hover:text-[var(--eh-ink)] cursor-pointer"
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
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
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

          <div className="max-h-[52vh] overflow-y-auto space-y-4 pr-1">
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
