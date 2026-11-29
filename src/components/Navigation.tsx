import { useState, useRef, useEffect } from 'react';
import {
  Bell,
  Bookmark,
  Briefcase,
  CalendarCheck2,
  Compass,
  Download,
  LogOut,
  MessageSquare,
  Moon,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Upload,
  User,
} from 'lucide-react';
import type { AppTab, UserAccount } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { BrandLogo } from './BrandLogo';

interface NavigationProps {
  activeTab: AppTab;
  isTabActive: boolean;
  userAccount: UserAccount;
  isAdmin: boolean;
  isApprovedSupplier: boolean;
  isAuthenticated: boolean;
  isDark: boolean;
  unreadMessageCount: number;
  searchQuery?: string;
  activeFilterCount?: number;
  onSearchChange?: (val: string) => void;
  onOpenFilters?: () => void;
  onSelectTab: (tab: AppTab) => void;
  onToggleTheme: () => void;
  onOpenSupplierDashboard: () => void;
  onOpenAdminDashboard: () => void;
  onOpenIdReupload?: () => void;
  onOpenAuthModal?: () => void;
  canInstallApp?: boolean;
  onInstallApp?: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: AppTab; label: string; mobileLabel?: string; icon: typeof Compass }[] = [
  { id: 'home', label: 'Explore', icon: Compass },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck2 },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'notifications', label: 'Notifications', mobileLabel: 'Alerts', icon: Bell },
];

export function TopBar({
  activeTab,
  isTabActive,
  userAccount,
  isAdmin,
  isApprovedSupplier,
  isAuthenticated,
  isDark,
  searchQuery = '',
  activeFilterCount = 0,
  onSearchChange,
  onOpenFilters,
  onSelectTab,
  onToggleTheme,
  onOpenSupplierDashboard,
  onOpenAdminDashboard,
  onOpenIdReupload,
  onOpenAuthModal,
  canInstallApp = false,
  onInstallApp,
  onSignOut,
}: NavigationProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const showMobileSearch = isTabActive && activeTab === 'home' && Boolean(onSearchChange);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 pt-safe border-b border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/85 backdrop-blur-[16px] shadow-sm">
      <div className="w-full max-w-[430px] mx-auto min-h-[60px] px-4 py-1.5 flex items-center justify-between gap-2">
        {/* Brand wordmark when not in search-first explore bar */}
        {!showMobileSearch && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onSelectTab('home');
            }}
            aria-label="EventHub PH Home"
            className="inline-flex items-center min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandLogo size="sm" />
          </button>
        )}

        {/* Mobile search-first header on Explore */}
        {showMobileSearch && (
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(6);
                onSelectTab('home');
              }}
              aria-label="EventHub PH"
              className="shrink-0 w-11 h-11 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-elevated)]/65 backdrop-blur-[16px] text-[var(--eh-accent)] font-display italic font-bold text-sm tracking-tight flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              EH
            </button>
            <div className="relative flex-1 min-w-0">
              <Search
                strokeWidth={1.5}
                className="w-4 h-4 text-[var(--eh-icon-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Search suppliers, towns"
                aria-label="Search suppliers"
                className="w-full h-11 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-elevated)]/65 backdrop-blur-[16px] pl-9 pr-3 text-sm text-[var(--eh-ink)] placeholder:text-[var(--eh-mute)] focus:outline-none focus:border-[var(--eh-glass-border-hover)] focus:bg-[var(--eh-card)]/85 transition-colors"
              />
            </div>
            {onOpenFilters && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  onOpenFilters();
                }}
                aria-label="Open filters"
                className={`relative shrink-0 w-11 h-11 rounded-xl border border-[var(--eh-glass-border)] backdrop-blur-[16px] inline-flex items-center justify-center active:scale-95 transition-colors cursor-pointer ${
                  activeFilterCount > 0
                    ? 'bg-[var(--eh-cat-active-bg)]/85 text-[var(--eh-accent)] border-[var(--eh-cat-active-border)]'
                    : 'bg-[var(--eh-elevated)]/65 text-[var(--eh-icon-muted)]'
                }`}
              >
                <SlidersHorizontal strokeWidth={1.5} className="w-4 h-4" />
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[var(--eh-accent)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            )}
          </div>
        )}

        {/* Primary account menu action or Sign in button */}
        {!isAuthenticated ? (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onOpenAuthModal?.();
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer shadow-sm transition-colors"
          >
            Sign in
          </button>
        ) : (
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(6);
                setMenuOpen((prev) => !prev);
              }}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Account menu"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] px-2.5 text-xs font-medium text-[var(--eh-ink)] hover:opacity-85 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <User strokeWidth={1.5} className="w-4 h-4 text-[var(--eh-icon-muted)]" />
              {!showMobileSearch && (
                <span className="max-w-[96px] truncate">{userAccount.name.split(' ')[0]}</span>
              )}
            </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--eh-glass-border-prominent)] bg-[var(--eh-card)]/92 backdrop-blur-[20px] shadow-2xl p-2 z-50"
            >
              <div className="px-3 py-2.5 border-b border-[var(--eh-glass-border)]">
                <p className="text-sm font-semibold text-[var(--eh-ink)] truncate">{userAccount.name}</p>
                <p className="text-xs text-[var(--eh-mute)] truncate">{userAccount.email}</p>
                <p className="mt-1 text-xs text-[var(--eh-mute)]">
                  ID status:{' '}
                  <span
                    className={`font-semibold capitalize ${
                      userAccount.idStatus === 'verified'
                        ? 'text-[var(--eh-ok)]'
                        : userAccount.idStatus === 'rejected'
                        ? 'text-[var(--eh-brand)]'
                        : 'text-[var(--eh-sun)]'
                    }`}
                  >
                    {userAccount.idStatus}
                  </span>
                </p>
              </div>

              <div className="py-1 space-y-0.5">
                {userAccount.idStatus !== 'verified' && onOpenIdReupload && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      triggerHaptic(6);
                      onOpenIdReupload();
                      setMenuOpen(false);
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-[var(--eh-brand)] hover:bg-[var(--eh-bg)] transition-colors text-left cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>
                      {userAccount.idStatus === 'rejected' ? 'Re-upload ID' : 'Update ID photo'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    triggerHaptic(6);
                    onToggleTheme();
                    setMenuOpen(false);
                  }}
                  className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[var(--eh-ink)] hover:bg-[var(--eh-bg)] transition-colors text-left cursor-pointer"
                >
                  {isDark ? <Sun className="w-4 h-4 text-[var(--eh-sun)]" /> : <Moon className="w-4 h-4" />}
                  <span>{isDark ? 'Switch to light mode' : 'Switch to dark mode'}</span>
                </button>

                {canInstallApp && onInstallApp && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      triggerHaptic(6);
                      onInstallApp();
                      setMenuOpen(false);
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[var(--eh-ink)] hover:bg-[var(--eh-bg)] transition-colors text-left cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-[var(--eh-brand)]" />
                    <span>Install EventHub PH</span>
                  </button>
                )}

                {isApprovedSupplier && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onOpenSupplierDashboard();
                      setMenuOpen(false);
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[var(--eh-ink)] hover:bg-[var(--eh-bg)] transition-colors text-left cursor-pointer"
                  >
                    <Briefcase className="w-4 h-4 text-[var(--eh-brand)]" />
                    <span>Supplier dashboard</span>
                  </button>
                )}

                {isAdmin && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onOpenAdminDashboard();
                      setMenuOpen(false);
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[var(--eh-ink)] hover:bg-[var(--eh-bg)] transition-colors text-left cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-[var(--eh-ok)]" />
                    <span>Admin dashboard</span>
                  </button>
                )}
              </div>

              <div className="pt-1 border-t border-[var(--eh-line)]">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut();
                  }}
                  className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[var(--eh-brand)] hover:bg-[var(--eh-bg)] transition-colors text-left font-medium cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
          </div>
        )}
      </div>
    </header>
  );
}

interface MobileBottomNavProps {
  activeTab: AppTab;
  isTabActive: boolean;
  unreadMessageCount?: number;
  unreadNotificationCount?: number;
  onSelectTab: (tab: AppTab) => void;
}

export function MobileBottomNav({
  activeTab,
  isTabActive,
  unreadMessageCount = 0,
  unreadNotificationCount = 0,
  onSelectTab,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 mx-auto w-full max-w-[430px] z-30 pb-safe border-t md:border-x border-[var(--eh-glass-border)] bg-[var(--eh-card)]/85 backdrop-blur-[16px] shadow-lg grid grid-cols-5 px-1"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isTabActive && activeTab === item.id;
        const badgeCount =
          item.id === 'notifications'
            ? unreadNotificationCount
            : item.id === 'messages'
            ? unreadMessageCount
            : 0;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onSelectTab(item.id);
            }}
            className={`relative min-h-[64px] py-2 flex flex-col items-center justify-center gap-1 text-[11px] tracking-[0.01em] active:scale-95 transition-colors cursor-pointer ${
              active ? 'text-[var(--eh-accent)] font-semibold' : 'text-[var(--eh-mute)] font-medium'
            }`}
          >
            {active && (
              <span
                aria-hidden="true"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-[2px] rounded-full bg-[var(--eh-accent)]"
              />
            )}
            <span className="relative w-9 h-6 flex items-center justify-center">
              <Icon
                className={`w-[19px] h-[19px] ${
                  active ? 'text-[var(--eh-accent)]' : 'text-[var(--eh-icon-muted)]'
                }`}
                strokeWidth={active ? 1.85 : 1.5}
              />
              {badgeCount > 0 && (
                <span
                  aria-label={`${badgeCount} unread`}
                  className="absolute -top-1 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--eh-accent)] text-white text-[9px] font-bold leading-none flex items-center justify-center tabular-nums ring-2 ring-[var(--eh-card)]"
                >
                  {badgeCount > 9 ? '9+' : badgeCount}
                </span>
              )}
            </span>
            <span className="whitespace-nowrap leading-none">{item.mobileLabel || item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
