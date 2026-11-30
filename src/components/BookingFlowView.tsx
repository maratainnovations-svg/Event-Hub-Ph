import { useMemo, useState, type ChangeEvent } from 'react';
import { Check, CheckCircle2, ChevronLeft, ChevronRight, Clock, ShieldAlert, Upload, X } from 'lucide-react';
import { formatPhp, getMaxBookingsPerDay } from '../data/suppliers';
import type { Booking, EventTime, IdStatus, PaymentMethod, Supplier } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { compressImageFile } from '../utils/imageCompress';
import { SupplierLogoAvatar } from './SupplierLogoAvatar';

interface BookingFlowViewProps {
  supplier: Supplier;
  initialPackageIndex?: number;
  initialEventDate?: string;
  existingBookings?: Booking[];
  hidePricing?: boolean;
  isIdVerified?: boolean;
  idStatus?: IdStatus;
  onCancel: () => void;
  onOpenIdVerification?: () => void;
  onOpenChat?: () => void;
  onSubmitBooking: (payload: {
    packageIndex: number;
    eventDate: string;
    eventTime: EventTime;
    venue: string;
    guests: number;
    note: string;
    paymentMethod: PaymentMethod;
    depositReference?: string;
    depositProofImage?: string;
  }) => Promise<void>;
}

const TIMES: EventTime[] = ['Morning', 'Afternoon', 'Evening'];
const PAYMENT_METHODS: PaymentMethod[] = ['GCash', 'Maya', 'Credit or debit card'];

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

export function BookingFlowView({
  supplier,
  initialPackageIndex,
  initialEventDate,
  existingBookings = [],
  hidePricing = false,
  isIdVerified = true,
  idStatus = 'verified',
  onCancel,
  onOpenIdVerification,
  onOpenChat,
  onSubmitBooking,
}: BookingFlowViewProps) {
  const activePackageEntries = useMemo(
    () =>
      supplier.packages
        .map((pkg, idx) => ({ pkg, idx }))
        .filter(({ pkg }) => pkg.isActive !== false),
    [supplier.packages]
  );

  const hasValidInitialPkg =
    initialPackageIndex !== undefined &&
    initialPackageIndex >= 0 &&
    initialPackageIndex < supplier.packages.length &&
    supplier.packages[initialPackageIndex]?.isActive !== false;

  const now = useMemo(() => new Date(), []);
  const minYear = now.getFullYear();
  const minMonth = now.getMonth();
  const maxMonthsAhead = 18;

  const dateBookingCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of existingBookings) {
      if (b.supplierId === supplier.id && (b.status === 'Pending' || b.status === 'Confirmed')) {
        map.set(b.eventDate, (map.get(b.eventDate) || 0) + 1);
      }
    }
    return map;
  }, [existingBookings, supplier.id]);

  const maxAllowedPerDay = getMaxBookingsPerDay(supplier);
  const blockedSet = useMemo(() => new Set(supplier.blockedDates || []), [supplier.blockedDates]);

  const initialDateEval = useMemo(() => {
    if (!initialEventDate) return null;
    const parts = initialEventDate.split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
    const [year, monthOneBased, day] = parts;
    const month = monthOneBased - 1;
    const target = new Date(year, month, day);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (target < todayStart) return null;
    const rawOffset = (year - minYear) * 12 + (month - minMonth);
    const monthOffset = Math.max(0, Math.min(maxMonthsAhead, rawOffset));
    const iso = toIsoDate(year, month, day);
    const label = formatEventDateLabel(year, month, day);
    const legacyCount = year === 2026 && month === 11 && supplier.bookedDays.includes(day) ? 1 : 0;
    const activeCount = dateBookingCounts.get(label) || 0;
    const totalCount = activeCount + (activeCount === 0 ? legacyCount : 0);
    const available = !blockedSet.has(iso) && totalCount < maxAllowedPerDay;
    return { year, month, day, monthOffset, label, available };
  }, [
    initialEventDate,
    now,
    minYear,
    minMonth,
    supplier.bookedDays,
    dateBookingCounts,
    blockedSet,
    maxAllowedPerDay,
  ]);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(hasValidInitialPkg ? 2 : 1);
  const [pkgIndex, setPkgIndex] = useState<number | null>(
    hasValidInitialPkg ? initialPackageIndex : null
  );
  const [monthOffset, setMonthOffset] = useState<number>(() =>
    initialDateEval ? initialDateEval.monthOffset : now.getDate() >= 25 ? 1 : 0
  );
  const [pickedDate, setPickedDate] = useState<{
    year: number;
    month: number;
    day: number;
  } | null>(() =>
    initialDateEval && initialDateEval.available
      ? { year: initialDateEval.year, month: initialDateEval.month, day: initialDateEval.day }
      : null
  );
  const [eventTime, setEventTime] = useState<EventTime | null>(null);
  const [venue, setVenue] = useState('');
  const [guests, setGuests] = useState('');
  const [note, setNote] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod | null>(null);
  const [depositReference, setDepositReference] = useState('');
  const [depositProofImage, setDepositProofImage] = useState('');
  const [depositProofError, setDepositProofError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const pickedDateLabel = pickedDate
    ? formatEventDateLabel(pickedDate.year, pickedDate.month, pickedDate.day)
    : '';

  const selectedPkg = pkgIndex !== null ? supplier.packages[pkgIndex] : null;
  const depositAmount = selectedPkg ? Math.round(selectedPkg.price * 0.05) : 0;
  const balanceAmount = selectedPkg ? selectedPkg.price - depositAmount : 0;

  const handleBack = () => {
    triggerHaptic(6);
    if (step > 1) {
      setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
    } else {
      onCancel();
    }
  };

  if (hidePricing) {
    return (
      <div className="max-w-md mx-auto py-12 text-center space-y-4">
        <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-6 space-y-3 shadow-md shadow-black/10">
          <h1 className="text-lg font-bold text-[var(--eh-ink)]">Competitor pricing hidden</h1>
          <p className="text-sm text-[var(--eh-mute)]">
            Supplier accounts can only view other suppliers’ star ratings, reviews, and inclusions.
          </p>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] w-full rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2 cursor-pointer"
          >
            Back to supplier profile
          </button>
        </div>
      </div>
    );
  }

  if (!isIdVerified) {
    return (
      <div className="max-w-md mx-auto py-10 space-y-4">
        <div className="rounded-2xl border border-[var(--eh-sun)]/35 bg-[var(--eh-card)]/80 backdrop-blur-[16px] p-6 space-y-4 text-center shadow-lg shadow-black/10">
          <div className="w-12 h-12 rounded-2xl bg-[var(--eh-sun)]/15 text-[var(--eh-sun)] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-[var(--eh-ink)]">
              ID verification required to book
            </h1>
            <p className="text-sm text-[var(--eh-mute)] leading-relaxed">
              Your ID status is currently <strong className="capitalize text-[var(--eh-ink)]">{idStatus}</strong>. You can keep browsing and messaging suppliers, and sending a booking deposit unlocks as soon as an admin approves your ID.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-1">
            {onOpenIdVerification && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  onOpenIdVerification();
                }}
                className="min-h-[46px] w-full rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2 cursor-pointer"
              >
                {idStatus === 'rejected' ? 'Re-upload ID & check status' : 'Open ID Verification'}
              </button>
            )}
            {onOpenChat && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  onOpenChat();
                }}
                className="min-h-[44px] w-full rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)] text-[var(--eh-ink)] font-semibold text-sm px-4 py-2 cursor-pointer"
              >
                Message {supplier.name} instead
              </button>
            )}
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] w-full rounded-xl text-sm font-medium text-[var(--eh-mute)] hover:text-[var(--eh-ink)] cursor-pointer"
            >
              Back to supplier profile
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleProofUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDepositProofError('');
    try {
      const compressed = await compressImageFile(file, 800, 140000);
      setDepositProofImage(compressed);
    } catch {
      setDepositProofError('Could not process screenshot. Please choose a JPG or PNG image.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleBack}
          aria-label="Back"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] active:scale-95 transition-transform cursor-pointer hover:border-[var(--eh-glass-border-hover)]"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <SupplierLogoAvatar
          supplier={supplier}
          fallbackName={supplier.name}
          sizeClass="w-10 h-10"
          roundedClass="rounded-xl"
        />
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-[var(--eh-ink)] truncate">
            {supplier.name}
          </h1>
          <p className="text-xs text-[var(--eh-mute)]">
            Step {step} of 4{selectedPkg && step > 1 ? ` · ${selectedPkg.name}` : ''}
          </p>
        </div>
      </div>

      {/* Step progress bars */}
      <div className="grid grid-cols-4 gap-2" aria-label={`Booking progress: step ${step} of 4`}>
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-colors ${
              step >= i ? 'bg-[var(--eh-brand)]' : 'bg-[var(--eh-line)]'
            }`}
          />
        ))}
      </div>

      {step === 1 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--eh-ink)]">Choose a package</h2>
          <div className="space-y-3">
            {activePackageEntries.map(({ pkg, idx }) => {
              const selected = pkgIndex === idx;
              return (
                <button
                  key={`${pkg.id || pkg.name}-${idx}`}
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    setPkgIndex(idx);
                  }}
                  className={`w-full text-left rounded-2xl border-2 p-4 transition-all active:scale-[0.99] cursor-pointer backdrop-blur-[16px] ${
                    selected
                      ? 'border-[var(--eh-brand)] bg-[var(--eh-card)]/90 shadow-md shadow-[var(--eh-brand)]/10'
                      : 'border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 hover:border-[var(--eh-glass-border-hover)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="font-bold text-[var(--eh-ink)] block">{pkg.name}</span>
                      {(pkg.eventCategory || pkg.duration) && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] font-medium text-[var(--eh-mute)]">
                          {pkg.eventCategory && (
                            <span className="rounded-md bg-[var(--eh-brand)]/10 text-[var(--eh-brand)] px-1.5 py-0.5 font-semibold">
                              {pkg.eventCategory}
                            </span>
                          )}
                          {pkg.duration && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {pkg.duration}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <span className="font-bold tabular-nums text-[var(--eh-ink)] shrink-0">
                      {formatPhp(pkg.price)}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--eh-mute)] mt-1.5">{pkg.description}</p>
                  {pkg.inclusions && pkg.inclusions.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {pkg.inclusions.slice(0, 3).map((inc, incIdx) => (
                        <li
                          key={incIdx}
                          className="flex items-start gap-1.5 text-xs text-[var(--eh-ink)]/90"
                        >
                          <Check className="w-3.5 h-3.5 text-[var(--eh-ok)] shrink-0 mt-0.5" />
                          <span>{inc}</span>
                        </li>
                      ))}
                      {pkg.inclusions.length > 3 && (
                        <li className="text-[11px] font-medium text-[var(--eh-mute)] pl-5">
                          +{pkg.inclusions.length - 3} more inclusions
                        </li>
                      )}
                    </ul>
                  )}
                </button>
              );
            })}
          </div>
          <div className="pt-2">
            <button
              type="button"
              disabled={pkgIndex === null}
              onClick={() => {
                triggerHaptic(8);
                setStep(2);
              }}
              className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-5 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 active:scale-[0.97] active:brightness-95 transition-all duration-150 ease-out shadow-sm shadow-[var(--eh-brand)]/20 cursor-pointer"
            >
              Continue
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[var(--eh-ink)]">Pick a date</h2>
              <p className="text-sm text-[var(--eh-mute)]">
                Struck-out dates are unavailable
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={monthOffset <= 0}
                onClick={() => {
                  triggerHaptic(6);
                  setMonthOffset((m) => Math.max(0, m - 1));
                }}
                aria-label="Previous month"
                className="w-11 h-11 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer hover:border-[var(--eh-glass-border-hover)]"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <span className="min-w-[104px] text-center text-xs font-semibold text-[var(--eh-ink)]">
                {monthHeading}
              </span>
              <button
                type="button"
                disabled={monthOffset >= maxMonthsAhead}
                onClick={() => {
                  triggerHaptic(6);
                  setMonthOffset((m) => Math.min(maxMonthsAhead, m + 1));
                }}
                aria-label="Next month"
                className="w-11 h-11 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer hover:border-[var(--eh-glass-border-hover)]"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {initialDateEval && !initialDateEval.available && (
            <div className="rounded-xl border border-[var(--eh-sun)]/35 bg-[var(--eh-sun)]/10 px-3.5 py-2.5 text-xs text-[var(--eh-ink)]">
              Your target date ({initialDateEval.label}) is unavailable for {supplier.name}. Please choose another open date below.
            </div>
          )}

          <div className="bg-[var(--eh-card)]/75 backdrop-blur-[16px] border border-[var(--eh-glass-border)] rounded-2xl p-4 shadow-md shadow-black/10">
            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-[var(--eh-mute)] mb-2">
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
                const taken =
                  isPastDay || blockedSet.has(iso) || totalCount >= maxAllowedPerDay;
                const selected =
                  pickedDate?.year === viewYear &&
                  pickedDate?.month === viewMonth &&
                  pickedDate?.day === day;
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={taken}
                    onClick={() => {
                      triggerHaptic(6);
                      setPickedDate({ year: viewYear, month: viewMonth, day });
                    }}
                    className={`aspect-square min-h-[44px] rounded-xl border text-sm font-medium tabular-nums transition-all ${
                      taken
                        ? 'opacity-35 line-through cursor-not-allowed border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/40 text-[var(--eh-mute)]'
                        : selected
                        ? 'bg-[var(--eh-brand)] border-[var(--eh-brand)] text-white active:scale-95 cursor-pointer shadow-md shadow-[var(--eh-brand)]/25'
                        : 'border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/60 text-[var(--eh-ink)] hover:border-[var(--eh-brand)] active:scale-95 cursor-pointer'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-base font-bold text-[var(--eh-ink)] mb-2">Time</h3>
            <div className="flex flex-wrap gap-2">
              {TIMES.map((time) => {
                const selected = eventTime === time;
                return (
                  <button
                    key={time}
                    type="button"
                    onClick={() => {
                      triggerHaptic(6);
                      setEventTime(time);
                    }}
                    className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium active:scale-95 transition-all cursor-pointer ${
                      selected
                        ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
                        : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
                    }`}
                  >
                    {time}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={!pickedDate || !eventTime}
            onClick={() => {
              triggerHaptic(8);
              setStep(3);
            }}
            className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-5 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 active:scale-[0.97] active:brightness-95 transition-all duration-150 ease-out shadow-sm shadow-[var(--eh-brand)]/20 cursor-pointer"
          >
            Continue
          </button>
        </section>
      )}

      {step === 3 && selectedPkg && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-[var(--eh-ink)]">Event details</h2>

          <div className="space-y-3">
            <div>
              <label htmlFor="booking-venue" className="block text-sm text-[var(--eh-mute)] mb-1">
                Venue or town
              </label>
              <input
                id="booking-venue"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="e.g. Dipolog Garden Resort"
                className="w-full min-h-[44px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 backdrop-blur-[16px] px-3.5 py-2.5 text-sm text-[var(--eh-ink)] focus:outline-none focus:border-[var(--eh-brand)]"
              />
            </div>

            <div>
              <label htmlFor="booking-guests" className="block text-sm text-[var(--eh-mute)] mb-1">
                Guests
              </label>
              <input
                id="booking-guests"
                type="number"
                min={0}
                max={5000}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                placeholder="100"
                className="w-full min-h-[44px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 backdrop-blur-[16px] px-3.5 py-2.5 text-sm text-[var(--eh-ink)] focus:outline-none focus:border-[var(--eh-brand)]"
              />
            </div>

            <div>
              <label htmlFor="booking-note" className="block text-sm text-[var(--eh-mute)] mb-1">
                Anything the supplier should know?
              </label>
              <textarea
                id="booking-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 backdrop-blur-[16px] px-3.5 py-2.5 text-sm text-[var(--eh-ink)] focus:outline-none focus:border-[var(--eh-brand)]"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-4 space-y-2 text-sm shadow-md shadow-black/10">
            <div className="flex items-center justify-between font-bold text-[var(--eh-ink)]">
              <span>{selectedPkg.name}</span>
              <span className="tabular-nums">{formatPhp(selectedPkg.price)}</span>
            </div>
            <p className="text-[var(--eh-mute)]">
              {pickedDateLabel} · {eventTime}
              {selectedPkg.eventCategory ? ` · ${selectedPkg.eventCategory}` : ''}
              {selectedPkg.duration ? ` · ${selectedPkg.duration}` : ''}
            </p>
            {selectedPkg.inclusions && selectedPkg.inclusions.length > 0 && (
              <div className="pt-1.5 space-y-1">
                {selectedPkg.inclusions.slice(0, 4).map((inc, i) => (
                  <p key={i} className="flex items-start gap-1.5 text-xs text-[var(--eh-mute)]">
                    <Check className="w-3.5 h-3.5 text-[var(--eh-ok)] shrink-0 mt-0.5" />
                    <span>{inc}</span>
                  </p>
                ))}
              </div>
            )}
            <div className="pt-2 border-t border-[var(--eh-glass-border)] flex items-center justify-between">
              <span>Reservation deposit (5%)</span>
              <strong className="tabular-nums">{formatPhp(depositAmount)}</strong>
            </div>
            <div className="flex items-center justify-between text-[var(--eh-mute)]">
              <span>Balance paid to supplier</span>
              <span className="tabular-nums">{formatPhp(balanceAmount)}</span>
            </div>
            <p className="text-xs text-[var(--eh-mute)] pt-1 leading-relaxed">
              The deposit secures your date. It’s refunded if {supplier.name} declines. Cancel within 2 days of
              paying to get a refund; after that it’s not refundable.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              setStep(4);
            }}
            className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-5 py-2.5 active:scale-[0.97] active:brightness-95 transition-all duration-150 ease-out shadow-sm shadow-[var(--eh-brand)]/20 cursor-pointer"
          >
            Continue to deposit
          </button>
        </section>
      )}

      {step === 4 && selectedPkg && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-[var(--eh-ink)]">Pay reservation deposit</h2>

          <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-4 space-y-2 text-sm shadow-md shadow-black/10">
            <div className="flex items-center justify-between font-bold text-[var(--eh-ink)]">
              <span>{selectedPkg.name}</span>
              <span className="tabular-nums">{formatPhp(selectedPkg.price)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Deposit due now (5%)</span>
              <strong className="tabular-nums text-[var(--eh-ink)]">{formatPhp(depositAmount)}</strong>
            </div>
          </div>

          <div className="space-y-2.5">
            {PAYMENT_METHODS.map((method) => {
              const selected = payMethod === method;
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    setPayMethod(method);
                  }}
                  className={`w-full min-h-[48px] text-left rounded-2xl border-2 px-4 py-3 text-sm font-semibold active:scale-[0.99] transition-all cursor-pointer backdrop-blur-[16px] ${
                    selected
                      ? 'border-[var(--eh-brand)] bg-[var(--eh-card)]/90 text-[var(--eh-ink)] shadow-md shadow-[var(--eh-brand)]/10'
                      : 'border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 text-[var(--eh-ink)] hover:border-[var(--eh-glass-border-hover)]'
                  }`}
                >
                  {method}
                </button>
              );
            })}
          </div>

          {payMethod && (
            <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-4 space-y-3">
              <div>
                <p className="text-xs font-semibold text-[var(--eh-ink)]">
                  Deposit proof / reference (optional)
                </p>
                <p className="text-[11px] text-[var(--eh-mute)] mt-0.5 leading-relaxed">
                  Add your {payMethod} reference number or receipt screenshot so {supplier.name} can verify your 5% deposit faster.
                </p>
              </div>

              <div>
                <label htmlFor="deposit-ref" className="block text-xs text-[var(--eh-mute)] mb-1">
                  Reference number
                </label>
                <input
                  id="deposit-ref"
                  type="text"
                  maxLength={60}
                  value={depositReference}
                  onChange={(e) => setDepositReference(e.target.value.slice(0, 60))}
                  placeholder={
                    payMethod === 'GCash'
                      ? 'e.g. GCash Ref # 9012 4581 22'
                      : payMethod === 'Maya'
                      ? 'e.g. Maya Ref # 4412 8820 19'
                      : 'e.g. Transaction / approval code'
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/70 px-3.5 py-2 text-sm text-[var(--eh-ink)] focus:outline-none focus:border-[var(--eh-brand)]"
                />
              </div>

              <div>
                <span className="block text-xs text-[var(--eh-mute)] mb-1">
                  Receipt screenshot
                </span>
                {depositProofImage ? (
                  <div className="relative rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] p-2">
                    <img
                      src={depositProofImage}
                      alt="Deposit receipt preview"
                      className="w-full max-h-40 object-contain rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => setDepositProofImage('')}
                      aria-label="Remove receipt screenshot"
                      className="absolute top-2 right-2 w-8 h-8 rounded-lg bg-black/65 text-white inline-flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--eh-line)] bg-[var(--eh-bg)]/60 px-3.5 py-2 text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] cursor-pointer">
                    <Upload className="w-4 h-4 text-[var(--eh-brand)]" />
                    <span>Upload deposit receipt (optional)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProofUpload}
                      className="hidden"
                    />
                  </label>
                )}
                {depositProofError && (
                  <p className="mt-1 text-xs text-[var(--eh-brand)]">{depositProofError}</p>
                )}
              </div>
            </div>
          )}

          <p className="text-xs text-[var(--eh-mute)]">
            {depositReference || depositProofImage
              ? 'Your reference and receipt will be shared with the supplier to confirm your slot.'
              : 'Prototype checkout supported — add a reference/receipt above or send request directly.'}
          </p>

          <button
            type="button"
            disabled={!payMethod || submitting}
            onClick={async () => {
              if (pkgIndex === null || !pickedDate || !eventTime || !payMethod) return;
              triggerHaptic(12);
              setSubmitting(true);
              try {
                await onSubmitBooking({
                  packageIndex: pkgIndex,
                  eventDate: pickedDateLabel,
                  eventTime,
                  venue: venue.trim(),
                  guests: Number(guests) || 0,
                  note: note.trim(),
                  paymentMethod: payMethod,
                  depositReference: depositReference.trim() || undefined,
                  depositProofImage: depositProofImage || undefined,
                });
              } finally {
                setSubmitting(false);
              }
            }}
            className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-5 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 active:scale-[0.97] active:brightness-95 transition-all duration-150 ease-out shadow-sm shadow-[var(--eh-brand)]/20 cursor-pointer"
          >
            {submitting ? 'Sending request...' : `Pay ${formatPhp(depositAmount)} and send request`}
          </button>
        </section>
      )}
    </div>
  );
}

interface BookingDoneViewProps {
  supplier?: Pick<Supplier, 'name' | 'businessLogo' | 'hue'> | null;
  supplierName: string;
  onBrowse: () => void;
  onViewBookings: () => void;
}

export function BookingDoneView({
  supplier,
  supplierName,
  onBrowse,
  onViewBookings,
}: BookingDoneViewProps) {
  return (
    <div className="text-center py-12 space-y-5">
      <div className="flex flex-col items-center gap-3">
        <SupplierLogoAvatar
          supplier={supplier}
          fallbackName={supplierName}
          sizeClass="w-16 h-16"
          roundedClass="rounded-2xl"
        />
        <CheckCircle2 className="w-11 h-11 text-[var(--eh-ok)]" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-[var(--eh-ink)]">Request sent</h1>
        <p className="text-sm text-[var(--eh-mute)] leading-relaxed">
          {supplierName} will reply within 24 hours. Your deposit is refunded if they decline. You’ll get a
          notification when they accept or decline.
        </p>
      </div>
      <div className="flex flex-col gap-3 pt-2">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(8);
            onViewBookings();
          }}
          className="w-full min-h-[48px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 active:scale-[0.97] active:brightness-95 transition-all duration-150 ease-out shadow-sm shadow-[var(--eh-brand)]/20 cursor-pointer"
        >
          View bookings
        </button>
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onBrowse();
          }}
          className="w-full min-h-[48px] rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] font-semibold text-sm px-4 py-2.5 active:scale-[0.98] transition-transform cursor-pointer hover:border-[var(--eh-glass-border-hover)]"
        >
          Keep browsing
        </button>
      </div>
    </div>
  );
}
