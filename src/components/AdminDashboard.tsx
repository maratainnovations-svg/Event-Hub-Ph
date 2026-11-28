import { useState } from 'react';
import { CheckCircle2, Clock, Eye, Flag, ShieldCheck, XCircle } from 'lucide-react';
import { formatPhp } from '../data/suppliers';
import type {
  ReportStatus,
  SupplierApplication,
  SupplierReport,
  UserAccount,
} from '../types';

interface AdminDashboardProps {
  previewOnly: boolean;
  applications: SupplierApplication[];
  reports: SupplierReport[];
  usersPendingId: UserAccount[];
  commissionRate: number;
  onReviewApplication: (app: SupplierApplication, status: 'Approved' | 'Rejected') => Promise<void>;
  onUpdateReportStatus: (
    report: SupplierReport,
    status: ReportStatus,
    adminNote?: string
  ) => Promise<void>;
  onUpdateCommission: (rate: number) => Promise<void>;
  onVerifyUserId: (user: UserAccount, status: 'verified' | 'rejected') => Promise<void>;
  onExit: () => void;
}

function formatReportDate(createdAt: unknown, fallback?: string): string {
  if (
    createdAt &&
    typeof createdAt === 'object' &&
    'toDate' in createdAt &&
    typeof (createdAt as { toDate: () => Date }).toDate === 'function'
  ) {
    return (createdAt as { toDate: () => Date }).toDate().toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  return fallback || 'Recently';
}

export function AdminDashboard({
  previewOnly,
  applications,
  reports,
  usersPendingId,
  commissionRate,
  onReviewApplication,
  onUpdateReportStatus,
  onUpdateCommission,
  onVerifyUserId,
  onExit,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<'apps' | 'reports' | 'comm' | 'ids'>('apps');
  const [draftRate, setDraftRate] = useState(commissionRate);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyReportId, setBusyReportId] = useState<string | null>(null);

  const pendingCount = applications.filter((a) => a.status === 'Pending').length;
  const openReportsCount = reports.filter(
    (r) => r.status === 'Open' || r.status === 'Under Review'
  ).length;
  const pendingIdsCount = usersPendingId.filter((u) => u.idSubmitted && u.idStatus === 'pending').length;

  const sampleBooking = 32000;
  const sampleCommission = Math.round((sampleBooking * draftRate) / 100);
  const monthlyTotal = 1180000;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      <div className="flex items-center justify-between gap-4 border-b border-[var(--eh-line)] pb-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--eh-ink)]">Admin dashboard</h1>
          <p className="text-sm text-[var(--eh-mute)]">
            {previewOnly
              ? 'Preview mode — changes apply to this session only.'
              : 'Manage supplier applications, platform commission, and ID verifications.'}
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

      {/* Interactive segmented tab strip */}
      <div role="tablist" className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'apps'}
          onClick={() => setTab('apps')}
          className={`min-h-[40px] px-4 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'apps'
              ? 'bg-[var(--eh-ink)] text-[var(--eh-bg)] border-[var(--eh-ink)]'
              : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          Applications{pendingCount > 0 ? ` (${pendingCount})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'reports'}
          onClick={() => setTab('reports')}
          className={`min-h-[40px] px-4 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'reports'
              ? 'bg-[var(--eh-ink)] text-[var(--eh-bg)] border-[var(--eh-ink)]'
              : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          Reports{openReportsCount > 0 ? ` (${openReportsCount})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'comm'}
          onClick={() => setTab('comm')}
          className={`min-h-[40px] px-4 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'comm'
              ? 'bg-[var(--eh-ink)] text-[var(--eh-bg)] border-[var(--eh-ink)]'
              : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
          }`}
        >
          Commission
        </button>
        {!previewOnly && (
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'ids'}
            onClick={() => setTab('ids')}
            className={`min-h-[40px] px-4 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              tab === 'ids'
                ? 'bg-[var(--eh-ink)] text-[var(--eh-bg)] border-[var(--eh-ink)]'
                : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
            }`}
          >
            ID verification{pendingIdsCount > 0 ? ` (${pendingIdsCount})` : ''}
          </button>
        )}
      </div>

      {tab === 'apps' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {applications.map((app) => (
            <article
              key={app.id}
              className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-5 space-y-3 flex flex-col justify-between shadow-md shadow-black/10 hover:border-[var(--eh-glass-border-hover)] transition-all"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-bold text-[var(--eh-ink)]">{app.businessName}</h2>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                      app.status === 'Approved'
                        ? 'text-[var(--eh-ok)]'
                        : app.status === 'Rejected'
                        ? 'text-[var(--eh-brand)]'
                        : 'text-[var(--eh-sun)]'
                    }`}
                  >
                    {app.status === 'Approved' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : app.status === 'Rejected' ? (
                      <XCircle className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    <span>{app.status}</span>
                  </span>
                </div>
                <p className="text-sm text-[var(--eh-mute)]">
                  {app.category} · {app.city}
                </p>
                <p className="text-sm text-[var(--eh-ink)]">
                  {app.email || 'No email given'}
                  <br />
                  {app.phone}
                </p>
                <p className="text-xs text-[var(--eh-mute)]">
                  Submitted {app.submittedLabel || 'recently'}
                </p>
              </div>

              {app.status === 'Pending' && (
                <div className="flex items-center gap-3 pt-2 border-t border-[var(--eh-line)]">
                  <button
                    type="button"
                    onClick={() => onReviewApplication(app, 'Rejected')}
                    className="flex-1 min-h-[42px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-sm font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] transition-colors cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => onReviewApplication(app, 'Approved')}
                    className="flex-1 min-h-[42px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Approve
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-8 text-center">
              <p className="text-sm text-[var(--eh-mute)]">No supplier reports submitted yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reports.map((report) => {
                const currentNote = noteDrafts[report.id] ?? report.adminNote ?? '';
                const isBusy = busyReportId === report.id;
                const handleModerate = async (status: ReportStatus) => {
                  setBusyReportId(report.id);
                  try {
                    await onUpdateReportStatus(report, status, currentNote.trim().slice(0, 400));
                  } finally {
                    setBusyReportId(null);
                  }
                };

                return (
                  <article
                    key={report.id}
                    className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-5 space-y-3.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="text-base font-bold text-[var(--eh-ink)] truncate">
                            {report.supplierName}
                          </h2>
                          <p className="text-xs font-semibold text-[var(--eh-brand)] mt-0.5">
                            {report.reason}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                            report.status === 'Resolved'
                              ? 'text-[var(--eh-ok)]'
                              : report.status === 'Under Review'
                              ? 'text-[var(--eh-brand)]'
                              : report.status === 'Dismissed'
                              ? 'text-[var(--eh-mute)]'
                              : 'text-[var(--eh-sun)]'
                          }`}
                        >
                          {report.status === 'Resolved' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          ) : report.status === 'Under Review' ? (
                            <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                          ) : report.status === 'Dismissed' ? (
                            <XCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
                          ) : (
                            <Flag className="w-3.5 h-3.5" strokeWidth={1.5} />
                          )}
                          <span>{report.status}</span>
                        </span>
                      </div>

                      <p className="text-sm text-[var(--eh-ink)] leading-relaxed rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-2.5">
                        {report.details || 'No additional details provided.'}
                      </p>

                      <div className="space-y-1 text-xs text-[var(--eh-mute)]">
                        <p>
                          Reported by <span className="text-[var(--eh-ink)] font-medium">{report.reporterName}</span>
                          {report.reporterEmail ? ` (${report.reporterEmail})` : ''}
                        </p>
                        {(report.bookingDate || report.bookingId) && (
                          <p className="tabular-nums">
                            Booking: {report.bookingDate || 'Date N/A'}
                            {report.bookingId ? ` · #${report.bookingId}` : ''}
                          </p>
                        )}
                        <p>Submitted {formatReportDate(report.createdAt, report.createdLabel)}</p>
                      </div>

                      <div className="space-y-1 pt-1">
                        <label
                          htmlFor={`admin-note-${report.id}`}
                          className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--eh-mute)]"
                        >
                          Admin note
                        </label>
                        <input
                          id={`admin-note-${report.id}`}
                          type="text"
                          maxLength={400}
                          value={currentNote}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({
                              ...prev,
                              [report.id]: e.target.value.slice(0, 400),
                            }))
                          }
                          placeholder="Add internal moderation note (optional)"
                          className="w-full min-h-[38px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-1.5 text-xs text-[var(--eh-ink)] placeholder:text-[var(--eh-mute)]/70 focus:outline-none focus:border-[var(--eh-brand)]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--eh-line)]">
                      <button
                        type="button"
                        disabled={isBusy || report.status === 'Under Review'}
                        onClick={() => handleModerate('Under Review')}
                        className="flex-1 min-h-[38px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        Under Review
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || report.status === 'Resolved'}
                        onClick={() => handleModerate('Resolved')}
                        className="flex-1 min-h-[38px] rounded-xl bg-[var(--eh-ok)] text-white px-3 text-xs font-semibold hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || report.status === 'Dismissed'}
                        onClick={() => handleModerate('Dismissed')}
                        className="min-h-[38px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 text-xs font-semibold text-[var(--eh-mute)] hover:text-[var(--eh-ink)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'comm' && (
        <div className="max-w-lg space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--eh-ink)]">Commission rate</h2>
            <p className="text-sm text-[var(--eh-mute)]">Applied to every confirmed booking.</p>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="number"
              min={0}
              max={50}
              value={draftRate}
              onChange={(e) => {
                const next = Math.max(0, Math.min(50, Number(e.target.value) || 0));
                setDraftRate(next);
              }}
              aria-label="Commission percent"
              className="w-28 min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] px-3.5 py-2 text-base font-semibold tabular-nums text-[var(--eh-ink)]"
            />
            <span className="text-sm text-[var(--eh-ink)]">percent</span>
            <button
              type="button"
              onClick={() => onUpdateCommission(draftRate)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Save rate
            </button>
          </div>

          <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-5 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span>Sample booking</span>
              <strong className="tabular-nums">{formatPhp(sampleBooking)}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span>Commission ({draftRate}%)</span>
              <strong className="tabular-nums">{formatPhp(sampleCommission)}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span>Supplier earns</span>
              <strong className="tabular-nums">{formatPhp(sampleBooking - sampleCommission)}</strong>
            </div>
            <p className="pt-2 border-t border-[var(--eh-line)] text-xs text-[var(--eh-mute)] tabular-nums">
              24 confirmed bookings worth {formatPhp(monthlyTotal)} would earn the platform{' '}
              {formatPhp(Math.round((monthlyTotal * draftRate) / 100))}.
            </p>
          </div>
        </div>
      )}

      {tab === 'ids' && !previewOnly && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {usersPendingId.filter((u) => u.idSubmitted).length === 0 ? (
            <p className="text-sm text-[var(--eh-mute)]">No submitted IDs to review yet.</p>
          ) : (
            usersPendingId
              .filter((u) => u.idSubmitted)
              .map((u) => (
                <article
                  key={u.uid}
                  className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-[var(--eh-ink)]">{u.name}</h2>
                      <p className="text-xs text-[var(--eh-mute)]">{u.email}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold capitalize text-[var(--eh-ink)]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[var(--eh-ok)]" />
                      <span>{u.idStatus}</span>
                    </span>
                  </div>
                  <p className="text-sm text-[var(--eh-mute)]">
                    {u.idType} · DOB: {u.dob || '—'} ·{' '}
                    {u.idNoExpiry ? 'No expiry' : `Expires ${u.idExpiry || '—'}`}
                  </p>
                  {u.idImagePreview && (
                    <img
                      src={u.idImagePreview}
                      alt={`ID submitted by ${u.name}`}
                      className="w-full max-h-44 object-contain rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)]"
                    />
                  )}
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onVerifyUserId(u, 'rejected')}
                      className="flex-1 min-h-[40px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-sm font-semibold text-[var(--eh-ink)] cursor-pointer"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => onVerifyUserId(u, 'verified')}
                      className="flex-1 min-h-[40px] rounded-xl bg-[var(--eh-ok)] text-white text-sm font-semibold cursor-pointer"
                    >
                      Verify ID
                    </button>
                  </div>
                </article>
              ))
          )}
        </div>
      )}
    </div>
  );
}
