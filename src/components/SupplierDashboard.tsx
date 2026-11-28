import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ImagePlus,
  MessageSquare,
  Play,
  Send,
  Video,
  XCircle,
} from 'lucide-react';
import { formatPhp } from '../data/suppliers';
import type {
  Booking,
  BookingStatus,
  ChatMessage,
  ChatThread,
  Supplier,
  SupplierMediaItem,
  SupplierPackage,
} from '../types';
import { triggerHaptic } from '../utils/haptics';
import { compressImageFile, readVideoThumbnailOrUrl } from '../utils/imageCompress';

interface SupplierDashboardProps {
  supplier: Supplier;
  previewOnly: boolean;
  mediaItems: SupplierMediaItem[];
  incomingBookings: Booking[];
  supplierThreads: ChatThread[];
  activeThreadId: string | null;
  activeThreadMessages: ChatMessage[];
  onSelectThread: (thread: ChatThread | null) => void;
  onSendSupplierReply: (thread: ChatThread, text: string) => Promise<void>;
  onUpdateBookingStatus: (booking: Booking, status: 'Confirmed' | 'Declined' | 'Completed') => Promise<void>;
  onToggleBlockedDate: (supplier: Supplier, isoDate: string) => Promise<void>;
  onSaveListingDetails: (supplier: Supplier, bio: string, packages: SupplierPackage[]) => Promise<void>;
  onUploadMedia: (payload: {
    supplierId: string;
    packageIndex: number;
    mediaType: 'image' | 'video';
    dataUrl: string;
    canPersist: boolean;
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

export function SupplierDashboard({
  supplier,
  previewOnly,
  mediaItems,
  incomingBookings,
  supplierThreads,
  activeThreadId,
  activeThreadMessages,
  onSelectThread,
  onSendSupplierReply,
  onUpdateBookingStatus,
  onToggleBlockedDate,
  onSaveListingDetails,
  onUploadMedia,
  onExit,
}: SupplierDashboardProps) {
  const [tab, setTab] = useState<'requests' | 'messages' | 'calendar' | 'packages'>('requests');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Calendar state
  const now = useMemo(() => new Date(), []);
  const minYear = now.getFullYear();
  const minMonth = now.getMonth();
  const [monthOffset, setMonthOffset] = useState<number>(() => (now.getDate() >= 25 ? 1 : 0));
  const [busyDateIso, setBusyDateIso] = useState<string | null>(null);

  // Editable bio & packages
  const [bioDraft, setBioDraft] = useState(supplier.bio);
  const [packagesDraft, setPackagesDraft] = useState<SupplierPackage[]>(supplier.packages);
  const [savingListing, setSavingListing] = useState(false);

  useEffect(() => {
    setBioDraft(supplier.bio);
    setPackagesDraft(supplier.packages);
  }, [supplier.id, supplier.bio, supplier.packages]);

  const pendingBookingsCount = incomingBookings.filter((b) => b.status === 'Pending').length;
  const activeThread = supplierThreads.find((t) => t.id === activeThreadId) || null;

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

  const maxAllowedPerDay = supplier.allowsDoubleBooking ? (supplier.maxBookingsPerDay || 2) : 1;

  const handleFileChange = async (
    e: ChangeEvent<HTMLInputElement>,
    packageIndex: number,
    mediaType: 'image' | 'video'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const key = `${packageIndex}-${mediaType}`;
    setBusyKey(key);
    try {
      if (mediaType === 'image') {
        const compressed = await compressImageFile(file, 960, 200000);
        await onUploadMedia({
          supplierId: supplier.id,
          packageIndex,
          mediaType: 'image',
          dataUrl: compressed,
          canPersist: !previewOnly,
        });
      } else {
        const { dataUrl, canPersist } = await readVideoThumbnailOrUrl(file);
        await onUploadMedia({
          supplierId: supplier.id,
          packageIndex,
          mediaType: 'video',
          dataUrl,
          canPersist: !previewOnly && canPersist,
        });
      }
    } finally {
      setBusyKey(null);
      e.target.value = '';
    }
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = replyDraft.trim();
    if (!trimmed || !activeThread || sendingReply) return;
    triggerHaptic(6);
    setSendingReply(true);
    setReplyDraft('');
    try {
      await onSendSupplierReply(activeThread, trimmed);
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      <div className="flex items-center justify-between gap-4 border-b border-[var(--eh-line)] pb-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-[var(--eh-ink)] truncate">{supplier.name}</h1>
          <p className="text-sm text-[var(--eh-mute)]">
            {previewOnly
              ? 'Supplier workspace preview — test bookings, chat replies, calendar blocking, and packages.'
              : 'Manage booking requests, client messages, blocked dates, packages, and portfolio media.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-sm font-semibold text-[var(--eh-ink)] whitespace-nowrap shrink-0 cursor-pointer hover:border-[var(--eh-glass-border-hover)]"
        >
          {previewOnly ? 'Exit preview' : 'Back to Explore'}
        </button>
      </div>

      {/* Workspace Tabs */}
      <div role="tablist" className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'requests'}
          onClick={() => setTab('requests')}
          className={`min-h-[40px] px-4 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'requests'
              ? 'bg-[var(--eh-ink)] text-[var(--eh-bg)] border-[var(--eh-ink)]'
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
          className={`min-h-[40px] px-4 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'messages'
              ? 'bg-[var(--eh-ink)] text-[var(--eh-bg)] border-[var(--eh-ink)]'
              : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          Messages{supplierThreads.length > 0 ? ` (${supplierThreads.length})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'calendar'}
          onClick={() => setTab('calendar')}
          className={`min-h-[40px] px-4 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'calendar'
              ? 'bg-[var(--eh-ink)] text-[var(--eh-bg)] border-[var(--eh-ink)]'
              : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          Calendar
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'packages'}
          onClick={() => setTab('packages')}
          className={`min-h-[40px] px-4 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'packages'
              ? 'bg-[var(--eh-ink)] text-[var(--eh-bg)] border-[var(--eh-ink)]'
              : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          Packages & Media
        </button>
      </div>

      {/* Tab 1: Incoming Booking Requests */}
      {tab === 'requests' && (
        <div className="space-y-4">
          {incomingBookings.length === 0 ? (
            <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-8 text-center shadow-md shadow-black/10">
              <p className="text-sm text-[var(--eh-mute)]">
                No incoming booking requests yet. New client requests will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                        {booking.note && (
                          <p className="rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-2 text-xs text-[var(--eh-mute)]">
                            “{booking.note}”
                          </p>
                        )}
                      </div>
                    </div>

                    {booking.status === 'Pending' && (
                      <div className="flex items-center gap-2.5 pt-2 border-t border-[var(--eh-line)]">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatus('Declined')}
                          className="flex-1 min-h-[40px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] disabled:opacity-40 cursor-pointer"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatus('Confirmed')}
                          className="flex-1 min-h-[40px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          Accept booking
                        </button>
                      </div>
                    )}

                    {booking.status === 'Confirmed' && (
                      <div className="pt-2 border-t border-[var(--eh-line)]">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatus('Completed')}
                          className="w-full min-h-[40px] rounded-xl bg-[var(--eh-ok)] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer"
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
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5 space-y-2.5">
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
                const selected = thread.id === activeThreadId;
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic(6);
                      onSelectThread(thread);
                    }}
                    className={`w-full text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                      selected
                        ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)]/10'
                        : 'border-[var(--eh-line)] bg-[var(--eh-card)] hover:border-[var(--eh-mute)]'
                    }`}
                  >
                    <p className="text-sm font-bold text-[var(--eh-ink)]">{thread.clientName}</p>
                    <p className="text-xs text-[var(--eh-mute)] mt-1 line-clamp-1">
                      {thread.lastMessage}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          <div className="md:col-span-7 rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-4 flex flex-col min-h-[340px] max-h-[480px]">
            {activeThread ? (
              <>
                <div className="pb-3 border-b border-[var(--eh-line)] flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[var(--eh-ink)]">
                    Chat with {activeThread.clientName}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectThread(null)}
                    className="md:hidden text-xs font-semibold text-[var(--eh-brand)] cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto py-3 space-y-2">
                  {activeThreadMessages.length === 0 ? (
                    <p className="text-xs text-[var(--eh-mute)]">No messages loaded yet.</p>
                  ) : (
                    activeThreadMessages.map((msg) => {
                      const isSupplier = msg.senderRole === 'supplier';
                      return (
                        <div
                          key={msg.id}
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                            isSupplier
                              ? 'ml-auto bg-[var(--eh-brand)] text-white'
                              : 'mr-auto bg-[var(--eh-bg)] border border-[var(--eh-line)] text-[var(--eh-ink)]'
                          }`}
                        >
                          {msg.text}
                        </div>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={handleReplySubmit}
                  className="pt-3 border-t border-[var(--eh-line)] flex items-center gap-2"
                >
                  <input
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder="Reply to client..."
                    aria-label="Reply to client"
                    className="flex-1 min-h-[40px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-2 text-sm text-[var(--eh-ink)]"
                  />
                  <button
                    type="submit"
                    disabled={!replyDraft.trim() || sendingReply}
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-xs px-4 disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Send</span>
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-sm text-[var(--eh-mute)]">
                <MessageSquare
                  className="w-7 h-7 text-[var(--eh-icon-muted)] mb-2"
                  strokeWidth={1.5}
                />
                <p>Select a client thread to view messages and reply.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Calendar Availability */}
      {tab === 'calendar' && (
        <div className="max-w-xl space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[var(--eh-ink)]">Block unavailable dates</h2>
              <p className="text-xs sm:text-sm text-[var(--eh-mute)]">
                Tap any open date to block or unblock it from client bookings.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={monthOffset <= 0}
                onClick={() => {
                  triggerHaptic(6);
                  setMonthOffset((m) => Math.max(0, m - 1));
                }}
                aria-label="Previous month"
                className="w-9 h-9 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] text-[var(--eh-ink)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <span className="min-w-[120px] text-center text-xs sm:text-sm font-semibold text-[var(--eh-ink)]">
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
                className="w-9 h-9 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] text-[var(--eh-ink)] flex items-center justify-center disabled:opacity-35 cursor-pointer"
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
                    className={`aspect-square min-h-[40px] rounded-xl border text-sm font-medium tabular-nums transition-all ${
                      isPastDay
                        ? 'opacity-30 cursor-not-allowed border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-mute)]'
                        : booked
                        ? 'border-[var(--eh-ok)]/50 bg-[var(--eh-ok)]/15 text-[var(--eh-ok)] cursor-not-allowed'
                        : blocked
                        ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)]/15 text-[var(--eh-brand)] line-through cursor-pointer'
                        : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] hover:border-[var(--eh-brand)] cursor-pointer'
                    }`}
                  >
                    {day}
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
                <span>Booked by client</span>
              </span>
              <span className="inline-flex items-center gap-1.5 ml-auto">
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{blockedSet.size} blocked</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Packages & Portfolio Media */}
      {tab === 'packages' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[var(--eh-ink)]">Business bio & packages</h2>
              <button
                type="button"
                disabled={savingListing}
                onClick={async () => {
                  triggerHaptic(8);
                  setSavingListing(true);
                  try {
                    await onSaveListingDetails(supplier, bioDraft.trim().slice(0, 600), packagesDraft);
                  } finally {
                    setSavingListing(false);
                  }
                }}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                {savingListing ? 'Saving...' : 'Save changes'}
              </button>
            </div>
            <textarea
              rows={2}
              maxLength={600}
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value.slice(0, 600))}
              aria-label="Supplier bio"
              className="w-full rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
            />
          </div>

          <div className="space-y-4">
            {packagesDraft.map((pkg, idx) => {
              const pkgMedia = mediaItems.filter(
                (m) => m.supplierId === supplier.id && m.packageIndex === idx
              );
              return (
                <div
                  key={`pkg-editor-${idx}`}
                  className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-5 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-7">
                      <label className="block text-xs text-[var(--eh-mute)] mb-1">
                        Package name
                      </label>
                      <input
                        value={pkg.name}
                        maxLength={80}
                        onChange={(e) =>
                          setPackagesDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item
                            )
                          )
                        }
                        className="w-full min-h-[40px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-1.5 text-sm font-semibold text-[var(--eh-ink)]"
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <label className="block text-xs text-[var(--eh-mute)] mb-1">
                        Price (PHP)
                      </label>
                      <input
                        type="number"
                        min={500}
                        max={1000000}
                        value={pkg.price}
                        onChange={(e) =>
                          setPackagesDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, price: Math.max(500, Number(e.target.value) || 0) }
                                : item
                            )
                          )
                        }
                        className="w-full min-h-[40px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-1.5 text-sm font-semibold tabular-nums text-[var(--eh-ink)]"
                      />
                    </div>
                    <div className="sm:col-span-12">
                      <label className="block text-xs text-[var(--eh-mute)] mb-1">
                        Inclusions
                      </label>
                      <input
                        value={pkg.description}
                        maxLength={220}
                        onChange={(e) =>
                          setPackagesDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, description: e.target.value } : item
                            )
                          )
                        }
                        className="w-full min-h-[40px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-1.5 text-sm text-[var(--eh-ink)]"
                      />
                    </div>
                  </div>

                  {pkgMedia.length > 0 ? (
                    <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                      {pkgMedia.map((m) => (
                        <div
                          key={m.id}
                          className="w-20 h-20 rounded-xl overflow-hidden border border-[var(--eh-line)] shrink-0 relative bg-[var(--eh-bg)]"
                        >
                          {m.mediaType === 'video' ? (
                            <>
                              <video
                                src={m.dataUrl}
                                muted
                                playsInline
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-white">
                                <Play className="w-5 h-5 fill-current" />
                              </span>
                            </>
                          ) : (
                            <img
                              src={m.dataUrl}
                              alt={`${pkg.name} portfolio`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--eh-mute)] rounded-xl border border-dashed border-[var(--eh-line)] px-3.5 py-2.5">
                      No portfolio photos or clips uploaded for this package yet.
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <label className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-sm font-semibold text-[var(--eh-ink)] px-4 py-2 cursor-pointer hover:opacity-85 transition-opacity">
                      <ImagePlus className="w-4 h-4" strokeWidth={1.5} />
                      <span>{busyKey === `${idx}-image` ? 'Adding...' : 'Add photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileChange(e, idx, 'image')}
                        className="hidden"
                      />
                    </label>
                    <label className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-sm font-semibold text-[var(--eh-ink)] px-4 py-2 cursor-pointer hover:opacity-85 transition-opacity">
                      <Video className="w-4 h-4" strokeWidth={1.5} />
                      <span>{busyKey === `${idx}-video` ? 'Adding...' : 'Add video'}</span>
                      <input
                        type="file"
                        accept="video/*"
                        onChange={(e) => handleFileChange(e, idx, 'video')}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
