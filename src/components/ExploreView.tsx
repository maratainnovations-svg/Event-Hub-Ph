import { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Flame,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  computeRecommendedScore,
  EVENT_CATEGORIES,
  getLocationLabel,
  getMaxBookingsPerDay,
  getSatisfactionStats,
  getSupplierCompletedBookings,
  getSupplierEventCategories,
  matchesCategory,
  matchesLocation,
  PENINSULA_LOCATION_GROUPS,
} from '../data/suppliers';
import type {
  AdCampaign,
  Booking,
  EventCategory,
  Review,
  Supplier,
  SupplierMediaItem,
} from '../types';
import { getSupplierResponseStats, toTimestampMillis } from '../utils/formatTime';
import { triggerHaptic } from '../utils/haptics';
import { AllCategoryIcon, CATEGORY_ICON_MAP } from './CategoryIcons';
import { HeroCarousel, type HeroCarouselSlide } from './HeroCarousel';
import { SpringSheet } from './SpringSheet';
import { SupplierCard } from './SupplierCard';

export type SortOption =
  | 'recommended'
  | 'rating_desc'
  | 'reviews_desc'
  | 'most_booked'
  | 'featured'
  | 'recently_added';

export interface FilterState {
  town: string;
  eventCategory: EventCategory | 'All';
  minRating: number;
  eventDate: string;
  sortBy: SortOption;
  verifiedOnly: boolean;
}

export const DEFAULT_FILTERS: FilterState = {
  town: 'All',
  eventCategory: 'All',
  minRating: 0,
  eventDate: '',
  sortBy: 'recommended',
  verifiedOnly: false,
};

const SORT_OPTIONS: readonly { value: SortOption; label: string }[] = [
  { value: 'recommended', label: 'Recommended (best match)' },
  { value: 'rating_desc', label: 'Top rated' },
  { value: 'most_booked', label: 'Most booked' },
  { value: 'featured', label: 'Featured partners' },
  { value: 'recently_added', label: 'Recently added' },
  { value: 'reviews_desc', label: 'Most verified reviews' },
];

const EVENT_CATEGORY_META: readonly {
  category: EventCategory;
  subtitle: string;
  gradient: string;
}[] = [
  {
    category: 'Weddings',
    subtitle: 'Ceremony, gown & reception teams',
    gradient: 'from-rose-500/15 to-pink-500/5 border-rose-500/25',
  },
  {
    category: 'Birthdays',
    subtitle: 'Milestone parties & kids celebrations',
    gradient: 'from-amber-500/15 to-orange-500/5 border-amber-500/25',
  },
  {
    category: 'Debut',
    subtitle: '18th gala styling, gowns & hosts',
    gradient: 'from-fuchsia-500/15 to-purple-500/5 border-fuchsia-500/25',
  },
  {
    category: 'Baptism',
    subtitle: 'Intimate feasts, cakes & photo',
    gradient: 'from-sky-500/15 to-cyan-500/5 border-sky-500/25',
  },
];

const QUICK_LOCATION_HUBS: readonly { value: string; label: string; region: string }[] = [
  { value: 'Zamboanga City', label: 'Zamboanga City', region: 'Regional Hub' },
  { value: 'Dipolog', label: 'Dipolog City', region: 'Zamboanga del Norte' },
  { value: 'Dapitan', label: 'Dapitan City', region: 'Zamboanga del Norte' },
  { value: 'Pagadian', label: 'Pagadian City', region: 'Zamboanga del Sur' },
  { value: 'Ipil', label: 'Ipil', region: 'Zamboanga Sibugay' },
  { value: 'Isabela City', label: 'Isabela City', region: 'Basilan' },
];

interface ExploreViewProps {
  suppliers: Supplier[];
  existingBookings?: Booking[];
  reviewsBySupplier?: Record<string, Review[]>;
  mediaItems?: SupplierMediaItem[];
  categories: readonly string[];
  favorites: Set<string>;
  ads: AdCampaign[];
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
    kicker: 'Curated Zamboanga Peninsula',
    title: 'Discover vetted event suppliers by portfolio, quality & verified client satisfaction',
    actionLabel: 'Explore Venues',
    categoryTarget: 'Venues',
    image: '/src/assets/images/supplier_dipolog_resort_1795796659780.jpg',
  },
  {
    id: 'feast-menus',
    kicker: 'December 2026 Peak Dates',
    title: 'Reserve Zamboangueño caterers & reception teams with 5% date-lock protection',
    actionLabel: 'Browse Caterers',
    categoryTarget: 'Caterers',
    image: '/src/assets/images/supplier_mesa_lola_1795796660086.jpg',
  },
  {
    id: 'florals-styling',
    kicker: 'Trusted Local Craftsmanship',
    title: 'Tropical florists, ceremony styling & bridal glam across Region IX',
    actionLabel: 'View Florists',
    categoryTarget: 'Florists & Styling',
    image: '/src/assets/images/supplier_petal_palma_1795796661140.jpg',
  },
  {
    id: 'bridal-glam',
    kicker: 'Bridal & Debut Beauty',
    title: 'Humid-proof airbrush hair & makeup artists for weddings and debuts',
    actionLabel: 'Explore Hair & Makeup',
    categoryTarget: 'Hair & Makeup',
    image: '/src/assets/images/supplier_glow_mara_1795796660767.jpg',
  },
  {
    id: 'full-planning',
    kicker: 'Stress-Free Coordination',
    title: 'End-to-end event planners from Zamboanga City to Dipolog & Pagadian',
    actionLabel: 'Browse Planners',
    categoryTarget: 'Planners',
    image: '/src/assets/images/supplier_vinta_events_1795796659044.jpg',
  },
  {
    id: 'photo-story',
    kicker: 'Timeless Visuals',
    title: 'Documentary photographers & same-day edit cinema teams you can trust',
    actionLabel: 'Browse Photo & Video',
    categoryTarget: 'Photo & Video',
    image: '/src/assets/images/supplier_salamat_lens_1795796658051.jpg',
  },
  {
    id: 'stage-audio',
    kicker: 'Concert-Grade Production',
    title: 'Line-array sound systems, warm mood uplights & LED walls for receptions',
    actionLabel: 'View Lights & Sounds',
    categoryTarget: 'Lights and Sounds',
    image: '/src/assets/images/supplier_vinta_events_1795796659044.jpg',
  },
  {
    id: 'custom-cakes',
    kicker: 'Artisan Sweet Tables',
    title: 'Multi-tier wedding cakes, baptism dessert bars & sculpted fondant centerpieces',
    actionLabel: 'Explore Cakes & Sweets',
    categoryTarget: 'Cakes & Sweets',
    image: '/src/assets/images/supplier_mesa_lola_1795796660086.jpg',
  },
  {
    id: 'couture-gowns',
    kicker: 'Bridal & Entourage Couture',
    title: 'Custom-fitted wedding gowns, debutante ballgowns & Barong Tagalog sets',
    actionLabel: 'Browse Gowns',
    categoryTarget: 'Gowns',
    image: '/src/assets/images/supplier_glow_mara_1795796660767.jpg',
  },
  {
    id: 'booth-fun',
    kicker: 'Instant Event Keepsakes',
    title: 'Mirror booths, 360 spin cams & roaming photoman stations for every celebration',
    actionLabel: 'Explore Photobooths',
    categoryTarget: 'Photobooth',
    image: '/src/assets/images/supplier_salamat_lens_1795796658051.jpg',
  },
];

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
  reviewsBySupplier = {},
  mediaItems = [],
  categories,
  favorites,
  ads,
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
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [returnToFilterOnClose, setReturnToFilterOnClose] = useState(false);
  const [locationSearch, setLocationSearch] = useState('');
  const [locationGroupTab, setLocationGroupTab] = useState<'all' | 'cities' | 'zdn' | 'zds' | 'zsib'>('all');
  const todayIso = useMemo(() => getTodayIso(), []);

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('eh_recent_searches');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.slice(0, 5);
      }
    } catch {}
    return [];
  });

  const handleAddRecentSearch = (searchTerm: string) => {
    const trimmed = searchTerm.trim();
    if (!trimmed || trimmed.length < 2) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((s) => s.toLowerCase() !== trimmed.toLowerCase());
      const next = [trimmed, ...filtered].slice(0, 5);
      try {
        localStorage.setItem('eh_recent_searches', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleRemoveRecentSearch = (e: React.MouseEvent, searchTerm: string) => {
    e.stopPropagation();
    triggerHaptic(4);
    setRecentSearches((prev) => {
      const next = prev.filter((s) => s !== searchTerm);
      try {
        localStorage.setItem('eh_recent_searches', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const approvedAds = useMemo(
    () => ads.filter((a) => a.status === 'Approved' || a.status === 'Active'),
    [ads]
  );

  const promotedSupplierIds = useMemo(() => {
    const set = new Set<string>();
    for (const ad of approvedAds) set.add(ad.supplierId);
    for (const s of suppliers) {
      if (s.isFeatured) set.add(s.id);
    }
    return set;
  }, [approvedAds, suppliers]);

  const heroSlides = useMemo<HeroCarouselSlide[]>(() => {
    const adSlides: HeroCarouselSlide[] = approvedAds.map((ad) => ({
      id: ad.id,
      kicker: 'Sponsored Partner',
      title: ad.headline,
      actionLabel: `View ${ad.supplierName}`,
      supplierId: ad.supplierId,
      image: ad.creatives[0] || SPOTLIGHT_BANNERS[0].image,
    }));
    const adSupplierIds = new Set(approvedAds.map((a) => a.supplierId));
    const featuredSlides: HeroCarouselSlide[] = suppliers
      .filter((s) => s.isFeatured && !adSupplierIds.has(s.id) && (s.coverPhoto || s.imageUrl))
      .slice(0, 4)
      .map((s) => ({
        id: `feat-slide-${s.id}`,
        kicker: `Featured Partner · ${s.city}`,
        title: `${s.name} — ${s.categories}`,
        actionLabel: 'View Portfolio',
        supplierId: s.id,
        image: s.coverPhoto || s.imageUrl || SPOTLIGHT_BANNERS[0].image,
      }));
    return [...adSlides, ...featuredSlides, ...SPOTLIGHT_BANNERS].slice(0, 10);
  }, [approvedAds, suppliers]);

  const mediaCountBySupplier = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of mediaItems) {
      counts.set(m.supplierId, (counts.get(m.supplierId) || 0) + 1);
    }
    return counts;
  }, [mediaItems]);

  const activeFilterCount =
    (category !== 'All' ? 1 : 0) +
    (filters.eventCategory !== 'All' ? 1 : 0) +
    (filters.town !== 'All' ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.eventDate ? 1 : 0) +
    (filters.sortBy !== 'recommended' ? 1 : 0) +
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
  const isDiscoveryHome = normalizedQuery.length === 0 && activeFilterCount === 0;

  const filteredSuppliers = useMemo(() => {
    const matched = suppliers.filter((s) => {
      const stats = getRatingStats(s);
      const catOk = matchesCategory(s.categories, category);
      const eventCatOk =
        filters.eventCategory === 'All' ||
        getSupplierEventCategories(s).includes(filters.eventCategory);
      const qOk =
        !normalizedQuery ||
        `${s.name} ${s.categories} ${s.city} ${getSupplierEventCategories(s).join(' ')}`
          .toLowerCase()
          .includes(normalizedQuery);
      const townOk = matchesLocation(s.city, filters.town);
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

      return catOk && eventCatOk && qOk && townOk && rateOk && verifiedOk && dateOk;
    });

    return [...matched].sort((a, b) => {
      const statsA = getRatingStats(a);
      const statsB = getRatingStats(b);
      const bookedA = getSupplierCompletedBookings(a, existingBookings);
      const bookedB = getSupplierCompletedBookings(b, existingBookings);

      switch (filters.sortBy) {
        case 'rating_desc': {
          const satA = getSatisfactionStats(statsA.rating, statsA.reviewCount, reviewsBySupplier[a.id] || [], a.ownerUid === 'system');
          const satB = getSatisfactionStats(statsB.rating, statsB.reviewCount, reviewsBySupplier[b.id] || [], b.ownerUid === 'system');
          return (
            statsB.rating - statsA.rating ||
            (satB.percentage ?? 0) - (satA.percentage ?? 0) ||
            statsB.reviewCount - statsA.reviewCount
          );
        }
        case 'reviews_desc':
          return statsB.reviewCount - statsA.reviewCount || statsB.rating - statsA.rating;
        case 'most_booked':
          return bookedB - bookedA || statsB.rating - statsA.rating;
        case 'featured': {
          const featA = promotedSupplierIds.has(a.id) ? 1 : 0;
          const featB = promotedSupplierIds.has(b.id) ? 1 : 0;
          return featB - featA || statsB.rating - statsA.rating;
        }
        case 'recently_added': {
          const msA = toTimestampMillis(a.createdAt);
          const msB = toTimestampMillis(b.createdAt);
          if (msA !== msB) return msB - msA;
          return statsA.reviewCount - statsB.reviewCount;
        }
        case 'recommended':
        default: {
          const respA = getSupplierResponseStats(a).responseRate;
          const respB = getSupplierResponseStats(b).responseRate;
          const scoreA = computeRecommendedScore(a, statsA, {
            selectedCategory: category,
            selectedEventCategory: filters.eventCategory,
            selectedTown: filters.town,
            mediaCount: mediaCountBySupplier.get(a.id) || 0,
            completedBookings: bookedA,
            responseRate: respA,
          });
          const scoreB = computeRecommendedScore(b, statsB, {
            selectedCategory: category,
            selectedEventCategory: filters.eventCategory,
            selectedTown: filters.town,
            mediaCount: mediaCountBySupplier.get(b.id) || 0,
            completedBookings: bookedB,
            responseRate: respB,
          });
          return scoreB - scoreA;
        }
      }
    });
  }, [
    suppliers,
    getRatingStats,
    category,
    filters.eventCategory,
    filters.town,
    filters.minRating,
    filters.verifiedOnly,
    filters.sortBy,
    normalizedQuery,
    selectedDateParts,
    unavailableSupplierIdsForDate,
    existingBookings,
    reviewsBySupplier,
    promotedSupplierIds,
    mediaCountBySupplier,
  ]);

  // Curated Discovery Sections (Zero Prices)
  const featuredSuppliers = useMemo(
    () =>
      suppliers
        .filter((s) => promotedSupplierIds.has(s.id))
        .slice(0, 6),
    [suppliers, promotedSupplierIds]
  );

  const topRatedSuppliers = useMemo(
    () =>
      [...suppliers]
        .filter((s) => {
          const stats = getRatingStats(s);
          const sat = getSatisfactionStats(
            stats.rating,
            stats.reviewCount,
            reviewsBySupplier[s.id] || [],
            s.ownerUid === 'system'
          );
          return !sat.isNewSupplier;
        })
        .sort((a, b) => {
          const sa = getRatingStats(a);
          const sb = getRatingStats(b);
          return sb.rating - sa.rating || sb.reviewCount - sa.reviewCount;
        })
        .slice(0, 5),
    [suppliers, getRatingStats, reviewsBySupplier]
  );

  const popularSuppliers = useMemo(
    () =>
      [...suppliers]
        .sort((a, b) => {
          const ba = getSupplierCompletedBookings(a, existingBookings);
          const bb = getSupplierCompletedBookings(b, existingBookings);
          return bb - ba || getRatingStats(b).reviewCount - getRatingStats(a).reviewCount;
        })
        .slice(0, 5),
    [suppliers, existingBookings, getRatingStats]
  );

  const newlyRegisteredSuppliers = useMemo(
    () =>
      [...suppliers]
        .filter((s) => {
          const stats = getRatingStats(s);
          return stats.reviewCount < 5 || (s.joinedLabel || '').includes('2026');
        })
        .sort((a, b) => {
          const msB = toTimestampMillis(b.createdAt);
          const msA = toTimestampMillis(a.createdAt);
          if (msA !== msB) return msB - msA;
          return getRatingStats(a).reviewCount - getRatingStats(b).reviewCount;
        })
        .slice(0, 5),
    [suppliers, getRatingStats]
  );

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; onClear: () => void }[] = [];
    if (filters.eventCategory !== 'All') {
      chips.push({
        key: 'eventCat',
        label: filters.eventCategory,
        onClear: () => onFiltersChange({ ...filters, eventCategory: 'All' }),
      });
    }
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
    if (filters.sortBy !== 'recommended') {
      const sortLabel = SORT_OPTIONS.find((o) => o.value === filters.sortBy)?.label || filters.sortBy;
      chips.push({
        key: 'sort',
        label: sortLabel,
        onClear: () => onFiltersChange({ ...filters, sortBy: 'recommended' }),
      });
    }
    return chips;
  }, [category, filters, onCategoryChange, onFiltersChange]);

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

  return (
    <div className="space-y-5">
      {/* Section 1: Search Bar & Location Selector */}
      <section aria-label="Search suppliers" className="space-y-1.5">
        <div className="w-full h-12 rounded-full border border-[var(--eh-glass-border-prominent)] bg-[var(--eh-card)] shadow-[0_6px_24px_-6px_rgba(18,20,23,0.08)] dark:shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45)] flex items-center pl-4 pr-1.5 gap-2.5 focus-within:border-[var(--eh-ink)]/35 transition-colors">
          <Search
            strokeWidth={1.6}
            className="w-4 h-4 text-[var(--eh-ink)] shrink-0 pointer-events-none"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleAddRecentSearch(query);
              }
            }}
            onBlur={() => {
              if (query.trim()) {
                handleAddRecentSearch(query);
              }
            }}
            placeholder="Search suppliers, event types, towns..."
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
          {(activeFilterCount > 0 || normalizedQuery.length > 0) && (
            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                handleResetAll();
              }}
              className="min-h-[44px] px-2 text-xs font-medium text-[var(--eh-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </button>
          )}
        </div>
      </section>

      {/* Recent Searches Pill-Shaped List */}
      {recentSearches.length > 0 && (
        <div
          aria-label="Recent searches"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 px-0.5"
        >
          <span className="text-[11px] font-semibold text-[var(--eh-mute)] whitespace-nowrap shrink-0 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Recent:
          </span>
          {recentSearches.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                triggerHaptic(6);
                onQueryChange(term);
                handleAddRecentSearch(term);
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-[var(--eh-glass-border)] bg-[var(--eh-card)] hover:border-[var(--eh-brand)] px-3.5 py-1.5 text-xs font-medium text-[var(--eh-ink)] whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-95 shadow-xs"
            >
              <span>{term}</span>
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => handleRemoveRecentSearch(e, term)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    handleRemoveRecentSearch(e as unknown as React.MouseEvent, term);
                  }
                }}
                className="w-4 h-4 rounded-full hover:bg-[var(--eh-bg)] inline-flex items-center justify-center text-[var(--eh-mute)] hover:text-[var(--eh-ink)] cursor-pointer"
                aria-label={`Remove ${term} from recent searches`}
              >
                <X className="w-3 h-3" />
              </span>
            </button>
          ))}
        </div>
      )}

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

      {/* HeroCarousel Section (above Browse Event Categories) */}
      {normalizedQuery.length === 0 && heroSlides.length > 0 && (
        <HeroCarousel
          slides={heroSlides}
          intervalMs={8000}
          onOpenSupplier={onOpenSupplier}
          onSelectCategory={onCategoryChange}
        />
      )}

      {/* Section 2: Browse Event Categories & Service Navigation */}
      <section aria-label="Browse Event Categories" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--eh-ink)]">Browse Event Categories</h2>
            <p className="text-xs text-[var(--eh-mute)]">
              Filter by celebration type or specialty craft
            </p>
          </div>
          {filters.eventCategory !== 'All' && (
            <button
              type="button"
              onClick={() => onFiltersChange({ ...filters, eventCategory: 'All' })}
              className="text-xs font-semibold text-[var(--eh-brand)] cursor-pointer min-h-[36px] px-2"
            >
              All events
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {EVENT_CATEGORY_META.map((item) => {
            const active = filters.eventCategory === item.category;
            return (
              <button
                key={item.category}
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  onFiltersChange({
                    ...filters,
                    eventCategory: active ? 'All' : item.category,
                  });
                }}
                className={`rounded-2xl border p-3 text-left transition-all active:scale-[0.98] cursor-pointer min-h-[68px] bg-gradient-to-br ${
                  active
                    ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)]/12 shadow-sm shadow-[var(--eh-brand)]/15'
                    : `${item.gradient} bg-[var(--eh-card)] hover:border-[var(--eh-glass-border-hover)]`
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-bold ${
                      active ? 'text-[var(--eh-brand)]' : 'text-[var(--eh-ink)]'
                    }`}
                  >
                    {item.category}
                  </span>
                  {active && <Check className="w-4 h-4 text-[var(--eh-brand)] shrink-0" />}
                </div>
                <p className="text-[11px] text-[var(--eh-mute)] mt-0.5 line-clamp-1">
                  {item.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        {/* 2-Row Service Specialty Navigation */}
        <div className="-mx-4">
          <div
            role="tablist"
            aria-label="Supplier service categories"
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
        </div>
      </section>

      {isDiscoveryHome ? (
        <>
          {/* Section 3: Featured Suppliers (Paid / Approved Sponsored Partners) */}
          <section aria-label="Featured Suppliers" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Award className="w-4 h-4 text-[var(--eh-brand)] shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-[var(--eh-ink)]">Featured Suppliers</h2>
                  <p className="text-[11px] text-[var(--eh-mute)]">
                    Sponsored EventHub PH partners · Portfolios without price bias
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onFiltersChange({ ...filters, sortBy: 'featured' })}
                className="text-xs font-semibold text-[var(--eh-brand)] hover:underline whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
              >
                See all
              </button>
            </div>

            {/* Featured Supplier Cards */}
            <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory -mx-4 px-4">
              {featuredSuppliers.map((supplier) => {
                const stats = getRatingStats(supplier);
                return (
                  <div key={supplier.id} className="w-[86%] shrink-0 snap-start">
                    <SupplierCard
                      supplier={supplier}
                      isSaved={favorites.has(supplier.id)}
                      rating={stats.rating}
                      reviewCount={stats.reviewCount}
                      reviews={reviewsBySupplier[supplier.id] || []}
                      featuredLabel="Featured"
                      compact
                      onOpen={onOpenSupplier}
                      onToggleSave={onToggleFavorite}
                    />
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 4: Top Rated Suppliers (>= 5 verified reviews) */}
          {topRatedSuppliers.length > 0 && (
            <section aria-label="Top Rated Suppliers" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Star className="w-4 h-4 text-[var(--eh-sun)] fill-[var(--eh-sun)] shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[var(--eh-ink)]">Top Rated Suppliers</h2>
                    <p className="text-[11px] text-[var(--eh-mute)]">
                      Highest client satisfaction & 5+ verified reviews
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onFiltersChange({ ...filters, sortBy: 'rating_desc' })}
                  className="text-xs font-semibold text-[var(--eh-brand)] hover:underline whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
                >
                  View all
                </button>
              </div>
              <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory -mx-4 px-4">
                {topRatedSuppliers.map((supplier) => {
                  const stats = getRatingStats(supplier);
                  return (
                    <div key={supplier.id} className="w-[86%] shrink-0 snap-start">
                      <SupplierCard
                        supplier={supplier}
                        isSaved={favorites.has(supplier.id)}
                        rating={stats.rating}
                        reviewCount={stats.reviewCount}
                        reviews={reviewsBySupplier[supplier.id] || []}
                        compact
                        onOpen={onOpenSupplier}
                        onToggleSave={onToggleFavorite}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Section 5: Popular Suppliers */}
          {popularSuppliers.length > 0 && (
            <section aria-label="Popular Suppliers" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Flame className="w-4 h-4 text-[var(--eh-brand)] shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[var(--eh-ink)]">Popular Suppliers</h2>
                    <p className="text-[11px] text-[var(--eh-mute)]">
                      Most booked teams across Zamboanga Peninsula
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onFiltersChange({ ...filters, sortBy: 'most_booked' })}
                  className="text-xs font-semibold text-[var(--eh-brand)] hover:underline whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
                >
                  View all
                </button>
              </div>
              <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory -mx-4 px-4">
                {popularSuppliers.map((supplier) => {
                  const stats = getRatingStats(supplier);
                  return (
                    <div key={supplier.id} className="w-[86%] shrink-0 snap-start">
                      <SupplierCard
                        supplier={supplier}
                        isSaved={favorites.has(supplier.id)}
                        rating={stats.rating}
                        reviewCount={stats.reviewCount}
                        reviews={reviewsBySupplier[supplier.id] || []}
                        compact
                        onOpen={onOpenSupplier}
                        onToggleSave={onToggleFavorite}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Section 6: Newly Registered Suppliers */}
          {newlyRegisteredSuppliers.length > 0 && (
            <section aria-label="Newly Registered Suppliers" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className="w-4 h-4 text-sky-500 shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[var(--eh-ink)]">
                      Newly Registered Suppliers
                    </h2>
                    <p className="text-[11px] text-[var(--eh-mute)]">
                      Fresh verified creative studios & event teams
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onFiltersChange({ ...filters, sortBy: 'recently_added' })}
                  className="text-xs font-semibold text-[var(--eh-brand)] hover:underline whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
                >
                  See newest
                </button>
              </div>
              <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory -mx-4 px-4">
                {newlyRegisteredSuppliers.map((supplier) => {
                  const stats = getRatingStats(supplier);
                  return (
                    <div key={supplier.id} className="w-[86%] shrink-0 snap-start">
                      <SupplierCard
                        supplier={supplier}
                        isSaved={favorites.has(supplier.id)}
                        rating={stats.rating}
                        reviewCount={stats.reviewCount}
                        reviews={reviewsBySupplier[supplier.id] || []}
                        compact
                        onOpen={onOpenSupplier}
                        onToggleSave={onToggleFavorite}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Section 7: Browse Suppliers by Location + Full Recommended Directory */}
          <section aria-label="Browse Suppliers by Location" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <MapPin className="w-4 h-4 text-[var(--eh-brand)] shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-[var(--eh-ink)]">
                    Browse Suppliers by Location
                  </h2>
                  <p className="text-[11px] text-[var(--eh-mute)]">
                    Discover trusted teams in your event city or town
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openLocationPicker(false)}
                className="text-xs font-semibold text-[var(--eh-brand)] hover:underline whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
              >
                All areas
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {QUICK_LOCATION_HUBS.map((hub) => (
                <button
                  key={hub.value}
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    onFiltersChange({ ...filters, town: hub.value });
                  }}
                  className="min-h-[54px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)] hover:border-[var(--eh-brand)] px-3 py-2 text-left transition-all active:scale-[0.98] cursor-pointer"
                >
                  <p className="text-xs font-bold text-[var(--eh-ink)] truncate">{hub.label}</p>
                  <p className="text-[10px] text-[var(--eh-mute)] truncate">{hub.region}</p>
                </button>
              ))}
            </div>

            {/* Full Recommended Suppliers List */}
            <div className="pt-2 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[var(--eh-ok)] shrink-0" />
                  <h3 className="text-base font-bold text-[var(--eh-ink)]">
                    Recommended for You
                  </h3>
                </div>
                <span className="text-xs text-[var(--eh-mute)] tabular-nums">
                  {filteredSuppliers.length} suppliers
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {filteredSuppliers.map((supplier) => {
                  const stats = getRatingStats(supplier);
                  return (
                    <SupplierCard
                      key={supplier.id}
                      supplier={supplier}
                      isSaved={favorites.has(supplier.id)}
                      rating={stats.rating}
                      reviewCount={stats.reviewCount}
                      reviews={reviewsBySupplier[supplier.id] || []}
                      featuredLabel={promotedSupplierIds.has(supplier.id) ? 'Featured' : undefined}
                      onOpen={onOpenSupplier}
                      onToggleSave={onToggleFavorite}
                    />
                  );
                })}
              </div>
            </div>
          </section>
        </>
      ) : (
        /* Filtered / Searched Discovery Results */
        <section aria-label="Search and filter results" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--eh-ink)]">
              {filteredSuppliers.length}{' '}
              {filteredSuppliers.length === 1 ? 'Supplier Found' : 'Suppliers Found'}
            </h2>
            <select
              aria-label="Sort discovery results"
              value={filters.sortBy}
              onChange={(e) => onFiltersChange({ ...filters, sortBy: e.target.value as SortOption })}
              className="min-h-[38px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] px-2.5 py-1 text-xs font-medium text-[var(--eh-ink)]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {filteredSuppliers.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {filteredSuppliers.map((supplier) => {
                const stats = getRatingStats(supplier);
                return (
                  <SupplierCard
                    key={supplier.id}
                    supplier={supplier}
                    isSaved={favorites.has(supplier.id)}
                    rating={stats.rating}
                    reviewCount={stats.reviewCount}
                    reviews={reviewsBySupplier[supplier.id] || []}
                    featuredLabel={promotedSupplierIds.has(supplier.id) ? 'Featured' : undefined}
                    onOpen={onOpenSupplier}
                    onToggleSave={onToggleFavorite}
                  />
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-8 text-center shadow-lg shadow-black/10">
              <p className="text-sm text-[var(--eh-mute)]">
                No suppliers match your current filters. Try another town, event type, date, or category.
              </p>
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
            </div>
          )}
        </section>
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

      {/* Spring Filter Sheet (Zero Pricing Controls) */}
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
              <label htmlFor="filter-event-category" className="block text-sm text-[var(--eh-mute)] mb-1.5">
                Event celebration type
              </label>
              <select
                id="filter-event-category"
                value={filters.eventCategory}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    eventCategory: e.target.value as EventCategory | 'All',
                  })
                }
                className="w-full min-h-[44px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 backdrop-blur-[16px] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
              >
                <option value="All">All event types</option>
                {EVENT_CATEGORIES.map((ec) => (
                  <option key={ec} value={ec}>
                    {ec}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-service" className="block text-sm text-[var(--eh-mute)] mb-1.5">
                Service specialty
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

            <div>
              <label htmlFor="filter-sort" className="block text-sm text-[var(--eh-mute)] mb-1.5">
                Sort results
              </label>
              <select
                id="filter-sort"
                value={filters.sortBy}
                onChange={(e) => onFiltersChange({ ...filters, sortBy: e.target.value as SortOption })}
                className="w-full min-h-[44px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 backdrop-blur-[16px] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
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
                          {selected && <Check className="w-4 h-4 text-[var(--eh-brand)] shrink-0" />}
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
