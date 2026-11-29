import {
  Bell,
  Bookmark,
  CalendarCheck2,
  Compass,
  MessageSquare,
  User,
} from 'lucide-react';
import type { AppTab } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { BrandLogo } from './BrandLogo';

interface NavigationProps {
  activeTab: AppTab;
  isTabActive: boolean;
  unreadNotificationCount?: number;
  onSelectTab: (tab: AppTab) => void;
  onLogoClick?: () => void;
}

const NAV_ITEMS: { id: AppTab; label: string; mobileLabel?: string; icon: typeof Compass }[] = [
  { id: 'home', label: 'Explore', icon: Compass },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck2 },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'me', label: 'Me', icon: User },
];

export function TopBar({
  activeTab,
  isTabActive,
  unreadNotificationCount = 0,
  onSelectTab,
  onLogoClick,
}: NavigationProps) {
  const notificationsActive = isTabActive && activeTab === 'notifications';

  return (
    <header className="sticky top-0 z-30 pt-safe border-b border-[var(--eh-line)] bg-[var(--eh-glass-nav)] backdrop-blur-[18px]">
      <div className="w-full max-w-[430px] mx-auto min-h-[58px] px-4 py-1.5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            if (onLogoClick) {
              onLogoClick();
            } else {
              onSelectTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          aria-label="EventHub PH — Return to top or home"
          className="inline-flex items-center min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] active:opacity-80 transition-all"
        >
          <BrandLogo size="sm" />
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(6);
            onSelectTab(notificationsActive ? 'home' : 'notifications');
          }}
          aria-label="Notifications"
          aria-pressed={notificationsActive}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform"
        >
          <span
            className={`relative w-10 h-10 rounded-xl border inline-flex items-center justify-center transition-colors ${
              notificationsActive
                ? 'border-[var(--eh-brand)] bg-[var(--eh-brand)] text-white shadow-sm shadow-[var(--eh-brand)]/25'
                : 'border-[var(--eh-cat-active-border)]/65 bg-[var(--eh-cat-active-bg)] text-[var(--eh-brand)] hover:border-[var(--eh-brand)]'
            }`}
          >
            <Bell strokeWidth={1.85} className="w-[19px] h-[19px]" />
            {unreadNotificationCount > 0 && (
              <span
                aria-label={`${unreadNotificationCount} unread alerts`}
                className={`absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full text-[9px] font-bold leading-none flex items-center justify-center tabular-nums ring-2 ${
                  notificationsActive
                    ? 'bg-white text-[var(--eh-brand)] ring-[var(--eh-brand)]'
                    : 'bg-[var(--eh-brand)] text-white ring-[var(--eh-card)]'
                }`}
              >
                {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
              </span>
            )}
          </span>
        </button>
      </div>
    </header>
  );
}

interface MobileBottomNavProps {
  activeTab: AppTab;
  isTabActive: boolean;
  unreadMessageCount?: number;
  onSelectTab: (tab: AppTab) => void;
}

export function MobileBottomNav({
  activeTab,
  isTabActive,
  unreadMessageCount = 0,
  onSelectTab,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 mx-auto w-full max-w-[430px] z-30 pb-safe border-t md:border-x border-[var(--eh-line)] bg-[var(--eh-card)]/92 backdrop-blur-[20px] shadow-[0_-4px_24px_-8px_rgba(18,20,23,0.08)] grid grid-cols-5 px-1"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isTabActive && activeTab === item.id;
        const badgeCount = item.id === 'messages' ? unreadMessageCount : 0;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onSelectTab(item.id);
            }}
            className={`relative min-h-[60px] py-2 flex flex-col items-center justify-center gap-1 text-[11px] tracking-[0.01em] active:scale-95 transition-colors cursor-pointer ${
              active ? 'text-[var(--eh-brand)] font-semibold' : 'text-[var(--eh-mute)] font-medium'
            }`}
          >
            {active && (
              <span
                aria-hidden="true"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-[2px] rounded-full bg-[var(--eh-brand)]"
              />
            )}
            <span className="relative w-9 h-6 flex items-center justify-center">
              <Icon
                className={`w-[19px] h-[19px] ${
                  active ? 'text-[var(--eh-brand)]' : 'text-[var(--eh-icon-muted)]'
                }`}
                strokeWidth={active ? 1.85 : 1.4}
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
