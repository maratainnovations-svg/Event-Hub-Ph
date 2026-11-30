import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Eye,
  Flag,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { formatPhp } from '../data/suppliers';
import { triggerHaptic } from '../utils/haptics';
import type {
  AdCampaign,
  IdStatus,
  IdVerificationMessage,
  IdVerificationThread,
  ReportStatus,
  SupplierApplication,
  SupplierReport,
  UserAccount,
} from '../types';
import { formatBubbleTime, formatShortTime } from '../utils/formatTime';

interface AdminDashboardProps {
  previewOnly: boolean;
  applications: SupplierApplication[];
  reports: SupplierReport[];
  usersPendingId: UserAccount[];
  idThreads: IdVerificationThread[];
  activeIdChatUserUid: string | null;
  activeIdChatMessages: IdVerificationMessage[];
  commissionRate: number;
  ads: AdCampaign[];
  onReviewApplication: (app: SupplierApplication, status: 'Approved' | 'Rejected') => Promise<void>;
  onBulkApproveApplications?: (apps: SupplierApplication[]) => Promise<void>;
  onUpdateReportStatus: (
    report: SupplierReport,
    status: ReportStatus,
    adminNote?: string
  ) => Promise<void>;
  onBulkUpdateReports?: (reports: SupplierReport[], status: ReportStatus) => Promise<void>;
  onUpdateCommission: (rate: number) => Promise<void>;
  onVerifyUserId: (user: UserAccount, status: 'verified' | 'rejected') => Promise<void>;
  onBulkVerifyUserIds?: (users: UserAccount[]) => Promise<void>;
  onSelectIdChatUser: (user: UserAccount | null) => void;
  onSendAdminIdMessage: (user: UserAccount, text: string) => Promise<void>;
  onReviewAd: (ad: AdCampaign, status: 'Approved' | 'Rejected' | 'Active' | 'Completed', adminNote?: string) => Promise<void>;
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

const ADMIN_ID_QUICK_REPLIES = [
  'Please upload a clearer photo of your ID.',
  'The name on your ID must match your Google account.',
  'Your ID verification is currently under review.',
];

export function AdminDashboard({
  previewOnly,
  applications,
  reports,
  usersPendingId,
  idThreads,
  activeIdChatUserUid,
  activeIdChatMessages,
  commissionRate,
  ads,
  onReviewApplication,
  onBulkApproveApplications,
  onUpdateReportStatus,
  onBulkUpdateReports,
  onUpdateCommission,
  onVerifyUserId,
  onBulkVerifyUserIds,
  onSelectIdChatUser,
  onSendAdminIdMessage,
  onReviewAd,
  onExit,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<'apps' | 'reports' | 'comm' | 'ids' | 'ads'>('apps');
  const [searchQuery, setSearchQuery] = useState('');
  const [appFilter, setAppFilter] = useState<'all' | 'Pending' | 'Approved' | 'Rejected'>('all');
  const [reportFilter, setReportFilter] = useState<'all' | 'open' | ReportStatus>('all');
  const [idFilter, setIdFilter] = useState<'all' | IdStatus>('all');
  const [selectedAppIds, setSelectedAppIds] = useState<Set<string>>(new Set());
  const [selectedReportIds, setSelectedReportIds] = useState<Set<string>>(new Set());
  const [selectedUserUids, setSelectedUserUids] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);

  const [draftRate, setDraftRate] = useState(commissionRate);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [adNoteDrafts, setAdNoteDrafts] = useState<Record<string, string>>({});
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [busyAdId, setBusyAdId] = useState<string | null>(null);
  const [idChatDraft, setIdChatDraft] = useState('');
  const [sendingIdMsg, setSendingIdMsg] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const activeIdChatUser =
    usersPendingId.find((u) => u.uid === activeIdChatUserUid) || null;

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeIdChatMessages.length, activeIdChatUserUid]);

  const idThreadByUid = useMemo(() => {
    const map = new Map<string, IdVerificationThread>();
    for (const t of idThreads) {
      map.set(t.userUid, t);
    }
    return map;
  }, [idThreads]);

  const q = searchQuery.trim().toLowerCase();

  const pendingCount = applications.filter((a) => a.status === 'Pending').length;
  const openReportsCount = reports.filter(
    (r) => r.status === 'Open' || r.status === 'Under Review'
  ).length;
  const submittedUsers = useMemo(
    () => usersPendingId.filter((u) => u.idSubmitted),
    [usersPendingId]
  );
  const pendingIdsCount = submittedUsers.filter((u) => u.idStatus === 'pending').length;
  const pendingAdsCount = ads.filter((a) => a.status === 'Pending').length;
  const filteredAds = useMemo(
    () =>
      ads.filter((a) => {
        if (!q) return true;
        return `${a.supplierName} ${a.headline} ${a.paymentMethod}`.toLowerCase().includes(q);
      }),
    [ads, q]
  );

  const filteredApplications = useMemo(
    () =>
      applications.filter((a) => {
        if (appFilter !== 'all' && a.status !== appFilter) return false;
        if (!q) return true;
        return `${a.businessName} ${a.email} ${a.category} ${a.city} ${a.phone}`
          .toLowerCase()
          .includes(q);
      }),
    [applications, appFilter, q]
  );

  const filteredReports = useMemo(
    () =>
      reports.filter((r) => {
        if (reportFilter === 'open') {
          if (r.status !== 'Open' && r.status !== 'Under Review') return false;
        } else if (reportFilter !== 'all' && r.status !== reportFilter) {
          return false;
        }
        if (!q) return true;
        return `${r.supplierName} ${r.reporterName} ${r.reporterEmail} ${r.reason} ${r.details}`
          .toLowerCase()
          .includes(q);
      }),
    [reports, reportFilter, q]
  );

  const filteredUsersForId = useMemo(
    () =>
      [...submittedUsers]
        .filter((u) => {
          if (idFilter !== 'all' && u.idStatus !== idFilter) return false;
          if (!q) return true;
          return `${u.name} ${u.email} ${u.idType}`.toLowerCase().includes(q);
        })
        .sort((a, b) => {
          const rank = (s: UserAccount['idStatus']) =>
            s === 'pending' ? 0 : s === 'rejected' ? 1 : 2;
          return rank(a.idStatus) - rank(b.idStatus);
        }),
    [submittedUsers, idFilter, q]
  );

  const sampleBooking = 32000;
  const sampleCommission = Math.round((sampleBooking * draftRate) / 100);
  const monthlyTotal = 1180000;

  return (
    <div className="space-y-5 pb-10">
      <div className="flex items-start justify-between gap-3 border-b border-[var(--eh-line)] pb-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-[var(--eh-ink)]">Admin dashboard</h1>
          <p className="text-xs text-[var(--eh-mute)] mt-0.5 leading-relaxed">
            {previewOnly
              ? 'Preview mode — changes apply to this session only.'
              : 'Manage supplier applications, platform commission, and ID verifications.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-xs font-semibold text-[var(--eh-ink)] whitespace-nowrap shrink-0 cursor-pointer hover:border-[var(--eh-glass-border-hover)]"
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
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'apps'
              ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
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
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'reports'
              ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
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
          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            tab === 'comm'
              ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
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
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              tab === 'ids'
                ? 'bg-[var(--eh-brand)] text-white border-[var(--eh-brand)]'
                : 'bg-[var(--eh-card)]/70 backdrop-blur-[16px] text-[var(--eh-ink)] border-[var(--eh-glass-border)] hover:border-[var(--eh-glass-border-hover)]'
            }`}
          >
            ID verification{pendingIdsCount > 0 ? ` (${pendingIdsCount})` : ''}
          </button>
        )}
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
          Supplier Ads{pendingAdsCount > 0 ? ` (${pendingAdsCount})` : ''}
        </button>
      </div>

      {/* Search bar for Applications, Reports & ID Verification */}
      {tab !== 'comm' && !activeIdChatUser && (
        <div className="relative">
          <Search
            strokeWidth={1.5}
            className="w-4 h-4 text-[var(--eh-icon-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              tab === 'apps'
                ? 'Search business name, email, or city...'
                : tab === 'reports'
                ? 'Search supplier, reporter email, or reason...'
                : 'Search user name, email, or ID type...'
            }
            aria-label="Search admin records"
            className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] pl-10 pr-10 py-2 text-sm text-[var(--eh-ink)] placeholder:text-[var(--eh-mute)] focus:outline-none focus:border-[var(--eh-brand)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-lg text-[var(--eh-mute)] hover:text-[var(--eh-ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {tab === 'apps' && (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { id: 'all', label: `All (${applications.length})` },
                { id: 'Pending', label: `Pending Suppliers (${pendingCount})` },
                {
                  id: 'Approved',
                  label: `Approved (${applications.filter((a) => a.status === 'Approved').length})`,
                },
                {
                  id: 'Rejected',
                  label: `Rejected (${applications.filter((a) => a.status === 'Rejected').length})`,
                },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setAppFilter(chip.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                  appFilter === chip.id
                    ? 'bg-[var(--eh-brand)] border-[var(--eh-brand)] text-white'
                    : 'bg-[var(--eh-card)] border-[var(--eh-line)] text-[var(--eh-mute)] hover:text-[var(--eh-ink)]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {onBulkApproveApplications && pendingCount > 0 && (
            <div className="rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] px-3 py-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const visiblePending = filteredApplications.filter((a) => a.status === 'Pending');
                  const allSelected =
                    visiblePending.length > 0 &&
                    visiblePending.every((a) => selectedAppIds.has(a.id));
                  setSelectedAppIds(
                    allSelected ? new Set() : new Set(visiblePending.map((a) => a.id))
                  );
                }}
                className="min-h-[38px] text-xs font-semibold text-[var(--eh-ink)] hover:text-[var(--eh-brand)] cursor-pointer"
              >
                {filteredApplications.filter((a) => a.status === 'Pending').length > 0 &&
                filteredApplications
                  .filter((a) => a.status === 'Pending')
                  .every((a) => selectedAppIds.has(a.id))
                  ? 'Clear selection'
                  : 'Select all pending'}
              </button>
              {selectedAppIds.size > 0 && (
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={async () => {
                    const targets = applications.filter(
                      (a) => selectedAppIds.has(a.id) && a.status === 'Pending'
                    );
                    if (!targets.length) return;
                    setBulkBusy(true);
                    try {
                      await onBulkApproveApplications(targets);
                      setSelectedAppIds(new Set());
                    } finally {
                      setBulkBusy(false);
                    }
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--eh-ok)] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Approve selected ({selectedAppIds.size})
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4">
            {filteredApplications.length === 0 ? (
              <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-8 text-center">
                <p className="text-sm text-[var(--eh-mute)]">No matching supplier applications.</p>
              </div>
            ) : (
              filteredApplications.map((app) => {
                const isSelected = selectedAppIds.has(app.id);
                return (
                  <article
                    key={app.id}
                    className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-5 space-y-3 flex flex-col justify-between shadow-md shadow-black/10 hover:border-[var(--eh-glass-border-hover)] transition-all"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          {app.status === 'Pending' && onBulkApproveApplications && (
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={isSelected}
                              aria-label={`Select ${app.businessName}`}
                              onClick={() =>
                                setSelectedAppIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(app.id)) next.delete(app.id);
                                  else next.add(app.id);
                                  return next;
                                })
                              }
                              className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                                isSelected
                                  ? 'bg-[var(--eh-brand)] border-[var(--eh-brand)] text-white'
                                  : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-transparent'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                            </button>
                          )}
                          <h2 className="text-base font-bold text-[var(--eh-ink)] truncate">
                            {app.businessName}
                          </h2>
                        </div>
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
                      {(app.businessLogo || app.coverPhoto) && (
                        <div className="pt-2 space-y-2">
                          <div className="flex items-center gap-2.5">
                            {app.businessLogo && (
                              <div className="w-12 h-12 rounded-xl border border-[var(--eh-line)] bg-white dark:bg-[var(--eh-elevated)] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                                <img
                                  src={app.businessLogo}
                                  alt={`${app.businessName} logo`}
                                  className="w-full h-full object-contain"
                                />
                              </div>
                            )}
                            {app.coverPhoto && (
                              <div className="flex-1 aspect-[16/9] max-h-24 rounded-xl overflow-hidden border border-[var(--eh-line)] bg-[var(--eh-elevated)]">
                                <img
                                  src={app.coverPhoto}
                                  alt={`${app.businessName} cover`}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      <p className="text-xs text-[var(--eh-mute)]">
                        Submitted {app.submittedLabel || 'recently'}
                      </p>
                    </div>

                    {app.status === 'Pending' && (
                      <div className="flex items-center gap-3 pt-2 border-t border-[var(--eh-line)]">
                        <button
                          type="button"
                          onClick={() => onReviewApplication(app, 'Rejected')}
                          className="flex-1 min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-sm font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] transition-colors cursor-pointer"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => onReviewApplication(app, 'Approved')}
                          className="flex-1 min-h-[44px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-sm font-semibold transition-colors cursor-pointer"
                        >
                          Approve
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { id: 'all', label: `All (${reports.length})` },
                { id: 'open', label: `Open Reports (${openReportsCount})` },
                {
                  id: 'Resolved',
                  label: `Resolved (${reports.filter((r) => r.status === 'Resolved').length})`,
                },
                {
                  id: 'Dismissed',
                  label: `Dismissed (${reports.filter((r) => r.status === 'Dismissed').length})`,
                },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setReportFilter(chip.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                  reportFilter === chip.id
                    ? 'bg-[var(--eh-brand)] border-[var(--eh-brand)] text-white'
                    : 'bg-[var(--eh-card)] border-[var(--eh-line)] text-[var(--eh-mute)] hover:text-[var(--eh-ink)]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {onBulkUpdateReports && openReportsCount > 0 && (
            <div className="rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] px-3 py-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const visibleOpen = filteredReports.filter(
                    (r) => r.status === 'Open' || r.status === 'Under Review'
                  );
                  const allSelected =
                    visibleOpen.length > 0 &&
                    visibleOpen.every((r) => selectedReportIds.has(r.id));
                  setSelectedReportIds(
                    allSelected ? new Set() : new Set(visibleOpen.map((r) => r.id))
                  );
                }}
                className="min-h-[38px] text-xs font-semibold text-[var(--eh-ink)] hover:text-[var(--eh-brand)] cursor-pointer"
              >
                {filteredReports.filter((r) => r.status === 'Open' || r.status === 'Under Review')
                  .length > 0 &&
                filteredReports
                  .filter((r) => r.status === 'Open' || r.status === 'Under Review')
                  .every((r) => selectedReportIds.has(r.id))
                  ? 'Clear selection'
                  : 'Select all open'}
              </button>
              {selectedReportIds.size > 0 && (
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={async () => {
                    const targets = reports.filter((r) => selectedReportIds.has(r.id));
                    if (!targets.length) return;
                    setBulkBusy(true);
                    try {
                      await onBulkUpdateReports(targets, 'Under Review');
                      setSelectedReportIds(new Set());
                    } finally {
                      setBulkBusy(false);
                    }
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--eh-brand)] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Mark Under Review ({selectedReportIds.size})
                </button>
              )}
            </div>
          )}

          {filteredReports.length === 0 ? (
            <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-8 text-center">
              <p className="text-sm text-[var(--eh-mute)]">No matching supplier reports.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredReports.map((report) => {
                const isSelected = selectedReportIds.has(report.id);
                const canSelect = report.status === 'Open' || report.status === 'Under Review';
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
                        <div className="flex items-start gap-2.5 min-w-0">
                          {canSelect && onBulkUpdateReports && (
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={isSelected}
                              aria-label={`Select report on ${report.supplierName}`}
                              onClick={() =>
                                setSelectedReportIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(report.id)) next.delete(report.id);
                                  else next.add(report.id);
                                  return next;
                                })
                              }
                              className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                                isSelected
                                  ? 'bg-[var(--eh-brand)] border-[var(--eh-brand)] text-white'
                                  : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-transparent'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                            </button>
                          )}
                          <div className="min-w-0">
                            <h2 className="text-base font-bold text-[var(--eh-ink)] truncate">
                              {report.supplierName}
                            </h2>
                            <p className="text-xs font-semibold text-[var(--eh-brand)] mt-0.5">
                              {report.reason}
                            </p>
                          </div>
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
                          className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-2 text-xs text-[var(--eh-ink)] placeholder:text-[var(--eh-mute)]/70 focus:outline-none focus:border-[var(--eh-brand)]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--eh-line)]">
                      <button
                        type="button"
                        disabled={isBusy || report.status === 'Under Review'}
                        onClick={() => handleModerate('Under Review')}
                        className="flex-1 min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        Under Review
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || report.status === 'Resolved'}
                        onClick={() => handleModerate('Resolved')}
                        className="flex-1 min-h-[44px] rounded-xl bg-[var(--eh-ok)] text-white px-3 text-xs font-semibold hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || report.status === 'Dismissed'}
                        onClick={() => handleModerate('Dismissed')}
                        className="min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 text-xs font-semibold text-[var(--eh-mute)] hover:text-[var(--eh-ink)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-sm font-semibold active:scale-[0.96] active:brightness-95 transition-all duration-150 ease-out cursor-pointer"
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
        <div className="space-y-4">
          {activeIdChatUser ? (
            <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/80 backdrop-blur-[16px] p-4 flex flex-col h-[calc(100dvh-14rem)] min-h-[420px]">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--eh-line)]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectIdChatUser(null)}
                    aria-label="Back to ID list"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] active:scale-95 transition-transform cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[var(--eh-ink)] truncate">
                      {activeIdChatUser.name}
                    </h2>
                    <p className="text-xs text-[var(--eh-mute)] truncate">
                      {activeIdChatUser.idType} · {activeIdChatUser.email}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-semibold capitalize px-2.5 py-1 rounded-lg border shrink-0 ${
                    activeIdChatUser.idStatus === 'verified'
                      ? 'border-[var(--eh-ok)]/30 bg-[var(--eh-ok)]/10 text-[var(--eh-ok)]'
                      : activeIdChatUser.idStatus === 'rejected'
                      ? 'border-[var(--eh-brand)]/30 bg-[var(--eh-brand)]/10 text-[var(--eh-brand)]'
                      : 'border-[var(--eh-sun)]/35 bg-[var(--eh-sun)]/10 text-[var(--eh-sun)]'
                  }`}
                >
                  {activeIdChatUser.idStatus}
                </span>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-3.5 space-y-2.5">
                {activeIdChatMessages.length === 0 ? (
                  <p className="text-sm text-[var(--eh-mute)]">
                    Send a message to {activeIdChatUser.name} regarding their ID verification.
                  </p>
                ) : (
                  activeIdChatMessages.map((msg) => {
                    const isAdminMsg = msg.senderRole === 'admin';
                    const timeStr = formatBubbleTime(msg.createdAt);
                    return (
                      <div
                        key={msg.id}
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                          isAdminMsg
                            ? 'ml-auto bg-[var(--eh-brand)] text-white shadow-sm'
                            : 'mr-auto bg-[var(--eh-bg)] border border-[var(--eh-line)] text-[var(--eh-ink)]'
                        }`}
                      >
                        {!isAdminMsg && (
                          <p className="text-[11px] font-semibold text-[var(--eh-mute)] mb-0.5">
                            {msg.senderName}
                          </p>
                        )}
                        <p>{msg.text}</p>
                        {timeStr && (
                          <p
                            className={`mt-1 text-[10px] tabular-nums ${
                              isAdminMsg ? 'text-white/75 text-right' : 'text-[var(--eh-mute)]'
                            }`}
                          >
                            {timeStr}
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={chatBottomRef} />
              </div>

              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2.5 shrink-0">
                {ADMIN_ID_QUICK_REPLIES.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setIdChatDraft(preset)}
                    className="min-h-[36px] shrink-0 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-1.5 text-xs text-[var(--eh-ink)] hover:border-[var(--eh-brand)] transition-colors cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const trimmed = idChatDraft.trim();
                  if (!trimmed || sendingIdMsg) return;
                  setSendingIdMsg(true);
                  setIdChatDraft('');
                  try {
                    await onSendAdminIdMessage(activeIdChatUser, trimmed);
                  } finally {
                    setSendingIdMsg(false);
                  }
                }}
                className="shrink-0 pt-2.5 border-t border-[var(--eh-line)] flex items-center gap-2"
              >
                <input
                  value={idChatDraft}
                  onChange={(e) => setIdChatDraft(e.target.value)}
                  placeholder={`Message ${activeIdChatUser.name}`}
                  aria-label={`Message ${activeIdChatUser.name}`}
                  className="flex-1 min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2 text-sm text-[var(--eh-ink)] focus:outline-none focus:border-[var(--eh-brand)]"
                />
                <button
                  type="submit"
                  disabled={!idChatDraft.trim() || sendingIdMsg}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-sm font-semibold px-4 py-2 disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {(
                  [
                    { id: 'all', label: `All (${submittedUsers.length})` },
                    { id: 'pending', label: `Pending IDs (${pendingIdsCount})` },
                    {
                      id: 'rejected',
                      label: `Rejected (${submittedUsers.filter((u) => u.idStatus === 'rejected').length})`,
                    },
                    {
                      id: 'verified',
                      label: `Verified (${submittedUsers.filter((u) => u.idStatus === 'verified').length})`,
                    },
                  ] as const
                ).map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setIdFilter(chip.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                      idFilter === chip.id
                        ? 'bg-[var(--eh-brand)] border-[var(--eh-brand)] text-white'
                        : 'bg-[var(--eh-card)] border-[var(--eh-line)] text-[var(--eh-mute)] hover:text-[var(--eh-ink)]'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {onBulkVerifyUserIds && pendingIdsCount > 0 && (
                <div className="rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] px-3 py-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const visiblePending = filteredUsersForId.filter(
                        (u) => u.idStatus === 'pending'
                      );
                      const allSelected =
                        visiblePending.length > 0 &&
                        visiblePending.every((u) => selectedUserUids.has(u.uid));
                      setSelectedUserUids(
                        allSelected ? new Set() : new Set(visiblePending.map((u) => u.uid))
                      );
                    }}
                    className="min-h-[38px] text-xs font-semibold text-[var(--eh-ink)] hover:text-[var(--eh-brand)] cursor-pointer"
                  >
                    {filteredUsersForId.filter((u) => u.idStatus === 'pending').length > 0 &&
                    filteredUsersForId
                      .filter((u) => u.idStatus === 'pending')
                      .every((u) => selectedUserUids.has(u.uid))
                      ? 'Clear selection'
                      : 'Select all pending'}
                  </button>
                  {selectedUserUids.size > 0 && (
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={async () => {
                        const targets = submittedUsers.filter(
                          (u) => selectedUserUids.has(u.uid) && u.idStatus === 'pending'
                        );
                        if (!targets.length) return;
                        setBulkBusy(true);
                        try {
                          await onBulkVerifyUserIds(targets);
                          setSelectedUserUids(new Set());
                        } finally {
                          setBulkBusy(false);
                        }
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--eh-ok)] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Verify selected ({selectedUserUids.size})
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4">
                {filteredUsersForId.length === 0 ? (
                  <p className="text-sm text-[var(--eh-mute)]">No matching ID submissions.</p>
                ) : (
                  filteredUsersForId.map((u) => {
                    const thread = idThreadByUid.get(u.uid);
                    const isSelected = selectedUserUids.has(u.uid);
                    const threadTime = formatShortTime(thread?.updatedAt);
                    return (
                      <article
                        key={u.uid}
                        className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-card)] p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5 min-w-0">
                            {u.idStatus === 'pending' && onBulkVerifyUserIds && (
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={isSelected}
                                aria-label={`Select ${u.name}`}
                                onClick={() =>
                                  setSelectedUserUids((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(u.uid)) next.delete(u.uid);
                                    else next.add(u.uid);
                                    return next;
                                  })
                                }
                                className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                                  isSelected
                                    ? 'bg-[var(--eh-brand)] border-[var(--eh-brand)] text-white'
                                    : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-transparent'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                              </button>
                            )}
                            <div className="min-w-0">
                              <h2 className="text-base font-bold text-[var(--eh-ink)] truncate">
                                {u.name}
                              </h2>
                              <p className="text-xs text-[var(--eh-mute)] truncate">{u.email}</p>
                            </div>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold capitalize shrink-0 ${
                              u.idStatus === 'verified'
                                ? 'text-[var(--eh-ok)]'
                                : u.idStatus === 'rejected'
                                ? 'text-[var(--eh-brand)]'
                                : 'text-[var(--eh-sun)]'
                            }`}
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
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

                        {thread && (
                          <div className="rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 py-2 text-xs text-[var(--eh-mute)] flex items-center justify-between gap-2">
                            <p className="min-w-0 truncate">
                              <span className="font-semibold text-[var(--eh-ink)]">
                                {thread.lastSenderRole === 'user' ? 'User replied:' : 'Admin sent:'}
                              </span>{' '}
                              {thread.lastMessage}
                            </p>
                            {threadTime && (
                              <span className="text-[10px] tabular-nums shrink-0">{threadTime}</span>
                            )}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => onSelectIdChatUser(u)}
                            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 text-sm font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] transition-colors cursor-pointer"
                          >
                            <MessageSquare className="w-4 h-4 text-[var(--eh-brand)]" />
                            <span>{thread ? 'Chat' : 'Message'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onVerifyUserId(u, 'rejected')}
                            className="flex-1 min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-sm font-semibold text-[var(--eh-ink)] cursor-pointer"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => onVerifyUserId(u, 'verified')}
                            className="flex-1 min-h-[44px] rounded-xl bg-[var(--eh-ok)] text-white text-sm font-semibold cursor-pointer"
                          >
                            Verify ID
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Supplier Ads */}
      {tab === 'ads' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-5 space-y-3 shadow-md shadow-black/10">
            <h2 className="text-base font-bold text-[var(--eh-ink)]">Sponsored Supplier Ad Campaigns</h2>
            <p className="text-xs text-[var(--eh-mute)] leading-relaxed">
              Review and approve supplier ad campaigns (budget ₱100 – ₱20,000) for promoted Explore carousel placement.
            </p>
          </div>

          <div className="space-y-3">
            {filteredAds.length === 0 ? (
              <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-8 text-center shadow-md shadow-black/10">
                <p className="text-sm text-[var(--eh-mute)]">No supplier ad campaigns found.</p>
              </div>
            ) : (
              filteredAds.map((ad) => {
                const noteVal = adNoteDrafts[ad.id] ?? (ad.adminNote || '');
                const isBusy = busyAdId === ad.id;
                const handleAdAction = async (status: 'Approved' | 'Rejected' | 'Active' | 'Completed') => {
                  triggerHaptic(8);
                  setBusyAdId(ad.id);
                  try {
                    await onReviewAd(ad, status, noteVal);
                  } finally {
                    setBusyAdId(null);
                  }
                };

                return (
                  <article
                    key={ad.id}
                    className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-5 space-y-4 shadow-md shadow-black/10"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-[var(--eh-ink)]">{ad.supplierName}</h3>
                        <p className="text-xs font-semibold text-[var(--eh-ink)] mt-0.5">{ad.headline}</p>
                        <p className="text-xs text-[var(--eh-mute)] mt-1 tabular-nums">
                          Budget: {formatPhp(ad.budget)} · Paid via {ad.paymentMethod}
                          {ad.depositReference ? ` (Ref: ${ad.depositReference})` : ''}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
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

                    {ad.creatives.length > 0 && (
                      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                        {ad.creatives.map((c, i) => (
                          <img
                            key={i}
                            src={c}
                            alt="Ad creative"
                            className="w-20 h-20 rounded-xl object-cover border border-[var(--eh-line)] shrink-0"
                          />
                        ))}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="block text-xs text-[var(--eh-mute)]">Admin Note / Feedback</label>
                      <input
                        type="text"
                        maxLength={300}
                        value={noteVal}
                        onChange={(e) => setAdNoteDrafts({ ...adNoteDrafts, [ad.id]: e.target.value })}
                        placeholder="Optional feedback or receipt confirmation note..."
                        className="w-full min-h-[40px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3 text-xs text-[var(--eh-ink)]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAdAction('Approved')}
                        className="flex-1 min-h-[44px] rounded-xl bg-emerald-600 text-white font-semibold text-xs cursor-pointer hover:opacity-90 disabled:opacity-50"
                      >
                        {isBusy ? 'Saving...' : 'Approve Ad'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAdAction('Rejected')}
                        className="flex-1 min-h-[44px] rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 font-semibold text-xs cursor-pointer hover:opacity-90 disabled:opacity-50"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAdAction('Active')}
                        className="min-h-[44px] px-4 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] font-semibold text-xs cursor-pointer"
                      >
                        Set Active
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
