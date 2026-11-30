import { useState, useRef, useEffect, type ChangeEvent } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Flag,
  ImagePlus,
  MessageSquare,
  Send,
  ShieldCheck,
  Star,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { formatPhp } from '../data/suppliers';
import type {
  Booking,
  ChatMessage,
  ChatThread,
  IdStatus,
  IdVerificationMessage,
  IdVerificationThread,
  Review,
  Supplier,
} from '../types';
import { formatBubbleTime, formatShortTime } from '../utils/formatTime';
import { triggerHaptic } from '../utils/haptics';
import { compressImageFile } from '../utils/imageCompress';
import { SpringSheet } from './SpringSheet';
import { SupplierCard } from './SupplierCard';
import { SupplierLogoAvatar } from './SupplierLogoAvatar';

interface SavedViewProps {
  suppliers: Supplier[];
  favorites: Set<string>;
  reviewsBySupplier?: Record<string, Review[]>;
  getRatingStats: (supplier: Supplier) => { rating: number; reviewCount: number };
  onOpenSupplier: (supplierId: string) => void;
  onToggleFavorite: (supplierId: string) => void;
}

export function SavedView({
  suppliers,
  favorites,
  reviewsBySupplier,
  getRatingStats,
  onOpenSupplier,
  onToggleFavorite,
}: SavedViewProps) {
  const savedList = suppliers.filter((s) => favorites.has(s.id));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-[var(--eh-ink)]">Saved</h1>
      {savedList.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {savedList.map((supplier) => {
            const stats = getRatingStats(supplier);
            return (
              <SupplierCard
                key={supplier.id}
                supplier={supplier}
                isSaved={true}
                rating={stats.rating}
                reviewCount={stats.reviewCount}
                reviews={reviewsBySupplier?.[supplier.id] || []}
                onOpen={onOpenSupplier}
                onToggleSave={onToggleFavorite}
              />
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-8 text-center">
          <p className="text-sm text-[var(--eh-mute)]">
            Tap the heart on a supplier to save it here.
          </p>
        </div>
      )}
    </div>
  );
}

interface BookingsViewProps {
  bookings: Booking[];
  suppliersById?: Record<string, Supplier>;
  reviewsByBookingId: Record<string, Review>;
  reportedBookingIds?: Set<string>;
  reportedSupplierIds?: Set<string>;
  onCancelBooking: (booking: Booking) => Promise<void>;
  onSubmitReview: (booking: Booking, rating: number, comment: string) => Promise<void>;
  onOpenChat: (supplierId: string) => void;
  onReportSupplier: (booking: Booking) => void;
}

function getEventCountdownLabel(booking: Booking): string | null {
  if (booking.isPast || booking.status === 'Cancelled' || booking.status === 'Declined' || booking.status === 'Completed') {
    return null;
  }
  const parsed = Date.parse(booking.eventDate);
  if (Number.isNaN(parsed)) return null;
  const target = new Date(parsed);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  const diffDays = Math.round((targetStart - todayStart) / 86400000);
  if (diffDays < 0) return 'Event date passed';
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  return `In ${diffDays} days`;
}

function StatusLabel({ status }: { status: Booking['status'] }) {
  if (status === 'Confirmed' || status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--eh-ok)] shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>{status}</span>
      </span>
    );
  }
  if (status === 'Declined' || status === 'Cancelled') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--eh-brand)] shrink-0">
        <XCircle className="w-3.5 h-3.5" />
        <span>{status}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--eh-sun)] shrink-0">
      <Clock className="w-3.5 h-3.5" />
      <span>{status}</span>
    </span>
  );
}

const ORDER_STAGES = ['Requested', 'Deposit Paid', 'Confirmed', 'Event Day', 'Completed'] as const;

function BookingStepper({ status }: { status: Booking['status'] }) {
  if (status === 'Cancelled' || status === 'Declined') {
    return (
      <div className="rounded-xl bg-[var(--eh-bg)] border border-[var(--eh-line)] px-3 py-2 text-xs text-[var(--eh-mute)] flex items-center justify-between gap-2">
        <span>
          {status === 'Cancelled'
            ? 'Booking cancelled · Request closed'
            : 'Declined by supplier · Full deposit refunded'}
        </span>
      </div>
    );
  }

  const activeStageIndex = status === 'Completed' ? 4 : status === 'Confirmed' ? 2 : 1;

  return (
    <div className="pt-1 pb-0.5" aria-label={`Order progress: ${ORDER_STAGES[activeStageIndex]}`}>
      <div className="grid grid-cols-5 gap-0.5 items-start">
        {ORDER_STAGES.map((stage, idx) => {
          const done = idx <= activeStageIndex;
          const current = idx === activeStageIndex;
          return (
            <div key={stage} className="flex flex-col items-center text-center gap-1">
              <div className="flex items-center w-full">
                <span
                  className={`h-0.5 flex-1 ${
                    idx === 0
                      ? 'bg-transparent'
                      : idx <= activeStageIndex
                      ? 'bg-[var(--eh-ok)]'
                      : 'bg-[var(--eh-line)]'
                  }`}
                />
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                    done
                      ? 'bg-[var(--eh-ok)] text-white'
                      : 'bg-[var(--eh-bg)] border border-[var(--eh-line)] text-[var(--eh-mute)]'
                  } ${current ? 'ring-2 ring-[var(--eh-ok)]/25' : ''}`}
                >
                  {done ? <Check className="w-3 h-3" strokeWidth={3} /> : idx + 1}
                </span>
                <span
                  className={`h-0.5 flex-1 ${
                    idx === ORDER_STAGES.length - 1
                      ? 'bg-transparent'
                      : idx < activeStageIndex
                      ? 'bg-[var(--eh-ok)]'
                      : 'bg-[var(--eh-line)]'
                  }`}
                />
              </div>
              <span
                className={`text-[10px] leading-tight ${
                  done ? 'font-semibold text-[var(--eh-ink)]' : 'text-[var(--eh-mute)]'
                }`}
              >
                {stage}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BookingsView({
  bookings,
  suppliersById,
  reviewsByBookingId,
  reportedBookingIds,
  reportedSupplierIds,
  onCancelBooking,
  onSubmitReview,
  onOpenChat,
  onReportSupplier,
}: BookingsViewProps) {
  const [bookingTab, setBookingTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming');
  const [ratingTarget, setRatingTarget] = useState<Booking | null>(null);
  const [voucherTarget, setVoucherTarget] = useState<Booking | null>(null);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const upcomingBookings = bookings.filter(
    (b) => (b.status === 'Pending' || b.status === 'Confirmed') && !b.isPast
  );
  const pastBookings = bookings.filter(
    (b) => (b.status === 'Completed' || b.isPast) && b.status !== 'Cancelled' && b.status !== 'Declined'
  );
  const cancelledBookings = bookings.filter(
    (b) => b.status === 'Cancelled' || b.status === 'Declined'
  );

  const displayedBookings =
    bookingTab === 'upcoming'
      ? upcomingBookings
      : bookingTab === 'past'
      ? pastBookings
      : cancelledBookings;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-[var(--eh-ink)]">Bookings</h1>

      {bookings.length > 0 && (
        <div role="tablist" aria-label="Booking status tabs" className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'upcoming', label: 'Upcoming', count: upcomingBookings.length },
              { id: 'past', label: 'Past', count: pastBookings.length },
              { id: 'cancelled', label: 'Cancelled', count: cancelledBookings.length },
            ] as const
          ).map((t) => {
            const active = bookingTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  triggerHaptic(6);
                  setBookingTab(t.id);
                }}
                className={`min-h-[44px] px-2.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                  active
                    ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
                    : 'bg-[var(--eh-card)]/75 text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
                }`}
              >
                {t.label} ({t.count})
              </button>
            );
          })}
        </div>
      )}

      {displayedBookings.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {displayedBookings.map((booking) => {
            const existingReview = reviewsByBookingId[booking.id];
            const canRate =
              booking.status === 'Completed' &&
              !booking.reviewed &&
              !existingReview;
            const canCancel = booking.status === 'Pending' || booking.status === 'Confirmed';
            const countdown = getEventCountdownLabel(booking);
            const alreadyReported =
              Boolean(reportedBookingIds?.has(booking.id)) ||
              Boolean(reportedSupplierIds?.has(booking.supplierId));

            return (
              <article
                key={booking.id}
                className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-4 space-y-3.5 flex flex-col justify-between shadow-md shadow-black/10"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SupplierLogoAvatar
                        supplier={suppliersById?.[booking.supplierId]}
                        fallbackName={booking.supplierName}
                        sizeClass="w-10 h-10"
                        roundedClass="rounded-xl"
                      />
                      <h2 className="text-base font-bold text-[var(--eh-ink)] leading-snug truncate">
                        {booking.supplierName}
                      </h2>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(6);
                          setVoucherTarget(booking);
                        }}
                        className="min-h-[44px] px-3 rounded-xl border border-[var(--eh-glass-border-prominent)] bg-[var(--eh-bg)]/60 text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] cursor-pointer"
                      >
                        Voucher
                      </button>
                      <StatusLabel status={booking.status} />
                    </div>
                  </div>

                  <BookingStepper status={booking.status} />

                  <div className="space-y-1 text-sm">
                    <p className="text-[var(--eh-mute)] tabular-nums">
                      {booking.packageName} · {formatPhp(booking.packagePrice)}
                      {booking.selectedEventCategory ? ` · ${booking.selectedEventCategory}` : ''}
                    </p>
                    {booking.packageDuration && (
                      <p className="text-xs text-[var(--eh-mute)]">
                        Duration: {booking.packageDuration}
                      </p>
                    )}
                    <p className="text-[var(--eh-mute)] tabular-nums">
                      Deposit: {formatPhp(booking.depositAmount)} via {booking.paymentMethod}
                      {booking.depositReference ? ` · Ref: ${booking.depositReference}` : ''}
                    </p>
                    {booking.depositProofImage && (
                      <p className="text-xs text-[var(--eh-ok)] font-medium">
                        Receipt screenshot attached
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <p className="text-[var(--eh-ink)] font-medium">
                        {booking.eventDate} · {booking.eventTime}
                        {booking.venue ? ` · ${booking.venue}` : ''}
                      </p>
                      {countdown && (
                        <span className="inline-flex items-center rounded-md border border-[var(--eh-brand)]/35 bg-[var(--eh-brand)]/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--eh-brand)] tabular-nums">
                          {countdown}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--eh-line)] space-y-2.5">
                  {existingReview ? (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-[var(--eh-sun)]">
                          {'★'.repeat(existingReview.rating)}
                          {'☆'.repeat(5 - existingReview.rating)}
                        </span>
                        <span className="text-[var(--eh-mute)]">Your rating</span>
                      </div>
                      {existingReview.comment && (
                        <p className="text-sm text-[var(--eh-mute)]">{existingReview.comment}</p>
                      )}
                    </div>
                  ) : booking.reviewed ? (
                    <p className="text-sm text-[var(--eh-mute)]">Review submitted. Thank you!</p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(6);
                        onOpenChat(booking.supplierId);
                      }}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-mute)] active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[var(--eh-brand)]" />
                      <span>Chat supplier</span>
                    </button>

                    <button
                      type="button"
                      disabled={alreadyReported}
                      onClick={() => {
                        triggerHaptic(6);
                        onReportSupplier(booking);
                      }}
                      className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                        alreadyReported
                          ? 'border-[var(--eh-brand)]/40 bg-[var(--eh-brand)]/10 text-[var(--eh-brand)] cursor-default'
                          : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-mute)] hover:border-[var(--eh-brand)] hover:text-[var(--eh-brand)] active:scale-[0.98] cursor-pointer'
                      }`}
                    >
                      <Flag className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{alreadyReported ? 'Reported' : 'Report'}</span>
                    </button>

                    {canRate && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(8);
                          setRatingTarget(booking);
                          setStars(0);
                          setComment('');
                        }}
                        className="flex-1 min-h-[44px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-xs px-4 py-2 active:scale-[0.98] transition-all cursor-pointer"
                      >
                        Rate service
                      </button>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(8);
                          onCancelBooking(booking);
                        }}
                        className="ml-auto min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--eh-line)] text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] hover:text-[var(--eh-brand)] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Cancel request
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-8 text-center">
          <p className="text-sm text-[var(--eh-mute)]">
            {bookings.length === 0
              ? 'No bookings yet. Find a supplier and send your first request.'
              : `No ${bookingTab} bookings right now.`}
          </p>
        </div>
      )}

      {/* Spring Rate Supplier Sheet */}
      <SpringSheet
        open={Boolean(ratingTarget)}
        onClose={() => setRatingTarget(null)}
        title={ratingTarget ? `Rate ${ratingTarget.supplierName}` : 'Rate supplier'}
      >
        {ratingTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--eh-mute)]">
              How was the service for your event on {ratingTarget.eventDate}?
            </p>

            <div className="flex items-center gap-1" role="group" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    setStars(n);
                  }}
                  aria-label={`${n} star${n > 1 ? 's' : ''}`}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                >
                  <Star
                    className={`w-8 h-8 ${
                      n <= stars
                        ? 'text-[var(--eh-sun)] fill-[var(--eh-sun)]'
                        : 'text-[var(--eh-line)]'
                    }`}
                  />
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell others about your experience (optional)"
              className="w-full rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
            />

            <button
              type="button"
              disabled={!stars || submitting}
              onClick={async () => {
                if (!stars) return;
                triggerHaptic(10);
                setSubmitting(true);
                try {
                  await onSubmitReview(ratingTarget, stars, comment.trim());
                  setRatingTarget(null);
                } finally {
                  setSubmitting(false);
                }
              }}
              className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit review'}
            </button>
          </div>
        )}
      </SpringSheet>

      {/* Spring Booking Voucher Sheet */}
      <SpringSheet
        open={Boolean(voucherTarget)}
        onClose={() => setVoucherTarget(null)}
        title="Official Booking Voucher"
      >
        {voucherTarget && (
          <div className="space-y-4 text-sm">
            <div className="rounded-2xl border border-[var(--eh-glass-border-prominent)] bg-[var(--eh-bg)]/80 p-5 space-y-3.5 shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--eh-glass-border)] pb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <SupplierLogoAvatar
                    supplier={suppliersById?.[voucherTarget.supplierId]}
                    fallbackName={voucherTarget.supplierName}
                    sizeClass="w-11 h-11"
                    roundedClass="rounded-xl"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[var(--eh-brand)] tracking-wider uppercase truncate">
                      EventHub PH · Zamboanga Peninsula
                    </p>
                    <h3 className="text-base font-bold text-[var(--eh-ink)] mt-0.5 truncate">
                      {voucherTarget.supplierName}
                    </h3>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-[var(--eh-card)] border border-[var(--eh-glass-border-prominent)] flex items-center justify-center font-mono text-xs font-bold text-[var(--eh-ink)] shrink-0">
                  QR
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[var(--eh-mute)] block">Booking Reference</span>
                  <span className="font-mono font-semibold text-[var(--eh-ink)]">{voucherTarget.id}</span>
                </div>
                <div>
                  <span className="text-[var(--eh-mute)] block">Status</span>
                  <span className="font-semibold text-[var(--eh-ok)]">{voucherTarget.status}</span>
                </div>
                <div>
                  <span className="text-[var(--eh-mute)] block">Event Date & Time</span>
                  <span className="font-semibold text-[var(--eh-ink)]">
                    {voucherTarget.eventDate} ({voucherTarget.eventTime})
                  </span>
                </div>
                <div>
                  <span className="text-[var(--eh-mute)] block">Venue / Town</span>
                  <span className="font-semibold text-[var(--eh-ink)]">
                    {voucherTarget.venue || 'Zamboanga Peninsula'}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--eh-glass-border)] space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--eh-mute)]">Package</span>
                  <span className="font-semibold text-[var(--eh-ink)]">{voucherTarget.packageName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--eh-mute)]">Total Package Price</span>
                  <span className="font-semibold tabular-nums text-[var(--eh-ink)]">
                    {formatPhp(voucherTarget.packagePrice)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--eh-mute)]">5% Date-Lock Deposit Paid</span>
                  <span className="font-semibold tabular-nums text-[var(--eh-ok)]">
                    {formatPhp(voucherTarget.depositAmount)} ({voucherTarget.paymentMethod})
                  </span>
                </div>
                {voucherTarget.depositReference && (
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--eh-mute)]">Payment Reference</span>
                    <span className="font-mono font-semibold text-[var(--eh-ink)]">
                      {voucherTarget.depositReference}
                    </span>
                  </div>
                )}
              </div>

              {voucherTarget.depositProofImage && (
                <div className="pt-2 border-t border-[var(--eh-glass-border)] space-y-1.5">
                  <span className="text-[11px] text-[var(--eh-mute)] block">Deposit Receipt</span>
                  <img
                    src={voucherTarget.depositProofImage}
                    alt="Deposit receipt"
                    className="w-full max-h-36 object-contain rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)]"
                  />
                </div>
              )}

              <p className="text-[11px] text-[var(--eh-mute)] pt-2 leading-relaxed border-t border-[var(--eh-glass-border)]">
                This voucher guarantees date reservation security under EventHub PH decline protection terms. Present this QR ref or code to {voucherTarget.supplierName} on event day.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  window.print();
                }}
                className="flex-1 min-h-[44px] rounded-xl border border-[var(--eh-glass-border-prominent)] bg-[var(--eh-card)]/75 text-[var(--eh-ink)] font-semibold text-sm px-4 py-2.5 active:scale-[0.98] transition-transform cursor-pointer"
              >
                Print voucher
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  setVoucherTarget(null);
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 active:scale-[0.98] transition-all cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </SpringSheet>
    </div>
  );
}

interface MessagesViewProps {
  threads: ChatThread[];
  suppliersById?: Record<string, Supplier>;
  unreadThreadIds?: Set<string>;
  idSupportThread?: IdVerificationThread | null;
  idStatus?: IdStatus;
  hasUnreadIdSupport?: boolean;
  onOpenThread: (supplierId: string, threadId: string) => void;
  onOpenIdSupport?: () => void;
}

export function MessagesView({
  threads,
  suppliersById,
  unreadThreadIds,
  idSupportThread,
  idStatus,
  hasUnreadIdSupport = false,
  onOpenThread,
  onOpenIdSupport,
}: MessagesViewProps) {
  const showIdSupportCard = Boolean(
    onOpenIdSupport && (idSupportThread || idStatus === 'pending' || idStatus === 'rejected')
  );
  const idTimeLabel = formatShortTime(idSupportThread?.updatedAt);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-[var(--eh-ink)]">Messages</h1>

      {showIdSupportCard && onOpenIdSupport && (
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onOpenIdSupport();
          }}
          className={`w-full text-left rounded-2xl border p-4 backdrop-blur-[16px] active:scale-[0.99] transition-all cursor-pointer shadow-md shadow-black/10 ${
            hasUnreadIdSupport
              ? 'border-[var(--eh-brand)]/60 bg-[var(--eh-card)]/85'
              : 'border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[var(--eh-brand)]/10 text-[var(--eh-brand)] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[var(--eh-ink)] truncate">
                  Admin · ID Verification
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {idTimeLabel && (
                <span className="text-[11px] text-[var(--eh-mute)] tabular-nums">
                  {idTimeLabel}
                </span>
              )}
              {idStatus && (
                <span
                  className={`text-[11px] font-semibold capitalize px-2 py-0.5 rounded-md border ${
                    idStatus === 'verified'
                      ? 'border-[var(--eh-ok)]/30 bg-[var(--eh-ok)]/10 text-[var(--eh-ok)]'
                      : idStatus === 'rejected'
                      ? 'border-[var(--eh-brand)]/30 bg-[var(--eh-brand)]/10 text-[var(--eh-brand)]'
                      : 'border-[var(--eh-sun)]/35 bg-[var(--eh-sun)]/10 text-[var(--eh-sun)]'
                  }`}
                >
                  {idStatus}
                </span>
              )}
              {hasUnreadIdSupport && (
                <span aria-label="Unread admin message" className="w-2.5 h-2.5 rounded-full bg-[var(--eh-brand)]" />
              )}
            </div>
          </div>
          <p
            className={`text-sm mt-1.5 line-clamp-2 ${
              hasUnreadIdSupport ? 'text-[var(--eh-ink)] font-medium' : 'text-[var(--eh-mute)]'
            }`}
          >
            {idSupportThread?.lastMessage ||
              (idStatus === 'rejected'
                ? 'Your ID needs attention. Tap to message an administrator or re-upload.'
                : 'Your ID is awaiting review. Tap to message an administrator.')}
          </p>
        </button>
      )}

      {threads.length > 0 ? (
        <div className="space-y-3">
          {threads.map((thread) => {
            const isUnread = Boolean(unreadThreadIds?.has(thread.id));
            const timeLabel = formatShortTime(thread.updatedAt || thread.createdAt);
            return (
              <button
                key={thread.id}
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  onOpenThread(thread.supplierId, thread.id);
                }}
                className={`w-full text-left rounded-2xl border backdrop-blur-[16px] p-4 active:scale-[0.99] transition-all cursor-pointer shadow-md shadow-black/10 flex items-center gap-3 ${
                  isUnread
                    ? 'border-[var(--eh-brand)]/55 bg-[var(--eh-card)]/85'
                    : 'border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 hover:border-[var(--eh-glass-border-hover)]'
                }`}
              >
                <SupplierLogoAvatar
                  supplier={suppliersById?.[thread.supplierId]}
                  fallbackName={thread.supplierName}
                  sizeClass="w-11 h-11"
                  roundedClass="rounded-xl"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-[var(--eh-ink)] truncate">
                      {thread.supplierName}
                    </h2>
                    <div className="flex items-center gap-2 shrink-0">
                      {timeLabel && (
                        <span className="text-[11px] text-[var(--eh-mute)] tabular-nums">
                          {timeLabel}
                        </span>
                      )}
                      {isUnread && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--eh-brand)] px-2 py-0.5 text-[10px] font-bold text-white">
                          New
                        </span>
                      )}
                    </div>
                  </div>
                  <p
                    className={`text-sm mt-1 line-clamp-1 ${
                      isUnread ? 'text-[var(--eh-ink)] font-medium' : 'text-[var(--eh-mute)]'
                    }`}
                  >
                    {thread.lastMessage}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      ) : !showIdSupportCard ? (
        <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-8 text-center shadow-lg shadow-black/10">
          <p className="text-sm text-[var(--eh-mute)]">Message a supplier from their profile.</p>
        </div>
      ) : null}
    </div>
  );
}

interface ChatViewProps {
  supplier?: Pick<Supplier, 'name' | 'businessLogo' | 'hue'> | null;
  supplierName: string;
  messages: ChatMessage[];
  currentUserUid: string;
  initialDraft?: string;
  onBack: () => void;
  onSendMessage: (text: string, imageDataUrl?: string) => Promise<void>;
}

export function ChatView({
  supplier,
  supplierName,
  messages,
  currentUserUid,
  initialDraft,
  onBack,
  onSendMessage,
}: ChatViewProps) {
  const [draft, setDraft] = useState(initialDraft || '');
  const [attachedImage, setAttachedImage] = useState<string>('');
  const [attachError, setAttachError] = useState<string>('');
  const [sending, setSending] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialDraft) {
      setDraft(initialDraft);
    }
  }, [initialDraft]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  const handleImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachError('');
    try {
      const compressed = await compressImageFile(file, 800, 150000);
      setAttachedImage(compressed);
      triggerHaptic(6);
    } catch {
      setAttachError('Could not attach that photo. Try a smaller JPG or PNG image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if ((!trimmed && !attachedImage) || sending) return;
    triggerHaptic(6);
    const nextImage = attachedImage || undefined;
    setSending(true);
    setDraft('');
    setAttachedImage('');
    setAttachError('');
    try {
      await onSendMessage(trimmed, nextImage);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-4.75rem)] min-h-0">
      <div className="flex items-center gap-3 pb-3.5 border-b border-[var(--eh-glass-border)] shrink-0">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onBack();
          }}
          aria-label="Back"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] text-[var(--eh-ink)] active:scale-95 transition-transform cursor-pointer shadow-sm"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <SupplierLogoAvatar
          supplier={supplier}
          fallbackName={supplierName}
          sizeClass="w-10 h-10"
          roundedClass="rounded-xl"
        />
        <h1 className="text-lg font-bold text-[var(--eh-ink)] truncate">{supplierName}</h1>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-4 space-y-2.5">
        {messages.length === 0 ? (
          <p className="text-sm text-[var(--eh-mute)]">
            Say hello, ask about availability, or share venue layouts and motif pegs.
          </p>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderUid === currentUserUid && msg.senderRole === 'client';
            const timeStr = formatBubbleTime(msg.createdAt);
            return (
              <div
                key={msg.id}
                className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed space-y-1.5 ${
                  isMine
                    ? 'ml-auto bg-[var(--eh-brand)] text-white shadow-sm'
                    : 'mr-auto bg-[var(--eh-card)]/80 backdrop-blur-[16px] border border-[var(--eh-glass-border)] text-[var(--eh-ink)] shadow-sm'
                }`}
              >
                {msg.imageDataUrl && (
                  <button
                    type="button"
                    onClick={() => setLightboxSrc(msg.imageDataUrl || null)}
                    aria-label="View attached photo full screen"
                    className="block w-full overflow-hidden rounded-xl border border-black/10 cursor-pointer"
                  >
                    <img
                      src={msg.imageDataUrl}
                      alt={msg.text ? msg.text : 'Chat photo attachment'}
                      className="w-full max-h-56 object-cover"
                    />
                  </button>
                )}
                {msg.text && <p>{msg.text}</p>}
                {timeStr && (
                  <p
                    className={`text-[10px] tabular-nums ${
                      isMine ? 'text-white/75 text-right' : 'text-[var(--eh-mute)]'
                    }`}
                  >
                    {timeStr}
                  </p>
                )}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="shrink-0 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/95 backdrop-blur-[16px] space-y-2">
        {attachError && (
          <p role="alert" className="text-xs text-[var(--eh-brand)] px-1">
            {attachError}
          </p>
        )}

        {attachedImage && (
          <div className="flex items-center gap-2.5 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/80 p-2">
            <img
              src={attachedImage}
              alt="Photo ready to send"
              className="w-12 h-12 rounded-lg object-cover border border-[var(--eh-glass-border)] shrink-0"
            />
            <span className="text-xs text-[var(--eh-mute)] flex-1 truncate">
              Photo attached — add a caption or tap send
            </span>
            <button
              type="button"
              onClick={() => setAttachedImage('')}
              aria-label="Remove attached photo"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--eh-mute)] hover:text-[var(--eh-ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <label
            aria-label="Attach photo"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 text-[var(--eh-ink)] hover:border-[var(--eh-glass-border-hover)] active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-4 h-4 text-[var(--eh-brand)]" />
            <input
              type="file"
              accept="image/*"
              onChange={handleImagePick}
              className="hidden"
            />
          </label>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={() => setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 180)}
            placeholder={attachedImage ? 'Add a caption (optional)' : 'Write a message'}
            aria-label="Message"
            className="flex-1 min-h-[44px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] px-3.5 py-2.5 text-sm text-[var(--eh-ink)] focus:outline-none focus:border-[var(--eh-glass-border-hover)] shadow-sm"
          />
          <button
            type="submit"
            disabled={(!draft.trim() && !attachedImage) || sending}
            aria-label="Send message"
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 disabled:opacity-40 active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>

      {lightboxSrc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo preview"
          onClick={() => setLightboxSrc(null)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label="Close photo preview"
            className="fixed top-[max(1rem,env(safe-area-inset-top))] right-4 min-h-[44px] min-w-[44px] rounded-full bg-white/15 text-white inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxSrc}
            alt="Full screen chat attachment"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[85dvh] rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}

interface IdSupportChatViewProps {
  idStatus: IdStatus;
  idType: string;
  messages: IdVerificationMessage[];
  onBack: () => void;
  onSendMessage: (text: string) => Promise<void>;
  onOpenReuploadId?: () => void;
}

export function IdSupportChatView({
  idStatus,
  idType,
  messages,
  onBack,
  onSendMessage,
  onOpenReuploadId,
}: IdSupportChatViewProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    triggerHaptic(6);
    setSending(true);
    setDraft('');
    try {
      await onSendMessage(trimmed);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-4.75rem)] min-h-0">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--eh-glass-border)] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onBack();
            }}
            aria-label="Back"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] text-[var(--eh-ink)] active:scale-95 transition-transform cursor-pointer shadow-sm shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-[var(--eh-ink)] truncate">Admin · ID Verification</h1>
            <p className="text-xs text-[var(--eh-mute)] truncate">{idType}</p>
          </div>
        </div>

        <span
          className={`text-[11px] font-semibold capitalize px-2.5 py-1 rounded-lg border shrink-0 ${
            idStatus === 'verified'
              ? 'border-[var(--eh-ok)]/30 bg-[var(--eh-ok)]/10 text-[var(--eh-ok)]'
              : idStatus === 'rejected'
              ? 'border-[var(--eh-brand)]/30 bg-[var(--eh-brand)]/10 text-[var(--eh-brand)]'
              : 'border-[var(--eh-sun)]/35 bg-[var(--eh-sun)]/10 text-[var(--eh-sun)]'
          }`}
        >
          {idStatus}
        </span>
      </div>

      {idStatus !== 'verified' && onOpenReuploadId && (
        <div
          className={`mt-3 shrink-0 rounded-2xl border p-3 flex items-center justify-between gap-3 ${
            idStatus === 'rejected'
              ? 'border-[var(--eh-brand)]/35 bg-[var(--eh-brand)]/10'
              : 'border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75'
          }`}
        >
          <p className="text-xs text-[var(--eh-ink)] leading-snug">
            {idStatus === 'rejected'
              ? 'Your previous ID could not be verified. Upload a clearer photo.'
              : 'Need to replace your submitted ID photo?'}
          </p>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onOpenReuploadId();
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-xs font-semibold px-3 py-2 shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{idStatus === 'rejected' ? 'Re-upload ID' : 'Update ID'}</span>
          </button>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-4 space-y-2.5">
        {messages.length === 0 ? (
          <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 p-4 text-sm text-[var(--eh-mute)] leading-relaxed">
            Any messages from the EventHub PH verification team about your {idType} will appear here. You can also send a note below.
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderRole === 'user';
            const timeStr = formatBubbleTime(msg.createdAt);
            return (
              <div
                key={msg.id}
                className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  isMine
                    ? 'ml-auto bg-[var(--eh-brand)] text-white shadow-sm'
                    : 'mr-auto bg-[var(--eh-card)]/80 backdrop-blur-[16px] border border-[var(--eh-glass-border)] text-[var(--eh-ink)] shadow-sm'
                }`}
              >
                {!isMine && (
                  <p className="text-[11px] font-semibold text-[var(--eh-brand)] mb-0.5">
                    EventHub Admin
                  </p>
                )}
                <p>{msg.text}</p>
                {timeStr && (
                  <p
                    className={`mt-1 text-[10px] tabular-nums ${
                      isMine ? 'text-white/75 text-right' : 'text-[var(--eh-mute)]'
                    }`}
                  >
                    {timeStr}
                  </p>
                )}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="shrink-0 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/95 backdrop-blur-[16px] flex items-center gap-2.5"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={() => setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 180)}
          placeholder="Reply to verification team"
          aria-label="Reply to verification team"
          className="flex-1 min-h-[44px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] px-3.5 py-2.5 text-sm text-[var(--eh-ink)] focus:outline-none focus:border-[var(--eh-glass-border-hover)] shadow-sm"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-5 py-2.5 disabled:opacity-40 active:scale-95 transition-all shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
