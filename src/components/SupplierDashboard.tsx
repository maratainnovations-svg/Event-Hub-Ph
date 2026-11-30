import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Images,
  Loader2,
  MessageSquare,
  Palette,
  Plus,
  Send,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { EVENT_CATEGORIES, formatPhp, getMaxBookingsPerDay, getSupplierEventCategories } from '../data/suppliers';
import type {
  AdCampaign,
  Booking,
  BookingStatus,
  ChatMessage,
  ChatThread,
  EventCategory,
  PackageAddon,
  PaymentMethod,
  Supplier,
  SupplierMediaItem,
  SupplierPackage,
} from '../types';
import { formatBubbleTime, formatShortTime } from '../utils/formatTime';
import { triggerHaptic } from '../utils/haptics';
import {
  compressCoverPhotoFile,
  compressImageFile,
  compressRecentWorkJpeg,
  processBusinessLogoFile,
  type RecentWorkProcessedImage,
} from '../utils/imageCompress';
import { uploadSupplierAsset } from '../utils/storageUpload';
import { SpringSheet } from './SpringSheet';
import { SupplierLogoAvatar } from './SupplierLogoAvatar';

const MAX_RECENT_WORK_PHOTOS = 10;

interface StagedRecentWorkItem {
  tempId: string;
  processed: RecentWorkProcessedImage;
  caption: string;
}

function getRecentWorkTimestampMs(item: SupplierMediaItem): number {
  if (typeof item.createdAtMs === 'number' && item.createdAtMs > 0) return item.createdAtMs;
  const raw = item.createdAt as { toMillis?: () => number; seconds?: number } | Date | number | undefined;
  if (!raw) return 0;
  if (typeof raw === 'number') return raw;
  if (raw instanceof Date) return raw.getTime();
  if (typeof raw.toMillis === 'function') return raw.toMillis();
  if (typeof raw.seconds === 'number') return raw.seconds * 1000;
  return 0;
}

function formatKbSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

interface SupplierDashboardProps {
  supplier: Supplier;
  previewOnly: boolean;
  mediaItems: SupplierMediaItem[];
  mediaLoading?: boolean;
  incomingBookings: Booking[];
  supplierThreads: ChatThread[];
  activeThreadId: string | null;
  activeThreadMessages: ChatMessage[];
  ads: AdCampaign[];
  onSelectThread: (thread: ChatThread | null) => void;
  onSendSupplierReply: (thread: ChatThread, text: string, imageDataUrl?: string) => Promise<void>;
  onUpdateBookingStatus: (booking: Booking, status: 'Confirmed' | 'Declined' | 'Completed') => Promise<void>;
  onToggleBlockedDate: (supplier: Supplier, isoDate: string) => Promise<void>;
  onUpdateBookingCapacity: (
    supplier: Supplier,
    maxPerDay: 1 | 2,
    doubleBookingNote?: string
  ) => Promise<void>;
  onSaveBranding: (payload: {
    supplier: Supplier;
    bio: string;
    businessLogo: string;
    coverPhoto: string;
    businessCategories: EventCategory[];
  }) => Promise<void>;
  onSavePackage: (supplier: Supplier, pkg: SupplierPackage, replaceIndex?: number) => Promise<void>;
  onDuplicatePackage: (supplier: Supplier, pkg: SupplierPackage) => Promise<void>;
  onTogglePackageActive: (supplier: Supplier, pkg: SupplierPackage, index: number) => Promise<void>;
  onDeletePackage: (supplier: Supplier, pkg: SupplierPackage, index: number) => Promise<void>;
  onUploadMedia: (payload: {
    supplierId: string;
    packageIndex: number;
    mediaType: 'image';
    dataUrl: string;
    eventCategory?: EventCategory;
    imageDescription?: string;
    displayOrder?: number;
    canPersist: boolean;
  }) => Promise<void>;
  onUploadRecentWork: (payload: {
    supplier: Supplier;
    processed: RecentWorkProcessedImage;
    caption?: string;
    canPersist: boolean;
  }) => Promise<void>;
  onDeleteRecentWork: (item: SupplierMediaItem) => Promise<void>;
  onReplaceMedia?: (mediaId: string, nextDataUrl: string) => Promise<void>;
  onDeleteMedia?: (mediaId: string) => Promise<void>;
  onReorderMedia?: (mediaId: string, swapWithId: string, nextOrderA: number, nextOrderB: number) => Promise<void>;
  onCreateAd: (payload: {
    supplierId: string;
    supplierName: string;
    headline: string;
    budget: number;
    paymentMethod: PaymentMethod;
    depositReference?: string;
    creatives: string[];
  }) => Promise<void>;
  onExit: () => void;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function formatEventDateLabel(year: number, monthIndex: number, day: number): string {
  return new Date(year, monthIndex, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function BookingStatusBadge({ status }: { status: BookingStatus }) {
  if (status === 'Confirmed' || status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--eh-ok)] shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
        <span>{status}</span>
      </span>
    );
  }
  if (status === 'Declined' || status === 'Cancelled') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--eh-brand)] shrink-0">
        <XCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
        <span>{status}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--eh-sun)] shrink-0">
      <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
      <span>{status}</span>
    </span>
  );
}

interface PackageFormState {
  id?: string;
  editIndex?: number;
  name: string;
  eventCategory: EventCategory;
  price: number;
  duration: string;
  description: string;
  inclusions: string[];
  addons: PackageAddon[];
  packageImages: string[];
  customQuoteEnabled: boolean;
  isActive: boolean;
}

export function SupplierDashboard({
  supplier,
  previewOnly,
  mediaItems,
  mediaLoading = false,
  incomingBookings,
  supplierThreads,
  activeThreadId,
  activeThreadMessages,
  ads,
  onSelectThread,
  onSendSupplierReply,
  onUpdateBookingStatus,
  onToggleBlockedDate,
  onUpdateBookingCapacity,
  onSaveBranding,
  onSavePackage,
  onDuplicatePackage,
  onTogglePackageActive,
  onDeletePackage,
  onUploadMedia,
  onUploadRecentWork,
  onDeleteRecentWork,
  onReplaceMedia,
  onDeleteMedia,
  onReorderMedia,
  onCreateAd,
  onExit,
}: SupplierDashboardProps) {
  const [tab, setTab] = useState<'requests' | 'messages' | 'calendar' | 'branding' | 'packages' | 'recentWorks' | 'ads'>('requests');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replyImage, setReplyImage] = useState('');
  const [replyAttachError, setReplyAttachError] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [chatLightboxSrc, setChatLightboxSrc] = useState<string | null>(null);

  // Recent Works state (JPEG photos only, max 10)
  const [stagedRecentWorks, setStagedRecentWorks] = useState<StagedRecentWorkItem[]>([]);
  const [preparingRecentWorks, setPreparingRecentWorks] = useState(false);
  const [uploadingRecentWorks, setUploadingRecentWorks] = useState(false);
  const [recentWorkUploadProgress, setRecentWorkUploadProgress] = useState<{ current: number; total: number } | null>(null);
  const [recentWorkRejections, setRecentWorkRejections] = useState<string[]>([]);
  const [recentWorkSuccess, setRecentWorkSuccess] = useState('');
  const [recentWorkError, setRecentWorkError] = useState('');
  const [deletingRecentWorkId, setDeletingRecentWorkId] = useState<string | null>(null);

  // Business Branding state
  const [bioDraft, setBioDraft] = useState(supplier.bio);
  const [logoDraft, setLogoDraft] = useState(supplier.businessLogo || '');
  const [coverDraft, setCoverDraft] = useState(supplier.coverPhoto || supplier.imageUrl || '');
  const [categoriesDraft, setCategoriesDraft] = useState<EventCategory[]>(() =>
    getSupplierEventCategories(supplier)
  );
  const [brandingError, setBrandingError] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);

  useEffect(() => {
    setBioDraft(supplier.bio);
    setLogoDraft(supplier.businessLogo || '');
    setCoverDraft(supplier.coverPhoto || supplier.imageUrl || '');
    setCategoriesDraft(getSupplierEventCategories(supplier));
  }, [supplier.id, supplier.bio, supplier.businessLogo, supplier.coverPhoto, supplier.imageUrl, supplier.businessCategories]);

  // Package editor SpringSheet state
  const [pkgSheetOpen, setPkgSheetOpen] = useState(false);
  const [pkgForm, setPkgForm] = useState<PackageFormState | null>(null);
  const [newInclusionText, setNewInclusionText] = useState('');
  const [newAddonName, setNewAddonName] = useState('');
  const [newAddonPrice, setNewAddonPrice] = useState('');
  const [pkgError, setPkgError] = useState('');
  const [savingPackage, setSavingPackage] = useState(false);
  const [uploadingPkgImage, setUploadingPkgImage] = useState(false);

  // Portfolio Media upload state
  const [mediaCategory, setMediaCategory] = useState<EventCategory>(
    () => getSupplierEventCategories(supplier)[0] || 'Weddings'
  );
  const [mediaDescription, setMediaDescription] = useState('');
  const [mediaPkgIndex, setMediaPkgIndex] = useState(0);
  const [mediaUploadError, setMediaUploadError] = useState('');

  // Ad campaign state
  const [adHeadline, setAdHeadline] = useState('');
  const [adBudget, setAdBudget] = useState<number>(1000);
  const [adPaymentMethod, setAdPaymentMethod] = useState<PaymentMethod>('GCash');
  const [adRefNo, setAdRefNo] = useState('');
  const [adCreatives, setAdCreatives] = useState<string[]>([]);
  const [adSubmitting, setAdSubmitting] = useState(false);
  const [adError, setAdError] = useState('');

  const handleAdSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adHeadline.trim()) {
      setAdError('Please enter an ad headline.');
      return;
    }
    if (adBudget < 100 || adBudget > 20000) {
      setAdError('Budget must be between ₱100 and ₱20,000.');
      return;
    }
    if (adCreatives.length === 0) {
      setAdError('Please upload at least 1 JPEG creative image.');
      return;
    }
    triggerHaptic(6);
    setAdSubmitting(true);
    setAdError('');
    try {
      await onCreateAd({
        supplierId: supplier.id,
        supplierName: supplier.name,
        headline: adHeadline.trim(),
        budget: adBudget,
        paymentMethod: adPaymentMethod,
        depositReference: adRefNo.trim() || undefined,
        creatives: adCreatives,
      });
      setAdHeadline('');
      setAdBudget(1000);
      setAdRefNo('');
      setAdCreatives([]);
      setTab('ads');
    } catch (err: unknown) {
      setAdError((err as { message?: string })?.message || 'Failed to submit ad campaign.');
    } finally {
      setAdSubmitting(false);
    }
  };

  // Calendar state
  const now = useMemo(() => new Date(), []);
  const minYear = now.getFullYear();
  const minMonth = now.getMonth();
  const [monthOffset, setMonthOffset] = useState<number>(() => (now.getDate() >= 25 ? 1 : 0));
  const [busyDateIso, setBusyDateIso] = useState<string | null>(null);
  const [capacityNoteDraft, setCapacityNoteDraft] = useState(supplier.doubleBookingNote || '');
  const [savingCapacity, setSavingCapacity] = useState(false);

  useEffect(() => {
    setCapacityNoteDraft(supplier.doubleBookingNote || '');
  }, [supplier.id, supplier.doubleBookingNote]);

  const pendingBookingsCount = incomingBookings.filter((b) => b.status === 'Pending').length;
  const activeThread = supplierThreads.find((t) => t.id === activeThreadId) || null;

  const supplierRecentWorks = useMemo(() => {
    return mediaItems
      .filter(
        (m) =>
          m.supplierId === supplier.id &&
          m.kind === 'recentWork' &&
          m.mediaType === 'image'
      )
      .slice()
      .sort((a, b) => getRecentWorkTimestampMs(b) - getRecentWorkTimestampMs(a));
  }, [mediaItems, supplier.id]);

  const supplierPortfolioMedia = useMemo(() => {
    return mediaItems
      .filter(
        (m) =>
          m.supplierId === supplier.id &&
          m.mediaType === 'image' &&
          m.kind !== 'recentWork'
      )
      .slice()
      .sort((a, b) => (a.displayOrder ?? 9999) - (b.displayOrder ?? 9999));
  }, [mediaItems, supplier.id]);

  const viewDate = useMemo(
    () => new Date(minYear, minMonth + monthOffset, 1),
    [minYear, minMonth, monthOffset]
  );
  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();
  const firstWeekday = viewDate.getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthHeading = viewDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const blockedSet = useMemo(() => new Set(supplier.blockedDates || []), [supplier.blockedDates]);
  const dateBookingCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of incomingBookings) {
      if (b.status === 'Pending' || b.status === 'Confirmed') {
        map.set(b.eventDate, (map.get(b.eventDate) || 0) + 1);
      }
    }
    return map;
  }, [incomingBookings]);

  const confirmedDateCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of incomingBookings) {
      if (b.status === 'Confirmed' || b.status === 'Completed') {
        map.set(b.eventDate, (map.get(b.eventDate) || 0) + 1);
      }
    }
    return map;
  }, [incomingBookings]);

  const maxAllowedPerDay = getMaxBookingsPerDay(supplier);

  const handleCapacitySwitch = async (nextLimit: 1 | 2, noteOverride?: string) => {
    if (savingCapacity) return;
    triggerHaptic(8);
    setSavingCapacity(true);
    try {
      await onUpdateBookingCapacity(
        supplier,
        nextLimit,
        noteOverride ?? capacityNoteDraft
      );
    } finally {
      setSavingCapacity(false);
    }
  };

  const handleLogoPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBrandingError('');
    setUploadingLogo(true);
    try {
      const processed = await processBusinessLogoFile(file, 512, 220000);
      const uploaded = await uploadSupplierAsset(
        `suppliers/${supplier.id}/logo_${Date.now()}.${processed.ext}`,
        processed.blob,
        processed.dataUrl,
        !previewOnly
      );
      setLogoDraft(uploaded.url);
      triggerHaptic(6);
    } catch (err: unknown) {
      setBrandingError((err as { message?: string })?.message || 'Failed to upload business logo.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleCoverPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBrandingError('');
    setUploadingCover(true);
    try {
      const compressed = await compressCoverPhotoFile(file, 1280, 240000);
      const uploaded = await uploadSupplierAsset(
        `suppliers/${supplier.id}/cover_${Date.now()}.jpg`,
        compressed.blob,
        compressed.dataUrl,
        !previewOnly
      );
      setCoverDraft(uploaded.url);
      triggerHaptic(6);
    } catch (err: unknown) {
      setBrandingError((err as { message?: string })?.message || 'Failed to upload cover photo.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const toggleBrandingCategory = (cat: EventCategory) => {
    triggerHaptic(4);
    setCategoriesDraft((prev) => {
      if (prev.includes(cat)) {
        if (prev.length === 1) return prev; // Keep at least 1 event category selected
        return prev.filter((c) => c !== cat);
      }
      return [...prev, cat];
    });
  };

  const openCreatePackageModal = () => {
    triggerHaptic(6);
    setPkgError('');
    setNewInclusionText('');
    setNewAddonName('');
    setNewAddonPrice('');
    setPkgForm({
      name: '',
      eventCategory: categoriesDraft[0] || 'Weddings',
      price: 15000,
      duration: 'Full event (6–8 hours)',
      description: '',
      inclusions: [],
      addons: [],
      packageImages: [],
      customQuoteEnabled: true,
      isActive: true,
    });
    setPkgSheetOpen(true);
  };

  const openEditPackageModal = (pkg: SupplierPackage, idx: number) => {
    triggerHaptic(6);
    setPkgError('');
    setNewInclusionText('');
    setNewAddonName('');
    setNewAddonPrice('');
    setPkgForm({
      id: pkg.id,
      editIndex: idx,
      name: pkg.name,
      eventCategory: pkg.eventCategory || categoriesDraft[0] || 'Weddings',
      price: pkg.price,
      duration: pkg.duration || '',
      description: pkg.description,
      inclusions: [...(pkg.inclusions || [])],
      addons: [...(pkg.addons || [])],
      packageImages: [...(pkg.packageImages || [])],
      customQuoteEnabled: pkg.customQuoteEnabled !== false,
      isActive: pkg.isActive !== false,
    });
    setPkgSheetOpen(true);
  };

  const handlePackageImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !pkgForm) return;
    if (pkgForm.packageImages.length >= 5) {
      setPkgError('Maximum 5 photos per package.');
      e.target.value = '';
      return;
    }
    setPkgError('');
    setUploadingPkgImage(true);
    try {
      const dataUrl = await compressImageFile(file, 960, 180000);
      setPkgForm((prev) =>
        prev ? { ...prev, packageImages: [...prev.packageImages, dataUrl].slice(0, 5) } : prev
      );
      triggerHaptic(6);
    } catch {
      setPkgError('Could not process package photo. Try a JPG, PNG, or WebP file.');
    } finally {
      setUploadingPkgImage(false);
      e.target.value = '';
    }
  };

  const handleSavePackageForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgForm) return;
    const cleanName = pkgForm.name.trim();
    if (!cleanName) {
      setPkgError('Please enter a package name.');
      return;
    }
    if (pkgForm.price < 100 || pkgForm.price > 5000000) {
      setPkgError('Price must be between ₱100 and ₱5,000,000.');
      return;
    }
    const cleanInclusions = pkgForm.inclusions.map((i) => i.trim()).filter(Boolean);
    const cleanDesc =
      pkgForm.description.trim() ||
      (cleanInclusions.length > 0 ? cleanInclusions.slice(0, 3).join(' · ') : `${pkgForm.eventCategory} service package`);

    setSavingPackage(true);
    setPkgError('');
    try {
      await onSavePackage(
        supplier,
        {
          id: pkgForm.id,
          name: cleanName.slice(0, 100),
          eventCategory: pkgForm.eventCategory,
          price: Math.round(pkgForm.price),
          duration: pkgForm.duration.trim().slice(0, 80) || undefined,
          description: cleanDesc.slice(0, 600),
          inclusions: cleanInclusions.slice(0, 30),
          addons: pkgForm.addons.slice(0, 20),
          packageImages: pkgForm.packageImages.slice(0, 5),
          customQuoteEnabled: pkgForm.customQuoteEnabled,
          isActive: pkgForm.isActive,
        },
        pkgForm.editIndex
      );
      setPkgSheetOpen(false);
      setPkgForm(null);
    } catch (err: unknown) {
      setPkgError((err as { message?: string })?.message || 'Failed to save package.');
    } finally {
      setSavingPackage(false);
    }
  };

  const handleRecentWorkFilesSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setRecentWorkRejections([]);
    setRecentWorkSuccess('');
    setRecentWorkError('');

    const availableSlots = MAX_RECENT_WORK_PHOTOS - supplierRecentWorks.length - stagedRecentWorks.length;
    if (availableSlots <= 0) {
      setRecentWorkError(
        `Photo limit reached (${MAX_RECENT_WORK_PHOTOS}/${MAX_RECENT_WORK_PHOTOS}). Remove an existing or staged photo before adding more.`
      );
      return;
    }

    setPreparingRecentWorks(true);
    const rejections: string[] = [];
    const nextStaged: StagedRecentWorkItem[] = [];
    const knownHashes = new Set<string>([
      ...supplierRecentWorks.map((m) => m.contentHash).filter((h): h is string => Boolean(h)),
      ...stagedRecentWorks.map((s) => s.processed.contentHash),
    ]);

    try {
      for (const file of files) {
        if (nextStaged.length >= availableSlots) {
          rejections.push(
            `"${file.name}" skipped: maximum of ${MAX_RECENT_WORK_PHOTOS} Recent Works photos reached.`
          );
          continue;
        }
        try {
          const processed = await compressRecentWorkJpeg(file);
          if (knownHashes.has(processed.contentHash)) {
            rejections.push(`"${file.name}" skipped: duplicate photo already in gallery or queue.`);
            continue;
          }
          knownHashes.add(processed.contentHash);
          nextStaged.push({
            tempId: `rw_stage_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            processed,
            caption: '',
          });
        } catch (err: unknown) {
          rejections.push(
            (err as { message?: string })?.message ||
              `"${file.name}" rejected: only JPEG images (.jpg, .jpeg) compressable to <= 500 KB are accepted.`
          );
        }
      }

      if (nextStaged.length > 0) {
        setStagedRecentWorks((prev) => [...prev, ...nextStaged]);
        triggerHaptic(6);
      }
      if (rejections.length > 0) {
        setRecentWorkRejections(rejections);
      }
    } finally {
      setPreparingRecentWorks(false);
    }
  };

  const handleUploadStagedRecentWorks = async () => {
    if (stagedRecentWorks.length === 0 || uploadingRecentWorks) return;
    if (supplierRecentWorks.length >= MAX_RECENT_WORK_PHOTOS) {
      setRecentWorkError(
        `Maximum of ${MAX_RECENT_WORK_PHOTOS} Recent Works photos reached. Delete a photo to upload more.`
      );
      return;
    }

    setUploadingRecentWorks(true);
    setRecentWorkError('');
    setRecentWorkSuccess('');
    setRecentWorkRejections([]);

    const queue = stagedRecentWorks.slice(
      0,
      Math.max(0, MAX_RECENT_WORK_PHOTOS - supplierRecentWorks.length)
    );
    const total = queue.length;
    let uploadedCount = 0;

    try {
      for (let i = 0; i < queue.length; i++) {
        const item = queue[i];
        setRecentWorkUploadProgress({ current: i + 1, total });
        await onUploadRecentWork({
          supplier,
          processed: item.processed,
          caption: item.caption.trim() || undefined,
          canPersist: !previewOnly,
        });
        uploadedCount++;
        setStagedRecentWorks((prev) => prev.filter((s) => s.tempId !== item.tempId));
      }
      triggerHaptic(10);
      setRecentWorkSuccess(
        `${uploadedCount} ${uploadedCount === 1 ? 'JPEG photo' : 'JPEG photos'} published to Recent Works.`
      );
    } catch (err: unknown) {
      setRecentWorkError(
        (err as { message?: string })?.message ||
          `Upload stopped after ${uploadedCount} of ${total} photos. Please check your connection and retry.`
      );
    } finally {
      setUploadingRecentWorks(false);
      setRecentWorkUploadProgress(null);
    }
  };

  const handleDeleteExistingRecentWork = async (item: SupplierMediaItem) => {
    if (deletingRecentWorkId) return;
    setDeletingRecentWorkId(item.id);
    setRecentWorkError('');
    setRecentWorkSuccess('');
    try {
      await onDeleteRecentWork(item);
      triggerHaptic(6);
      setRecentWorkSuccess('Recent work photo removed.');
    } catch (err: unknown) {
      setRecentWorkError(
        (err as { message?: string })?.message || 'Failed to delete photo. Please try again.'
      );
    } finally {
      setDeletingRecentWorkId(null);
    }
  };

  const handlePortfolioMediaUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setMediaUploadError('');
    setBusyKey('portfolio-image');
    try {
      let nextOrder =
        supplierPortfolioMedia.reduce((max, item) => Math.max(max, item.displayOrder ?? 0), 0) + 1;
      for (const file of files.slice(0, 6)) {
        const compressed = await compressImageFile(file, 960, 200000);
        await onUploadMedia({
          supplierId: supplier.id,
          packageIndex: mediaPkgIndex,
          mediaType: 'image',
          dataUrl: compressed,
          eventCategory: mediaCategory,
          imageDescription: mediaDescription.trim().slice(0, 200) || undefined,
          displayOrder: nextOrder++,
          canPersist: !previewOnly,
        });
      }
      setMediaDescription('');
    } catch {
      setMediaUploadError('Could not process one or more photos. Please try smaller JPEG files.');
    } finally {
      setBusyKey(null);
      e.target.value = '';
    }
  };

  const handleReplaceSingleMedia = async (e: ChangeEvent<HTMLInputElement>, mediaId: string) => {
    const file = e.target.files?.[0];
    if (!file || !onReplaceMedia) return;
    setBusyKey(`replace-${mediaId}`);
    try {
      const compressed = await compressImageFile(file, 960, 200000);
      await onReplaceMedia(mediaId, compressed);
      triggerHaptic(6);
    } catch {
      setMediaUploadError('Could not replace that photo.');
    } finally {
      setBusyKey(null);
      e.target.value = '';
    }
  };

  const handleReplyImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReplyAttachError('');
    try {
      const compressed = await compressImageFile(file, 800, 150000);
      setReplyImage(compressed);
      triggerHaptic(6);
    } catch {
      setReplyAttachError('Could not attach that photo. Try a smaller JPG or PNG.');
    } finally {
      e.target.value = '';
    }
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = replyDraft.trim();
    if ((!trimmed && !replyImage) || !activeThread || sendingReply) return;
    triggerHaptic(6);
    const nextImg = replyImage || undefined;
    setSendingReply(true);
    setReplyDraft('');
    setReplyImage('');
    setReplyAttachError('');
    try {
      await onSendSupplierReply(activeThread, trimmed, nextImg);
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div className="space-y-5 pb-10">
      {/* Header with Business Logo */}
      <div className="flex items-start justify-between gap-3 border-b border-[var(--eh-line)] pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <SupplierLogoAvatar
            supplier={{ ...supplier, businessLogo: logoDraft || supplier.businessLogo }}
            sizeClass="w-12 h-12"
            roundedClass="rounded-xl"
          />
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-[var(--eh-ink)] truncate">{supplier.name}</h1>
            <p className="text-xs text-[var(--eh-mute)] mt-0.5 leading-relaxed line-clamp-2">
              {previewOnly
                ? 'Supplier workspace preview — manage branding, packages, portfolio, bookings & ads.'
                : `${supplier.categories} · ${supplier.city}`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-xs font-semibold text-[var(--eh-ink)] whitespace-nowrap shrink-0 cursor-pointer hover:border-[var(--eh-glass-border-hover)]"
        >
          {previewOnly ? 'Exit preview' : 'Back'}
        </button>
      </div>

      {/* Required Branding Completion Banner */}
      {(!supplier.businessLogo?.trim() || !(supplier.coverPhoto || supplier.imageUrl || '').trim()) && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--eh-brand)]/40 bg-[var(--eh-brand)]/10 p-3.5 flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-xs font-bold text-[var(--eh-brand)]">
              Business Logo & Cover Photo Required
            </p>
            <p className="text-[11px] text-[var(--eh-ink)] mt-0.5 leading-snug">
              All suppliers must upload both a Business Logo and a 16:9 Cover Photo for their profile.
            </p>
          </div>
          {tab !== 'branding' && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(6);
                setTab('branding');
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--eh-brand)] text-white text-xs font-semibold shrink-0 cursor-pointer hover:bg-[var(--eh-brand-hover)]"
            >
              Upload now
            </button>
          )}
        </div>
      )}

      {/* Workspace Tabs */}
      <div role="tablist" className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'requests'}
          onClick={() => setTab('requests')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'requests'
              ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
              : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          Bookings{pendingBookingsCount > 0 ? ` (${pendingBookingsCount})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'messages'}
          onClick={() => setTab('messages')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'messages'
              ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
              : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          Messages{supplierThreads.length > 0 ? ` (${supplierThreads.length})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'branding'}
          onClick={() => setTab('branding')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'branding'
              ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
              : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          Business Branding
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'packages'}
          onClick={() => setTab('packages')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'packages'
              ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
              : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          Packages
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'recentWorks'}
          onClick={() => setTab('recentWorks')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'recentWorks'
              ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
              : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          Recent Works ({supplierRecentWorks.length}/10)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'calendar'}
          onClick={() => setTab('calendar')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'calendar'
              ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
              : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          Calendar
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'ads'}
          onClick={() => setTab('ads')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'ads'
              ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
              : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          Sponsored Ads
        </button>
      </div>

      {/* Tab 1: Incoming Booking Requests */}
      {tab === 'requests' && (
        <div className="space-y-4">
          {/* Quick Daily Booking Capacity Switcher */}
          <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--eh-ink)]">Daily Booking Limit</p>
              <p className="text-[11px] text-[var(--eh-mute)] mt-0.5">
                {maxAllowedPerDay === 2
                  ? 'Accepting up to 2 events per day'
                  : 'Accepting 1 event per day'}
              </p>
            </div>
            <div
              role="group"
              aria-label="Bookings accepted per day"
              className="inline-flex rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] p-1 shrink-0"
            >
              {([1, 2] as const).map((limit) => {
                const active = maxAllowedPerDay === limit;
                return (
                  <button
                    key={limit}
                    type="button"
                    disabled={savingCapacity}
                    aria-pressed={active}
                    onClick={() => {
                      if (!active) handleCapacitySwitch(limit);
                    }}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'bg-[var(--eh-brand)] text-white shadow-sm'
                        : 'text-[var(--eh-mute)] hover:text-[var(--eh-ink)]'
                    }`}
                  >
                    {limit}/day
                  </button>
                );
              })}
            </div>
          </div>

          {incomingBookings.length === 0 ? (
            <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-8 text-center shadow-md shadow-black/10">
              <p className="text-sm text-[var(--eh-mute)]">
                No incoming booking requests yet. New client requests will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {incomingBookings.map((booking) => {
                const isBusy = busyBookingId === booking.id;
                const handleStatus = async (status: 'Confirmed' | 'Declined' | 'Completed') => {
                  triggerHaptic(8);
                  setBusyBookingId(booking.id);
                  try {
                    await onUpdateBookingStatus(booking, status);
                  } finally {
                    setBusyBookingId(null);
                  }
                };
                return (
                  <article
                    key={booking.id}
                    className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-5 space-y-3 flex flex-col justify-between shadow-md shadow-black/10 hover:border-[var(--eh-glass-border-hover)] transition-all"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-base font-bold text-[var(--eh-ink)]">
                            {booking.clientName}
                          </h2>
                          <p className="text-xs text-[var(--eh-mute)] tabular-nums">
                            {booking.packageName} · {formatPhp(booking.packagePrice)}
                            {booking.selectedEventCategory ? ` · ${booking.selectedEventCategory}` : ''}
                          </p>
                        </div>
                        <BookingStatusBadge status={booking.status} />
                      </div>

                      <div className="text-xs sm:text-sm space-y-1 text-[var(--eh-ink)]">
                        <p className="font-medium">
                          {booking.eventDate} · {booking.eventTime}
                        </p>
                        {booking.venue && (
                          <p className="text-[var(--eh-mute)]">Venue: {booking.venue}</p>
                        )}
                        {typeof booking.guests === 'number' && booking.guests > 0 && (
                          <p className="text-[var(--eh-mute)] tabular-nums">
                            Estimated guests: {booking.guests}
                          </p>
                        )}
                        <p className="text-[var(--eh-mute)] tabular-nums">
                          5% Deposit paid: {formatPhp(booking.depositAmount)} ({booking.paymentMethod})
                        </p>
                        {booking.depositReference && (
                          <p className="text-xs font-mono font-semibold text-[var(--eh-ink)]">
                            Payment Ref: {booking.depositReference}
                          </p>
                        )}
                        {booking.depositProofImage && (
                          <div className="pt-1">
                            <p className="text-[11px] text-[var(--eh-mute)] mb-1">
                              Attached deposit receipt:
                            </p>
                            <img
                              src={booking.depositProofImage}
                              alt={`Deposit receipt from ${booking.clientName}`}
                              className="w-full max-h-36 object-contain rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)]"
                            />
                          </div>
                        )}
                        {booking.note && (
                          <p className="rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-2 text-xs text-[var(--eh-mute)]">
                            “{booking.note}”
                          </p>
                        )}
                      </div>
                    </div>

                    {booking.status === 'Pending' && (() => {
                      const confirmedOnDate = confirmedDateCounts.get(booking.eventDate) || 0;
                      const dailyLimitReached = confirmedOnDate >= maxAllowedPerDay;
                      return (
                        <div className="space-y-2 pt-2 border-t border-[var(--eh-line)]">
                          {dailyLimitReached ? (
                            <p className="text-[11px] font-medium text-[var(--eh-brand)]">
                              Daily limit reached: maximum of {maxAllowedPerDay}{' '}
                              {maxAllowedPerDay === 1 ? 'event' : 'events'} already accepted on{' '}
                              {booking.eventDate}.
                            </p>
                          ) : (
                            maxAllowedPerDay === 2 &&
                            confirmedOnDate === 1 && (
                              <p className="text-[11px] font-medium text-[var(--eh-mute)]">
                                1 of 2 daily booking slots already confirmed for {booking.eventDate}.
                              </p>
                            )
                          )}
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatus('Declined')}
                              className="flex-1 min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] disabled:opacity-40 cursor-pointer"
                            >
                              Decline
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || dailyLimitReached}
                              onClick={() => handleStatus('Confirmed')}
                              className="flex-1 min-h-[44px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                              {dailyLimitReached ? 'Day full' : 'Accept booking'}
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {booking.status === 'Confirmed' && (
                      <div className="pt-2 border-t border-[var(--eh-line)]">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatus('Completed')}
                          className="w-full min-h-[44px] rounded-xl bg-[var(--eh-ok)] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer"
                        >
                          Mark event completed
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Client Chats */}
      {tab === 'messages' && (
        <div className="space-y-3">
          {!activeThread ? (
            <div className="space-y-2.5">
              {supplierThreads.length === 0 ? (
                <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-6 text-center">
                  <MessageSquare
                    className="w-6 h-6 text-[var(--eh-icon-muted)] mx-auto mb-2"
                    strokeWidth={1.5}
                  />
                  <p className="text-sm text-[var(--eh-mute)]">No client conversations yet.</p>
                </div>
              ) : (
                supplierThreads.map((thread) => {
                  const timeLabel = formatShortTime(thread.updatedAt || thread.createdAt);
                  return (
                    <button
                      key={thread.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic(6);
                        onSelectThread(thread);
                      }}
                      className="w-full min-h-[64px] text-left rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] hover:border-[var(--eh-mute)] p-4 transition-all cursor-pointer flex items-center gap-3"
                    >
                      <SupplierLogoAvatar
                        supplier={{ ...supplier, businessLogo: logoDraft || supplier.businessLogo }}
                        sizeClass="w-10 h-10"
                        roundedClass="rounded-xl"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-[var(--eh-ink)] truncate">{thread.clientName}</p>
                          {timeLabel && (
                            <span className="text-[11px] text-[var(--eh-mute)] tabular-nums shrink-0">
                              {timeLabel}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--eh-mute)] mt-1 line-clamp-1">
                          {thread.lastMessage}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-4 flex flex-col h-[calc(100dvh-13rem)] min-h-[360px]">
              <div className="pb-3 border-b border-[var(--eh-line)] flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    onSelectThread(null);
                  }}
                  aria-label="Back to client threads"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <SupplierLogoAvatar
                  supplier={{ ...supplier, businessLogo: logoDraft || supplier.businessLogo }}
                  sizeClass="w-9 h-9"
                  roundedClass="rounded-lg"
                />
                <p className="text-sm font-bold text-[var(--eh-ink)] truncate">
                  Chat with {activeThread.clientName}
                </p>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-3 space-y-2">
                {activeThreadMessages.length === 0 ? (
                  <p className="text-xs text-[var(--eh-mute)]">No messages loaded yet.</p>
                ) : (
                  activeThreadMessages.map((msg) => {
                    const isSupplier = msg.senderRole === 'supplier';
                    const timeStr = formatBubbleTime(msg.createdAt);
                    return (
                      <div
                        key={msg.id}
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed space-y-1.5 ${
                          isSupplier
                            ? 'ml-auto bg-[var(--eh-brand)] text-white'
                            : 'mr-auto bg-[var(--eh-bg)] border border-[var(--eh-line)] text-[var(--eh-ink)]'
                        }`}
                      >
                        {msg.imageDataUrl && (
                          <button
                            type="button"
                            onClick={() => setChatLightboxSrc(msg.imageDataUrl || null)}
                            aria-label="View attached photo full screen"
                            className="block w-full overflow-hidden rounded-xl border border-black/10 cursor-pointer"
                          >
                            <img
                              src={msg.imageDataUrl}
                              alt={msg.text ? msg.text : 'Chat photo attachment'}
                              className="w-full max-h-52 object-cover"
                            />
                          </button>
                        )}
                        {msg.text && <p>{msg.text}</p>}
                        {timeStr && (
                          <p
                            className={`text-[10px] tabular-nums ${
                              isSupplier ? 'text-white/75 text-right' : 'text-[var(--eh-mute)]'
                            }`}
                          >
                            {timeStr}
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="shrink-0 pt-2.5 border-t border-[var(--eh-line)] space-y-2">
                {replyAttachError && (
                  <p role="alert" className="text-xs text-[var(--eh-brand)]">
                    {replyAttachError}
                  </p>
                )}

                {replyImage && (
                  <div className="flex items-center gap-2 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] p-2">
                    <img
                      src={replyImage}
                      alt="Reply photo preview"
                      className="w-11 h-11 rounded-lg object-cover border border-[var(--eh-line)] shrink-0"
                    />
                    <span className="text-xs text-[var(--eh-mute)] flex-1 truncate">
                      Photo attached
                    </span>
                    <button
                      type="button"
                      onClick={() => setReplyImage('')}
                      aria-label="Remove attached photo"
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--eh-mute)] hover:text-[var(--eh-ink)] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <form onSubmit={handleReplySubmit} className="flex items-center gap-2">
                  <label
                    aria-label="Attach photo"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] cursor-pointer shrink-0"
                  >
                    <ImagePlus className="w-4 h-4 text-[var(--eh-brand)]" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleReplyImagePick}
                      className="hidden"
                    />
                  </label>
                  <input
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder={replyImage ? 'Add a caption (optional)' : 'Reply to client...'}
                    aria-label="Reply to client"
                    className="flex-1 min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-2 text-sm text-[var(--eh-ink)]"
                  />
                  <button
                    type="submit"
                    disabled={(!replyDraft.trim() && !replyImage) || sendingReply}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-xs px-4 disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Send</span>
                  </button>
                </form>
              </div>

              {chatLightboxSrc && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Photo preview"
                  onClick={() => setChatLightboxSrc(null)}
                  className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
                >
                  <button
                    type="button"
                    onClick={() => setChatLightboxSrc(null)}
                    aria-label="Close photo preview"
                    className="fixed top-[max(1rem,env(safe-area-inset-top))] right-4 min-h-[44px] min-w-[44px] rounded-full bg-white/15 text-white inline-flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <img
                    src={chatLightboxSrc}
                    alt="Full screen chat attachment"
                    onClick={(e) => e.stopPropagation()}
                    className="max-w-full max-h-[85dvh] rounded-2xl object-contain"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Business Branding */}
      {tab === 'branding' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/80 backdrop-blur-[16px] p-4 space-y-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[var(--eh-ink)] flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[var(--eh-brand)]" />
                  <span>Business Branding</span>
                </h2>
                <p className="text-xs text-[var(--eh-mute)] mt-0.5 leading-relaxed">
                  Upload your official logo and 16:9 portfolio cover photo. Appears on Explore cards, search results, messaging, bookings, and vouchers.
                </p>
              </div>
            </div>

            {brandingError && (
              <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                {brandingError}
              </div>
            )}

            {/* A. Business Logo Upload (PNG/JPG/WebP, max 5 MB, preserves aspect ratio & transparency) */}
            <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/60 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[var(--eh-ink)]">Business Logo</h3>
                    <span className="text-[11px] font-semibold text-[var(--eh-brand)]">* Required</span>
                  </div>
                  <p className="text-[11px] text-[var(--eh-mute)]">
                    PNG (transparent supported), JPG, or WebP · Recommended 512×512 px · Max 5 MB
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3.5">
                <div className="w-20 h-20 rounded-2xl border border-[var(--eh-line)] bg-white dark:bg-[var(--eh-elevated)] p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                  {logoDraft ? (
                    <img
                      src={logoDraft}
                      alt={`${supplier.name} logo preview`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <SupplierLogoAvatar
                      supplier={supplier}
                      sizeClass="w-full h-full"
                      roundedClass="rounded-xl"
                    />
                  )}
                </div>

                <div className="flex-1 flex flex-col gap-2">
                  <label className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--eh-brand)]/40 bg-[var(--eh-brand)]/10 text-xs font-semibold text-[var(--eh-brand)] px-3.5 py-2 cursor-pointer hover:bg-[var(--eh-brand)] hover:text-white transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingLogo ? 'Uploading logo...' : logoDraft ? 'Replace Logo' : 'Upload Logo'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoPick}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* B. Business Cover Photo (16:9 landscape) */}
            <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/60 p-3.5 space-y-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-[var(--eh-ink)]">Business Cover Photo (16:9)</h3>
                  <span className="text-[11px] font-semibold text-[var(--eh-brand)]">* Required</span>
                </div>
                <p className="text-[11px] text-[var(--eh-mute)]">
                  Displayed as your main portfolio cover on Explore and your Supplier Profile.
                </p>
              </div>

              <div className="aspect-[16/9] w-full rounded-xl overflow-hidden border border-[var(--eh-line)] bg-[var(--eh-elevated)] relative">
                {coverDraft ? (
                  <img
                    src={coverDraft}
                    alt={`${supplier.name} cover preview`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-[var(--eh-mute)]">
                    No cover photo selected
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <label className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] text-xs font-semibold text-[var(--eh-ink)] px-3.5 py-2 cursor-pointer hover:border-[var(--eh-brand)] transition-colors">
                  <ImagePlus className="w-4 h-4 text-[var(--eh-brand)]" />
                  <span>{uploadingCover ? 'Processing 16:9...' : coverDraft ? 'Replace Cover Photo' : 'Upload Cover Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleCoverPick}
                    className="hidden"
                  />
                </label>
                {(supplier.coverPhoto || supplier.imageUrl) &&
                  coverDraft !== (supplier.coverPhoto || supplier.imageUrl) && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(4);
                        setCoverDraft(supplier.coverPhoto || supplier.imageUrl || '');
                      }}
                      className="min-h-[44px] px-3 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] text-xs font-medium text-[var(--eh-mute)] hover:text-[var(--eh-brand)] cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
              </div>
            </div>

            {/* C. Event Categories Multi-select */}
            <div className="space-y-2">
              <label className="block text-sm font-bold text-[var(--eh-ink)]">
                Event Categories Served
              </label>
              <p className="text-[11px] text-[var(--eh-mute)]">
                Select all celebration types your team covers. Controls discovery filters and profile category tabs.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {EVENT_CATEGORIES.map((cat) => {
                  const selected = categoriesDraft.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleBrandingCategory(cat)}
                      className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        selected
                          ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)]/10 text-[var(--eh-brand)]'
                          : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)]'
                      }`}
                    >
                      <span>{cat}</span>
                      {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* D. Business Bio */}
            <div className="space-y-1.5">
              <label htmlFor="branding-bio" className="block text-sm font-bold text-[var(--eh-ink)]">
                Business Bio
              </label>
              <textarea
                id="branding-bio"
                rows={3}
                maxLength={600}
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value.slice(0, 600))}
                className="w-full rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)] focus:outline-none focus:border-[var(--eh-brand)]"
              />
            </div>

            <button
              type="button"
              disabled={savingBranding || uploadingLogo || uploadingCover}
              onClick={async () => {
                triggerHaptic(8);
                setBrandingError('');
                if (!logoDraft.trim()) {
                  setBrandingError('Business Logo is required. Please upload your PNG, JPG, or WebP logo.');
                  return;
                }
                if (!coverDraft.trim()) {
                  setBrandingError('Business Cover Photo (16:9) is required. Please upload a cover photo.');
                  return;
                }
                setSavingBranding(true);
                try {
                  await onSaveBranding({
                    supplier,
                    bio: bioDraft.trim().slice(0, 600) || supplier.bio,
                    businessLogo: logoDraft.trim(),
                    coverPhoto: coverDraft.trim(),
                    businessCategories: categoriesDraft,
                  });
                } catch (err: unknown) {
                  setBrandingError((err as { message?: string })?.message || 'Failed to save branding.');
                } finally {
                  setSavingBranding(false);
                }
              }}
              className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-sm font-semibold disabled:opacity-40 cursor-pointer shadow-sm shadow-[var(--eh-brand)]/20"
            >
              {savingBranding ? 'Saving Business Branding...' : 'Save Business Branding'}
            </button>
          </div>
        </div>
      )}

      {/* Tab 4: Packages & Portfolio */}
      {tab === 'packages' && (
        <div className="space-y-6">
          {/* Event-Specific Package Management */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--eh-ink)]">Event Packages</h2>
                <p className="text-[11px] text-[var(--eh-mute)]">
                  Create unlimited event-specific packages. Existing client bookings preserve their booked snapshot.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreatePackageModal}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-xs font-semibold px-3.5 py-2 shrink-0 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Create Package</span>
              </button>
            </div>

            <div className="space-y-3">
              {supplier.packages.map((pkg, idx) => {
                const isPkgActive = pkg.isActive !== false;
                return (
                  <article
                    key={pkg.id || `${pkg.name}-${idx}`}
                    className={`rounded-2xl border p-4 space-y-3 transition-all ${
                      isPkgActive
                        ? 'border-[var(--eh-glass-border)] bg-[var(--eh-card)]/85'
                        : 'border-dashed border-[var(--eh-line)] bg-[var(--eh-bg)]/50 opacity-80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {pkg.packageImages && pkg.packageImages[0] && (
                          <img
                            src={pkg.packageImages[0]}
                            alt={pkg.name}
                            className="w-14 h-14 rounded-xl object-cover border border-[var(--eh-line)] shrink-0"
                          />
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-sm font-bold text-[var(--eh-ink)]">{pkg.name}</h3>
                            {pkg.eventCategory && (
                              <span className="px-2 py-0.5 rounded-md bg-[var(--eh-brand)]/10 text-[var(--eh-brand)] text-[10px] font-semibold">
                                {pkg.eventCategory}
                              </span>
                            )}
                            {!isPkgActive && (
                              <span className="px-2 py-0.5 rounded-md bg-[var(--eh-line)] text-[var(--eh-mute)] text-[10px] font-semibold">
                                Inactive
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-bold tabular-nums text-[var(--eh-ink)]">
                            {formatPhp(pkg.price)}
                            {pkg.duration && (
                              <span className="text-xs font-normal text-[var(--eh-mute)] ml-2">
                                · {pkg.duration}
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[var(--eh-mute)] line-clamp-2">
                            {pkg.description}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[var(--eh-line)]">
                      <button
                        type="button"
                        onClick={() => openEditPackageModal(pkg, idx)}
                        className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[11px] font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(6);
                          onDuplicatePackage(supplier, pkg);
                        }}
                        className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[11px] font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(6);
                          onTogglePackageActive(supplier, pkg, idx);
                        }}
                        className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[11px] font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] cursor-pointer"
                      >
                        {isPkgActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{isPkgActive ? 'Hide' : 'Show'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={supplier.packages.length <= 1}
                        onClick={() => {
                          triggerHaptic(6);
                          onDeletePackage(supplier, pkg, idx);
                        }}
                        className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[11px] font-semibold text-[var(--eh-mute)] hover:border-red-500/50 hover:text-red-500 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Portfolio Gallery Media Manager (Organized by Event Category + Reorder + Replace + Delete) */}
          <section className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-4 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[var(--eh-ink)]">Portfolio Gallery Media</h2>
              <p className="text-xs text-[var(--eh-mute)] mt-0.5">
                Upload multiple portfolio photos per event category, add descriptions, replace, or reorder how they appear to clients.
              </p>
            </div>

            {mediaUploadError && (
              <p role="alert" className="text-xs text-[var(--eh-brand)]">
                {mediaUploadError}
              </p>
            )}

            <div className="space-y-3 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/60 p-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--eh-mute)] mb-1">
                    Event Category
                  </label>
                  <select
                    value={mediaCategory}
                    onChange={(e) => setMediaCategory(e.target.value as EventCategory)}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] px-2.5 text-xs font-semibold text-[var(--eh-ink)]"
                  >
                    {EVENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--eh-mute)] mb-1">
                    Linked Package
                  </label>
                  <select
                    value={mediaPkgIndex}
                    onChange={(e) => setMediaPkgIndex(Number(e.target.value) || 0)}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] px-2.5 text-xs font-semibold text-[var(--eh-ink)]"
                  >
                    {supplier.packages.map((p, idx) => (
                      <option key={p.id || idx} value={idx}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--eh-mute)] mb-1">
                  Photo Caption (optional)
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={mediaDescription}
                  onChange={(e) => setMediaDescription(e.target.value)}
                  placeholder="e.g., Sunset arch floral styling in Dapitan"
                  className="w-full min-h-[42px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] px-3 text-xs text-[var(--eh-ink)]"
                />
              </div>

              <label className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--eh-brand)]/10 border border-[var(--eh-brand)]/35 text-xs font-semibold text-[var(--eh-brand)] px-3 py-2 cursor-pointer hover:bg-[var(--eh-brand)] hover:text-white transition-colors">
                <ImagePlus className="w-4 h-4" />
                <span>{busyKey === 'portfolio-image' ? 'Uploading...' : 'Upload Package Photos (JPEG)'}</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,image/jpeg"
                  multiple
                  onChange={handlePortfolioMediaUpload}
                  className="hidden"
                />
              </label>
            </div>

            {supplierPortfolioMedia.length > 0 ? (
              <div className="space-y-2.5">
                {supplierPortfolioMedia.map((m, idx) => (
                  <div
                    key={m.id}
                    className="flex items-center gap-3 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/50 p-2.5"
                  >
                    <div className="w-16 h-16 rounded-lg overflow-hidden border border-[var(--eh-line)] shrink-0 relative bg-[var(--eh-card)]">
                      <img
                        src={m.thumbnailUrl || m.dataUrl}
                        alt={m.imageDescription || 'Portfolio asset'}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-[var(--eh-card)] border border-[var(--eh-line)] text-[10px] font-semibold text-[var(--eh-ink)]">
                          {m.eventCategory || 'General'}
                        </span>
                        <span className="text-[10px] text-[var(--eh-mute)] truncate">
                          {supplier.packages[m.packageIndex]?.name || 'Portfolio'}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--eh-mute)] truncate">
                        {m.imageDescription || m.label || `Item #${idx + 1}`}
                      </p>
                      <div className="flex items-center gap-1.5 pt-0.5">
                        {onReorderMedia && (
                          <>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                const prev = supplierPortfolioMedia[idx - 1];
                                if (prev) onReorderMedia(m.id, prev.id, prev.displayOrder ?? idx - 1, m.displayOrder ?? idx);
                              }}
                              aria-label="Move item up"
                              className="w-8 h-8 rounded-lg border border-[var(--eh-line)] bg-[var(--eh-card)] inline-flex items-center justify-center text-[var(--eh-ink)] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === supplierPortfolioMedia.length - 1}
                              onClick={() => {
                                const next = supplierPortfolioMedia[idx + 1];
                                if (next) onReorderMedia(m.id, next.id, next.displayOrder ?? idx + 1, m.displayOrder ?? idx);
                              }}
                              aria-label="Move item down"
                              className="w-8 h-8 rounded-lg border border-[var(--eh-line)] bg-[var(--eh-card)] inline-flex items-center justify-center text-[var(--eh-ink)] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {onReplaceMedia && m.mediaType === 'image' && (
                          <label className="h-8 px-2.5 rounded-lg border border-[var(--eh-line)] bg-[var(--eh-card)] inline-flex items-center justify-center text-[11px] font-semibold text-[var(--eh-ink)] cursor-pointer hover:border-[var(--eh-brand)]">
                            <span>{busyKey === `replace-${m.id}` ? '...' : 'Replace'}</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={(e) => handleReplaceSingleMedia(e, m.id)}
                              className="hidden"
                            />
                          </label>
                        )}
                        {onDeleteMedia && (
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic(6);
                              onDeleteMedia(m.id);
                            }}
                            aria-label="Delete media"
                            className="h-8 px-2.5 rounded-lg border border-[var(--eh-line)] bg-[var(--eh-card)] inline-flex items-center justify-center text-[11px] font-semibold text-red-500 hover:border-red-500/50 cursor-pointer ml-auto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--eh-mute)] rounded-xl border border-dashed border-[var(--eh-line)] px-3.5 py-3 text-center">
                No custom portfolio photos uploaded yet. Add photos above to showcase your work by event category.
              </p>
            )}
          </section>
        </div>
      )}

      {/* Tab 4B: Supplier Recent Works Gallery Manager (JPEG Photos Only, Max 10) */}
      {tab === 'recentWorks' && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-4 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Images className="w-4 h-4 text-[var(--eh-brand)] shrink-0" />
                  <h2 className="text-base font-bold text-[var(--eh-ink)]">
                    Recent Works Showcase
                  </h2>
                </div>
                <p className="text-xs text-[var(--eh-mute)] mt-1 leading-relaxed">
                  Show clients your latest event setups via the &ldquo;See Recent Works&rdquo; button on your profile. Newest uploads appear first.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-center shrink-0">
                <p
                  className={`text-sm font-bold tabular-nums leading-none ${
                    supplierRecentWorks.length >= MAX_RECENT_WORK_PHOTOS
                      ? 'text-[var(--eh-brand)]'
                      : 'text-[var(--eh-ink)]'
                  }`}
                >
                  {supplierRecentWorks.length}/{MAX_RECENT_WORK_PHOTOS}
                </p>
                <p className="text-[10px] text-[var(--eh-mute)] mt-0.5">photos</p>
              </div>
            </div>

            {/* Format & Compression Rules Notice */}
            <div className="rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/70 p-3 text-[11px] text-[var(--eh-mute)] space-y-1 leading-relaxed">
              <p className="font-semibold text-[var(--eh-ink)]">Upload Guidelines</p>
              <p>
                · Format: <strong className="text-[var(--eh-ink)]">JPEG only</strong> (<code className="text-[10px]">.jpg</code>, <code className="text-[10px]">.jpeg</code>, MIME <code className="text-[10px]">image/jpeg</code>). Videos &amp; PNG/WebP are not supported here.
              </p>
              <p>
                · Optimization: Photos are automatically resized &amp; compressed to <strong className="text-[var(--eh-ink)]">&le; 500 KB</strong> with lightweight grid thumbnails.
              </p>
              <p>
                · Limit: Maximum <strong className="text-[var(--eh-ink)]">10 photos</strong> per supplier.
              </p>
            </div>

            {/* Alerts: Error, Rejections, Success */}
            {recentWorkError && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="flex-1 leading-relaxed">{recentWorkError}</p>
              </div>
            )}

            {recentWorkRejections.length > 0 && (
              <div
                role="alert"
                className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-1.5 text-xs text-amber-800 dark:text-amber-300"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">Some files could not be added</span>
                  <button
                    type="button"
                    onClick={() => setRecentWorkRejections([])}
                    aria-label="Dismiss rejected file notices"
                    className="p-1 rounded-lg hover:bg-amber-500/20 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <ul className="space-y-1 list-disc pl-4 text-[11px] leading-relaxed">
                  {recentWorkRejections.map((msg, idx) => (
                    <li key={idx}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            {recentWorkSuccess && (
              <div
                role="status"
                className="rounded-xl border border-[var(--eh-ok)]/40 bg-[var(--eh-ok)]/10 p-3 flex items-center gap-2 text-xs font-medium text-[var(--eh-ok)]"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{recentWorkSuccess}</span>
              </div>
            )}

            {/* Multi-Photo JPEG Selector */}
            {supplierRecentWorks.length >= MAX_RECENT_WORK_PHOTOS ? (
              <div className="rounded-xl border border-[var(--eh-brand)]/35 bg-[var(--eh-brand)]/10 p-3.5 text-center space-y-1">
                <p className="text-xs font-bold text-[var(--eh-brand)]">
                  Maximum of 10 Photos Reached (10/10)
                </p>
                <p className="text-[11px] text-[var(--eh-mute)]">
                  Uploads are paused. Delete an existing photo below to free up a slot.
                </p>
              </div>
            ) : (
              <label
                className={`w-full min-h-[84px] rounded-2xl border-2 border-dashed px-4 py-4 flex flex-col items-center justify-center gap-1.5 text-center transition-colors ${
                  preparingRecentWorks || uploadingRecentWorks || stagedRecentWorks.length + supplierRecentWorks.length >= MAX_RECENT_WORK_PHOTOS
                    ? 'border-[var(--eh-line)] bg-[var(--eh-bg)]/40 text-[var(--eh-mute)] opacity-60 cursor-not-allowed'
                    : 'border-[var(--eh-brand)]/40 bg-[var(--eh-brand)]/5 text-[var(--eh-ink)] hover:border-[var(--eh-brand)] hover:bg-[var(--eh-brand)]/10 cursor-pointer'
                }`}
              >
                {preparingRecentWorks ? (
                  <>
                    <Loader2 className="w-5 h-5 text-[var(--eh-brand)] animate-spin" />
                    <span className="text-xs font-semibold">Validating &amp; compressing JPEGs...</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-5 h-5 text-[var(--eh-brand)]" />
                    <span className="text-xs font-bold">
                      Select JPEG Photos ({MAX_RECENT_WORK_PHOTOS - supplierRecentWorks.length - stagedRecentWorks.length} slots left)
                    </span>
                    <span className="text-[11px] text-[var(--eh-mute)]">
                      Tap to pick multiple .jpg / .jpeg files — preview before uploading
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept=".jpg,.jpeg,image/jpeg"
                  multiple
                  disabled={
                    preparingRecentWorks ||
                    uploadingRecentWorks ||
                    supplierRecentWorks.length + stagedRecentWorks.length >= MAX_RECENT_WORK_PHOTOS
                  }
                  onChange={handleRecentWorkFilesSelect}
                  className="hidden"
                />
              </label>
            )}

            {/* Staged Previews Before Uploading */}
            {stagedRecentWorks.length > 0 && (
              <div className="rounded-2xl border border-[var(--eh-brand)]/30 bg-[var(--eh-bg)]/80 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[var(--eh-ink)]">
                    Ready to Upload ({stagedRecentWorks.length})
                  </p>
                  <button
                    type="button"
                    disabled={uploadingRecentWorks}
                    onClick={() => setStagedRecentWorks([])}
                    className="text-[11px] font-semibold text-[var(--eh-mute)] hover:text-[var(--eh-brand)] disabled:opacity-40 cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>

                <div className="space-y-2.5">
                  {stagedRecentWorks.map((staged) => (
                    <div
                      key={staged.tempId}
                      className="flex items-start gap-2.5 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-2.5"
                    >
                      <img
                        src={staged.processed.thumbDataUrl}
                        alt={staged.processed.fileName}
                        className="w-16 h-16 rounded-lg object-cover border border-[var(--eh-line)] shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[var(--eh-ink)] truncate">
                            {staged.processed.fileName}
                          </p>
                          <button
                            type="button"
                            disabled={uploadingRecentWorks}
                            onClick={() =>
                              setStagedRecentWorks((prev) =>
                                prev.filter((item) => item.tempId !== staged.tempId)
                              )
                            }
                            aria-label={`Remove ${staged.processed.fileName} from queue`}
                            className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--eh-mute)] hover:text-red-500 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-[10px] text-[var(--eh-ok)] font-medium tabular-nums">
                          Compressed {formatKbSize(staged.processed.originalBytes)} &rarr; {formatKbSize(staged.processed.fullBytes)} ({staged.processed.width}&times;{staged.processed.height})
                        </p>
                        <input
                          type="text"
                          maxLength={200}
                          disabled={uploadingRecentWorks}
                          value={staged.caption}
                          onChange={(e) => {
                            const val = e.target.value;
                            setStagedRecentWorks((prev) =>
                              prev.map((item) =>
                                item.tempId === staged.tempId ? { ...item, caption: val } : item
                              )
                            );
                          }}
                          placeholder="Optional caption (e.g., Sunset garden ceremony)"
                          className="w-full min-h-[34px] rounded-lg border border-[var(--eh-line)] bg-[var(--eh-bg)] px-2.5 text-[11px] text-[var(--eh-ink)]"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Upload Progress Bar */}
                {recentWorkUploadProgress && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--eh-ink)] tabular-nums">
                      <span>
                        Uploading photo {recentWorkUploadProgress.current} of {recentWorkUploadProgress.total}...
                      </span>
                      <span>
                        {Math.round((recentWorkUploadProgress.current / recentWorkUploadProgress.total) * 100)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--eh-line)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--eh-brand)] transition-all duration-300"
                        style={{
                          width: `${Math.round((recentWorkUploadProgress.current / recentWorkUploadProgress.total) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={uploadingRecentWorks}
                  onClick={handleUploadStagedRecentWorks}
                  className="w-full min-h-[44px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-xs font-semibold px-4 py-2.5 inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer shadow-sm"
                >
                  {uploadingRecentWorks ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Uploading to Recent Works...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>
                        Publish {stagedRecentWorks.length} {stagedRecentWorks.length === 1 ? 'Photo' : 'Photos'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Uploaded Recent Works Grid (Newest First) */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[var(--eh-ink)] uppercase tracking-wider">
                  Published Gallery ({supplierRecentWorks.length}/{MAX_RECENT_WORK_PHOTOS})
                </h3>
                <span className="text-[11px] text-[var(--eh-mute)]">Newest first</span>
              </div>

              {mediaLoading && supplierRecentWorks.length === 0 ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      aria-hidden="true"
                      className="aspect-[4/3] rounded-xl border border-[var(--eh-line)] eh-shimmer"
                    />
                  ))}
                </div>
              ) : supplierRecentWorks.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {supplierRecentWorks.map((photo) => {
                    const isDeleting = deletingRecentWorkId === photo.id;
                    const dateMs = getRecentWorkTimestampMs(photo);
                    const dateText = dateMs
                      ? new Date(dateMs).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })
                      : '';
                    return (
                      <article
                        key={photo.id}
                        className="rounded-xl overflow-hidden border border-[var(--eh-line)] bg-[var(--eh-bg)]/60 flex flex-col"
                      >
                        <button
                          type="button"
                          onClick={() => setChatLightboxSrc(photo.dataUrl)}
                          className="relative aspect-[4/3] w-full bg-[var(--eh-card)] overflow-hidden cursor-zoom-in"
                        >
                          <img
                            src={photo.thumbnailUrl || photo.dataUrl}
                            alt={photo.imageDescription || 'Recent work JPEG'}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {photo.fileSizeBytes && (
                            <span className="absolute top-1.5 left-1.5 rounded-md bg-black/65 text-white text-[10px] font-semibold tabular-nums px-1.5 py-0.5">
                              {formatKbSize(photo.fileSizeBytes)}
                            </span>
                          )}
                        </button>
                        <div className="p-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-[var(--eh-ink)] truncate">
                              {photo.imageDescription || 'JPEG Showcase'}
                            </p>
                            {dateText && (
                              <p className="text-[10px] text-[var(--eh-mute)] tabular-nums">{dateText}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={Boolean(deletingRecentWorkId)}
                            onClick={() => handleDeleteExistingRecentWork(photo)}
                            aria-label="Delete recent work photo"
                            className="min-h-[34px] min-w-[34px] rounded-lg border border-[var(--eh-line)] bg-[var(--eh-card)] inline-flex items-center justify-center text-red-500 hover:border-red-500/60 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer shrink-0"
                          >
                            {isDeleting ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[var(--eh-line)] px-4 py-6 text-center space-y-1">
                  <p className="text-xs font-semibold text-[var(--eh-ink)]">No Recent Works Yet</p>
                  <p className="text-[11px] text-[var(--eh-mute)]">
                    Select JPEG photos above to showcase your best past events to clients.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Tab 5: Calendar Availability */}
      {tab === 'calendar' && (
        <div className="space-y-4">
          {/* Daily Booking Capacity Settings */}
          <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/80 backdrop-blur-[16px] p-4 space-y-3">
            <div>
              <h2 className="text-sm font-bold text-[var(--eh-ink)]">
                Bookings accepted per day
              </h2>
              <p className="text-[11px] text-[var(--eh-mute)] mt-0.5 leading-relaxed">
                Choose whether your team accepts 1 exclusive booking per day or up to 2 concurrent events per day.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Daily booking capacity">
              <button
                type="button"
                role="radio"
                aria-checked={maxAllowedPerDay === 1}
                disabled={savingCapacity}
                onClick={() => {
                  if (maxAllowedPerDay !== 1) handleCapacitySwitch(1);
                }}
                className={`min-h-[54px] rounded-xl border px-3 py-2 text-left transition-all cursor-pointer disabled:opacity-50 ${
                  maxAllowedPerDay === 1
                    ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)]/10 text-[var(--eh-ink)]'
                    : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-mute)] hover:border-[var(--eh-brand)]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--eh-ink)]">1 booking / day</span>
                  {maxAllowedPerDay === 1 && <Check className="w-3.5 h-3.5 text-[var(--eh-brand)] shrink-0" />}
                </div>
                <p className="text-[11px] text-[var(--eh-mute)] mt-0.5">Single exclusive event</p>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={maxAllowedPerDay === 2}
                disabled={savingCapacity}
                onClick={() => {
                  if (maxAllowedPerDay !== 2) handleCapacitySwitch(2);
                }}
                className={`min-h-[54px] rounded-xl border px-3 py-2 text-left transition-all cursor-pointer disabled:opacity-50 ${
                  maxAllowedPerDay === 2
                    ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)]/10 text-[var(--eh-ink)]'
                    : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-mute)] hover:border-[var(--eh-brand)]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--eh-ink)]">2 bookings / day</span>
                  {maxAllowedPerDay === 2 && <Check className="w-3.5 h-3.5 text-[var(--eh-brand)] shrink-0" />}
                </div>
                <p className="text-[11px] text-[var(--eh-mute)] mt-0.5">Double-booking enabled</p>
              </button>
            </div>

            {maxAllowedPerDay === 2 && (
              <div className="space-y-2 pt-1 border-t border-[var(--eh-line)]">
                <label htmlFor="double-booking-note" className="block text-[11px] font-semibold text-[var(--eh-ink)]">
                  Optional note shown on your profile
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="double-booking-note"
                    type="text"
                    maxLength={200}
                    value={capacityNoteDraft}
                    onChange={(e) => setCapacityNoteDraft(e.target.value.slice(0, 200))}
                    placeholder="e.g. 2 full crews & equipment sets available"
                    className="flex-1 min-h-[40px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-2 text-xs text-[var(--eh-ink)] focus:outline-none focus:border-[var(--eh-brand)]"
                  />
                  <button
                    type="button"
                    disabled={savingCapacity || capacityNoteDraft.trim() === (supplier.doubleBookingNote || '').trim()}
                    onClick={() => handleCapacitySwitch(2, capacityNoteDraft)}
                    className="min-h-[40px] px-3 rounded-xl bg-[var(--eh-brand)] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    Save note
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-[var(--eh-ink)]">Block unavailable dates</h2>
              <p className="text-xs text-[var(--eh-mute)]">
                Tap any open date to block or unblock it.
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={monthOffset <= 0}
                onClick={() => {
                  triggerHaptic(6);
                  setMonthOffset((m) => Math.max(0, m - 1));
                }}
                aria-label="Previous month"
                className="w-11 h-11 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] text-[var(--eh-ink)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <span className="min-w-[96px] text-center text-xs font-semibold text-[var(--eh-ink)]">
                {monthHeading}
              </span>
              <button
                type="button"
                disabled={monthOffset >= 18}
                onClick={() => {
                  triggerHaptic(6);
                  setMonthOffset((m) => Math.min(18, m + 1));
                }}
                aria-label="Next month"
                className="w-11 h-11 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] text-[var(--eh-ink)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="bg-[var(--eh-card)] border border-[var(--eh-line)] rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-[var(--eh-mute)]">
              {'SMTWTFS'.split('').map((d, idx) => (
                <span key={`${d}-${idx}`}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {Array.from({ length: firstWeekday }, (_, idx) => (
                <span key={`empty-${idx}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const iso = toIsoDate(viewYear, viewMonth, day);
                const label = formatEventDateLabel(viewYear, viewMonth, day);
                const isPastDay =
                  new Date(viewYear, viewMonth, day, 23, 59, 59) <
                  new Date(now.getFullYear(), now.getMonth(), now.getDate());
                const legacyCount =
                  viewYear === 2026 && viewMonth === 11 && supplier.bookedDays.includes(day) ? 1 : 0;
                const activeCount = dateBookingCounts.get(label) || 0;
                const totalCount = activeCount + (activeCount === 0 ? legacyCount : 0);
                const booked = totalCount >= maxAllowedPerDay;
                const partialSlot = !booked && totalCount > 0 && maxAllowedPerDay === 2;
                const blocked = blockedSet.has(iso);
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={isPastDay || booked || busyDateIso === iso}
                    onClick={async () => {
                      triggerHaptic(6);
                      setBusyDateIso(iso);
                      try {
                        await onToggleBlockedDate(supplier, iso);
                      } finally {
                        setBusyDateIso(null);
                      }
                    }}
                    className={`aspect-square min-h-[44px] rounded-xl border text-sm font-medium tabular-nums transition-all flex flex-col items-center justify-center leading-none ${
                      isPastDay
                        ? 'opacity-30 cursor-not-allowed border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-mute)]'
                        : booked
                        ? 'border-[var(--eh-ok)]/50 bg-[var(--eh-ok)]/15 text-[var(--eh-ok)] cursor-not-allowed'
                        : blocked
                        ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)]/15 text-[var(--eh-brand)] line-through cursor-pointer'
                        : partialSlot
                        ? 'border-amber-500/50 bg-amber-500/10 text-[var(--eh-ink)] hover:border-[var(--eh-brand)] cursor-pointer'
                        : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] hover:border-[var(--eh-brand)] cursor-pointer'
                    }`}
                  >
                    <span>{day}</span>
                    {partialSlot && (
                      <span className="text-[9px] font-semibold text-amber-600 dark:text-amber-300 mt-0.5">
                        {totalCount}/2
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--eh-line)] text-xs text-[var(--eh-mute)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[var(--eh-brand)]/25 border border-[var(--eh-brand)]" />
                <span>Blocked by you</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[var(--eh-ok)]/20 border border-[var(--eh-ok)]/60" />
                <span>Full ({maxAllowedPerDay}/{maxAllowedPerDay})</span>
              </span>
              <span className="inline-flex items-center gap-1.5 ml-auto">
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{blockedSet.size} blocked</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: Sponsored Ads */}
      {tab === 'ads' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-5 space-y-4 shadow-md shadow-black/10">
            <div>
              <h2 className="text-base font-bold text-[var(--eh-ink)]">Run a Sponsored Ad Campaign</h2>
              <p className="text-xs text-[var(--eh-mute)] mt-0.5 leading-relaxed">
                Promote your Zamboanga Peninsula event business in the Explore carousel. Budget range: ₱100 – ₱20,000. Upload 1 to 5 JPEG creatives.
              </p>
            </div>

            <form onSubmit={handleAdSubmit} className="space-y-4">
              {adError && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-600 dark:text-red-400">
                  {adError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[var(--eh-ink)] mb-1">
                  Ad Headline & Marketing Copy (max 140 chars)
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={adHeadline}
                  onChange={(e) => setAdHeadline(e.target.value)}
                  placeholder="e.g., Zamboanga Premiere Wedding Cinematography & Drone Coverage"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--eh-ink)] mb-1">
                    Ad Budget (₱100 – ₱20,000)
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={20000}
                    required
                    value={adBudget}
                    onChange={(e) => setAdBudget(Number(e.target.value) || 100)}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm font-semibold tabular-nums text-[var(--eh-ink)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--eh-ink)] mb-1">
                    Payment Method
                  </label>
                  <select
                    value={adPaymentMethod}
                    onChange={(e) => setAdPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm font-semibold text-[var(--eh-ink)]"
                  >
                    <option value="GCash">GCash</option>
                    <option value="Maya">Maya</option>
                    <option value="Credit or debit card">Credit or debit card</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--eh-ink)] mb-1">
                  Payment Reference Number (GCash / Maya ref)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={adRefNo}
                  onChange={(e) => setAdRefNo(e.target.value)}
                  placeholder="e.g. GCASH981273645"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--eh-ink)] mb-1">
                  Ad Creatives (1 to 5 JPEG pictures)
                </label>
                <label className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--eh-line)] bg-[var(--eh-bg)] text-sm font-semibold text-[var(--eh-ink)] px-4 py-3 cursor-pointer hover:opacity-85 transition-opacity">
                  <ImagePlus className="w-5 h-5" strokeWidth={1.5} />
                  <span>Upload JPEG Creatives ({adCreatives.length}/5)</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    multiple
                    onChange={async (e) => {
                      const files = e.target.files;
                      if (!files) return;
                      const next = [...adCreatives];
                      for (let i = 0; i < files.length; i++) {
                        if (next.length >= 5) break;
                        try {
                          const comp = await compressImageFile(files[i], 900, 180000);
                          next.push(comp);
                        } catch {
                          setAdError('Failed to compress creative image.');
                        }
                      }
                      setAdCreatives(next);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>

                {adCreatives.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto mt-3 pb-1 no-scrollbar">
                    {adCreatives.map((img, idx) => (
                      <div key={idx} className="w-20 h-20 rounded-xl overflow-hidden border border-[var(--eh-line)] relative shrink-0">
                        <img src={img} alt="Creative" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setAdCreatives(adCreatives.filter((_, i) => i !== idx))}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center text-xs"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={adSubmitting}
                className="w-full min-h-[48px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm cursor-pointer transition-colors disabled:opacity-50"
              >
                {adSubmitting ? 'Submitting Ad Campaign...' : `Submit Ad (${formatPhp(adBudget)})`}
              </button>
            </form>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[var(--eh-ink)]">Your Ad Campaigns</h3>
            {ads.filter((a) => a.supplierId === supplier.id).length === 0 ? (
              <p className="text-xs text-[var(--eh-mute)]">No ad campaigns submitted yet.</p>
            ) : (
              ads
                .filter((a) => a.supplierId === supplier.id)
                .map((ad) => (
                  <div
                    key={ad.id}
                    className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-4 space-y-3 shadow-md shadow-black/10"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[var(--eh-ink)] leading-snug">{ad.headline}</p>
                        <p className="text-xs text-[var(--eh-mute)] mt-0.5 tabular-nums">
                          Budget: {formatPhp(ad.budget)} · Paid via {ad.paymentMethod}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                          ad.status === 'Approved' || ad.status === 'Active'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : ad.status === 'Rejected'
                            ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {ad.status}
                      </span>
                    </div>

                    {ad.adminNote && (
                      <p className="text-xs text-[var(--eh-mute)] bg-[var(--eh-bg)]/60 rounded-xl p-2.5 border border-[var(--eh-line)]">
                        Admin note: {ad.adminNote}
                      </p>
                    )}

                    {ad.creatives.length > 0 && (
                      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                        {ad.creatives.map((c, i) => (
                          <img
                            key={i}
                            src={c}
                            alt="Ad creative"
                            className="w-16 h-16 rounded-xl object-cover border border-[var(--eh-line)] shrink-0"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Event Package SpringSheet */}
      <SpringSheet
        open={pkgSheetOpen && Boolean(pkgForm)}
        onClose={() => {
          setPkgSheetOpen(false);
          setPkgForm(null);
        }}
        title={pkgForm?.editIndex !== undefined ? 'Edit Event Package' : 'Create Event Package'}
      >
        {pkgForm && (
          <form onSubmit={handleSavePackageForm} className="space-y-4">
            {pkgError && (
              <div role="alert" className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-600 dark:text-red-400">
                {pkgError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[var(--eh-ink)] mb-1">
                Package Name
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={pkgForm.name}
                onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                placeholder="e.g., Full Wedding Reception & Styling"
                className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-2 text-sm text-[var(--eh-ink)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--eh-ink)] mb-1">
                  Event Category
                </label>
                <select
                  value={pkgForm.eventCategory}
                  onChange={(e) =>
                    setPkgForm({ ...pkgForm, eventCategory: e.target.value as EventCategory })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-2 text-sm text-[var(--eh-ink)]"
                >
                  {EVENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--eh-ink)] mb-1">
                  Package Price (PHP)
                </label>
                <input
                  type="number"
                  required
                  min={100}
                  max={5000000}
                  value={pkgForm.price}
                  onChange={(e) => setPkgForm({ ...pkgForm, price: Number(e.target.value) || 0 })}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-2 text-sm font-semibold tabular-nums text-[var(--eh-ink)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--eh-ink)] mb-1">
                Duration / Coverage Window
              </label>
              <input
                type="text"
                maxLength={80}
                value={pkgForm.duration}
                onChange={(e) => setPkgForm({ ...pkgForm, duration: e.target.value })}
                placeholder="e.g., Full day (8–10 hours)"
                className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-2 text-sm text-[var(--eh-ink)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--eh-ink)] mb-1">
                Package Summary
              </label>
              <textarea
                rows={2}
                maxLength={600}
                value={pkgForm.description}
                onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
                placeholder="Describe what makes this package ideal for the event..."
                className="w-full rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-2 text-sm text-[var(--eh-ink)]"
              />
            </div>

            {/* Inclusions list */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--eh-ink)]">
                Inclusions List ({pkgForm.inclusions.length})
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={140}
                  value={newInclusionText}
                  onChange={(e) => setNewInclusionText(e.target.value)}
                  placeholder="Add an inclusion item..."
                  className="flex-1 min-h-[42px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 text-xs text-[var(--eh-ink)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const t = newInclusionText.trim();
                    if (!t) return;
                    setPkgForm({
                      ...pkgForm,
                      inclusions: [...pkgForm.inclusions, t].slice(0, 30),
                    });
                    setNewInclusionText('');
                  }}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[var(--eh-brand)] text-white text-xs font-semibold cursor-pointer"
                >
                  Add
                </button>
              </div>
              {pkgForm.inclusions.length > 0 && (
                <ul className="space-y-1.5">
                  {pkgForm.inclusions.map((inc, idx) => (
                    <li
                      key={`${inc}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/70 px-3 py-1.5 text-xs text-[var(--eh-ink)]"
                    >
                      <span className="truncate">{inc}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setPkgForm({
                            ...pkgForm,
                            inclusions: pkgForm.inclusions.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label="Remove inclusion"
                        className="text-[var(--eh-mute)] hover:text-red-500 cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Optional Add-ons */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--eh-ink)]">
                Optional Add-ons ({pkgForm.addons.length})
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={80}
                  value={newAddonName}
                  onChange={(e) => setNewAddonName(e.target.value)}
                  placeholder="Add-on name"
                  className="flex-1 min-h-[42px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 text-xs text-[var(--eh-ink)]"
                />
                <input
                  type="number"
                  min={0}
                  max={500000}
                  value={newAddonPrice}
                  onChange={(e) => setNewAddonPrice(e.target.value)}
                  placeholder="₱ Price"
                  className="w-24 min-h-[42px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-2.5 text-xs tabular-nums text-[var(--eh-ink)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const n = newAddonName.trim();
                    const p = Number(newAddonPrice) || 0;
                    if (!n || p <= 0) return;
                    setPkgForm({
                      ...pkgForm,
                      addons: [...pkgForm.addons, { name: n, price: Math.round(p) }].slice(0, 20),
                    });
                    setNewAddonName('');
                    setNewAddonPrice('');
                  }}
                  className="min-h-[42px] px-3 rounded-xl border border-[var(--eh-brand)] text-[var(--eh-brand)] text-xs font-semibold cursor-pointer"
                >
                  Add
                </button>
              </div>
              {pkgForm.addons.length > 0 && (
                <div className="space-y-1.5">
                  {pkgForm.addons.map((ad, idx) => (
                    <div
                      key={`${ad.name}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/70 px-3 py-1.5 text-xs text-[var(--eh-ink)]"
                    >
                      <span className="truncate">
                        {ad.name} · <strong className="tabular-nums">+{formatPhp(ad.price)}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPkgForm({
                            ...pkgForm,
                            addons: pkgForm.addons.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label="Remove add-on"
                        className="text-[var(--eh-mute)] hover:text-red-500 cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Package Images */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--eh-ink)]">
                Package Sample Photos ({pkgForm.packageImages.length}/5)
              </label>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {pkgForm.packageImages.map((src, idx) => (
                  <div
                    key={idx}
                    className="w-16 h-16 rounded-xl overflow-hidden border border-[var(--eh-line)] relative shrink-0"
                  >
                    <img src={src} alt="Package preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setPkgForm({
                          ...pkgForm,
                          packageImages: pkgForm.packageImages.filter((_, i) => i !== idx),
                        })
                      }
                      aria-label="Remove photo"
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {pkgForm.packageImages.length < 5 && (
                  <label className="w-16 h-16 rounded-xl border border-dashed border-[var(--eh-line)] bg-[var(--eh-bg)] flex flex-col items-center justify-center text-[10px] font-semibold text-[var(--eh-mute)] hover:border-[var(--eh-brand)] cursor-pointer shrink-0">
                    <ImagePlus className="w-4 h-4 mb-0.5" />
                    <span>{uploadingPkgImage ? '...' : 'Add'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePackageImageUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setPkgForm({ ...pkgForm, customQuoteEnabled: !pkgForm.customQuoteEnabled })
                }
                className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                  pkgForm.customQuoteEnabled
                    ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)]/10 text-[var(--eh-brand)]'
                    : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-mute)]'
                }`}
              >
                <span>Allow Request Quote</span>
                {pkgForm.customQuoteEnabled && <Check className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setPkgForm({ ...pkgForm, isActive: !pkgForm.isActive })}
                className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                  pkgForm.isActive
                    ? 'border-[var(--eh-ok)] bg-[var(--eh-ok)]/10 text-[var(--eh-ok)]'
                    : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-mute)]'
                }`}
              >
                <span>{pkgForm.isActive ? 'Visible (Active)' : 'Hidden (Draft)'}</span>
                {pkgForm.isActive && <Check className="w-3.5 h-3.5" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={savingPackage || uploadingPkgImage}
              className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 disabled:opacity-40 cursor-pointer shadow-sm"
            >
              {savingPackage ? 'Saving Package...' : 'Save Event Package'}
            </button>
          </form>
        )}
      </SpringSheet>
    </div>
  );
}
