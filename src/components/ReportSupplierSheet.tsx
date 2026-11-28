import { useEffect, useState } from 'react';
import { Check, Flag, ShieldAlert } from 'lucide-react';
import { REPORT_REASONS } from '../data/suppliers';
import type { Booking, ReportReason } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { SpringSheet } from './SpringSheet';

interface ReportSupplierSheetProps {
  open: boolean;
  supplierName: string;
  booking?: Booking;
  onClose: () => void;
  onSubmit: (reason: ReportReason, details: string) => Promise<void>;
}

const MAX_DETAILS_LENGTH = 500;

export function ReportSupplierSheet({
  open,
  supplierName,
  booking,
  onClose,
  onSubmit,
}: ReportSupplierSheetProps) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setReason(null);
      setDetails('');
      setSubmitting(false);
    }
  }, [open, supplierName, booking?.id]);

  const trimmedDetails = details.trim();
  const needsOtherDetails = reason === 'Other' && trimmedDetails.length === 0;
  const canSubmit = Boolean(reason) && !needsOtherDetails && !submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason || !canSubmit) return;
    triggerHaptic(10);
    setSubmitting(true);
    try {
      await onSubmit(reason, trimmedDetails.slice(0, MAX_DETAILS_LENGTH));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SpringSheet open={open} onClose={onClose} title="Report supplier">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-bg)] p-3.5 space-y-1">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-[var(--eh-brand)] shrink-0" strokeWidth={1.5} />
            <p className="text-sm font-bold text-[var(--eh-ink)] truncate">{supplierName}</p>
          </div>
          {booking && (
            <p className="text-xs text-[var(--eh-mute)] pl-6">
              Linked booking: {booking.packageName} · {booking.eventDate}
            </p>
          )}
          <p className="text-xs text-[var(--eh-mute)] pl-6">
            Reports are confidential and reviewed by EventHub PH moderators.
          </p>
        </div>

        <div className="space-y-2" role="radiogroup" aria-label="Reason for report">
          <p className="text-xs font-semibold uppercase tracking-[0.04em] text-[var(--eh-mute)]">
            What happened?
          </p>
          {REPORT_REASONS.map((item) => {
            const active = reason === item;
            return (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  triggerHaptic(6);
                  setReason(item);
                }}
                className={`w-full min-h-[46px] text-left rounded-xl border px-3.5 py-3 flex items-center gap-3 transition-all active:scale-[0.99] cursor-pointer ${
                  active
                    ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)]/10 text-[var(--eh-ink)]'
                    : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] hover:border-[var(--eh-mute)]'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                    active
                      ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)] text-white'
                      : 'border-[var(--eh-mute)]/50 bg-transparent'
                  }`}
                >
                  {active && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                </span>
                <span className="text-sm font-medium leading-snug">{item}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="report-details" className="font-semibold text-[var(--eh-ink)]">
              Details {reason === 'Other' ? '(required)' : '(optional)'}
            </label>
            <span className="text-[var(--eh-mute)] tabular-nums">
              {details.length}/{MAX_DETAILS_LENGTH}
            </span>
          </div>
          <textarea
            id="report-details"
            rows={3}
            maxLength={MAX_DETAILS_LENGTH}
            value={details}
            onChange={(e) => setDetails(e.target.value.slice(0, MAX_DETAILS_LENGTH))}
            placeholder="Share dates, messages, or context to help our team investigate..."
            className="w-full rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)] placeholder:text-[var(--eh-mute)]/70 focus:outline-none focus:border-[var(--eh-brand)]"
          />
          {needsOtherDetails && (
            <p className="inline-flex items-center gap-1.5 text-xs text-[var(--eh-brand)]">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
              <span>Please include brief details when selecting Other.</span>
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full min-h-[48px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all cursor-pointer"
        >
          {submitting ? 'Submitting report...' : 'Submit report'}
        </button>
      </form>
    </SpringSheet>
  );
}
