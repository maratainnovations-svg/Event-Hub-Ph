import {
  AlertCircle,
  Bookmark,
  Briefcase,
  CalendarCheck2,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  LogOut,
  MessageSquare,
  Moon,
  ShieldCheck,
  Sun,
  Upload,
  User,
} from 'lucide-react';
import type { AppTab, UserAccount } from '../types';
import { triggerHaptic } from '../utils/haptics';

interface MeViewProps {
  isAuthenticated: boolean;
  userAccount: UserAccount;
  isAdmin: boolean;
  isApprovedSupplier: boolean;
  isDark: boolean;
  savedCount: number;
  bookingsCount: number;
  canInstallApp?: boolean;
  onOpenAuthModal: () => void;
  onSelectTab: (tab: AppTab) => void;
  onToggleTheme: () => void;
  onOpenIdReupload: () => void;
  onOpenIdVerificationChat: () => void;
  onOpenSupplierDashboard: () => void;
  onOpenAdminDashboard: () => void;
  onInstallApp?: () => void;
  onSignOut: () => void;
}

function formatDob(dob: string): string {
  if (!dob) return 'Not provided';
  const parsed = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dob;
  return parsed.toLocaleDateString('en-PH', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function MeView({
  isAuthenticated,
  userAccount,
  isAdmin,
  isApprovedSupplier,
  isDark,
  savedCount,
  bookingsCount,
  canInstallApp = false,
  onOpenAuthModal,
  onSelectTab,
  onToggleTheme,
  onOpenIdReupload,
  onOpenIdVerificationChat,
  onOpenSupplierDashboard,
  onOpenAdminDashboard,
  onInstallApp,
  onSignOut,
}: MeViewProps) {
  const roleLabel = isAdmin
    ? 'Administrator'
    : isApprovedSupplier
    ? 'Verified Supplier'
    : 'Client Account';

  const initials = (userAccount.name || 'EH')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[var(--eh-ink)]">Me</h1>
      </div>

      {!isAuthenticated ? (
        <section className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)] p-5 shadow-sm space-y-4 text-center">
          <div className="w-16 h-16 rounded-full bg-[var(--eh-cat-active-bg)] border border-[var(--eh-cat-active-border)] mx-auto flex items-center justify-center">
            <User className="w-7 h-7 text-[var(--eh-brand)]" strokeWidth={1.6} />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[var(--eh-ink)]">Guest Visitor</h2>
            <p className="text-xs text-[var(--eh-mute)] max-w-xs mx-auto leading-relaxed">
              Sign in with Google to view your profile details, save suppliers, chat, and manage event bookings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onOpenAuthModal();
            }}
            className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-5 py-2.5 active:scale-[0.98] transition-all cursor-pointer shadow-sm shadow-[var(--eh-brand)]/20"
          >
            Sign in with Google
          </button>
        </section>
      ) : (
        <>
          {/* User Profile Header Card */}
          <section className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)] p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-full bg-[var(--eh-brand)] text-white font-bold text-lg flex items-center justify-center shrink-0 shadow-sm shadow-[var(--eh-brand)]/20">
                {initials || <User className="w-6 h-6" strokeWidth={1.6} />}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold text-[var(--eh-ink)] truncate">
                  {userAccount.name}
                </h2>
                <p className="text-xs text-[var(--eh-mute)] truncate">{userAccount.email}</p>
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[var(--eh-cat-active-bg)] border border-[var(--eh-cat-active-border)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--eh-brand)]">
                  {roleLabel}
                </span>
              </div>
            </div>

            {/* Profile Details Breakdown */}
            <div className="divide-y divide-[var(--eh-line)] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/60 overflow-hidden">
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className="text-[var(--eh-mute)]">Full name</span>
                <span className="font-semibold text-[var(--eh-ink)] text-right truncate">
                  {userAccount.name}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className="text-[var(--eh-mute)]">Date of birth</span>
                <span className="font-semibold text-[var(--eh-ink)] text-right tabular-nums">
                  {formatDob(userAccount.dob)}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className="text-[var(--eh-mute)]">Government ID</span>
                <span className="font-semibold text-[var(--eh-ink)] text-right truncate">
                  {userAccount.idType || 'PhilSys National ID'}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className="text-[var(--eh-mute)]">ID status</span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold capitalize ${
                    userAccount.idStatus === 'verified'
                      ? 'text-[var(--eh-ok)]'
                      : userAccount.idStatus === 'rejected'
                      ? 'text-[var(--eh-brand)]'
                      : 'text-[var(--eh-sun)]'
                  }`}
                >
                  {userAccount.idStatus === 'verified' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  ) : userAccount.idStatus === 'rejected' ? (
                    <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                  ) : (
                    <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                  )}
                  <span>{userAccount.idStatus}</span>
                </span>
              </div>
            </div>

            {userAccount.idStatus !== 'verified' && (
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    onOpenIdReupload();
                  }}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-xs font-semibold px-3.5 py-2 cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4" strokeWidth={1.75} />
                  <span>
                    {userAccount.idStatus === 'rejected' ? 'Re-upload ID' : 'Update ID photo'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    onOpenIdVerificationChat();
                  }}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)] text-[var(--eh-ink)] text-xs font-semibold px-3.5 py-2 hover:border-[var(--eh-glass-border-hover)] cursor-pointer transition-colors"
                >
                  <MessageSquare className="w-4 h-4 text-[var(--eh-brand)]" strokeWidth={1.75} />
                  <span>ID Support Chat</span>
                </button>
              </div>
            )}
          </section>

          {/* Quick Activity Shortcuts */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(6);
                onSelectTab('saved');
              }}
              className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)] p-4 text-left hover:border-[var(--eh-glass-border-hover)] active:scale-[0.98] transition-all cursor-pointer shadow-sm"
            >
              <div className="flex items-center justify-between">
                <Bookmark className="w-4 h-4 text-[var(--eh-brand)]" strokeWidth={1.75} />
                <ChevronRight className="w-4 h-4 text-[var(--eh-mute)]" strokeWidth={1.5} />
              </div>
              <p className="mt-2.5 text-xl font-bold text-[var(--eh-ink)] tabular-nums">
                {savedCount}
              </p>
              <p className="text-xs text-[var(--eh-mute)]">Saved suppliers</p>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(6);
                onSelectTab('bookings');
              }}
              className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)] p-4 text-left hover:border-[var(--eh-glass-border-hover)] active:scale-[0.98] transition-all cursor-pointer shadow-sm"
            >
              <div className="flex items-center justify-between">
                <CalendarCheck2 className="w-4 h-4 text-[var(--eh-brand)]" strokeWidth={1.75} />
                <ChevronRight className="w-4 h-4 text-[var(--eh-mute)]" strokeWidth={1.5} />
              </div>
              <p className="mt-2.5 text-xl font-bold text-[var(--eh-ink)] tabular-nums">
                {bookingsCount}
              </p>
              <p className="text-xs text-[var(--eh-mute)]">Event bookings</p>
            </button>
          </div>
        </>
      )}

      {/* Account & App Options */}
      <section className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)] divide-y divide-[var(--eh-line)] overflow-hidden shadow-sm">
        {isAuthenticated && isApprovedSupplier && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onOpenSupplierDashboard();
            }}
            className="w-full min-h-[50px] px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium text-[var(--eh-ink)] hover:bg-[var(--eh-bg)]/60 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Briefcase className="w-4 h-4 text-[var(--eh-brand)]" strokeWidth={1.75} />
              <span>Supplier dashboard</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[var(--eh-mute)]" strokeWidth={1.5} />
          </button>
        )}

        {isAuthenticated && isAdmin && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onOpenAdminDashboard();
            }}
            className="w-full min-h-[50px] px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium text-[var(--eh-ink)] hover:bg-[var(--eh-bg)]/60 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <ShieldCheck className="w-4 h-4 text-[var(--eh-ok)]" strokeWidth={1.75} />
              <span>Admin dashboard</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[var(--eh-mute)]" strokeWidth={1.5} />
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onToggleTheme();
          }}
          className="w-full min-h-[50px] px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium text-[var(--eh-ink)] hover:bg-[var(--eh-bg)]/60 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-3">
            {isDark ? (
              <Sun className="w-4 h-4 text-[var(--eh-sun)]" strokeWidth={1.75} />
            ) : (
              <Moon className="w-4 h-4 text-[var(--eh-icon-muted)]" strokeWidth={1.75} />
            )}
            <span>{isDark ? 'Switch to light mode' : 'Switch to dark mode'}</span>
          </span>
          <ChevronRight className="w-4 h-4 text-[var(--eh-mute)]" strokeWidth={1.5} />
        </button>

        {canInstallApp && onInstallApp && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onInstallApp();
            }}
            className="w-full min-h-[50px] px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium text-[var(--eh-ink)] hover:bg-[var(--eh-bg)]/60 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Download className="w-4 h-4 text-[var(--eh-brand)]" strokeWidth={1.75} />
              <span>Install EventHub PH</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[var(--eh-mute)]" strokeWidth={1.5} />
          </button>
        )}

        {isAuthenticated && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onSignOut();
            }}
            className="w-full min-h-[50px] px-4 py-3 flex items-center justify-between gap-3 text-sm font-semibold text-[var(--eh-brand)] hover:bg-[var(--eh-bg)]/60 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <LogOut className="w-4 h-4" strokeWidth={1.75} />
              <span>Sign out</span>
            </span>
          </button>
        )}
      </section>
    </div>
  );
}
