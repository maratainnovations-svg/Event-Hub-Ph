import {
  Bell,
  Briefcase,
  CalendarCheck2,
  CheckCheck,
  Flag,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

export interface NotificationItem {
  id: string;
  kind: 'booking' | 'message' | 'report' | 'application' | 'id';
  title: string;
  body: string;
  timeMs: number;
  unread: boolean;
  target:
    | { type: 'bookings' }
    | { type: 'chat'; supplierId: string; threadId: string }
    | { type: 'idSupportChat' }
    | { type: 'supplierPortal' }
    | { type: 'none' };
}

interface NotificationsViewProps {
  items: NotificationItem[];
  onMarkAllRead: () => void;
  onSelectNotification: (item: NotificationItem) => void;
}

function formatRelativeTime(timeMs: number): string {
  if (!timeMs) return 'Recent';
  const diffMin = Math.floor((Date.now() - timeMs) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return new Date(timeMs).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
  });
}

function NotificationIcon({ kind }: { kind: NotificationItem['kind'] }) {
  const cls = 'w-4 h-4 text-[var(--eh-brand)]';
  if (kind === 'booking') return <CalendarCheck2 className={cls} strokeWidth={1.5} />;
  if (kind === 'message') return <MessageSquare className={cls} strokeWidth={1.5} />;
  if (kind === 'report') return <Flag className={cls} strokeWidth={1.5} />;
  if (kind === 'application') return <Briefcase className={cls} strokeWidth={1.5} />;
  return <ShieldCheck className={cls} strokeWidth={1.5} />;
}

export function NotificationsView({
  items,
  onMarkAllRead,
  onSelectNotification,
}: NotificationsViewProps) {
  const unreadCount = items.filter((item) => item.unread).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[var(--eh-ink)]">Notifications</h1>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onMarkAllRead();
            }}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] px-3.5 py-2 text-xs font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-glass-border-hover)] active:scale-95 transition-all cursor-pointer shadow-sm"
          >
            <CheckCheck className="w-3.5 h-3.5 text-[var(--eh-brand)]" strokeWidth={1.5} />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {items.length > 0 ? (
        <div className="space-y-2.5">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                triggerHaptic(6);
                onSelectNotification(item);
              }}
              className={`w-full text-left rounded-2xl border p-4 flex items-start gap-3.5 transition-all active:scale-[0.99] cursor-pointer backdrop-blur-[16px] ${
                item.unread
                  ? 'border-[var(--eh-brand)]/55 bg-[var(--eh-card)]/80 shadow-md shadow-black/15'
                  : 'border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 hover:border-[var(--eh-glass-border-hover)] shadow-sm'
              }`}
            >
              <span className="w-9 h-9 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/80 flex items-center justify-center shrink-0 mt-0.5">
                <NotificationIcon kind={item.kind} />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-[var(--eh-ink)] leading-snug">
                    {item.title}
                  </p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] text-[var(--eh-mute)] tabular-nums">
                      {formatRelativeTime(item.timeMs)}
                    </span>
                    {item.unread && (
                      <span
                        aria-label="Unread"
                        className="w-2 h-2 rounded-full bg-[var(--eh-brand)]"
                      />
                    )}
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[var(--eh-mute)] leading-relaxed">
                  {item.body}
                </p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] p-8 text-center space-y-2 shadow-lg shadow-black/10">
          <div className="w-10 h-10 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/80 mx-auto flex items-center justify-center">
            <Bell className="w-5 h-5 text-[var(--eh-icon-muted)]" strokeWidth={1.5} />
          </div>
          <p className="text-sm text-[var(--eh-mute)]">
            Updates on your bookings, messages, and account will appear here.
          </p>
        </div>
      )}
    </div>
  );
}
