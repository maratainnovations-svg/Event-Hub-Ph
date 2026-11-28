import { useState, useRef, useEffect } from 'react';
import {
  Bell,
  Bookmark,
  Briefcase,
  CalendarCheck2,
  Compass,
  LogOut,
  MessageSquare,
  Moon,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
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
  isDark: boolean;
  unreadMessageCount: number;
  searchQuery?: string;
  activeFilterCount?: number;
  onSearchChange?: (val: string) => void;
  onOpenFilters?: () => void;
  onSelectTab: (tab: AppTab) => void;
  onToggleTheme: () => void;
  onOpenSupplierPortal: () => void;
  onOpenSupplierDashboard: () => void;
  onOpenAdminDashboard: () => void;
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
  isDark,
  searchQuery = '',
  activeFilterCount = 0,
  onSearchChange,
  onOpenFilters,
  onSelectTab,
  onToggleTheme,
  onOpenSupplierPortal,
  onOpenSupplierDashboard,
  onOpenAdminDashboard,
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
    <header className="sticky top-0 z-30 pt-safe border-b border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/80 backdrop-blur-[16px] shadow-sm">
      <div className="max-w-7xl mx-auto h-14 md:h-16 px-4 sm:px-6 flex items-center justify-between gap-2.5 md:gap-8">
        {/* Zone 1: Brand wordmark (desktop always; mobile when not in search-first explore bar) */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onSelectTab('home');
          }}
          aria-label="EventHub PH Home"
          className={`${
            showMobileSearch ? 'hidden md:inline-flex' : 'inline-flex'
          } items-center whitespace-nowrap shrink-0 cursor-pointer`}
        >
          <BrandLogo size="sm" />
        </button>

        {/* Mobile search-first header on Explore */}
        {showMobileSearch && (
          <div className="flex md:hidden items-center gap-2 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              aria-label="EventHub PH"
              className="shrink-0 w-9 h-9 rounded-lg border border-[var(--eh-glass-border)] bg-[var(--eh-elevated)]/60 backdrop-blur-[16px] text-[var(--eh-accent)] font-display italic font-bold text-sm tracking-tight flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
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
                className="w-full h-9 rounded-lg border border-[var(--eh-glass-border)] bg-[var(--eh-elevated)]/60 backdrop-blur-[16px] pl-9 pr-3 text-[13px] text-[var(--eh-ink)] placeholder:text-[var(--eh-mute)] focus:outline-none focus:border-[var(--eh-glass-border-hover)] focus:bg-[var(--eh-card)]/80 transition-colors"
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
                className={`relative shrink-0 w-9 h-9 rounded-lg border border-[var(--eh-glass-border)] backdrop-blur-[16px] inline-flex items-center justify-center active:scale-95 transition-colors cursor-pointer ${
                  activeFilterCount > 0
                    ? 'bg-[var(--eh-cat-active-bg)]/80 text-[var(--eh-accent)]'
                    : 'bg-[var(--eh-elevated)]/60 text-[var(--eh-icon-muted)]'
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

        {/* Zone 2: Desktop single-line nav links (3-zone Top Bar Contract) */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const active = isTabActive && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`whitespace-nowrap shrink-0 py-1.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--eh-accent)] border-[var(--eh-accent)] font-semibold'
                    : 'text-[var(--eh-mute)] border-transparent hover:text-[var(--eh-ink)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary account action */}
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
            className="h-9 md:min-h-[40px] inline-flex items-center gap-2 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/70 backdrop-blur-[16px] px-2.5 sm:px-3.5 text-xs sm:text-sm font-medium text-[var(--eh-ink)] hover:opacity-85 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <User strokeWidth={1.5} className="w-4 h-4 text-[var(--eh-icon-muted)]" />
            <span className="hidden sm:inline max-w-[120px] truncate">
              {userAccount.name.split(' ')[0]}
            </span>
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-72 rounded-2xl border border-[var(--eh-glass-border-prominent)] bg-[var(--eh-card)]/85 backdrop-blur-[20px] shadow-2xl p-2 z-50"
            >
              <div className="px-3 py-2.5 border-b border-[var(--eh-glass-border)]">
                <p className="text-sm font-semibold text-[var(--eh-ink)] truncate">{userAccount.name}</p>
                <p className="text-xs text-[var(--eh-mute)] truncate">{userAccount.email}</p>
                <p className="mt-1 text-xs text-[var(--eh-mute)]">
                  ID status:{' '}
                  <span className="font-medium text-[var(--eh-ink)] capitalize">{userAccount.idStatus}</span>
                </p>
              </div>

              <div className="py-1 space-y-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    triggerHaptic(6);
                    onToggleTheme();
                    setMenuOpen(false);
                  }}
                  className="w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[var(--eh-ink)] hover:bg-[var(--eh-bg)] transition-colors text-left cursor-pointer"
                >
                  {isDark ? <Sun className="w-4 h-4 text-[var(--eh-sun)]" /> : <Moon className="w-4 h-4" />}
                  <span>{isDark ? 'Switch to light mode' : 'Switch to dark mode'}</span>
                </button>

                {isApprovedSupplier ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onOpenSupplierDashboard();
                      setMenuOpen(false);
                    }}
                    className="w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[var(--eh-ink)] hover:bg-[var(--eh-bg)] transition-colors text-left cursor-pointer"
                  >
                    <Briefcase className="w-4 h-4 text-[var(--eh-brand)]" />
                    <span>Supplier dashboard</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onOpenSupplierPortal();
                      setMenuOpen(false);
                    }}
                    className="w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[var(--eh-ink)] hover:bg-[var(--eh-bg)] transition-colors text-left cursor-pointer"
                  >
                    <Briefcase className="w-4 h-4 text-[var(--eh-brand)]" />
                    <span>Supplier portal</span>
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
                    className="w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[var(--eh-ink)] hover:bg-[var(--eh-bg)] transition-colors text-left cursor-pointer"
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
                  className="w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[var(--eh-brand)] hover:bg-[var(--eh-bg)] transition-colors text-left font-medium cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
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
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 pb-safe border-t border-[var(--eh-glass-border)] bg-[var(--eh-card)]/80 backdrop-blur-[16px] shadow-lg grid grid-cols-5 px-1"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isTabActive && activeTab === item.id;
        const showDot =
          (item.id === 'notifications' && unreadNotificationCount > 0) ||
          (item.id === 'messages' && unreadMessageCount > 0);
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
            <span className="relative w-8 h-6 flex items-center justify-center">
              <Icon
                className={`w-[19px] h-[19px] ${
                  active ? 'text-[var(--eh-accent)]' : 'text-[var(--eh-icon-muted)]'
                }`}
                strokeWidth={active ? 1.85 : 1.5}
              />
              {showDot && (
                <span
                  aria-label="New updates"
                  className="absolute -top-0.5 right-0.5 w-2 h-2 rounded-full bg-[var(--eh-accent)] ring-2 ring-[var(--eh-card)]"
                />
              )}
            </span>
            <span className="whitespace-nowrap leading-none">{item.mobileLabel || item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
