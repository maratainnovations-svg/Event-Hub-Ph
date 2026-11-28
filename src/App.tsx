import { useEffect, useMemo, useRef, useState } from 'react';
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
  doc,
  getDoc,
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
import { BookingDoneView, BookingFlowView } from './components/BookingFlowView';
import { DEFAULT_FILTERS, ExploreView, type FilterState } from './components/ExploreView';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { MobileBottomNav, TopBar } from './components/Navigation';
import { NotificationsView, type NotificationItem } from './components/NotificationsView';
import { ReportSupplierSheet } from './components/ReportSupplierSheet';
import {
  BookingsView,
  ChatView,
  MessagesView,
  SavedView,
} from './components/SavedBookingsMessages';
import { SupplierDashboard } from './components/SupplierDashboard';
import { SupplierPortalSheet } from './components/SupplierPortalSheet';
import { SupplierProfileView } from './components/SupplierProfileView';
import {
  buildShuffledCategories,
  DEFAULT_SUPPLIERS,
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
  ActiveView,
  AppTab,
  Booking,
  ChatMessage,
  ChatThread,
  EventTime,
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

function toMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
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
  const [toast, setToast] = useState('');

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
  const [commissionRate, setCommissionRate] = useState<number>(10);
  const [notifLastReadMs, setNotifLastReadMs] = useState<number>(0);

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
      } else {
        setNotifLastReadMs(0);
        setUserAccount(null);
        setBookings([]);
        setSupplierBookings([]);
        setFirestoreSuppliers([]);
        setChatThreads([]);
        setSupplierChatThreads([]);
        setActiveChatMessages([]);
        setSupplierThreadMessages([]);
        setApplications([]);
        setReports([]);
        setReportTarget(null);
        setAllUsersForAdmin([]);
        setView((prev) =>
          prev.kind === 'supplierDashboard' || prev.kind === 'adminDashboard'
            ? prev
            : { kind: 'tab' }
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
            favorites: ['1'],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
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

    const mediaQ = query(collection(db, 'supplierMedia'), where('isPublic', '==', true));
    const unsubMedia = onSnapshot(
      mediaQ,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SupplierMediaItem, 'id'>),
        }));
        setMediaItems(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'supplierMedia')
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

    let unsubUsers: (() => void) | undefined;
    if (isAdmin) {
      unsubUsers = onSnapshot(
        collection(db, 'users'),
        (snap) => {
          setAllUsersForAdmin(snap.docs.map((d) => d.data() as UserAccount));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      );
    }

    return () => {
      unsubBookings();
      unsubReviews();
      unsubMedia();
      unsubChats();
      unsubApps();
      unsubReports();
      unsubComm();
      unsubSuppliers();
      unsubSupplierBookings();
      unsubSupplierChats();
      if (unsubUsers) unsubUsers();
    };
  }, [firebaseUser, isOnboarded, isAdmin]);

  // Active chat messages listener (client side)
  useEffect(() => {
    if (!firebaseUser || view.kind !== 'chat') {
      setActiveChatMessages([]);
      return;
    }
    const threadId = view.threadId || `${firebaseUser.uid}_${view.supplierId}`;
    const msgsQ = query(
      collection(db, 'chats', threadId, 'messages'),
      where('clientUid', '==', firebaseUser.uid)
    );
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
    const msgsSource = isAdmin
      ? collection(db, 'chats', thread.id, 'messages')
      : query(
          collection(db, 'chats', thread.id, 'messages'),
          where('supplierOwnerUid', '==', firebaseUser.uid)
        );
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
  }, [firebaseUser, view, supplierActiveThreadId, supplierChatThreads, isAdmin]);

  const favoritesSet = useMemo(
    () => new Set(userAccount?.favorites || []),
    [userAccount?.favorites]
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
          ? `Your ${userAccount.idType} could not be verified. Please contact support.`
          : `Your ${userAccount.idType} was submitted and is awaiting verification.`;
      list.push({
        id: `id_${userAccount.uid}_${userAccount.idStatus}`,
        kind: 'id',
        title: `ID verification · ${userAccount.idStatus}`,
        body: idBody,
        timeMs,
        unread: timeMs > notifLastReadMs,
        target: { type: 'none' },
      });
    }

    list.sort((a, b) => b.timeMs - a.timeMs);
    return list;
  }, [firebaseUser, userAccount, bookings, chatThreads, reports, myApplication, notifLastReadMs]);

  const suppliers = useMemo(() => {
    const firestoreById = new Map<string, Supplier>();
    for (const fsSup of firestoreSuppliers) {
      firestoreById.set(fsSup.id, fsSup);
    }
    const mergedBase = baseSuppliers.map((sup) => {
      const live = firestoreById.get(sup.id);
      const edit = previewSupplierEdits[sup.id];
      return { ...sup, ...(live || {}), ...(edit || {}) };
    });
    const extraLive = firestoreSuppliers
      .filter((fsSup) => !baseSuppliers.some((b) => b.id === fsSup.id))
      .map((fsSup) => ({ ...fsSup, ...(previewSupplierEdits[fsSup.id] || {}) }));
    return [...extraLive, ...mergedBase];
  }, [baseSuppliers, firestoreSuppliers, previewSupplierEdits]);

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

  const handleMarkNotificationsRead = () => {
    if (!firebaseUser) return;
    const now = Date.now();
    setNotifLastReadMs(now);
    localStorage.setItem(`eh_notif_read_${firebaseUser.uid}`, String(now));
  };

  const isApprovedSupplier = myApplication?.status === 'Approved';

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
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        idType: payload.idType,
        idExpiry: payload.idExpiry,
        idNoExpiry: payload.idNoExpiry,
        idFileName: payload.idFileName,
        idImagePreview: payload.idImagePreview,
        idSubmitted: true,
        updatedAt: serverTimestamp(),
      });
      showToast('ID submitted. Our team will verify it.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleToggleFavorite = async (supplierId: string) => {
    if (!firebaseUser || !userAccount) return;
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
    }
  ) => {
    if (!firebaseUser || !userAccount) return;
    const pkg = supplier.packages[payload.packageIndex];
    if (!pkg) return;
    const bookingId = `bk_${firebaseUser.uid.slice(0, 8)}_${Date.now()}`;
    const depositAmount = Math.round(pkg.price * 0.05);
    const path = `bookings/${bookingId}`;
    try {
      await setDoc(doc(db, 'bookings', bookingId), {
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
      });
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
    if (!firebaseUser || !userAccount) return;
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

  const handleSendMessage = async (supplier: Supplier, text: string) => {
    if (!firebaseUser || !userAccount) return;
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
          lastMessage: text.slice(0, 480),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(threadRef, {
          lastMessage: text.slice(0, 480),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, 'chats', threadId, 'messages', msgId), {
        senderUid: firebaseUser.uid,
        senderRole: 'client',
        clientUid: firebaseUser.uid,
        supplierOwnerUid: supplier.ownerUid || 'system',
        text: text.slice(0, 980),
        createdAt: serverTimestamp(),
      });
      await batch.commit();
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
  }) => {
    if (!firebaseUser) return;
    const appId = `app_${firebaseUser.uid.slice(0, 10)}_${Date.now()}`;
    try {
      await setDoc(doc(db, 'supplierApplications', appId), {
        applicantUid: firebaseUser.uid,
        businessName: payload.businessName,
        category: payload.category,
        city: payload.city,
        email: payload.email,
        phone: payload.phone,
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
        batch.set(doc(db, 'suppliers', newSupId), {
          id: newSupId,
          name: app.businessName.trim().slice(0, 120),
          categories: app.category.trim().slice(0, 160),
          city: app.city.trim().slice(0, 120),
          rating: 5.0,
          reviewCount: 0,
          hue: Math.floor(Math.random() * 360),
          bio: `${app.businessName} — verified ${app.category} supplier serving ${app.city} and nearby Zamboanga Peninsula events.`,
          ownerUid: app.applicantUid,
          isActive: true,
          packages: [
            {
              name: 'Standard Package',
              price: 15000,
              description: `${app.category} event coverage in ${app.city}. Edit inclusions in Supplier Dashboard.`,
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
    if (view.kind === 'supplierDashboard' && view.previewOnly) {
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

  const handleSendSupplierReply = async (thread: ChatThread, text: string) => {
    if (view.kind === 'supplierDashboard' && view.previewOnly) {
      const msg: ChatMessage = {
        id: `p_msg_${Date.now()}`,
        senderUid: 'system',
        senderRole: 'supplier',
        clientUid: thread.clientUid,
        supplierOwnerUid: thread.supplierOwnerUid,
        text,
      };
      setPreviewSupplierMessages((prev) => ({
        ...prev,
        [thread.id]: [...(prev[thread.id] || []), msg],
      }));
      setPreviewSupplierThreads((prev) =>
        prev.map((t) => (t.id === thread.id ? { ...t, lastMessage: text } : t))
      );
      return;
    }

    if (!firebaseUser || (!isApprovedSupplier && !isAdmin)) return;
    const msgId = `msg_${Date.now()}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'chats', thread.id), {
        lastMessage: text.slice(0, 480),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'chats', thread.id, 'messages', msgId), {
        senderUid: firebaseUser.uid,
        senderRole: 'supplier',
        clientUid: thread.clientUid,
        supplierOwnerUid: thread.supplierOwnerUid,
        text: text.slice(0, 980),
        createdAt: serverTimestamp(),
      });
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

  const handleSaveListingDetails = async (
    supplier: Supplier,
    bio: string,
    packages: SupplierPackage[]
  ) => {
    const safeBio = bio.trim().slice(0, 600) || supplier.bio;
    const safePackages = packages
      .filter((p) => p.name.trim().length > 0 && p.price > 0)
      .slice(0, 10);
    if (safePackages.length === 0) return;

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
          packages: safePackages,
        },
      }));
      showToast('Packages & bio updated.');
      return;
    }

    try {
      await updateDoc(doc(db, 'suppliers', supplier.id), {
        bio: safeBio,
        packages: safePackages,
        updatedAt: serverTimestamp(),
      });
      showToast('Packages & bio saved to Firestore.');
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

  const handleUploadSupplierMedia = async (payload: {
    supplierId: string;
    packageIndex: number;
    mediaType: 'image' | 'video';
    dataUrl: string;
    canPersist: boolean;
  }) => {
    if (!payload.canPersist || !firebaseUser || (!isAdmin && !isApprovedSupplier)) {
      setPreviewMediaItems((prev) => [
        {
          id: `preview_${Date.now()}`,
          supplierId: payload.supplierId,
          packageIndex: payload.packageIndex,
          mediaType: payload.mediaType,
          dataUrl: payload.dataUrl,
          uploaderUid: firebaseUser?.uid || 'preview',
        },
        ...prev,
      ]);
      showToast('Media added to preview.');
      return;
    }

    const mediaId = `med_${Date.now()}`;
    try {
      await setDoc(doc(db, 'supplierMedia', mediaId), {
        supplierId: payload.supplierId,
        packageIndex: payload.packageIndex,
        mediaType: payload.mediaType,
        dataUrl: payload.dataUrl,
        uploaderUid: firebaseUser.uid,
        isPublic: true,
        createdAt: serverTimestamp(),
      });
      showToast('Package media published.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `supplierMedia/${mediaId}`);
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
          incomingBookings={workspaceBookings}
          supplierThreads={workspaceThreads}
          activeThreadId={supplierActiveThreadId}
          activeThreadMessages={workspaceMessages}
          onSelectThread={(thread) => setSupplierActiveThreadId(thread ? thread.id : null)}
          onSendSupplierReply={handleSendSupplierReply}
          onUpdateBookingStatus={handleSupplierUpdateBookingStatus}
          onToggleBlockedDate={handleToggleBlockedDate}
          onSaveListingDetails={handleSaveListingDetails}
          onUploadMedia={handleUploadSupplierMedia}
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
          commissionRate={commissionRate}
          onReviewApplication={handleReviewApplication}
          onUpdateReportStatus={handleUpdateReportStatus}
          onUpdateCommission={handleUpdateCommission}
          onVerifyUserId={handleVerifyUserId}
          onExit={() => setView({ kind: 'tab' })}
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

  // Auth / Terms / ID Verification onboarding gate
  if (!firebaseUser || !userAccount?.termsAccepted || !userAccount?.idSubmitted) {
    const step = !firebaseUser ? 'gate' : !userAccount?.termsAccepted ? 'terms' : 'id';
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
          onSignOut={handleSignOut}
          onOpenSupplierPortal={() => setSupplierPortalOpen(true)}
        />
        <SupplierPortalSheet
          open={supplierPortalOpen}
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
    (!isSupplierViewer && exploreFilters.priceRange !== 'all' ? 1 : 0) +
    (exploreFilters.minRating > 0 ? 1 : 0) +
    (exploreFilters.eventDate ? 1 : 0) +
    (exploreFilters.sortBy !== 'recommended' &&
    !(
      isSupplierViewer &&
      (exploreFilters.sortBy === 'price_asc' || exploreFilters.sortBy === 'price_desc')
    )
      ? 1
      : 0) +
    (exploreFilters.verifiedOnly ? 1 : 0);

  return (
    <div className="min-h-[100dvh] w-full max-w-[430px] mx-auto bg-[var(--eh-bg)] text-[var(--eh-ink)] flex flex-col md:border-x md:border-[var(--eh-glass-border)] md:shadow-2xl relative">
      <TopBar
        activeTab={activeTab}
        isTabActive={view.kind === 'tab'}
        userAccount={userAccount}
        isAdmin={isAdmin}
        isApprovedSupplier={isApprovedSupplier}
        isDark={isDark}
        unreadMessageCount={chatThreads.length}
        searchQuery={exploreQuery}
        activeFilterCount={exploreActiveFilterCount}
        onSearchChange={setExploreQuery}
        onOpenFilters={() => setExploreFilterOpen(true)}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setView({ kind: 'tab' });
        }}
        onToggleTheme={() => setIsDark((d) => !d)}
        onOpenSupplierPortal={() => setSupplierPortalOpen(true)}
        onOpenSupplierDashboard={() => setView({ kind: 'supplierDashboard', previewOnly: false })}
        onOpenAdminDashboard={() => setView({ kind: 'adminDashboard', previewOnly: false })}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 w-full px-4 py-3.5 pb-24">
        {view.kind === 'profile' && activeSupplier ? (
          <SupplierProfileView
            supplier={activeSupplier}
            isSaved={favoritesSet.has(activeSupplier.id)}
            rating={getRatingStats(activeSupplier).rating}
            reviewCount={getRatingStats(activeSupplier).reviewCount}
            reviews={reviewsBySupplier[activeSupplier.id] || []}
            mediaItems={combinedMediaItems}
            hasOpenReport={openReportedSupplierIds.has(activeSupplier.id)}
            hidePricing={shouldHidePricing(activeSupplier)}
            onBack={() => setView({ kind: 'tab' })}
            onToggleSave={handleToggleFavorite}
            onStartBooking={(supplierId, initialPackageIndex) =>
              setView({ kind: 'booking', supplierId, initialPackageIndex })
            }
            onOpenChat={(supplierId) => setView({ kind: 'chat', supplierId })}
            onReportSupplier={(supplier) =>
              handleOpenReportModal({ supplierId: supplier.id, supplierName: supplier.name })
            }
          />
        ) : view.kind === 'booking' && activeSupplier ? (
          <BookingFlowView
            supplier={activeSupplier}
            initialPackageIndex={view.initialPackageIndex}
            existingBookings={bookings}
            hidePricing={shouldHidePricing(activeSupplier)}
            onCancel={() => setView({ kind: 'profile', supplierId: activeSupplier.id })}
            onSubmitBooking={(payload) => handleCreateBooking(activeSupplier, payload)}
          />
        ) : view.kind === 'bookingDone' && activeSupplier ? (
          <BookingDoneView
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
        ) : view.kind === 'chat' && activeSupplier ? (
          <ChatView
            supplierName={activeSupplier.name}
            messages={activeChatMessages}
            currentUserUid={firebaseUser.uid}
            onBack={() => setView({ kind: 'tab' })}
            onSendMessage={(text) => handleSendMessage(activeSupplier, text)}
          />
        ) : activeTab === 'saved' ? (
          <SavedView
            suppliers={suppliers}
            favorites={favoritesSet}
            getRatingStats={getRatingStats}
            shouldHidePricing={shouldHidePricing}
            onOpenSupplier={(supplierId) => setView({ kind: 'profile', supplierId })}
            onToggleFavorite={handleToggleFavorite}
          />
        ) : activeTab === 'bookings' ? (
          <BookingsView
            bookings={bookings}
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
        ) : activeTab === 'messages' ? (
          <MessagesView
            threads={chatThreads}
            onOpenThread={(supplierId, threadId) => setView({ kind: 'chat', supplierId, threadId })}
          />
        ) : activeTab === 'notifications' ? (
          <NotificationsView
            items={notifications}
            onMarkAllRead={handleMarkNotificationsRead}
            onSelectNotification={(item) => {
              handleMarkNotificationsRead();
              if (item.target.type === 'bookings') {
                setActiveTab('bookings');
                setView({ kind: 'tab' });
              } else if (item.target.type === 'chat') {
                setView({
                  kind: 'chat',
                  supplierId: item.target.supplierId,
                  threadId: item.target.threadId,
                });
              } else if (item.target.type === 'supplierPortal') {
                setSupplierPortalOpen(true);
              }
            }}
          />
        ) : (
          <ExploreView
            suppliers={suppliers}
            existingBookings={bookings}
            categories={orderedCategories}
            favorites={favoritesSet}
            isSupplierViewer={isSupplierViewer}
            shouldHidePricing={shouldHidePricing}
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
          unreadMessageCount={chatThreads.length}
          unreadNotificationCount={unreadNotificationCount}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            setView({ kind: 'tab' });
          }}
        />
      )}

      <SupplierPortalSheet
        open={supplierPortalOpen}
        userEmail={userAccount.email}
        myApplication={myApplication}
        canSignInToApp={true}
        onClose={() => setSupplierPortalOpen(false)}
        onSubmitApplication={handleSubmitSupplierApplication}
        onRequireAuthForApply={() => {}}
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
