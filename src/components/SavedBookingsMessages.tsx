import { useState, useRef, useEffect } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Flag,
  MessageSquare,
  Send,
  Star,
  XCircle,
} from 'lucide-react';
import { formatPhp } from '../data/suppliers';
import type { Booking, ChatMessage, ChatThread, Review, Supplier } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { SpringSheet } from './SpringSheet';
import { SupplierCard } from './SupplierCard';

interface SavedViewProps {
  suppliers: Supplier[];
  favorites: Set<string>;
  getRatingStats: (supplier: Supplier) => { rating: number; reviewCount: number };
  shouldHidePricing?: (supplier: Supplier) => boolean;
  onOpenSupplier: (supplierId: string) => void;
  onToggleFavorite: (supplierId: string) => void;
}

export function SavedView({
  suppliers,
  favorites,
  getRatingStats,
  shouldHidePricing,
  onOpenSupplier,
  onToggleFavorite,
}: SavedViewProps) {
  const savedList = suppliers.filter((s) => favorites.has(s.id));

  return (
    <div className="space-y-5">
      <h1 className="text-2xl sm:text-3xl font-bold text-[var(--eh-ink)]">Saved</h1>
      {savedList.length > 0 ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
          {savedList.map((supplier) => {
            const stats = getRatingStats(supplier);
            return (
              <SupplierCard
                key={supplier.id}
                supplier={supplier}
                isSaved={true}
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
  reviewsByBookingId,
  reportedBookingIds,
  reportedSupplierIds,
  onCancelBooking,
  onSubmitReview,
  onOpenChat,
  onReportSupplier,
}: BookingsViewProps) {
  const [ratingTarget, setRatingTarget] = useState<Booking | null>(null);
  const [voucherTarget, setVoucherTarget] = useState<Booking | null>(null);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl sm:text-3xl font-bold text-[var(--eh-ink)]">Bookings</h1>

      {bookings.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {bookings.map((booking) => {
            const existingReview = reviewsByBookingId[booking.id];
            const canRate =
              (booking.isPast || booking.status === 'Completed') &&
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
                className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-4 sm:p-5 space-y-3.5 flex flex-col justify-between shadow-md shadow-black/10"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-bold text-[var(--eh-ink)]">
                      {booking.supplierName}
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(6);
                          setVoucherTarget(booking);
                        }}
                        className="min-h-[30px] px-2.5 rounded-lg border border-[var(--eh-glass-border-prominent)] bg-[var(--eh-bg)]/60 text-[11px] font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] cursor-pointer"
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
                    </p>
                    <p className="text-[var(--eh-mute)] tabular-nums">
                      Deposit: {formatPhp(booking.depositAmount)} via {booking.paymentMethod}
                    </p>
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
                      className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-mute)] active:scale-[0.98] transition-all cursor-pointer"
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
                      className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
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
                        className="flex-1 min-h-[40px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-xs px-4 py-2 active:scale-[0.98] transition-all cursor-pointer"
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
                        className="ml-auto min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--eh-line)] text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] hover:text-[var(--eh-brand)] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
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
            No bookings yet. Find a supplier and send your first request.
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
              <div className="flex items-center justify-between border-b border-[var(--eh-glass-border)] pb-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--eh-brand)] tracking-wider uppercase">
                    EventHub PH · Zamboanga Peninsula
                  </p>
                  <h3 className="text-lg font-bold text-[var(--eh-ink)] mt-0.5">
                    {voucherTarget.supplierName}
                  </h3>
                </div>
                <div className="w-12 h-12 rounded-xl bg-[var(--eh-card)] border border-[var(--eh-glass-border-prominent)] flex items-center justify-center font-mono text-xs font-bold text-[var(--eh-ink)]">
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
              </div>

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
  onOpenThread: (supplierId: string, threadId: string) => void;
}

export function MessagesView({ threads, onOpenThread }: MessagesViewProps) {
  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="text-2xl sm:text-3xl font-bold text-[var(--eh-ink)]">Messages</h1>

      {threads.length > 0 ? (
        <div className="space-y-3">
          {threads.map((thread) => (
            <button
              key={thread.id}
              type="button"
              onClick={() => {
                triggerHaptic(6);
                onOpenThread(thread.supplierId, thread.id);
              }}
              className="w-full text-left rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-4 hover:border-[var(--eh-glass-border-hover)] active:scale-[0.99] transition-all cursor-pointer shadow-md shadow-black/10"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[var(--eh-ink)]">{thread.supplierName}</h2>
              </div>
              <p className="text-sm text-[var(--eh-mute)] mt-1 line-clamp-1">{thread.lastMessage}</p>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-8 text-center shadow-lg shadow-black/10">
          <p className="text-sm text-[var(--eh-mute)]">Message a supplier from their profile.</p>
        </div>
      )}
    </div>
  );
}

interface ChatViewProps {
  supplierName: string;
  messages: ChatMessage[];
  currentUserUid: string;
  onBack: () => void;
  onSendMessage: (text: string) => Promise<void>;
}

export function ChatView({
  supplierName,
  messages,
  currentUserUid,
  onBack,
  onSendMessage,
}: ChatViewProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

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
    <div className="max-w-3xl mx-auto flex flex-col h-[calc(100dvh-7.5rem)] md:h-[calc(100vh-9rem)]">
      <div className="flex items-center gap-3 pb-4 border-b border-[var(--eh-glass-border)]">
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
        <h1 className="text-xl font-bold text-[var(--eh-ink)]">{supplierName}</h1>
      </div>

      <div className="flex-1 overflow-y-auto py-4 space-y-2.5">
        {messages.length === 0 ? (
          <p className="text-sm text-[var(--eh-mute)]">Say hello and ask about availability.</p>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderUid === currentUserUid && msg.senderRole === 'client';
            return (
              <div
                key={msg.id}
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  isMine
                    ? 'ml-auto bg-[var(--eh-brand)] text-white shadow-sm'
                    : 'mr-auto bg-[var(--eh-card)]/80 backdrop-blur-[16px] border border-[var(--eh-glass-border)] text-[var(--eh-ink)] shadow-sm'
                }`}
              >
                {msg.text}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="pt-3 pb-safe border-t border-[var(--eh-glass-border)] flex items-center gap-2.5"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write a message"
          aria-label="Message"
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
