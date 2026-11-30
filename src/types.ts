export type UserRole = 'client' | 'supplier' | 'admin';
export type IdStatus = 'pending' | 'verified' | 'rejected';
export type BookingStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Declined' | 'Cancelled';
export type EventTime = 'Morning' | 'Afternoon' | 'Evening';
export type PaymentMethod = 'GCash' | 'Maya' | 'Credit or debit card';
export type ApplicationStatus = 'Pending' | 'Approved' | 'Rejected';
export type ReportReason =
  | 'No-show or unresponsive'
  | 'Misleading package or pricing'
  | 'Requested off-platform payment'
  | 'Unprofessional conduct'
  | 'Deposit or refund issue'
  | 'Other';
export type ReportStatus = 'Open' | 'Under Review' | 'Resolved' | 'Dismissed';

export interface UserAccount {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  termsAccepted: boolean;
  dob: string;
  idType: string;
  idExpiry?: string;
  idNoExpiry: boolean;
  idFileName?: string;
  idImagePreview?: string;
  idSubmitted: boolean;
  idStatus: IdStatus;
  selfieSubmitted?: boolean;
  selfieStatus?: IdStatus;
  selfieDataUrl?: string;
  selfieStoragePath?: string;
  adminReviewNote?: string;
  favorites: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type EventCategory = 'Weddings' | 'Birthdays' | 'Debut' | 'Baptism';

export interface PackageAddon {
  name: string;
  price: number;
}

export interface SupplierPackage {
  id?: string;
  supplierId?: string;
  ownerUid?: string;
  name: string;
  price: number;
  description: string;
  eventCategory?: EventCategory;
  inclusions?: string[];
  duration?: string;
  packageImages?: string[];
  addons?: PackageAddon[];
  customQuoteEnabled?: boolean;
  isActive?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Supplier {
  id: string;
  name: string;
  categories: string;
  city: string;
  rating: number;
  reviewCount: number;
  hue: number;
  bio: string;
  imageUrl?: string;
  ownerUid: string;
  isActive: boolean;
  packages: SupplierPackage[];
  bookedDays: number[];
  blockedDates?: string[];
  allowsDoubleBooking?: boolean;
  maxBookingsPerDay?: number;
  doubleBookingNote?: string;
  responseRate?: number;
  replySpeedLabel?: string;
  joinedLabel?: string;
  completedBookings?: number;
  businessLogo?: string;
  coverPhoto?: string;
  businessCategories?: EventCategory[];
  satisfactionPercentage?: number | null;
  isFeatured?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupplierMediaItem {
  id: string;
  supplierId: string;
  packageIndex: number;
  mediaType: 'image' | 'video';
  kind?: 'recentWork' | 'portfolio';
  mimeType?: 'image/jpeg';
  dataUrl: string;
  thumbnailUrl?: string;
  storagePath?: string;
  thumbnailStoragePath?: string;
  fileSizeBytes?: number;
  slot?: number;
  contentHash?: string;
  createdAtMs?: number;
  label?: string;
  eventCategory?: EventCategory;
  displayOrder?: number;
  imageDescription?: string;
  uploaderUid: string;
  createdAt?: unknown;
}

export interface Booking {
  id: string;
  clientUid: string;
  clientName: string;
  supplierId: string;
  supplierName: string;
  supplierOwnerUid: string;
  packageIndex: number;
  packageId?: string;
  packageName: string;
  packagePrice: number;
  packageDuration?: string;
  packageInclusions?: string[];
  selectedEventCategory?: EventCategory;
  depositAmount: number;
  paymentMethod: PaymentMethod;
  depositReference?: string;
  depositProofImage?: string;
  eventDate: string;
  eventTime: EventTime;
  venue?: string;
  guests?: number;
  note?: string;
  status: BookingStatus;
  isPast: boolean;
  reviewed: boolean;
  isDoubleBooking?: boolean;
  slotNumber?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  supplierId: string;
  bookingId: string;
  clientUid: string;
  clientName: string;
  eventDate: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface ChatThread {
  id: string;
  clientUid: string;
  clientName: string;
  supplierId: string;
  supplierName: string;
  supplierOwnerUid: string;
  lastMessage: string;
  lastSenderRole?: 'client' | 'supplier';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  senderUid: string;
  senderRole: 'client' | 'supplier';
  clientUid: string;
  supplierOwnerUid: string;
  text: string;
  imageDataUrl?: string;
  createdAt?: unknown;
}

export interface SupplierApplication {
  id: string;
  applicantUid: string;
  businessName: string;
  category: string;
  city: string;
  email: string;
  phone: string;
  businessLogo?: string;
  coverPhoto?: string;
  status: ApplicationStatus;
  submittedLabel?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupplierReport {
  id: string;
  reporterUid: string;
  reporterName: string;
  reporterEmail: string;
  supplierId: string;
  supplierName: string;
  bookingId?: string;
  bookingDate?: string;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  adminNote?: string;
  createdLabel?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlatformSetting {
  commissionRate: number;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface IdVerificationThread {
  id: string;
  userUid: string;
  userName: string;
  userEmail: string;
  lastMessage: string;
  lastSenderRole: 'admin' | 'user';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface IdVerificationMessage {
  id: string;
  userUid: string;
  senderUid: string;
  senderName: string;
  senderRole: 'admin' | 'user';
  text: string;
  createdAt?: unknown;
}

export type AdStatus = 'Pending' | 'Approved' | 'Rejected' | 'Active' | 'Completed';

export interface AdCampaign {
  id: string;
  supplierId: string;
  supplierName: string;
  ownerUid: string;
  headline: string;
  budget: number;
  paymentMethod: PaymentMethod;
  depositReference?: string;
  creatives: string[]; // 1 to 5 JPEG pictures
  status: AdStatus;
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}


export type AppTab = 'home' | 'saved' | 'bookings' | 'messages' | 'notifications' | 'me';
export type ActiveView =
  | { kind: 'tab' }
  | { kind: 'profile'; supplierId: string }
  | { kind: 'booking'; supplierId: string; initialPackageIndex?: number; initialEventDate?: string }
  | { kind: 'bookingDone'; supplierId: string }
  | { kind: 'chat'; supplierId: string; threadId?: string; initialDraft?: string }
  | { kind: 'idSupportChat' }
  | { kind: 'supplierDashboard'; previewOnly: boolean }
  | { kind: 'adminDashboard'; previewOnly: boolean };
