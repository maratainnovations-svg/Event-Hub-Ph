import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthGate } from './components/AuthGate';
import { AuthModal } from './components/AuthModal';
import { WelcomeSplash } from './components/WelcomeSplash';
import { BookingDoneView, BookingFlowView } from './components/BookingFlowView';
import { DEFAULT_FILTERS, ExploreView, type FilterState } from './components/ExploreView';
import { IdReuploadSheet } from './components/IdReuploadSheet';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { MeView } from './components/MeView';
import { MobileBottomNav, TopBar } from './components/Navigation';
import { NotificationsView, type NotificationItem } from './components/NotificationsView';
import {
  OfflineIndicator,
  PWAInstallBanner,
  PWAInstallGuideSheet,
} from './components/PWAInstallPrompt';
import { ReportSupplierSheet } from './components/ReportSupplierSheet';
import {
  BookingsView,
  ChatView,
  IdSupportChatView,
  MessagesView,
  SavedView,
} from './components/SavedBookingsMessages';
import { SupplierDashboard } from './components/SupplierDashboard';
import { SupplierPortalSheet } from './components/SupplierPortalSheet';
import { SupplierProfileView } from './components/SupplierProfileView';
import {
  buildShuffledCategories,
  DEFAULT_SUPPLIERS,
  getMaxBookingsPerDay,
  MAX_SUPPLIER_BOOKINGS_PER_DAY,
  SAMPLE_ADMIN_APPLICATIONS,
  SAMPLE_ADMIN_REPORTS,
  shuffleArray,
} from './data/suppliers';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAILS,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import type {
  AdCampaign,
  ActiveView,
  AppTab,
  Booking,
  ChatMessage,
  ChatThread,
  EventCategory,
  EventTime,
  IdVerificationMessage,
  IdVerificationThread,
  PackageAddon,
  PaymentMethod,
  ReportReason,
  ReportStatus,
  Review,
  Supplier,
  SupplierApplication,
  SupplierMediaItem,
  SupplierPackage,
  SupplierReport,
  UserAccount,
} from './types';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { toTimestampMillis } from './utils/formatTime';
import type { RecentWorkProcessedImage } from './utils/imageCompress';
import { deleteRecentWorkAssets, uploadRecentWorkAssets } from './utils/storageUpload';

const toMillis = toTimestampMillis;

const VALID_EVENT_CATEGORIES: readonly EventCategory[] = [
  'Weddings',
  'Birthdays',
  'Debut',
  'Baptism',
];

function sanitizePackage(pkg: SupplierPackage, fallbackIdx = 0): SupplierPackage {
  const safeId =
    pkg.id && /^[a-zA-Z0-9_-]{1,120}$/.test(pkg.id)
      ? pkg.id
      : `pkg_${Date.now()}_${fallbackIdx}`;
  const safeCategory: EventCategory = VALID_EVENT_CATEGORIES.includes(
    pkg.eventCategory as EventCategory
  )
    ? (pkg.eventCategory as EventCategory)
    : 'Weddings';
  const safePrice = Math.max(
    100,
    Math.min(5000000, Math.round(Number(pkg.price) || 1000))
  );
  const cleaned: SupplierPackage = {
    id: safeId,
    name: pkg.name.trim().slice(0, 100) || 'Package',
    eventCategory: safeCategory,
    price: safePrice,
    description: pkg.description.trim().slice(0, 600),
    isActive: pkg.isActive !== false,
  };
  if (pkg.duration?.trim()) {
    cleaned.duration = pkg.duration.trim().slice(0, 80);
  }
  if (Array.isArray(pkg.inclusions) && pkg.inclusions.length > 0) {
    const cleanInc = pkg.inclusions
      .map((s) => String(s).trim().slice(0, 160))
      .filter(Boolean)
      .slice(0, 30);
    if (cleanInc.length > 0) cleaned.inclusions = cleanInc;
  }
  if (Array.isArray(pkg.addons) && pkg.addons.length > 0) {
    const cleanAddons: PackageAddon[] = pkg.addons
      .filter((a) => a && typeof a.name === 'string' && a.name.trim() && Number(a.price) > 0)
      .map((a) => ({
        name: a.name.trim().slice(0, 80),
        price: Math.max(50, Math.min(1000000, Math.round(Number(a.price)))),
      }))
      .slice(0, 20);
    if (cleanAddons.length > 0) cleaned.addons = cleanAddons;
  }
  if (Array.isArray(pkg.packageImages) && pkg.packageImages.length > 0) {
    const cleanImgs = pkg.packageImages
      .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      .map((u) => u.slice(0, 450000))
      .slice(0, 5);
    if (cleanImgs.length > 0) cleaned.packageImages = cleanImgs;
  }
  if (typeof pkg.customQuoteEnabled === 'boolean') {
    cleaned.customQuoteEnabled = pkg.customQuoteEnabled;
  }
  return cleaned;
}

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem('eh_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [view, setView] = useState<ActiveView>({ kind: 'tab' });
  const [supplierPortalOpen, setSupplierPortalOpen] = useState(false);
  const [idReuploadOpen, setIdReuploadOpen] = useState(false);
  const [pwaGuideOpen, setPwaGuideOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [guestFavorites, setGuestFavorites] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem('eh_guest_favorites');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string').slice(0, 50)
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('eh_guest_favorites', JSON.stringify(guestFavorites));
    } catch {
      // Ignore storage quota errors
    }
  }, [guestFavorites]);

  const pwa = usePWAInstall();
  const isOnline = useOnlineStatus();

  const handleTriggerInstall = async () => {
    const outcome = await pwa.install();
    if (outcome === 'unavailable') {
      setPwaGuideOpen(true);
    } else if (outcome === 'accepted') {
      showToast('EventHub PH installed to your home screen.');
    }
  };

  // Lifted Explore search & filter state for mobile search-first TopBar
  const [exploreQuery, setExploreQuery] = useState('');
  const [exploreCategory, setExploreCategory] = useState('All');
  const [exploreFilters, setExploreFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [exploreFilterOpen, setExploreFilterOpen] = useState(false);

  // Live Firestore collections (rotated on each refresh & sign-in for supplier fairness)
  const [baseSuppliers, setBaseSuppliers] = useState<Supplier[]>(() =>
    shuffleArray(DEFAULT_SUPPLIERS)
  );
  const [firestoreSuppliers, setFirestoreSuppliers] = useState<Supplier[]>([]);
  const [publicPackages, setPublicPackages] = useState<SupplierPackage[]>([]);
  const [ownerPackages, setOwnerPackages] = useState<SupplierPackage[]>([]);
  const [previewSupplierEdits, setPreviewSupplierEdits] = useState<
    Record<string, Partial<Supplier>>
  >({});
  const [orderedCategories, setOrderedCategories] = useState<string[]>(() =>
    buildShuffledCategories()
  );
  const needsSignInShuffleRef = useRef(false);
  const lastAuthUidRef = useRef<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [supplierBookings, setSupplierBookings] = useState<Booking[]>([]);
  const [previewSupplierBookings, setPreviewSupplierBookings] = useState<Booking[]>([
    {
      id: 'preview_bk_1',
      clientUid: 'preview_client',
      clientName: 'Andrea Reyes',
      supplierId: '1',
      supplierName: 'Salamat Lens',
      supplierOwnerUid: 'system',
      packageIndex: 1,
      packageName: 'Full Day',
      packagePrice: 32000,
      depositAmount: 1600,
      paymentMethod: 'GCash',
      eventDate: 'Dec 18, 2026',
      eventTime: 'Afternoon',
      venue: 'Garden Orchid Hotel, Zamboanga City',
      guests: 140,
      note: 'Church ceremony + sunset garden portraits.',
      status: 'Pending',
      isPast: false,
      reviewed: false,
    },
  ]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [mediaItems, setMediaItems] = useState<SupplierMediaItem[]>([]);
  const [previewMediaItems, setPreviewMediaItems] = useState<SupplierMediaItem[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const loadedMediaSupplierIdsRef = useRef<Set<string>>(new Set());
  const pendingMediaSupplierIdsRef = useRef<Set<string>>(new Set());
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);
  const [supplierChatThreads, setSupplierChatThreads] = useState<ChatThread[]>([]);
  const [previewSupplierThreads, setPreviewSupplierThreads] = useState<ChatThread[]>([
    {
      id: 'preview_thread_1',
      clientUid: 'preview_client',
      clientName: 'Andrea Reyes',
      supplierId: '1',
      supplierName: 'Salamat Lens',
      supplierOwnerUid: 'system',
      lastMessage: 'Hi! Are you still open on Dec 18 afternoon for a 140-pax wedding?',
    },
  ]);
  const [supplierActiveThreadId, setSupplierActiveThreadId] = useState<string | null>(null);
  const [supplierThreadMessages, setSupplierThreadMessages] = useState<ChatMessage[]>([]);
  const [previewSupplierMessages, setPreviewSupplierMessages] = useState<
    Record<string, ChatMessage[]>
  >({
    preview_thread_1: [
      {
        id: 'p_msg_1',
        senderUid: 'preview_client',
        senderRole: 'client',
        clientUid: 'preview_client',
        supplierOwnerUid: 'system',
        text: 'Hi! Are you still open on Dec 18 afternoon for a 140-pax wedding?',
      },
    ],
  });
  const [activeChatMessages, setActiveChatMessages] = useState<ChatMessage[]>([]);
  const [applications, setApplications] = useState<SupplierApplication[]>([]);
  const [previewApplications, setPreviewApplications] = useState<SupplierApplication[]>(
    SAMPLE_ADMIN_APPLICATIONS
  );
  const [reports, setReports] = useState<SupplierReport[]>([]);
  const [previewReports, setPreviewReports] = useState<SupplierReport[]>(SAMPLE_ADMIN_REPORTS);
  const [reportTarget, setReportTarget] = useState<{
    supplierId: string;
    supplierName: string;
    booking?: Booking;
  } | null>(null);
  const [allUsersForAdmin, setAllUsersForAdmin] = useState<UserAccount[]>([]);
  const [idVerificationThread, setIdVerificationThread] = useState<IdVerificationThread | null>(
    null
  );
  const [idVerificationMessages, setIdVerificationMessages] = useState<IdVerificationMessage[]>([]);
  const [adminIdThreads, setAdminIdThreads] = useState<IdVerificationThread[]>([]);
  const [adminActiveIdChatUid, setAdminActiveIdChatUid] = useState<string | null>(null);
  const [adminIdChatMessages, setAdminIdChatMessages] = useState<IdVerificationMessage[]>([]);
  const [commissionRate, setCommissionRate] = useState<number>(10);
  const [ads, setAds] = useState<AdCampaign[]>([]);
  const [previewAds, setPreviewAds] = useState<AdCampaign[]>([
    {
      id: 'preview_ad_1',
      supplierId: '1',
      supplierName: 'Salamat Lens',
      ownerUid: 'system',
      headline: 'Zamboanga Premiere Wedding Cinematography & Drone Coverage',
      budget: 5000,
      paymentMethod: 'GCash',
      depositReference: 'GCASH981273645',
      creatives: ['https://images.unsplash.com/photo-1519741497674-611481863552?w=800'],
      status: 'Approved',
    },
  ]);
  const combinedAds = useMemo(() => [...previewAds, ...ads], [previewAds, ads]);
  const [notifLastReadMs, setNotifLastReadMs] = useState<number>(0);
  const [chatReadTimes, setChatReadTimes] = useState<Record<string, number>>({});
  const [idChatLastReadMs, setIdChatLastReadMs] = useState<number>(0);

  const [showWelcomeSplash, setShowWelcomeSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !sessionStorage.getItem('eh_welcomed');
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState('Sign in to continue');

  const requireAuth = (reason: string) => {
    setAuthModalReason(reason);
    setAuthModalOpen(true);
  };

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('eh_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('eh_theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    if (view.kind === 'chat' || view.kind === 'idSupportChat') return;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [
    view.kind,
    view.kind === 'profile' || view.kind === 'booking' || view.kind === 'bookingDone'
      ? view.supplierId
      : '',
    activeTab,
  ]);

  useEffect(() => {
    try {
      const orientation = (
        window.screen as Screen & {
          orientation?: { lock?: (orientation: string) => Promise<void> };
        }
      )?.orientation;
      orientation?.lock?.('portrait')?.catch(() => {});
    } catch {
      // Ignore on browsers/contexts that disallow orientation locking outside fullscreen/PWA
    }
  }, []);

  const isAdmin = Boolean(
    firebaseUser?.emailVerified &&
      firebaseUser.email &&
      BOOTSTRAP_ADMIN_EMAILS.includes(firebaseUser.email.toLowerCase())
  );

  // Surface redirect auth errors if signInWithRedirect fallback was used
  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname;
        const projectId = auth.app.options.projectId || 'your Firebase project';
        setAuthError(
          `This domain (${host}) is not authorized in Firebase Authentication for "${projectId}". Add it in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code && code !== 'auth/popup-closed-by-user') {
        setAuthError(`Could not complete Google Sign-In (${code}). Please try again.`);
      }
    });
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        needsSignInShuffleRef.current = true;
        lastAuthUidRef.current = null;
      } else if (
        needsSignInShuffleRef.current ||
        (lastAuthUidRef.current && lastAuthUidRef.current !== user.uid)
      ) {
        needsSignInShuffleRef.current = false;
        lastAuthUidRef.current = user.uid;
        setBaseSuppliers(shuffleArray(DEFAULT_SUPPLIERS));
        setOrderedCategories(buildShuffledCategories());
      } else {
        lastAuthUidRef.current = user.uid;
      }

      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        const stored = Number(localStorage.getItem(`eh_notif_read_${user.uid}`) || '0');
        setNotifLastReadMs(Number.isFinite(stored) ? stored : 0);
        const storedIdRead = Number(localStorage.getItem(`eh_id_chat_read_${user.uid}`) || '0');
        setIdChatLastReadMs(Number.isFinite(storedIdRead) ? storedIdRead : 0);
        try {
          const rawChats = localStorage.getItem(`eh_chat_reads_${user.uid}`);
          const parsed = rawChats ? (JSON.parse(rawChats) as Record<string, number>) : {};
          setChatReadTimes(parsed && typeof parsed === 'object' ? parsed : {});
        } catch {
          setChatReadTimes({});
        }
      } else {
        setNotifLastReadMs(0);
        setIdChatLastReadMs(0);
        setChatReadTimes({});
        setIdReuploadOpen(false);
        setUserAccount(null);
        setBookings([]);
        setSupplierBookings([]);
        setFirestoreSuppliers([]);
        setPublicPackages([]);
        setOwnerPackages([]);
        setChatThreads([]);
        setSupplierChatThreads([]);
        setActiveChatMessages([]);
        setSupplierThreadMessages([]);
        setApplications([]);
        setReports([]);
        setReportTarget(null);
        setAllUsersForAdmin([]);
        setIdVerificationThread(null);
        setIdVerificationMessages([]);
        setAdminIdThreads([]);
        setAdminActiveIdChatUid(null);
        setAdminIdChatMessages([]);
        setView((prev) =>
          prev.kind === 'supplierDashboard' || prev.kind === 'adminDashboard'
            ? prev
            : { kind: 'tab' }
        );
        setActiveTab((prev) =>
          prev === 'bookings' || prev === 'messages' || prev === 'notifications' ? 'home' : prev
        );
      }
    });
    return () => unsub();
  }, []);

  // User account listener & initial document creation
  useEffect(() => {
    if (!firebaseUser) return;
    setProfileLoading(true);
    const userRef = doc(db, 'users', firebaseUser.uid);

    const ensureProfile = async () => {
      let localPending: string[] = [];
      try {
        const raw = localStorage.getItem('eh_guest_favorites');
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) {
          localPending = parsed.filter((id): id is string => typeof id === 'string').slice(0, 50);
        }
      } catch {
        localPending = [];
      }

      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          await setDoc(userRef, {
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || 'EventHub User',
            email: firebaseUser.email || '',
            role: 'client',
            termsAccepted: false,
            dob: '',
            idType: 'PhilSys National ID',
            idNoExpiry: false,
            idSubmitted: false,
            idStatus: 'pending',
            favorites: localPending.length > 0 ? localPending : ['1'],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (localPending.length > 0) {
            setGuestFavorites([]);
          }
        } else if (localPending.length > 0) {
          const existingFavs = Array.isArray(snap.data().favorites)
            ? (snap.data().favorites as string[])
            : [];
          const merged = Array.from(new Set([...existingFavs, ...localPending])).slice(0, 50);
          await updateDoc(userRef, {
            favorites: merged,
            updatedAt: serverTimestamp(),
          });
          setGuestFavorites([]);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
      }
    };

    ensureProfile();

    const unsub = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          setUserAccount(snap.data() as UserAccount);
        }
        setProfileLoading(false);
      },
      (err) => {
        setProfileLoading(false);
        handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
      }
    );

    return () => unsub();
  }, [firebaseUser]);

  const isOnboarded = Boolean(firebaseUser && userAccount?.termsAccepted && userAccount?.idSubmitted);

  // Seed starter bookings & chat once for bootstrapped admin on first onboarding
  useEffect(() => {
    if (!firebaseUser || !isOnboarded || !isAdmin) return;
    const seedStarterData = async () => {
      const samplePastId = `starter_past_${firebaseUser.uid}`;
      const sampleUpcomingId = `starter_upcoming_${firebaseUser.uid}`;
      const sampleChatId = `${firebaseUser.uid}_2`;
      try {
        const pastSnap = await getDoc(doc(db, 'bookings', samplePastId));
        if (!pastSnap.exists()) {
          const batch = writeBatch(db);
          batch.set(doc(db, 'bookings', samplePastId), {
            clientUid: firebaseUser.uid,
            clientName: userAccount?.name || firebaseUser.displayName || 'Client',
            supplierId: '1',
            supplierName: 'Salamat Lens',
            supplierOwnerUid: 'system',
            packageIndex: 0,
            packageName: 'Ceremony Only',
            packagePrice: 18000,
            depositAmount: 900,
            paymentMethod: 'GCash',
            eventDate: 'Nov 14, 2026',
            eventTime: 'Afternoon',
            venue: 'Pasonanca Park, Zamboanga City',
            guests: 80,
            note: 'Garden ceremony coverage',
            status: 'Completed',
            isPast: true,
            reviewed: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'bookings', sampleUpcomingId), {
            clientUid: firebaseUser.uid,
            clientName: userAccount?.name || firebaseUser.displayName || 'Client',
            supplierId: '2',
            supplierName: 'Vinta Events Co.',
            supplierOwnerUid: 'system',
            packageIndex: 1,
            packageName: 'Partial Planning',
            packagePrice: 30000,
            depositAmount: 1500,
            paymentMethod: 'Maya',
            eventDate: 'Dec 6, 2026',
            eventTime: 'Morning',
            venue: 'Zamboanga City',
            guests: 120,
            note: 'Timeline coordination',
            status: 'Confirmed',
            isPast: false,
            reviewed: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        }

        const chatSnap = await getDoc(doc(db, 'chats', sampleChatId));
        if (!chatSnap.exists()) {
          const chatBatch = writeBatch(db);
          chatBatch.set(doc(db, 'chats', sampleChatId), {
            clientUid: firebaseUser.uid,
            clientName: userAccount?.name || firebaseUser.displayName || 'Client',
            supplierId: '2',
            supplierName: 'Vinta Events Co.',
            supplierOwnerUid: 'system',
            lastMessage: 'Hi! Happy to help with your Dec 6 timeline.',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          chatBatch.set(doc(db, 'chats', sampleChatId, 'messages', 'starter_msg_1'), {
            senderUid: 'system',
            senderRole: 'supplier',
            clientUid: firebaseUser.uid,
            supplierOwnerUid: 'system',
            text: 'Hi! Happy to help with your Dec 6 timeline.',
            createdAt: serverTimestamp(),
          });
          await chatBatch.commit();
        }

        const commSnap = await getDoc(doc(db, 'platformSettings', 'commission'));
        if (!commSnap.exists()) {
          await setDoc(doc(db, 'platformSettings', 'commission'), {
            commissionRate: 10,
            updatedBy: firebaseUser.uid,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.warn('Starter seed skipped or failed:', err);
      }
    };
    seedStarterData();
  }, [firebaseUser, isOnboarded, isAdmin, userAccount?.name]);

  // Firestore listeners for authenticated, onboarded users
  useEffect(() => {
    if (!firebaseUser || !isOnboarded) return;

    const bookingsQ = query(collection(db, 'bookings'), where('clientUid', '==', firebaseUser.uid));
    const unsubBookings = onSnapshot(
      bookingsQ,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }));
        list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setBookings(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
    );

    const reviewsQ = query(collection(db, 'reviews'), where('isPublic', '==', true));
    const unsubReviews = onSnapshot(
      reviewsQ,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
        list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setReviews(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'reviews')
    );

    const chatsQ = query(collection(db, 'chats'), where('clientUid', '==', firebaseUser.uid));
    const unsubChats = onSnapshot(
      chatsQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatThread, 'id'>),
        }));
        list.sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
        setChatThreads(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'chats')
    );

    const appsSource = isAdmin
      ? collection(db, 'supplierApplications')
      : query(collection(db, 'supplierApplications'), where('applicantUid', '==', firebaseUser.uid));
    const unsubApps = onSnapshot(
      appsSource,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SupplierApplication, 'id'>),
        }));
        list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setApplications(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'supplierApplications')
    );

    const reportsSource = isAdmin
      ? collection(db, 'supplierReports')
      : query(collection(db, 'supplierReports'), where('reporterUid', '==', firebaseUser.uid));
    const unsubReports = onSnapshot(
      reportsSource,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SupplierReport, 'id'>),
        }));
        list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setReports(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'supplierReports')
    );

    const unsubComm = onSnapshot(
      doc(db, 'platformSettings', 'commission'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (typeof data.commissionRate === 'number') {
            setCommissionRate(data.commissionRate);
          }
        }
      },
      (err) => {
        // Commission doc might not exist yet before first admin update; only throw if unexpected
        if (!String(err).includes('not-found')) {
          handleFirestoreError(err, OperationType.GET, 'platformSettings/commission');
        }
      }
    );

    const suppliersQ = query(collection(db, 'suppliers'), where('isActive', '==', true));
    const unsubSuppliers = onSnapshot(
      suppliersQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Supplier, 'id'>),
        }));
        setFirestoreSuppliers(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'suppliers')
    );

    const publicPackagesQ = query(
      collection(db, 'supplierPackages'),
      where('isActive', '==', true)
    );
    const unsubPublicPackages = onSnapshot(
      publicPackagesQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SupplierPackage, 'id'>),
        }));
        setPublicPackages(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'supplierPackages')
    );

    const ownerPackagesQ = isAdmin
      ? collection(db, 'supplierPackages')
      : query(
          collection(db, 'supplierPackages'),
          where('ownerUid', '==', firebaseUser.uid)
        );
    const unsubOwnerPackages = onSnapshot(
      ownerPackagesQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SupplierPackage, 'id'>),
        }));
        setOwnerPackages(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'supplierPackages')
    );

    const supplierBookingsQ = isAdmin
      ? collection(db, 'bookings')
      : query(collection(db, 'bookings'), where('supplierOwnerUid', '==', firebaseUser.uid));
    const unsubSupplierBookings = onSnapshot(
      supplierBookingsQ,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }));
        list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setSupplierBookings(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
    );

    const supplierChatsQ = isAdmin
      ? collection(db, 'chats')
      : query(collection(db, 'chats'), where('supplierOwnerUid', '==', firebaseUser.uid));
    const unsubSupplierChats = onSnapshot(
      supplierChatsQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatThread, 'id'>),
        }));
        list.sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
        setSupplierChatThreads(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'chats')
    );

    const unsubMyIdChat = onSnapshot(
      doc(db, 'idVerificationChats', firebaseUser.uid),
      (snap) => {
        if (snap.exists()) {
          setIdVerificationThread({
            id: snap.id,
            ...(snap.data() as Omit<IdVerificationThread, 'id'>),
          });
        } else {
          setIdVerificationThread(null);
        }
      },
      (err) => {
        if (!String(err).includes('not-found')) {
          handleFirestoreError(err, OperationType.GET, `idVerificationChats/${firebaseUser.uid}`);
        }
      }
    );

    let unsubUsers: (() => void) | undefined;
    let unsubAdminIdChats: (() => void) | undefined;
    if (isAdmin) {
      unsubUsers = onSnapshot(
        collection(db, 'users'),
        (snap) => {
          setAllUsersForAdmin(snap.docs.map((d) => d.data() as UserAccount));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      );
      unsubAdminIdChats = onSnapshot(
        collection(db, 'idVerificationChats'),
        (snap) => {
          const list = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<IdVerificationThread, 'id'>),
          }));
          list.sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
          setAdminIdThreads(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'idVerificationChats')
      );
    }

    const unsubAds = onSnapshot(
      collection(db, 'ads'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdCampaign, 'id'>) }));
        setAds(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'ads')
    );

    return () => {
      unsubBookings();
      unsubReviews();
      unsubChats();
      unsubApps();
      unsubReports();
      unsubComm();
      unsubSuppliers();
      unsubPublicPackages();
      unsubOwnerPackages();
      unsubSupplierBookings();
      unsubSupplierChats();
      unsubMyIdChat();
      unsubAds();
      if (unsubUsers) unsubUsers();
      if (unsubAdminIdChats) unsubAdminIdChats();
    };
  }, [firebaseUser, isOnboarded, isAdmin]);

  // Reset per-session supplierMedia cache on user sign-out / account switch
  useEffect(() => {
    loadedMediaSupplierIdsRef.current.clear();
    pendingMediaSupplierIdsRef.current.clear();
    setMediaItems([]);
  }, [firebaseUser?.uid]);

  // Lazy per-supplier cached fetch for Recent Works & portfolio media (Spark read optimization)
  const loadSupplierMedia = useCallback(
    async (supplierId: string) => {
      if (!firebaseUser || !isOnboarded || !supplierId) return;
      if (
        loadedMediaSupplierIdsRef.current.has(supplierId) ||
        pendingMediaSupplierIdsRef.current.has(supplierId)
      ) {
        return;
      }
      pendingMediaSupplierIdsRef.current.add(supplierId);
      setMediaLoading(true);
      try {
        const mediaQ = query(
          collection(db, 'supplierMedia'),
          where('supplierId', '==', supplierId),
          where('isPublic', '==', true)
        );
        const snap = await getDocs(mediaQ);
        const fetched = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SupplierMediaItem, 'id'>),
        }));
        loadedMediaSupplierIdsRef.current.add(supplierId);
        setMediaItems((prev) => [
          ...prev.filter((item) => item.supplierId !== supplierId),
          ...fetched,
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'supplierMedia');
      } finally {
        pendingMediaSupplierIdsRef.current.delete(supplierId);
        setMediaLoading(false);
      }
    },
    [firebaseUser, isOnboarded]
  );

  // Prefetch media lazily only when opening a supplier's profile or supplier dashboard
  useEffect(() => {
    if (!firebaseUser || !isOnboarded) return;
    if (view.kind === 'profile') {
      loadSupplierMedia(view.supplierId);
    } else if (view.kind === 'supplierDashboard' && !view.previewOnly) {
      const owned = firestoreSuppliers.find((s) => s.ownerUid === firebaseUser.uid);
      if (owned) {
        loadSupplierMedia(owned.id);
      }
    }
  }, [view, firebaseUser, isOnboarded, firestoreSuppliers, loadSupplierMedia]);

  // Active chat messages listener (client side)
  useEffect(() => {
    if (!firebaseUser || view.kind !== 'chat') {
      setActiveChatMessages([]);
      return;
    }
    const threadId = view.threadId || `${firebaseUser.uid}_${view.supplierId}`;
    const msgsQ = collection(db, 'chats', threadId, 'messages');
    const unsub = onSnapshot(
      msgsQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }));
        list.sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
        setActiveChatMessages(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `chats/${threadId}/messages`)
    );
    return () => unsub();
  }, [firebaseUser, view]);

  // Active supplier thread messages listener (SupplierDashboard live mode)
  useEffect(() => {
    if (
      !firebaseUser ||
      view.kind !== 'supplierDashboard' ||
      view.previewOnly ||
      !supplierActiveThreadId
    ) {
      setSupplierThreadMessages([]);
      return;
    }
    const thread = supplierChatThreads.find((t) => t.id === supplierActiveThreadId);
    if (!thread) return;
    const msgsSource = collection(db, 'chats', thread.id, 'messages');
    const unsub = onSnapshot(
      msgsSource,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }));
        list.sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
        setSupplierThreadMessages(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `chats/${thread.id}/messages`)
    );
    return () => unsub();
  }, [firebaseUser, view, supplierActiveThreadId, supplierChatThreads]);

  // Active user ID verification support messages listener
  useEffect(() => {
    if (!firebaseUser || view.kind !== 'idSupportChat') {
      setIdVerificationMessages([]);
      return;
    }
    const msgsQ = query(
      collection(db, 'idVerificationChats', firebaseUser.uid, 'messages'),
      where('userUid', '==', firebaseUser.uid)
    );
    const unsub = onSnapshot(
      msgsQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<IdVerificationMessage, 'id'>),
        }));
        list.sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
        setIdVerificationMessages(list);
      },
      (err) =>
        handleFirestoreError(
          err,
          OperationType.LIST,
          `idVerificationChats/${firebaseUser.uid}/messages`
        )
    );
    return () => unsub();
  }, [firebaseUser, view]);

  // Automatically mark open chat / ID support threads as read while viewing
  useEffect(() => {
    if (!firebaseUser) return;
    if (view.kind === 'chat') {
      const threadId = view.threadId || `${firebaseUser.uid}_${view.supplierId}`;
      const now = Date.now();
      setChatReadTimes((prev) => {
        const next = { ...prev, [threadId]: now };
        try {
          localStorage.setItem(`eh_chat_reads_${firebaseUser.uid}`, JSON.stringify(next));
        } catch {
          // ignore quota issues
        }
        return next;
      });
    } else if (view.kind === 'idSupportChat') {
      const now = Date.now();
      setIdChatLastReadMs(now);
      try {
        localStorage.setItem(`eh_id_chat_read_${firebaseUser.uid}`, String(now));
      } catch {
        // ignore quota issues
      }
    }
  }, [firebaseUser, view, activeChatMessages.length, idVerificationMessages.length]);

  // Active admin ID verification chat messages listener
  useEffect(() => {
    if (
      !firebaseUser ||
      !isAdmin ||
      view.kind !== 'adminDashboard' ||
      view.previewOnly ||
      !adminActiveIdChatUid
    ) {
      setAdminIdChatMessages([]);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'idVerificationChats', adminActiveIdChatUid, 'messages'),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<IdVerificationMessage, 'id'>),
        }));
        list.sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
        setAdminIdChatMessages(list);
      },
      (err) =>
        handleFirestoreError(
          err,
          OperationType.LIST,
          `idVerificationChats/${adminActiveIdChatUid}/messages`
        )
    );
    return () => unsub();
  }, [firebaseUser, isAdmin, view, adminActiveIdChatUid]);

  const favoritesSet = useMemo(
    () => new Set(firebaseUser ? userAccount?.favorites || [] : guestFavorites),
    [firebaseUser, userAccount?.favorites, guestFavorites]
  );

  const reviewsBySupplier = useMemo(() => {
    const map: Record<string, Review[]> = {};
    for (const r of reviews) {
      map[r.supplierId] = map[r.supplierId] || [];
      map[r.supplierId].push(r);
    }
    return map;
  }, [reviews]);

  const reviewsByBookingId = useMemo(() => {
    const map: Record<string, Review> = {};
    for (const r of reviews) {
      map[r.bookingId] = r;
    }
    return map;
  }, [reviews]);

  const getRatingStats = (supplier: Supplier) => {
    const list = reviewsBySupplier[supplier.id] || [];
    if (list.length === 0) {
      return { rating: supplier.rating, reviewCount: supplier.reviewCount };
    }
    const totalSum = supplier.rating * supplier.reviewCount + list.reduce((acc, r) => acc + r.rating, 0);
    const totalCount = supplier.reviewCount + list.length;
    return {
      rating: Math.round((totalSum / totalCount) * 10) / 10,
      reviewCount: totalCount,
    };
  };

  const myApplication = useMemo(() => {
    if (!firebaseUser) return null;
    return applications.find((a) => a.applicantUid === firebaseUser.uid) || null;
  }, [applications, firebaseUser]);

  const notifications = useMemo<NotificationItem[]>(() => {
    if (!firebaseUser || !userAccount) return [];
    const list: NotificationItem[] = [];

    for (const b of bookings) {
      const timeMs = toMillis(b.updatedAt) || toMillis(b.createdAt);
      const statusText =
        b.status === 'Confirmed'
          ? `confirmed your ${b.packageName} booking`
          : b.status === 'Completed'
          ? `marked ${b.packageName} as completed`
          : b.status === 'Declined'
          ? `declined your ${b.packageName} request — deposit refunded`
          : b.status === 'Cancelled'
          ? `booking (${b.packageName}) was cancelled`
          : `received your ${b.packageName} request (5% deposit paid)`;
      list.push({
        id: `bk_${b.id}_${b.status}`,
        kind: 'booking',
        title: `${b.supplierName} · ${b.status}`,
        body: `${b.supplierName} ${statusText} for ${b.eventDate}.`,
        timeMs,
        unread: timeMs > notifLastReadMs,
        target: { type: 'bookings' },
      });
    }

    for (const t of chatThreads) {
      const timeMs = toMillis(t.updatedAt) || toMillis(t.createdAt);
      list.push({
        id: `chat_${t.id}_${timeMs}`,
        kind: 'message',
        title: `Message · ${t.supplierName}`,
        body: t.lastMessage,
        timeMs,
        unread: timeMs > notifLastReadMs,
        target: { type: 'chat', supplierId: t.supplierId, threadId: t.id },
      });
    }

    for (const r of reports) {
      if (r.reporterUid !== firebaseUser.uid) continue;
      const timeMs = toMillis(r.updatedAt) || toMillis(r.createdAt);
      list.push({
        id: `rep_${r.id}_${r.status}`,
        kind: 'report',
        title: `Report on ${r.supplierName} · ${r.status}`,
        body: r.adminNote
          ? `${r.reason} — Moderator note: ${r.adminNote}`
          : `Reason: ${r.reason}`,
        timeMs,
        unread: timeMs > notifLastReadMs,
        target: { type: 'none' },
      });
    }

    if (myApplication) {
      const timeMs = toMillis(myApplication.updatedAt) || toMillis(myApplication.createdAt);
      list.push({
        id: `app_${myApplication.id}_${myApplication.status}`,
        kind: 'application',
        title: `Supplier application · ${myApplication.status}`,
        body: `${myApplication.businessName} (${myApplication.category}) is currently ${myApplication.status.toLowerCase()}.`,
        timeMs,
        unread: timeMs > notifLastReadMs,
        target: { type: 'supplierPortal' },
      });
    }

    if (userAccount.idSubmitted) {
      const timeMs = toMillis(userAccount.updatedAt) || toMillis(userAccount.createdAt);
      const idBody =
        userAccount.idStatus === 'verified'
          ? `Your ${userAccount.idType} has been verified.`
          : userAccount.idStatus === 'rejected'
          ? `Your ${userAccount.idType} could not be verified. Tap to message an admin.`
          : `Your ${userAccount.idType} was submitted and is awaiting verification.`;
      list.push({
        id: `id_${userAccount.uid}_${userAccount.idStatus}`,
        kind: 'id',
        title: `ID verification · ${userAccount.idStatus}`,
        body: idBody,
        timeMs,
        unread: timeMs > notifLastReadMs,
        target:
          userAccount.idStatus === 'verified' && !idVerificationThread
            ? { type: 'none' }
            : { type: 'idSupportChat' },
      });
    }

    if (idVerificationThread) {
      const timeMs =
        toMillis(idVerificationThread.updatedAt) || toMillis(idVerificationThread.createdAt);
      const effectiveIdRead = Math.max(notifLastReadMs, idChatLastReadMs);
      list.push({
        id: `id_msg_${idVerificationThread.userUid}_${timeMs}`,
        kind: 'message',
        title:
          idVerificationThread.lastSenderRole === 'admin'
            ? 'Admin · ID Verification'
            : 'ID Verification Support',
        body: idVerificationThread.lastMessage,
        timeMs,
        unread:
          idVerificationThread.lastSenderRole === 'admin' && timeMs > effectiveIdRead,
        target: { type: 'idSupportChat' },
      });
    }

    list.sort((a, b) => b.timeMs - a.timeMs);
    return list;
  }, [
    firebaseUser,
    userAccount,
    bookings,
    chatThreads,
    reports,
    myApplication,
    idVerificationThread,
    notifLastReadMs,
    idChatLastReadMs,
  ]);

  const packagesBySupplierId = useMemo(() => {
    const byId = new Map<string, Map<string, SupplierPackage>>();
    for (const pkg of [...publicPackages, ...ownerPackages]) {
      if (!pkg.supplierId || !pkg.id) continue;
      let supMap = byId.get(pkg.supplierId);
      if (!supMap) {
        supMap = new Map<string, SupplierPackage>();
        byId.set(pkg.supplierId, supMap);
      }
      supMap.set(pkg.id, pkg);
    }
    return byId;
  }, [publicPackages, ownerPackages]);

  const suppliers = useMemo(() => {
    const firestoreById = new Map<string, Supplier>();
    for (const fsSup of firestoreSuppliers) {
      firestoreById.set(fsSup.id, fsSup);
    }
    const attachPackages = (sup: Supplier): Supplier => {
      const docPkgMap = packagesBySupplierId.get(sup.id);
      if (!docPkgMap || docPkgMap.size === 0) return sup;
      const mergedList = sup.packages.map((p) => {
        if (p.id && docPkgMap.has(p.id)) {
          return { ...p, ...docPkgMap.get(p.id)! };
        }
        return p;
      });
      const existingIds = new Set(mergedList.map((p) => p.id).filter(Boolean));
      for (const [pkgId, pkgDoc] of docPkgMap.entries()) {
        if (!existingIds.has(pkgId)) {
          mergedList.push(pkgDoc);
        }
      }
      return { ...sup, packages: mergedList };
    };

    const mergedBase = baseSuppliers.map((sup) => {
      const live = firestoreById.get(sup.id);
      const edit = previewSupplierEdits[sup.id];
      return attachPackages({ ...sup, ...(live || {}), ...(edit || {}) });
    });
    const extraLive = firestoreSuppliers
      .filter((fsSup) => !baseSuppliers.some((b) => b.id === fsSup.id))
      .map((fsSup) => attachPackages({ ...fsSup, ...(previewSupplierEdits[fsSup.id] || {}) }));
    return [...extraLive, ...mergedBase];
  }, [baseSuppliers, firestoreSuppliers, previewSupplierEdits, packagesBySupplierId]);

  const suppliersById = useMemo(() => {
    const map: Record<string, Supplier> = {};
    for (const sup of suppliers) {
      map[sup.id] = sup;
    }
    return map;
  }, [suppliers]);

  const openReportedSupplierIds = useMemo(() => {
    const set = new Set<string>();
    if (!firebaseUser) return set;
    for (const r of reports) {
      if (
        r.reporterUid === firebaseUser.uid &&
        (r.status === 'Open' || r.status === 'Under Review')
      ) {
        set.add(r.supplierId);
      }
    }
    return set;
  }, [reports, firebaseUser]);

  const openReportedBookingIds = useMemo(() => {
    const set = new Set<string>();
    if (!firebaseUser) return set;
    for (const r of reports) {
      if (
        r.reporterUid === firebaseUser.uid &&
        r.bookingId &&
        (r.status === 'Open' || r.status === 'Under Review')
      ) {
        set.add(r.bookingId);
      }
    }
    return set;
  }, [reports, firebaseUser]);

  const handleOpenReportModal = (target: {
    supplierId: string;
    supplierName: string;
    booking?: Booking;
  }) => {
    if (
      openReportedSupplierIds.has(target.supplierId) ||
      (target.booking && openReportedBookingIds.has(target.booking.id))
    ) {
      showToast('You already have an open report for this supplier.');
      return;
    }
    setReportTarget(target);
  };

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  const unreadChatThreadIds = useMemo(() => {
    const set = new Set<string>();
    for (const t of chatThreads) {
      const threadMs = toMillis(t.updatedAt) || toMillis(t.createdAt);
      const lastRead = chatReadTimes[t.id] || 0;
      if (threadMs <= lastRead) continue;
      if (t.lastSenderRole === 'supplier' || (!t.lastSenderRole && threadMs > notifLastReadMs)) {
        set.add(t.id);
      }
    }
    return set;
  }, [chatThreads, chatReadTimes, notifLastReadMs]);

  const debouncedReadTimerRef = useRef<Record<string, NodeJS.Timeout>>({});

  const markChatThreadRead = (threadId: string) => {
    if (!firebaseUser) return;
    if (debouncedReadTimerRef.current[threadId]) {
      clearTimeout(debouncedReadTimerRef.current[threadId]);
    }
    debouncedReadTimerRef.current[threadId] = setTimeout(() => {
      const now = Date.now();
      setChatReadTimes((prev) => {
        const next = { ...prev, [threadId]: now };
        try {
          localStorage.setItem(`eh_chat_reads_${firebaseUser.uid}`, JSON.stringify(next));
        } catch {
          // ignore quota issues
        }
        return next;
      });
    }, 400);
  };

  const markIdSupportRead = () => {
    if (!firebaseUser) return;
    const now = Date.now();
    setIdChatLastReadMs(now);
    try {
      localStorage.setItem(`eh_id_chat_read_${firebaseUser.uid}`, String(now));
    } catch {
      // ignore quota issues
    }
  };

  const handleMarkNotificationsRead = () => {
    if (!firebaseUser) return;
    const now = Date.now();
    setNotifLastReadMs(now);
    localStorage.setItem(`eh_notif_read_${firebaseUser.uid}`, String(now));
  };

  const isApprovedSupplier = myApplication?.status === 'Approved';
  const isIdVerified = Boolean(userAccount?.idStatus === 'verified' || isAdmin);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    const ua = navigator.userAgent || '';
    const inAppBrowser = /FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|TikTok|musical_ly|Snapchat|; wv\)/i.test(ua);
    if (inAppBrowser) {
      if (/Android/i.test(ua)) {
        const { host, pathname, search } = window.location;
        window.location.href = `intent://${host}${pathname}${search}#Intent;scheme=https;package=com.android.chrome;end`;
      }
      setAuthError('Google sign-in is not allowed inside Facebook or Messenger. Tap the ⋮ or ••• menu and choose "Open in browser", then sign in.');
      return;
    }
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      const msg = err instanceof Error ? err.message : '';
      console.error('Google Sign-In error:', code || msg, err);

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || msg.includes('popup-closed-by-user')) {
        return;
      }

      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        const inIframe = (() => {
          try {
            return window.self !== window.top;
          } catch {
            return true;
          }
        })();
        if (!inIframe) {
          try {
            await signInWithRedirect(auth, googleProvider);
            return;
          } catch (redirectErr) {
            const redirectCode = (redirectErr as { code?: string })?.code || '';
            setAuthError(
              `Could not start Google Sign-In (${redirectCode || 'redirect failed'}). Please allow popups and try again.`
            );
            return;
          }
        }
        setAuthError(
          'Popup was blocked by your browser. Please allow popups for this site or open the app in a new tab to sign in.'
        );
        return;
      }

      if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname;
        const projectId = auth.app.options.projectId || 'your Firebase project';
        setAuthError(
          `This domain (${host}) is not authorized in Firebase Authentication for "${projectId}". Add ${host} under Firebase Console → Authentication → Settings → Authorized domains.`
        );
        return;
      }

      if (code === 'auth/operation-not-allowed') {
        const projectId = auth.app.options.projectId || 'your Firebase project';
        setAuthError(
          `Google Sign-In is disabled in Firebase Console → Authentication → Sign-in method for "${projectId}".`
        );
        return;
      }

      if (code === 'auth/network-request-failed') {
        setAuthError('Network error while contacting Google Sign-In. Check your connection and try again.');
        return;
      }

      setAuthError(
        code
          ? `Could not sign in with Google (${code}). Please try again.`
          : 'Could not sign in with Google. Please allow popups and try again.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('home');
    setView({ kind: 'tab' });
  };

  const handleAcceptTerms = async (dob: string) => {
    if (!firebaseUser) return;
    const path = `users/${firebaseUser.uid}`;
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        termsAccepted: true,
        dob,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSubmitId = async (payload: {
    idType: string;
    idExpiry: string;
    idNoExpiry: boolean;
    idFileName: string;
    idImagePreview: string;
  }) => {
    if (!firebaseUser) return;
    const path = `users/${firebaseUser.uid}`;
    const isReupload = Boolean(userAccount?.idSubmitted);
    const updateData: Record<string, unknown> = {
      idType: payload.idType,
      idExpiry: payload.idExpiry,
      idNoExpiry: payload.idNoExpiry,
      idFileName: payload.idFileName,
      idImagePreview: payload.idImagePreview,
      idSubmitted: true,
      updatedAt: serverTimestamp(),
    };
    if (userAccount?.idStatus === 'rejected') {
      updateData.idStatus = 'pending';
    }
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), updateData);
      if (isReupload && idVerificationThread) {
        await handleSendUserIdSupportMessage("I've uploaded a new copy of my ID for review.");
      }
      showToast(isReupload ? 'New ID photo uploaded for review.' : 'ID submitted. Our team will verify it.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSubmitSelfie = async (payload: { selfieDataUrl: string; selfieFileName: string }) => {
    if (!firebaseUser) return;
    const path = `users/${firebaseUser.uid}`;
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        selfieDataUrl: payload.selfieDataUrl,
        selfieSubmitted: true,
        selfieStatus: 'pending',
        updatedAt: serverTimestamp(),
      });
      showToast('Live selfie verification submitted successfully.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleToggleFavorite = async (supplierId: string) => {
    if (!firebaseUser) {
      setGuestFavorites((prev) => {
        const next = new Set(prev);
        if (next.has(supplierId)) {
          next.delete(supplierId);
        } else {
          next.add(supplierId);
        }
        return Array.from(next).slice(0, 50);
      });
      return;
    }
    if (!userAccount) return;
    const next = new Set(userAccount.favorites || []);
    if (next.has(supplierId)) {
      next.delete(supplierId);
    } else {
      next.add(supplierId);
    }
    const path = `users/${firebaseUser.uid}`;
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        favorites: Array.from(next).slice(0, 50),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleCreateBooking = async (
    supplier: Supplier,
    payload: {
      packageIndex: number;
      eventDate: string;
      eventTime: EventTime;
      venue: string;
      guests: number;
      note: string;
      paymentMethod: PaymentMethod;
      depositReference?: string;
      depositProofImage?: string;
    }
  ) => {
    if (!firebaseUser) {
      requireAuth('Sign in to submit a booking request');
      return;
    }
    if (!userAccount) return;
    if (!isIdVerified) {
      showToast('Please wait for ID verification before sending a booking deposit.');
      return;
    }
    const pkg = supplier.packages[payload.packageIndex];
    if (!pkg) return;
    const maxPerDay = getMaxBookingsPerDay(supplier);
    const activeCountOnDate = bookings.filter(
      (b) =>
        b.supplierId === supplier.id &&
        b.eventDate === payload.eventDate &&
        (b.status === 'Pending' || b.status === 'Confirmed')
    ).length;
    if (activeCountOnDate >= maxPerDay) {
      showToast(
        `${supplier.name} can only accept up to ${maxPerDay} ${
          maxPerDay === 1 ? 'booking' : 'bookings'
        } on ${payload.eventDate}.`
      );
      return;
    }
    const bookingId = `bk_${firebaseUser.uid.slice(0, 8)}_${Date.now()}`;
    const depositAmount = Math.round(pkg.price * 0.05);
    const path = `bookings/${bookingId}`;
    const bookingPayload: Record<string, unknown> = {
      clientUid: firebaseUser.uid,
      clientName: userAccount.name,
      supplierId: supplier.id,
      supplierName: supplier.name,
      supplierOwnerUid: supplier.ownerUid || 'system',
      packageIndex: payload.packageIndex,
      packageName: pkg.name,
      packagePrice: pkg.price,
      depositAmount,
      paymentMethod: payload.paymentMethod,
      eventDate: payload.eventDate,
      eventTime: payload.eventTime,
      venue: payload.venue,
      guests: payload.guests,
      note: payload.note,
      status: 'Pending',
      isPast: false,
      reviewed: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (pkg.id) {
      bookingPayload.packageId = String(pkg.id).slice(0, 128);
    }
    if (pkg.duration) {
      bookingPayload.packageDuration = pkg.duration.slice(0, 80);
    }
    if (Array.isArray(pkg.inclusions) && pkg.inclusions.length > 0) {
      bookingPayload.packageInclusions = pkg.inclusions.slice(0, 30);
    }
    if (
      pkg.eventCategory &&
      VALID_EVENT_CATEGORIES.includes(pkg.eventCategory as EventCategory)
    ) {
      bookingPayload.selectedEventCategory = pkg.eventCategory;
    }
    const cleanRef = payload.depositReference?.trim().slice(0, 60);
    if (cleanRef) {
      bookingPayload.depositReference = cleanRef;
    }
    if (payload.depositProofImage) {
      bookingPayload.depositProofImage = payload.depositProofImage.slice(0, 160000);
    }
    try {
      await setDoc(doc(db, 'bookings', bookingId), bookingPayload);
      setView({ kind: 'bookingDone', supplierId: supplier.id });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleCancelBooking = async (booking: Booking) => {
    if (!firebaseUser) return;
    const path = `bookings/${booking.id}`;
    try {
      await updateDoc(doc(db, 'bookings', booking.id), {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
      showToast('Booking request cancelled.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSubmitReview = async (booking: Booking, rating: number, comment: string) => {
    if (!firebaseUser) {
      requireAuth('Sign in to submit a review');
      return;
    }
    if (!userAccount) return;
    if (booking.status !== 'Completed') {
      showToast('Only completed bookings can be reviewed.');
      return;
    }
    if (booking.reviewed || reviewsByBookingId[booking.id]) {
      showToast('You have already submitted a review for this booking.');
      return;
    }
    const reviewId = `rev_${booking.id}`;
    const path = `reviews/${reviewId}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'reviews', reviewId), {
        supplierId: booking.supplierId,
        bookingId: booking.id,
        clientUid: firebaseUser.uid,
        clientName: userAccount.name,
        eventDate: booking.eventDate,
        rating,
        comment,
        isPublic: true,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'bookings', booking.id), {
        reviewed: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showToast('Thanks! Your review is posted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleSendMessage = async (
    supplier: Supplier,
    text: string,
    imageDataUrl?: string
  ) => {
    if (!firebaseUser) {
      requireAuth('Sign in to message suppliers');
      return;
    }
    if (!userAccount) return;
    const cleanText = text.slice(0, 980);
    const previewSummary = cleanText
      ? imageDataUrl
        ? `📷 ${cleanText}`
        : cleanText
      : '📷 Photo';
    const threadId = `${firebaseUser.uid}_${supplier.id}`;
    const threadRef = doc(db, 'chats', threadId);
    const msgId = `msg_${Date.now()}`;
    try {
      const existing = await getDoc(threadRef);
      const batch = writeBatch(db);
      if (!existing.exists()) {
        batch.set(threadRef, {
          clientUid: firebaseUser.uid,
          clientName: userAccount.name,
          supplierId: supplier.id,
          supplierName: supplier.name,
          supplierOwnerUid: supplier.ownerUid || 'system',
          lastMessage: previewSummary.slice(0, 480),
          lastSenderRole: 'client',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(threadRef, {
          lastMessage: previewSummary.slice(0, 480),
          lastSenderRole: 'client',
          updatedAt: serverTimestamp(),
        });
      }
      const msgPayload: Record<string, unknown> = {
        senderUid: firebaseUser.uid,
        senderRole: 'client',
        clientUid: firebaseUser.uid,
        supplierOwnerUid: supplier.ownerUid || 'system',
        text: cleanText,
        createdAt: serverTimestamp(),
      };
      if (imageDataUrl) {
        msgPayload.imageDataUrl = imageDataUrl.slice(0, 180000);
      }
      batch.set(doc(db, 'chats', threadId, 'messages', msgId), msgPayload);
      await batch.commit();
      markChatThreadRead(threadId);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `chats/${threadId}/messages/${msgId}`);
    }
  };

  const handleSubmitSupplierApplication = async (payload: {
    businessName: string;
    category: string;
    city: string;
    email: string;
    phone: string;
    businessLogo: string;
    coverPhoto: string;
  }) => {
    if (!firebaseUser) return;
    const safeLogo = payload.businessLogo.trim().slice(0, 450000);
    const safeCover = payload.coverPhoto.trim().slice(0, 450000);
    if (safeLogo.length < 10 || safeCover.length < 10) {
      throw new Error('Business Logo and Business Cover Photo are required.');
    }
    const appId = `app_${firebaseUser.uid.slice(0, 10)}_${Date.now()}`;
    try {
      await setDoc(doc(db, 'supplierApplications', appId), {
        applicantUid: firebaseUser.uid,
        businessName: payload.businessName,
        category: payload.category,
        city: payload.city,
        email: payload.email,
        phone: payload.phone,
        businessLogo: safeLogo,
        coverPhoto: safeCover,
        status: 'Pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Supplier application submitted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `supplierApplications/${appId}`);
    }
  };

  const handleReviewApplication = async (
    app: SupplierApplication,
    status: 'Approved' | 'Rejected'
  ) => {
    if (view.kind === 'adminDashboard' && view.previewOnly) {
      setPreviewApplications((prev) =>
        prev.map((item) => (item.id === app.id ? { ...item, status } : item))
      );
      showToast(`${status}. The supplier will be notified.`);
      return;
    }

    if (!isAdmin) return;
    try {
      if (status === 'Approved') {
        const batch = writeBatch(db);
        batch.update(doc(db, 'supplierApplications', app.id), {
          status: 'Approved',
          updatedAt: serverTimestamp(),
        });
        const newSupId = `sup_${app.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
        const joinedLabel = new Date().toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
        });
        batch.set(doc(db, 'suppliers', newSupId), {
          id: newSupId,
          name: app.businessName.trim().slice(0, 120),
          categories: app.category.trim().slice(0, 160),
          city: app.city.trim().slice(0, 120),
          rating: 5.0,
          reviewCount: 0,
          hue: Math.floor(Math.random() * 360),
          bio: `${app.businessName} — verified ${app.category} supplier serving ${app.city} and nearby Zamboanga Peninsula events.`,
          businessCategories: ['Weddings'],
          isFeatured: false,
          joinedLabel,
          completedBookings: 0,
          ...(app.businessLogo?.trim() ? { businessLogo: app.businessLogo.trim().slice(0, 450000) } : {}),
          ...(app.coverPhoto?.trim() ? { coverPhoto: app.coverPhoto.trim().slice(0, 450000) } : {}),
          ownerUid: app.applicantUid,
          isActive: true,
          packages: [
            {
              id: `pkg_${newSupId}_1`,
              name: 'Standard Package',
              eventCategory: 'Weddings',
              price: 15000,
              description: `${app.category} event coverage in ${app.city}. Edit inclusions in Supplier Dashboard.`,
              isActive: true,
            },
          ],
          bookedDays: [],
          blockedDates: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        showToast(`${app.businessName} approved and published to Explore.`);
      } else {
        await updateDoc(doc(db, 'supplierApplications', app.id), {
          status,
          updatedAt: serverTimestamp(),
        });
        showToast(`${status}. The supplier will be notified.`);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `supplierApplications/${app.id}`);
    }
  };

  const handleSupplierUpdateBookingStatus = async (
    booking: Booking,
    status: 'Confirmed' | 'Declined' | 'Completed'
  ) => {
    const targetSupplier = suppliers.find((s) => s.id === booking.supplierId);
    const maxPerDay = targetSupplier
      ? Math.min(MAX_SUPPLIER_BOOKINGS_PER_DAY, getMaxBookingsPerDay(targetSupplier))
      : MAX_SUPPLIER_BOOKINGS_PER_DAY;

    if (view.kind === 'supplierDashboard' && view.previewOnly) {
      if (status === 'Confirmed') {
        const confirmedOnDate = previewSupplierBookings.filter(
          (b) =>
            b.id !== booking.id &&
            b.supplierId === booking.supplierId &&
            b.eventDate === booking.eventDate &&
            (b.status === 'Confirmed' || b.status === 'Completed')
        ).length;
        if (confirmedOnDate >= maxPerDay) {
          showToast(
            `Daily limit reached: suppliers can only accept up to ${maxPerDay} ${
              maxPerDay === 1 ? 'event' : 'events'
            } per day.`
          );
          return;
        }
      }
      setPreviewSupplierBookings((prev) =>
        prev.map((b) =>
          b.id === booking.id
            ? { ...b, status, isPast: status === 'Completed' ? true : b.isPast }
            : b
        )
      );
      showToast(`Booking marked ${status}.`);
      return;
    }

    if (!firebaseUser || (!isApprovedSupplier && !isAdmin)) return;
    if (status === 'Confirmed') {
      const confirmedOnDate = supplierBookings.filter(
        (b) =>
          b.id !== booking.id &&
          b.supplierId === booking.supplierId &&
          b.eventDate === booking.eventDate &&
          (b.status === 'Confirmed' || b.status === 'Completed')
      ).length;
      if (confirmedOnDate >= maxPerDay) {
        showToast(
          `Daily limit reached: suppliers can only accept up to ${maxPerDay} ${
            maxPerDay === 1 ? 'event' : 'events'
          } per day.`
        );
        return;
      }
    }
    try {
      await updateDoc(doc(db, 'bookings', booking.id), {
        status,
        isPast: status === 'Completed' ? true : booking.isPast,
        updatedAt: serverTimestamp(),
      });
      showToast(`Booking marked ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${booking.id}`);
    }
  };

  const handleSendSupplierReply = async (
    thread: ChatThread,
    text: string,
    imageDataUrl?: string
  ) => {
    const cleanText = text.slice(0, 980);
    const previewSummary = cleanText
      ? imageDataUrl
        ? `📷 ${cleanText}`
        : cleanText
      : '📷 Photo';

    if (view.kind === 'supplierDashboard' && view.previewOnly) {
      const msg: ChatMessage = {
        id: `p_msg_${Date.now()}`,
        senderUid: 'system',
        senderRole: 'supplier',
        clientUid: thread.clientUid,
        supplierOwnerUid: thread.supplierOwnerUid,
        text: cleanText,
        ...(imageDataUrl ? { imageDataUrl } : {}),
      };
      setPreviewSupplierMessages((prev) => ({
        ...prev,
        [thread.id]: [...(prev[thread.id] || []), msg],
      }));
      setPreviewSupplierThreads((prev) =>
        prev.map((t) =>
          t.id === thread.id
            ? { ...t, lastMessage: previewSummary.slice(0, 480), lastSenderRole: 'supplier' }
            : t
        )
      );
      return;
    }

    if (!firebaseUser || (!isApprovedSupplier && !isAdmin)) return;
    const msgId = `msg_${Date.now()}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'chats', thread.id), {
        lastMessage: previewSummary.slice(0, 480),
        lastSenderRole: 'supplier',
        updatedAt: serverTimestamp(),
      });
      const msgPayload: Record<string, unknown> = {
        senderUid: firebaseUser.uid,
        senderRole: 'supplier',
        clientUid: thread.clientUid,
        supplierOwnerUid: thread.supplierOwnerUid,
        text: cleanText,
        createdAt: serverTimestamp(),
      };
      if (imageDataUrl) {
        msgPayload.imageDataUrl = imageDataUrl.slice(0, 180000);
      }
      batch.set(doc(db, 'chats', thread.id, 'messages', msgId), msgPayload);
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `chats/${thread.id}/messages/${msgId}`);
    }
  };

  const handleToggleBlockedDate = async (supplier: Supplier, isoDate: string) => {
    const current = new Set(supplier.blockedDates || []);
    if (current.has(isoDate)) {
      current.delete(isoDate);
    } else {
      current.add(isoDate);
    }
    const nextBlocked = Array.from(current).slice(0, 120);

    const isLiveFirestoreDoc = firestoreSuppliers.some((s) => s.id === supplier.id);
    if (
      (view.kind === 'supplierDashboard' && view.previewOnly) ||
      !isLiveFirestoreDoc ||
      !firebaseUser
    ) {
      setPreviewSupplierEdits((prev) => ({
        ...prev,
        [supplier.id]: { ...(prev[supplier.id] || {}), blockedDates: nextBlocked },
      }));
      showToast(current.has(isoDate) ? `Blocked ${isoDate}.` : `Unblocked ${isoDate}.`);
      return;
    }

    try {
      await updateDoc(doc(db, 'suppliers', supplier.id), {
        blockedDates: nextBlocked,
        updatedAt: serverTimestamp(),
      });
      showToast(current.has(isoDate) ? `Blocked ${isoDate}.` : `Unblocked ${isoDate}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `suppliers/${supplier.id}`);
    }
  };

  const handleUpdateBookingCapacity = async (
    supplier: Supplier,
    maxPerDay: 1 | 2,
    doubleBookingNote?: string
  ) => {
    const cleanLimit: 1 | 2 = maxPerDay === 2 ? 2 : 1;
    const allowsDoubleBooking = cleanLimit === 2;
    const cleanNote = (doubleBookingNote ?? supplier.doubleBookingNote ?? '').trim().slice(0, 200);

    const isLiveFirestoreDoc = firestoreSuppliers.some((s) => s.id === supplier.id);
    if (
      (view.kind === 'supplierDashboard' && view.previewOnly) ||
      !isLiveFirestoreDoc ||
      !firebaseUser
    ) {
      setPreviewSupplierEdits((prev) => ({
        ...prev,
        [supplier.id]: {
          ...(prev[supplier.id] || {}),
          allowsDoubleBooking,
          maxBookingsPerDay: cleanLimit,
          doubleBookingNote: allowsDoubleBooking ? cleanNote : '',
        },
      }));
      showToast(
        cleanLimit === 2
          ? 'Updated: accepting up to 2 bookings per day.'
          : 'Updated: accepting 1 booking per day.'
      );
      return;
    }

    try {
      await updateDoc(doc(db, 'suppliers', supplier.id), {
        allowsDoubleBooking,
        maxBookingsPerDay: cleanLimit,
        doubleBookingNote: allowsDoubleBooking ? cleanNote : '',
        updatedAt: serverTimestamp(),
      });
      showToast(
        cleanLimit === 2
          ? 'Updated: accepting up to 2 bookings per day.'
          : 'Updated: accepting 1 booking per day.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `suppliers/${supplier.id}`);
    }
  };

  const handleSaveBranding = async (payload: {
    supplier: Supplier;
    bio: string;
    businessLogo: string;
    coverPhoto: string;
    businessCategories: EventCategory[];
  }) => {
    const { supplier } = payload;
    const safeBio = payload.bio.trim().slice(0, 600) || supplier.bio;
    const safeLogo = payload.businessLogo.trim().slice(0, 450000);
    const safeCover = payload.coverPhoto.trim().slice(0, 450000);
    if (safeLogo.length < 10 || safeCover.length < 10) {
      throw new Error('Both Business Logo and Business Cover Photo are required.');
    }
    const safeCategories = payload.businessCategories
      .filter((c) => VALID_EVENT_CATEGORIES.includes(c))
      .slice(0, 4);

    const isLiveFirestoreDoc = firestoreSuppliers.some((s) => s.id === supplier.id);
    if (
      (view.kind === 'supplierDashboard' && view.previewOnly) ||
      !isLiveFirestoreDoc ||
      !firebaseUser
    ) {
      setPreviewSupplierEdits((prev) => ({
        ...prev,
        [supplier.id]: {
          ...(prev[supplier.id] || {}),
          bio: safeBio,
          businessLogo: safeLogo,
          coverPhoto: safeCover,
          businessCategories: safeCategories,
        },
      }));
      showToast('Business branding updated.');
      return;
    }

    try {
      await updateDoc(doc(db, 'suppliers', supplier.id), {
        bio: safeBio,
        businessLogo: safeLogo,
        coverPhoto: safeCover,
        businessCategories: safeCategories,
        updatedAt: serverTimestamp(),
      });
      showToast('Business branding saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `suppliers/${supplier.id}`);
    }
  };

  const handleSavePackage = async (
    supplier: Supplier,
    pkg: SupplierPackage,
    replaceIndex?: number
  ) => {
    const cleanPkg = sanitizePackage(pkg, supplier.packages.length);
    const currentPackages = supplier.packages.map((p, i) => sanitizePackage(p, i));
    let nextPackages: SupplierPackage[];
    if (
      replaceIndex !== undefined &&
      replaceIndex >= 0 &&
      replaceIndex < currentPackages.length
    ) {
      nextPackages = currentPackages.map((item, i) => (i === replaceIndex ? cleanPkg : item));
    } else {
      nextPackages = [...currentPackages, cleanPkg].slice(0, 50);
    }

    const isLiveFirestoreDoc = firestoreSuppliers.some((s) => s.id === supplier.id);
    if (
      (view.kind === 'supplierDashboard' && view.previewOnly) ||
      !isLiveFirestoreDoc ||
      !firebaseUser
    ) {
      setPreviewSupplierEdits((prev) => ({
        ...prev,
        [supplier.id]: {
          ...(prev[supplier.id] || {}),
          packages: nextPackages,
        },
      }));
      showToast(replaceIndex !== undefined ? 'Package updated.' : 'Package added.');
      return;
    }

    const pkgDocId = cleanPkg.id || `pkg_${Date.now()}`;
    const pkgOwnerUid =
      supplier.ownerUid && supplier.ownerUid !== 'system'
        ? supplier.ownerUid
        : firebaseUser.uid;

    const pkgDocPayload: Record<string, unknown> = {
      id: pkgDocId,
      supplierId: supplier.id,
      ownerUid: pkgOwnerUid,
      name: cleanPkg.name,
      eventCategory: cleanPkg.eventCategory || 'Weddings',
      price: cleanPkg.price,
      description: cleanPkg.description,
      isActive: cleanPkg.isActive !== false,
      updatedAt: serverTimestamp(),
    };
    if (cleanPkg.duration) pkgDocPayload.duration = cleanPkg.duration;
    if (cleanPkg.inclusions) pkgDocPayload.inclusions = cleanPkg.inclusions;
    if (cleanPkg.addons) pkgDocPayload.addons = cleanPkg.addons;
    if (cleanPkg.packageImages) pkgDocPayload.packageImages = cleanPkg.packageImages;
    if (typeof cleanPkg.customQuoteEnabled === 'boolean') {
      pkgDocPayload.customQuoteEnabled = cleanPkg.customQuoteEnabled;
    }

    try {
      const existingPkgSnap = await getDoc(doc(db, 'supplierPackages', pkgDocId));
      const batch = writeBatch(db);
      if (existingPkgSnap.exists()) {
        pkgDocPayload.createdAt = existingPkgSnap.data().createdAt || serverTimestamp();
        batch.update(doc(db, 'supplierPackages', pkgDocId), pkgDocPayload);
      } else {
        pkgDocPayload.createdAt = serverTimestamp();
        batch.set(doc(db, 'supplierPackages', pkgDocId), pkgDocPayload);
      }
      batch.update(doc(db, 'suppliers', supplier.id), {
        packages: nextPackages,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showToast(replaceIndex !== undefined ? 'Package updated.' : 'Package saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `supplierPackages/${pkgDocId}`);
    }
  };

  const handleDuplicatePackage = async (supplier: Supplier, pkg: SupplierPackage) => {
    const copy: SupplierPackage = {
      ...pkg,
      id: `pkg_${Date.now()}`,
      name: `${pkg.name.slice(0, 90)} (Copy)`,
    };
    await handleSavePackage(supplier, copy);
  };

  const handleTogglePackageActive = async (
    supplier: Supplier,
    pkg: SupplierPackage,
    index: number
  ) => {
    await handleSavePackage(
      supplier,
      { ...pkg, isActive: pkg.isActive === false },
      index
    );
  };

  const handleDeletePackage = async (
    supplier: Supplier,
    pkg: SupplierPackage,
    index: number
  ) => {
    if (supplier.packages.length <= 1) {
      showToast('At least one package must remain on your profile.');
      return;
    }
    const nextPackages = supplier.packages
      .filter((_, i) => i !== index)
      .map((p, i) => sanitizePackage(p, i));

    const isLiveFirestoreDoc = firestoreSuppliers.some((s) => s.id === supplier.id);
    if (
      (view.kind === 'supplierDashboard' && view.previewOnly) ||
      !isLiveFirestoreDoc ||
      !firebaseUser
    ) {
      setPreviewSupplierEdits((prev) => ({
        ...prev,
        [supplier.id]: {
          ...(prev[supplier.id] || {}),
          packages: nextPackages,
        },
      }));
      showToast('Package removed.');
      return;
    }

    try {
      await updateDoc(doc(db, 'suppliers', supplier.id), {
        packages: nextPackages,
        updatedAt: serverTimestamp(),
      });
      if (pkg.id && /^[a-zA-Z0-9_-]{1,120}$/.test(pkg.id)) {
        const pkgRef = doc(db, 'supplierPackages', pkg.id);
        const snap = await getDoc(pkgRef);
        if (snap.exists()) {
          await deleteDoc(pkgRef);
        }
      }
      showToast('Package removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `suppliers/${supplier.id}`);
    }
  };

  const handleSubmitReport = async (reason: ReportReason, details: string) => {
    if (!firebaseUser || !userAccount || !reportTarget) return;
    const reportId = `rep_${firebaseUser.uid.slice(0, 8)}_${Date.now()}`;
    const payload: Record<string, unknown> = {
      reporterUid: firebaseUser.uid,
      reporterName:
        (userAccount.name || firebaseUser.displayName || 'EventHub User').trim().slice(0, 120) ||
        'EventHub User',
      reporterEmail: (userAccount.email || firebaseUser.email || '').trim().slice(0, 180),
      supplierId: reportTarget.supplierId,
      supplierName: reportTarget.supplierName.trim().slice(0, 120) || 'Supplier',
      reason,
      details: details.trim().slice(0, 500),
      status: 'Open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (reportTarget.booking?.id) {
      payload.bookingId = reportTarget.booking.id;
      if (reportTarget.booking.eventDate) {
        payload.bookingDate = reportTarget.booking.eventDate.slice(0, 40);
      }
    }

    try {
      await setDoc(doc(db, 'supplierReports', reportId), payload);
      setReportTarget(null);
      showToast('Report submitted. Our team will review it.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `supplierReports/${reportId}`);
    }
  };

  const handleUpdateReportStatus = async (
    report: SupplierReport,
    status: ReportStatus,
    adminNote?: string
  ) => {
    if (view.kind === 'adminDashboard' && view.previewOnly) {
      setPreviewReports((prev) =>
        prev.map((item) =>
          item.id === report.id
            ? {
                ...item,
                status,
                adminNote: typeof adminNote === 'string' ? adminNote : item.adminNote,
              }
            : item
        )
      );
      showToast(`Report marked ${status}.`);
      return;
    }

    if (!isAdmin) return;
    const updatePayload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (typeof adminNote === 'string') {
      updatePayload.adminNote = adminNote.trim().slice(0, 400);
    }
    try {
      await updateDoc(doc(db, 'supplierReports', report.id), updatePayload);
      showToast(`Report marked ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `supplierReports/${report.id}`);
    }
  };

  const handleUpdateCommission = async (rate: number) => {
    if (view.kind === 'adminDashboard' && view.previewOnly) {
      setCommissionRate(rate);
      showToast(`Commission preview updated to ${rate}%.`);
      return;
    }
    if (!firebaseUser || !isAdmin) return;
    try {
      await setDoc(doc(db, 'platformSettings', 'commission'), {
        commissionRate: rate,
        updatedBy: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
      showToast(`Commission rate saved (${rate}%).`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'platformSettings/commission');
    }
  };

  const handleVerifyUserId = async (target: UserAccount, status: 'verified' | 'rejected') => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        idStatus: status,
        updatedAt: serverTimestamp(),
      });
      showToast(`ID marked ${status} for ${target.name}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
    }
  };

  const handleBulkApproveApplications = async (apps: SupplierApplication[]) => {
    if (apps.length === 0) return;
    if (view.kind === 'adminDashboard' && view.previewOnly) {
      const targetIds = new Set(apps.map((a) => a.id));
      setPreviewApplications((prev) =>
        prev.map((item) => (targetIds.has(item.id) ? { ...item, status: 'Approved' } : item))
      );
      showToast(`Approved ${apps.length} supplier application(s).`);
      return;
    }
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      for (const app of apps.slice(0, 200)) {
        batch.update(doc(db, 'supplierApplications', app.id), {
          status: 'Approved',
          updatedAt: serverTimestamp(),
        });
        const newSupId = `sup_${app.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
        const joinedLabel = new Date().toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
        });
        batch.set(doc(db, 'suppliers', newSupId), {
          id: newSupId,
          name: app.businessName.trim().slice(0, 120),
          categories: app.category.trim().slice(0, 160),
          city: app.city.trim().slice(0, 120),
          rating: 5.0,
          reviewCount: 0,
          hue: Math.floor(Math.random() * 360),
          bio: `${app.businessName} — verified ${app.category} supplier serving ${app.city} and nearby Zamboanga Peninsula events.`,
          businessCategories: ['Weddings'],
          isFeatured: false,
          joinedLabel,
          completedBookings: 0,
          ...(app.businessLogo?.trim() ? { businessLogo: app.businessLogo.trim().slice(0, 450000) } : {}),
          ...(app.coverPhoto?.trim() ? { coverPhoto: app.coverPhoto.trim().slice(0, 450000) } : {}),
          ownerUid: app.applicantUid,
          isActive: true,
          packages: [
            {
              id: `pkg_${newSupId}_1`,
              name: 'Standard Package',
              eventCategory: 'Weddings',
              price: 15000,
              description: `${app.category} event coverage in ${app.city}. Edit inclusions in Supplier Dashboard.`,
              isActive: true,
            },
          ],
          bookedDays: [],
          blockedDates: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast(`Approved ${apps.length} supplier application(s).`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'supplierApplications');
    }
  };

  const handleBulkUpdateReports = async (
    targetReports: SupplierReport[],
    status: ReportStatus
  ) => {
    if (targetReports.length === 0) return;
    if (view.kind === 'adminDashboard' && view.previewOnly) {
      const targetIds = new Set(targetReports.map((r) => r.id));
      setPreviewReports((prev) =>
        prev.map((item) => (targetIds.has(item.id) ? { ...item, status } : item))
      );
      showToast(`Updated ${targetReports.length} report(s) to ${status}.`);
      return;
    }
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      for (const rep of targetReports.slice(0, 400)) {
        batch.update(doc(db, 'supplierReports', rep.id), {
          status,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast(`Updated ${targetReports.length} report(s) to ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'supplierReports');
    }
  };

  const handleBulkVerifyUserIds = async (targetUsers: UserAccount[]) => {
    if (!isAdmin || targetUsers.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const u of targetUsers.slice(0, 400)) {
        batch.update(doc(db, 'users', u.uid), {
          idStatus: 'verified',
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast(`Verified ${targetUsers.length} user ID(s).`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'users');
    }
  };

  const handleSendAdminIdMessage = async (targetUser: UserAccount, text: string) => {
    if (!firebaseUser || !isAdmin) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    const threadRef = doc(db, 'idVerificationChats', targetUser.uid);
    const msgId = `idmsg_${Date.now()}`;
    const safeUserName = (targetUser.name || 'EventHub User').trim().slice(0, 120) || 'EventHub User';
    const safeUserEmail = (targetUser.email || '').trim().slice(0, 180);
    const safeAdminName =
      (userAccount?.name || firebaseUser.displayName || 'EventHub Admin').trim().slice(0, 120) ||
      'EventHub Admin';
    try {
      const existing = await getDoc(threadRef);
      const batch = writeBatch(db);
      if (!existing.exists()) {
        batch.set(threadRef, {
          userUid: targetUser.uid,
          userName: safeUserName,
          userEmail: safeUserEmail,
          lastMessage: trimmed.slice(0, 480),
          lastSenderRole: 'admin',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(threadRef, {
          lastMessage: trimmed.slice(0, 480),
          lastSenderRole: 'admin',
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, 'idVerificationChats', targetUser.uid, 'messages', msgId), {
        userUid: targetUser.uid,
        senderUid: firebaseUser.uid,
        senderName: safeAdminName,
        senderRole: 'admin',
        text: trimmed.slice(0, 980),
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.WRITE,
        `idVerificationChats/${targetUser.uid}/messages/${msgId}`
      );
    }
  };

  const handleSendUserIdSupportMessage = async (text: string) => {
    if (!firebaseUser || !userAccount) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    const threadRef = doc(db, 'idVerificationChats', firebaseUser.uid);
    const msgId = `idmsg_${Date.now()}`;
    const safeUserName =
      (userAccount.name || firebaseUser.displayName || 'EventHub User').trim().slice(0, 120) ||
      'EventHub User';
    const safeUserEmail = (userAccount.email || firebaseUser.email || '').trim().slice(0, 180);
    try {
      const existing = await getDoc(threadRef);
      const batch = writeBatch(db);
      if (!existing.exists()) {
        batch.set(threadRef, {
          userUid: firebaseUser.uid,
          userName: safeUserName,
          userEmail: safeUserEmail,
          lastMessage: trimmed.slice(0, 480),
          lastSenderRole: 'user',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(threadRef, {
          lastMessage: trimmed.slice(0, 480),
          lastSenderRole: 'user',
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, 'idVerificationChats', firebaseUser.uid, 'messages', msgId), {
        userUid: firebaseUser.uid,
        senderUid: firebaseUser.uid,
        senderName: safeUserName,
        senderRole: 'user',
        text: trimmed.slice(0, 980),
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.WRITE,
        `idVerificationChats/${firebaseUser.uid}/messages/${msgId}`
      );
    }
  };

  const handleUploadSupplierMedia = async (payload: {
    supplierId: string;
    packageIndex: number;
    mediaType: 'image';
    dataUrl: string;
    eventCategory?: EventCategory;
    imageDescription?: string;
    displayOrder?: number;
    canPersist: boolean;
  }) => {
    const cleanCategory =
      payload.eventCategory && VALID_EVENT_CATEGORIES.includes(payload.eventCategory)
        ? payload.eventCategory
        : undefined;
    const cleanDescription = payload.imageDescription?.trim().slice(0, 200) || undefined;
    const cleanOrder =
      typeof payload.displayOrder === 'number' && payload.displayOrder >= 0
        ? Math.min(10000, Math.round(payload.displayOrder))
        : undefined;

    if (!payload.canPersist || !firebaseUser || (!isAdmin && !isApprovedSupplier)) {
      setPreviewMediaItems((prev) => [
        {
          id: `preview_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          supplierId: payload.supplierId,
          packageIndex: payload.packageIndex,
          mediaType: 'image',
          kind: 'portfolio',
          dataUrl: payload.dataUrl,
          ...(cleanCategory ? { eventCategory: cleanCategory } : {}),
          ...(cleanDescription ? { imageDescription: cleanDescription } : {}),
          ...(cleanOrder !== undefined ? { displayOrder: cleanOrder } : {}),
          uploaderUid: firebaseUser?.uid || 'preview',
        },
        ...prev,
      ]);
      showToast('Media added to portfolio.');
      return;
    }

    const mediaId = `med_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const mediaPayload: Record<string, unknown> = {
      supplierId: payload.supplierId,
      packageIndex: payload.packageIndex,
      mediaType: 'image',
      kind: 'portfolio',
      dataUrl: payload.dataUrl.slice(0, 450000),
      uploaderUid: firebaseUser.uid,
      isPublic: true,
      createdAt: serverTimestamp(),
    };
    if (cleanCategory) mediaPayload.eventCategory = cleanCategory;
    if (cleanDescription) mediaPayload.imageDescription = cleanDescription;
    if (cleanOrder !== undefined) mediaPayload.displayOrder = cleanOrder;

    try {
      await setDoc(doc(db, 'supplierMedia', mediaId), mediaPayload);
      setMediaItems((prev) => [
        {
          id: mediaId,
          supplierId: payload.supplierId,
          packageIndex: payload.packageIndex,
          mediaType: 'image',
          kind: 'portfolio',
          dataUrl: payload.dataUrl.slice(0, 450000),
          ...(cleanCategory ? { eventCategory: cleanCategory } : {}),
          ...(cleanDescription ? { imageDescription: cleanDescription } : {}),
          ...(cleanOrder !== undefined ? { displayOrder: cleanOrder } : {}),
          uploaderUid: firebaseUser.uid,
          createdAt: new Date(),
        },
        ...prev,
      ]);
      showToast('Portfolio media published.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `supplierMedia/${mediaId}`);
    }
  };

  const handleUploadRecentWork = async (payload: {
    supplier: Supplier;
    processed: RecentWorkProcessedImage;
    caption?: string;
    canPersist: boolean;
  }) => {
    const existingForSupplier = [...previewMediaItems, ...mediaItems].filter(
      (m) =>
        m.supplierId === payload.supplier.id &&
        m.kind === 'recentWork' &&
        m.mediaType === 'image'
    );
    if (existingForSupplier.length >= 10) {
      throw new Error('Maximum of 10 Recent Works photos reached.');
    }
    if (
      existingForSupplier.some(
        (m) => m.contentHash && m.contentHash === payload.processed.contentHash
      )
    ) {
      throw new Error(`"${payload.processed.fileName}" is already in your Recent Works gallery.`);
    }

    const usedSlots = new Set<number>(
      existingForSupplier
        .map((m) => m.slot)
        .filter((s): s is number => typeof s === 'number' && s >= 0 && s <= 9)
    );
    let freeSlot = -1;
    for (let s = 0; s <= 9; s++) {
      if (!usedSlots.has(s)) {
        freeSlot = s;
        break;
      }
    }
    if (freeSlot === -1) {
      throw new Error('All 10 Recent Works photo slots are currently in use.');
    }

    const cleanCaption = payload.caption?.trim().slice(0, 200) || undefined;
    const nowMs = Date.now();
    const docId = `${payload.supplier.id}_rw_${freeSlot}`;

    if (!payload.canPersist || !firebaseUser || (!isAdmin && !isApprovedSupplier)) {
      const previewItem: SupplierMediaItem = {
        id: docId,
        supplierId: payload.supplier.id,
        packageIndex: 0,
        mediaType: 'image',
        kind: 'recentWork',
        mimeType: 'image/jpeg',
        dataUrl: payload.processed.fullDataUrl,
        thumbnailUrl: payload.processed.thumbDataUrl,
        fileSizeBytes: payload.processed.fullBytes,
        slot: freeSlot,
        contentHash: payload.processed.contentHash,
        createdAtMs: nowMs,
        ...(cleanCaption ? { imageDescription: cleanCaption } : {}),
        uploaderUid: firebaseUser?.uid || 'preview',
        createdAt: new Date(nowMs),
      };
      setPreviewMediaItems((prev) => [previewItem, ...prev]);
      return;
    }

    const uploaded = await uploadRecentWorkAssets({
      supplierId: payload.supplier.id,
      slot: freeSlot,
      ownerUid: firebaseUser.uid,
      processed: payload.processed,
      canUseStorage: true,
    });

    const record: Record<string, unknown> = {
      supplierId: payload.supplier.id,
      packageIndex: 0,
      mediaType: 'image',
      kind: 'recentWork',
      mimeType: 'image/jpeg',
      dataUrl: uploaded.dataUrl,
      thumbnailUrl: uploaded.thumbnailUrl,
      fileSizeBytes: uploaded.fileSizeBytes,
      slot: freeSlot,
      contentHash: payload.processed.contentHash,
      createdAtMs: nowMs,
      uploaderUid: firebaseUser.uid,
      isPublic: true,
      createdAt: serverTimestamp(),
    };
    if (uploaded.storagePath) record.storagePath = uploaded.storagePath;
    if (uploaded.thumbnailStoragePath) record.thumbnailStoragePath = uploaded.thumbnailStoragePath;
    if (cleanCaption) record.imageDescription = cleanCaption;

    try {
      await setDoc(doc(db, 'supplierMedia', docId), record);
      const savedItem: SupplierMediaItem = {
        id: docId,
        supplierId: payload.supplier.id,
        packageIndex: 0,
        mediaType: 'image',
        kind: 'recentWork',
        mimeType: 'image/jpeg',
        dataUrl: uploaded.dataUrl,
        thumbnailUrl: uploaded.thumbnailUrl,
        storagePath: uploaded.storagePath,
        thumbnailStoragePath: uploaded.thumbnailStoragePath,
        fileSizeBytes: uploaded.fileSizeBytes,
        slot: freeSlot,
        contentHash: payload.processed.contentHash,
        createdAtMs: nowMs,
        ...(cleanCaption ? { imageDescription: cleanCaption } : {}),
        uploaderUid: firebaseUser.uid,
        createdAt: new Date(nowMs),
      };
      setMediaItems((prev) => [savedItem, ...prev.filter((m) => m.id !== docId)]);
    } catch (err) {
      if (uploaded.storedInFirebaseStorage) {
        await deleteRecentWorkAssets({
          storagePath: uploaded.storagePath,
          thumbnailStoragePath: uploaded.thumbnailStoragePath,
        });
      }
      handleFirestoreError(err, OperationType.CREATE, `supplierMedia/${docId}`);
    }
  };

  const handleDeleteRecentWork = async (item: SupplierMediaItem) => {
    const isPreviewItem = previewMediaItems.some((m) => m.id === item.id);
    if (isPreviewItem || (view.kind === 'supplierDashboard' && view.previewOnly) || !firebaseUser) {
      setPreviewMediaItems((prev) => prev.filter((m) => m.id !== item.id));
      showToast('Recent work photo removed.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'supplierMedia', item.id));
      await deleteRecentWorkAssets(item);
      setMediaItems((prev) => prev.filter((m) => m.id !== item.id));
      showToast('Recent work photo deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `supplierMedia/${item.id}`);
    }
  };

  const handleReplaceSupplierMedia = async (mediaId: string, nextDataUrl: string) => {
    const isPreviewItem = previewMediaItems.some((m) => m.id === mediaId);
    if (isPreviewItem || (view.kind === 'supplierDashboard' && view.previewOnly) || !firebaseUser) {
      setPreviewMediaItems((prev) =>
        prev.map((m) => (m.id === mediaId ? { ...m, dataUrl: nextDataUrl } : m))
      );
      showToast('Media replaced.');
      return;
    }
    try {
      await updateDoc(doc(db, 'supplierMedia', mediaId), {
        dataUrl: nextDataUrl.slice(0, 450000),
      });
      setMediaItems((prev) =>
        prev.map((m) => (m.id === mediaId ? { ...m, dataUrl: nextDataUrl.slice(0, 450000) } : m))
      );
      showToast('Portfolio media replaced.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `supplierMedia/${mediaId}`);
    }
  };

  const handleDeleteSupplierMedia = async (mediaId: string) => {
    const isPreviewItem = previewMediaItems.some((m) => m.id === mediaId);
    if (isPreviewItem || (view.kind === 'supplierDashboard' && view.previewOnly) || !firebaseUser) {
      setPreviewMediaItems((prev) => prev.filter((m) => m.id !== mediaId));
      showToast('Media removed.');
      return;
    }
    const targetItem = mediaItems.find((m) => m.id === mediaId);
    try {
      await deleteDoc(doc(db, 'supplierMedia', mediaId));
      if (targetItem) {
        await deleteRecentWorkAssets(targetItem);
      }
      setMediaItems((prev) => prev.filter((m) => m.id !== mediaId));
      showToast('Portfolio media removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `supplierMedia/${mediaId}`);
    }
  };

  const handleReorderSupplierMedia = async (
    mediaId: string,
    swapWithId: string,
    nextOrderA: number,
    nextOrderB: number
  ) => {
    const aIsPreview = previewMediaItems.some((m) => m.id === mediaId);
    const bIsPreview = previewMediaItems.some((m) => m.id === swapWithId);
    if (
      aIsPreview ||
      bIsPreview ||
      (view.kind === 'supplierDashboard' && view.previewOnly) ||
      !firebaseUser
    ) {
      setPreviewMediaItems((prev) =>
        prev.map((m) =>
          m.id === mediaId
            ? { ...m, displayOrder: nextOrderA }
            : m.id === swapWithId
            ? { ...m, displayOrder: nextOrderB }
            : m
        )
      );
      return;
    }
    const safeA = Math.max(0, Math.min(10000, Math.round(nextOrderA)));
    const safeB = Math.max(0, Math.min(10000, Math.round(nextOrderB)));
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'supplierMedia', mediaId), {
        displayOrder: safeA,
      });
      batch.update(doc(db, 'supplierMedia', swapWithId), {
        displayOrder: safeB,
      });
      await batch.commit();
      setMediaItems((prev) =>
        prev.map((m) =>
          m.id === mediaId
            ? { ...m, displayOrder: safeA }
            : m.id === swapWithId
            ? { ...m, displayOrder: safeB }
            : m
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `supplierMedia/${mediaId}`);
    }
  };

  const handleCreateAd = async (payload: {
    supplierId: string;
    supplierName: string;
    headline: string;
    budget: number;
    paymentMethod: PaymentMethod;
    depositReference?: string;
    creatives: string[];
  }) => {
    const adId = `ad_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const previewOnlyMode = !firebaseUser || (!isAdmin && !isApprovedSupplier);
    if (previewOnlyMode) {
      const newAd: AdCampaign = {
        id: adId,
        supplierId: payload.supplierId,
        supplierName: payload.supplierName,
        ownerUid: firebaseUser?.uid || 'preview_user',
        headline: payload.headline,
        budget: payload.budget,
        paymentMethod: payload.paymentMethod,
        depositReference: payload.depositReference,
        creatives: payload.creatives,
        status: 'Pending',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      setPreviewAds((prev) => [newAd, ...prev]);
      showToast('Ad campaign submitted for admin review!');
      return;
    }
    try {
      await setDoc(doc(db, 'ads', adId), {
        supplierId: payload.supplierId,
        supplierName: payload.supplierName,
        ownerUid: firebaseUser.uid,
        headline: payload.headline,
        budget: payload.budget,
        paymentMethod: payload.paymentMethod,
        depositReference: payload.depositReference || '',
        creatives: payload.creatives,
        status: 'Pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Ad campaign submitted for admin review!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `ads/${adId}`);
    }
  };

  const handleReviewAd = async (
    ad: AdCampaign,
    status: 'Approved' | 'Rejected' | 'Active' | 'Completed',
    adminNote?: string
  ) => {
    const previewOnlyMode = !firebaseUser || !isAdmin;
    if (previewOnlyMode) {
      setPreviewAds((prev) =>
        prev.map((a) => (a.id === ad.id ? { ...a, status, adminNote: adminNote || a.adminNote, updatedAt: new Date() } : a))
      );
      showToast(`Ad campaign marked as ${status}`);
      return;
    }
    try {
      await updateDoc(doc(db, 'ads', ad.id), {
        status,
        adminNote: adminNote || '',
        updatedAt: serverTimestamp(),
      });
      showToast(`Ad campaign marked as ${status}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `ads/${ad.id}`);
    }
  };

  const combinedMediaItems = useMemo(
    () => [...previewMediaItems, ...mediaItems],
    [previewMediaItems, mediaItems]
  );

  // Loading state while auth initializes
  if (!authReady || (firebaseUser && profileLoading && !userAccount)) {
    return <LoadingSkeleton />;
  }

  // Prototype or live Supplier Workspace
  if (view.kind === 'supplierDashboard') {
    const myOwnedSupplier =
      (!view.previewOnly &&
        firebaseUser &&
        suppliers.find((s) => s.ownerUid === firebaseUser.uid)) ||
      suppliers.find((s) => s.id === '1') ||
      DEFAULT_SUPPLIERS[0];

    const workspaceBookings = view.previewOnly
      ? previewSupplierBookings
      : isAdmin
      ? supplierBookings
      : supplierBookings.filter((b) => b.supplierId === myOwnedSupplier.id);

    const workspaceThreads = view.previewOnly
      ? previewSupplierThreads
      : isAdmin
      ? supplierChatThreads
      : supplierChatThreads.filter((t) => t.supplierId === myOwnedSupplier.id);

    const workspaceMessages = view.previewOnly
      ? (supplierActiveThreadId && previewSupplierMessages[supplierActiveThreadId]) || []
      : supplierThreadMessages;

    return (
      <div className="min-h-[100dvh] w-full max-w-[430px] mx-auto bg-[var(--eh-bg)] text-[var(--eh-ink)] px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] md:border-x md:border-[var(--eh-glass-border)] md:shadow-2xl relative">
        <SupplierDashboard
          supplier={myOwnedSupplier}
          previewOnly={view.previewOnly}
          mediaItems={combinedMediaItems}
          mediaLoading={mediaLoading}
          incomingBookings={workspaceBookings}
          supplierThreads={workspaceThreads}
          activeThreadId={supplierActiveThreadId}
          activeThreadMessages={workspaceMessages}
          ads={combinedAds}
          onSelectThread={(thread) => setSupplierActiveThreadId(thread ? thread.id : null)}
          onSendSupplierReply={handleSendSupplierReply}
          onUpdateBookingStatus={handleSupplierUpdateBookingStatus}
          onToggleBlockedDate={handleToggleBlockedDate}
          onUpdateBookingCapacity={handleUpdateBookingCapacity}
          onSaveBranding={handleSaveBranding}
          onSavePackage={handleSavePackage}
          onDuplicatePackage={handleDuplicatePackage}
          onTogglePackageActive={handleTogglePackageActive}
          onDeletePackage={handleDeletePackage}
          onUploadMedia={handleUploadSupplierMedia}
          onUploadRecentWork={handleUploadRecentWork}
          onDeleteRecentWork={handleDeleteRecentWork}
          onReplaceMedia={handleReplaceSupplierMedia}
          onDeleteMedia={handleDeleteSupplierMedia}
          onReorderMedia={handleReorderSupplierMedia}
          onCreateAd={handleCreateAd}
          onExit={() => {
            setSupplierActiveThreadId(null);
            setView({ kind: 'tab' });
          }}
        />
        {toast && (
          <div
            role="status"
            className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[398px] text-center z-50 rounded-2xl bg-[var(--eh-card)]/90 text-[var(--eh-ink)] backdrop-blur-[16px] border border-[var(--eh-glass-border-prominent)] px-4 py-2.5 text-sm font-medium shadow-2xl"
          >
            {toast}
          </div>
        )}
      </div>
    );
  }

  if (view.kind === 'adminDashboard') {
    const displayedApps = view.previewOnly
      ? previewApplications
      : applications.length > 0
      ? applications
      : SAMPLE_ADMIN_APPLICATIONS;
    const displayedReports = view.previewOnly ? previewReports : reports;

    return (
      <div className="min-h-[100dvh] w-full max-w-[430px] mx-auto bg-[var(--eh-bg)] text-[var(--eh-ink)] px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] md:border-x md:border-[var(--eh-glass-border)] md:shadow-2xl relative">
        <AdminDashboard
          previewOnly={view.previewOnly}
          applications={displayedApps}
          reports={displayedReports}
          usersPendingId={allUsersForAdmin}
          idThreads={adminIdThreads}
          activeIdChatUserUid={adminActiveIdChatUid}
          activeIdChatMessages={adminIdChatMessages}
          commissionRate={commissionRate}
          ads={combinedAds}
          onReviewApplication={handleReviewApplication}
          onBulkApproveApplications={handleBulkApproveApplications}
          onUpdateReportStatus={handleUpdateReportStatus}
          onBulkUpdateReports={handleBulkUpdateReports}
          onUpdateCommission={handleUpdateCommission}
          onVerifyUserId={handleVerifyUserId}
          onBulkVerifyUserIds={handleBulkVerifyUserIds}
          onSelectIdChatUser={(u) => setAdminActiveIdChatUid(u ? u.uid : null)}
          onSendAdminIdMessage={handleSendAdminIdMessage}
          onReviewAd={handleReviewAd}
          onExit={() => {
            setAdminActiveIdChatUid(null);
            setView({ kind: 'tab' });
          }}
        />
        {toast && (
          <div
            role="status"
            className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[398px] text-center z-50 rounded-2xl bg-[var(--eh-card)]/90 text-[var(--eh-ink)] backdrop-blur-[16px] border border-[var(--eh-glass-border-prominent)] px-4 py-2.5 text-sm font-medium shadow-2xl"
          >
            {toast}
          </div>
        )}
      </div>
    );
  }

  // Welcome splash animation on first session launch
  if (showWelcomeSplash) {
    return (
      <WelcomeSplash
        onComplete={() => {
          sessionStorage.setItem('eh_welcomed', 'true');
          setShowWelcomeSplash(false);
        }}
      />
    );
  }

  // Auth onboarding gate (only for signed-in users who haven't accepted terms, submitted ID, or submitted selfie)
  if (
    firebaseUser &&
    (!userAccount?.termsAccepted || !userAccount?.idSubmitted || !userAccount?.selfieSubmitted)
  ) {
    const step = !userAccount?.termsAccepted
      ? 'terms'
      : !userAccount?.idSubmitted
      ? 'id'
      : 'selfie';
    return (
      <>
        <AuthGate
          step={step}
          userAccount={userAccount}
          authError={authError}
          authBusy={authBusy}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onGoogleSignIn={handleGoogleSignIn}
          onAcceptTerms={handleAcceptTerms}
          onSubmitId={handleSubmitId}
          onSubmitSelfie={handleSubmitSelfie}
          onSignOut={handleSignOut}
          onOpenSupplierPortal={() => setSupplierPortalOpen(true)}
        />
        <SupplierPortalSheet
          open={supplierPortalOpen}
          applicantUid={firebaseUser?.uid}
          userEmail={firebaseUser?.email || ''}
          myApplication={myApplication}
          canSignInToApp={Boolean(firebaseUser)}
          onClose={() => setSupplierPortalOpen(false)}
          onSubmitApplication={handleSubmitSupplierApplication}
          onRequireAuthForApply={() => {
            setSupplierPortalOpen(false);
            showToast('Please sign in with Google first to submit a supplier application.');
          }}
          onEnterSupplierDashboard={(previewOnly) =>
            setView({ kind: 'supplierDashboard', previewOnly })
          }
          onEnterAdminDashboard={(previewOnly) => setView({ kind: 'adminDashboard', previewOnly })}
          isRealAdmin={isAdmin}
        />
        {toast && (
          <div
            role="status"
            className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[398px] text-center z-50 rounded-2xl bg-[var(--eh-ink)] text-[var(--eh-bg)] px-4 py-2.5 text-sm font-medium shadow-lg"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  const effectiveUserAccount: UserAccount = userAccount || {
    uid: 'guest',
    name: 'Guest',
    email: '',
    role: 'client',
    termsAccepted: true,
    dob: '',
    idType: 'PhilSys National ID',
    idNoExpiry: false,
    idSubmitted: true,
    idStatus: 'pending',
    favorites: [],
  };

  const isSupplierViewer = Boolean(
    !isAdmin &&
      (isApprovedSupplier ||
        (firebaseUser && suppliers.some((s) => s.ownerUid === firebaseUser.uid)))
  );

  const shouldHidePricing = (supplier: Supplier) =>
    isSupplierViewer && supplier.ownerUid !== firebaseUser?.uid;

  const activeSupplier =
    view.kind === 'profile' ||
    view.kind === 'booking' ||
    view.kind === 'bookingDone' ||
    view.kind === 'chat'
      ? suppliers.find((s) => s.id === view.supplierId) || suppliers[0]
      : null;

  const exploreActiveFilterCount =
    (exploreCategory !== 'All' ? 1 : 0) +
    (exploreFilters.town !== 'All' ? 1 : 0) +
    (exploreFilters.eventCategory !== 'All' ? 1 : 0) +
    (exploreFilters.minRating > 0 ? 1 : 0) +
    (exploreFilters.eventDate ? 1 : 0) +
    (exploreFilters.sortBy !== 'recommended' ? 1 : 0) +
    (exploreFilters.verifiedOnly ? 1 : 0);

  const hasUnreadIdSupport = Boolean(
    idVerificationThread &&
      idVerificationThread.lastSenderRole === 'admin' &&
      toMillis(idVerificationThread.updatedAt || idVerificationThread.createdAt) >
        Math.max(notifLastReadMs, idChatLastReadMs)
  );

  const unreadMessageCount = unreadChatThreadIds.size + (hasUnreadIdSupport ? 1 : 0);
  const isChatViewport = view.kind === 'chat' || view.kind === 'idSupportChat';

  return (
    <div className="min-h-[100dvh] w-full max-w-[430px] mx-auto bg-[var(--eh-bg)] text-[var(--eh-ink)] flex flex-col md:border-x md:border-[var(--eh-glass-border)] md:shadow-2xl relative">
      <TopBar
        activeTab={activeTab}
        isTabActive={view.kind === 'tab'}
        unreadNotificationCount={unreadNotificationCount}
        onLogoClick={() => {
          if (window.scrollY > 24) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
          }
          if (view.kind !== 'tab' || activeTab !== 'home') {
            setActiveTab('home');
            setView({ kind: 'tab' });
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectTab={(tab) => {
          if ((tab === 'bookings' || tab === 'messages' || tab === 'notifications') && !firebaseUser) {
            requireAuth('Sign in to view your bookings, messages, and alerts');
            return;
          }
          setActiveTab(tab);
          setView({ kind: 'tab' });
        }}
      />

      <OfflineIndicator isOnline={isOnline} />

      <main
        className={
          isChatViewport
            ? 'flex-1 w-full px-4 pt-3 pb-0'
            : 'flex-1 w-full px-4 py-3.5 pb-24'
        }
      >
        {view.kind === 'tab' && activeTab === 'home' && (
          <PWAInstallBanner
            isInstallable={pwa.isInstallable}
            isInstalled={pwa.isInstalled}
            isIOS={pwa.isIOS}
            isAndroid={pwa.isAndroid}
            dismissed={pwa.bannerDismissed}
            onInstall={handleTriggerInstall}
            onDismiss={pwa.dismissBanner}
          />
        )}
        {view.kind === 'profile' && activeSupplier ? (
          <SupplierProfileView
            supplier={activeSupplier}
            isSaved={favoritesSet.has(activeSupplier.id)}
            rating={getRatingStats(activeSupplier).rating}
            reviewCount={getRatingStats(activeSupplier).reviewCount}
            reviews={reviewsBySupplier[activeSupplier.id] || []}
            mediaItems={combinedMediaItems}
            mediaLoading={mediaLoading}
            existingBookings={bookings}
            preferredDateIso={exploreFilters.eventDate || undefined}
            isIdVerified={isIdVerified}
            idStatus={userAccount?.idStatus || 'pending'}
            hasOpenReport={openReportedSupplierIds.has(activeSupplier.id)}
            hidePricing={shouldHidePricing(activeSupplier)}
            onBack={() => setView({ kind: 'tab' })}
            onToggleSave={handleToggleFavorite}
            onEnsureMediaLoaded={loadSupplierMedia}
            onStartBooking={(supplierId, initialPackageIndex, initialEventDate) => {
              if (!firebaseUser) {
                requireAuth('Sign in to send a booking request');
                return;
              }
              setView({ kind: 'booking', supplierId, initialPackageIndex, initialEventDate });
            }}
            onOpenChat={(supplierId, initialDraft) => {
              if (!firebaseUser) {
                requireAuth('Sign in to message suppliers');
                return;
              }
              setView({ kind: 'chat', supplierId, initialDraft });
            }}
            onOpenIdVerification={() => {
              if (!firebaseUser) {
                requireAuth('Sign in to check ID verification');
                return;
              }
              setView({ kind: 'idSupportChat' });
            }}
            onReportSupplier={(supplier) => {
              if (!firebaseUser) {
                requireAuth('Sign in to submit a report');
                return;
              }
              handleOpenReportModal({ supplierId: supplier.id, supplierName: supplier.name });
            }}
          />
        ) : firebaseUser && view.kind === 'booking' && activeSupplier ? (
          <BookingFlowView
            supplier={activeSupplier}
            initialPackageIndex={view.initialPackageIndex}
            initialEventDate={view.initialEventDate || exploreFilters.eventDate || undefined}
            existingBookings={bookings}
            hidePricing={shouldHidePricing(activeSupplier)}
            isIdVerified={isIdVerified}
            idStatus={userAccount?.idStatus || 'pending'}
            onCancel={() => setView({ kind: 'profile', supplierId: activeSupplier.id })}
            onOpenIdVerification={() => setView({ kind: 'idSupportChat' })}
            onOpenChat={() => setView({ kind: 'chat', supplierId: activeSupplier.id })}
            onSubmitBooking={(payload) => handleCreateBooking(activeSupplier, payload)}
          />
        ) : firebaseUser && view.kind === 'bookingDone' && activeSupplier ? (
          <BookingDoneView
            supplier={activeSupplier}
            supplierName={activeSupplier.name}
            onBrowse={() => {
              setActiveTab('home');
              setView({ kind: 'tab' });
            }}
            onViewBookings={() => {
              setActiveTab('bookings');
              setView({ kind: 'tab' });
            }}
          />
        ) : firebaseUser && view.kind === 'chat' && activeSupplier ? (
          <ChatView
            supplier={activeSupplier}
            supplierName={activeSupplier.name}
            messages={activeChatMessages}
            currentUserUid={firebaseUser?.uid || ''}
            initialDraft={view.initialDraft}
            onBack={() => setView({ kind: 'tab' })}
            onSendMessage={(text, imageDataUrl) =>
              handleSendMessage(activeSupplier, text, imageDataUrl)
            }
          />
        ) : firebaseUser && view.kind === 'idSupportChat' ? (
          <IdSupportChatView
            idStatus={userAccount?.idStatus || 'pending'}
            idType={userAccount?.idType || 'PhilSys National ID'}
            messages={idVerificationMessages}
            onBack={() => {
              setActiveTab('messages');
              setView({ kind: 'tab' });
            }}
            onSendMessage={handleSendUserIdSupportMessage}
            onOpenReuploadId={() => setIdReuploadOpen(true)}
          />
        ) : activeTab === 'saved' ? (
          <SavedView
            suppliers={suppliers}
            favorites={favoritesSet}
            reviewsBySupplier={reviewsBySupplier}
            getRatingStats={getRatingStats}
            onOpenSupplier={(supplierId) => setView({ kind: 'profile', supplierId })}
            onToggleFavorite={handleToggleFavorite}
          />
        ) : firebaseUser && activeTab === 'bookings' ? (
          <BookingsView
            bookings={bookings}
            suppliersById={suppliersById}
            reviewsByBookingId={reviewsByBookingId}
            reportedBookingIds={openReportedBookingIds}
            reportedSupplierIds={openReportedSupplierIds}
            onCancelBooking={handleCancelBooking}
            onSubmitReview={handleSubmitReview}
            onOpenChat={(supplierId) => setView({ kind: 'chat', supplierId })}
            onReportSupplier={(booking) =>
              handleOpenReportModal({
                supplierId: booking.supplierId,
                supplierName: booking.supplierName,
                booking,
              })
            }
          />
        ) : firebaseUser && activeTab === 'messages' ? (
          <MessagesView
            threads={chatThreads}
            suppliersById={suppliersById}
            unreadThreadIds={unreadChatThreadIds}
            idSupportThread={idVerificationThread}
            idStatus={userAccount?.idStatus || 'pending'}
            hasUnreadIdSupport={hasUnreadIdSupport}
            onOpenThread={(supplierId, threadId) => {
              markChatThreadRead(threadId);
              setView({ kind: 'chat', supplierId, threadId });
            }}
            onOpenIdSupport={() => {
              markIdSupportRead();
              handleMarkNotificationsRead();
              setView({ kind: 'idSupportChat' });
            }}
          />
        ) : firebaseUser && activeTab === 'notifications' ? (
          <NotificationsView
            items={notifications}
            onMarkAllRead={handleMarkNotificationsRead}
            onSelectNotification={(item) => {
              handleMarkNotificationsRead();
              if (item.target.type === 'bookings') {
                setActiveTab('bookings');
                setView({ kind: 'tab' });
              } else if (item.target.type === 'chat') {
                const threadId =
                  item.target.threadId || `${firebaseUser?.uid || ''}_${item.target.supplierId}`;
                markChatThreadRead(threadId);
                setView({
                  kind: 'chat',
                  supplierId: item.target.supplierId,
                  threadId: item.target.threadId,
                });
              } else if (item.target.type === 'idSupportChat') {
                markIdSupportRead();
                setView({ kind: 'idSupportChat' });
              } else if (item.target.type === 'supplierPortal') {
                setSupplierPortalOpen(true);
              }
            }}
          />
        ) : activeTab === 'me' ? (
          <MeView
            isAuthenticated={Boolean(firebaseUser)}
            userAccount={effectiveUserAccount}
            isAdmin={isAdmin}
            isApprovedSupplier={isApprovedSupplier}
            isDark={isDark}
            savedCount={favoritesSet.size}
            bookingsCount={bookings.length}
            onOpenAuthModal={() => requireAuth('Sign in to manage your account')}
            onSelectTab={(tab) => {
              if ((tab === 'bookings' || tab === 'messages' || tab === 'notifications') && !firebaseUser) {
                requireAuth('Sign in to view your bookings, messages, and alerts');
                return;
              }
              setActiveTab(tab);
              setView({ kind: 'tab' });
            }}
            onToggleTheme={() => setIsDark((d) => !d)}
            onOpenIdReupload={() => setIdReuploadOpen(true)}
            onOpenIdVerificationChat={() => setView({ kind: 'idSupportChat' })}
            onOpenSupplierDashboard={() => {
              if (!firebaseUser) {
                requireAuth('Sign in to access supplier portal');
                return;
              }
              setView({ kind: 'supplierDashboard', previewOnly: false });
            }}
            onOpenAdminDashboard={() => {
              if (!firebaseUser) {
                requireAuth('Sign in to access admin dashboard');
                return;
              }
              setView({ kind: 'adminDashboard', previewOnly: false });
            }}
            onSignOut={handleSignOut}
          />
        ) : (
          <ExploreView
            suppliers={suppliers}
            existingBookings={bookings}
            reviewsBySupplier={reviewsBySupplier}
            mediaItems={combinedMediaItems}
            categories={orderedCategories}
            favorites={favoritesSet}
            ads={combinedAds}
            query={exploreQuery}
            onQueryChange={setExploreQuery}
            filterOpen={exploreFilterOpen}
            onSetFilterOpen={setExploreFilterOpen}
            category={exploreCategory}
            onCategoryChange={setExploreCategory}
            filters={exploreFilters}
            onFiltersChange={setExploreFilters}
            getRatingStats={getRatingStats}
            onOpenSupplier={(supplierId) => setView({ kind: 'profile', supplierId })}
            onToggleFavorite={handleToggleFavorite}
            onOpenSupplierPortal={() => setSupplierPortalOpen(true)}
          />
        )}
      </main>

      {view.kind === 'tab' && (
        <MobileBottomNav
          activeTab={activeTab}
          isTabActive={true}
          unreadMessageCount={unreadMessageCount}
          onSelectTab={(tab) => {
            if ((tab === 'bookings' || tab === 'messages' || tab === 'notifications') && !firebaseUser) {
              requireAuth(
                tab === 'bookings'
                  ? 'Sign in to view your bookings'
                  : tab === 'messages'
                  ? 'Sign in to view your messages'
                  : 'Sign in to view your alerts'
              );
              return;
            }
            if (view.kind === 'tab' && activeTab === tab) {
              window.scrollTo({ top: 0, behavior: 'smooth' });
              return;
            }
            setActiveTab(tab);
            setView({ kind: 'tab' });
          }}
        />
      )}

      <SupplierPortalSheet
        open={supplierPortalOpen}
        applicantUid={firebaseUser?.uid}
        userEmail={userAccount?.email || ''}
        myApplication={myApplication}
        canSignInToApp={Boolean(firebaseUser)}
        onClose={() => setSupplierPortalOpen(false)}
        onSubmitApplication={handleSubmitSupplierApplication}
        onRequireAuthForApply={() => {
          setSupplierPortalOpen(false);
          requireAuth('Sign in to apply as a supplier');
        }}
        onEnterSupplierDashboard={(previewOnly) =>
          setView({ kind: 'supplierDashboard', previewOnly })
        }
        onEnterAdminDashboard={(previewOnly) => setView({ kind: 'adminDashboard', previewOnly })}
        isRealAdmin={isAdmin}
      />

      <ReportSupplierSheet
        open={Boolean(reportTarget)}
        supplierName={reportTarget?.supplierName || ''}
        booking={reportTarget?.booking}
        onClose={() => setReportTarget(null)}
        onSubmit={handleSubmitReport}
      />

      <IdReuploadSheet
        open={idReuploadOpen}
        userAccount={userAccount || { uid: '', name: '', email: '', role: 'client', termsAccepted: false, dob: '', idType: 'PhilSys National ID', idNoExpiry: false, idSubmitted: false, idStatus: 'pending', favorites: [], createdAt: null, updatedAt: null } as UserAccount}
        onClose={() => setIdReuploadOpen(false)}
        onSubmitId={handleSubmitId}
      />

      <PWAInstallGuideSheet
        open={pwaGuideOpen}
        isIOS={pwa.isIOS}
        isAndroid={pwa.isAndroid}
        onClose={() => setPwaGuideOpen(false)}
      />

      <AuthModal
        open={authModalOpen}
        reason={authModalReason}
        authBusy={authBusy}
        authError={authError}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={() => {
          setAuthModalOpen(false);
          handleGoogleSignIn();
        }}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[398px] text-center z-50 rounded-2xl bg-[var(--eh-card)]/90 text-[var(--eh-ink)] backdrop-blur-[16px] border border-[var(--eh-glass-border-prominent)] px-4 py-2.5 text-sm font-medium shadow-2xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
