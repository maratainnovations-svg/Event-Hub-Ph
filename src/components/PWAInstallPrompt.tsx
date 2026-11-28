import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';
import { SpringSheet } from './SpringSheet';

interface PWAInstallBannerProps {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  dismissed: boolean;
  onInstall: () => void;
  onDismiss: () => void;
}

export function PWAInstallBanner({
  isInstallable,
  isInstalled,
  isIOS,
  isAndroid,
  dismissed,
  onInstall,
  onDismiss,
}: PWAInstallBannerProps) {
  if (isInstalled || dismissed) return null;
  if (!isInstallable && !isIOS && !isAndroid) return null;

  return (
    <div className="mb-3 rounded-2xl border border-[var(--eh-brand)]/35 bg-[var(--eh-card)]/85 backdrop-blur-[16px] p-3 flex items-center justify-between gap-2.5 shadow-sm">
      <div className="flex items-center gap-2.5 min-w-0">
        <img
          src="/pwa-192x192.png"
          alt="EventHub PH icon"
          className="w-10 h-10 rounded-xl border border-[var(--eh-glass-border)] shrink-0"
        />
        <div className="min-w-0">
          <p className="text-xs font-bold text-[var(--eh-ink)] truncate">Install EventHub PH</p>
          <p className="text-[11px] text-[var(--eh-mute)] line-clamp-1">
            {isInstallable
              ? 'Full-screen portrait app with faster load'
              : 'Add to your home screen for app mode'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(8);
            onInstall();
          }}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-xs font-semibold px-3 py-2 active:scale-95 transition-all cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install</span>
        </button>
        <button
          type="button"
          onClick={() => {
            triggerHaptic(4);
            onDismiss();
          }}
          aria-label="Dismiss install prompt"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/60 text-[var(--eh-mute)] hover:text-[var(--eh-ink)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

interface PWAInstallGuideSheetProps {
  open: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  onClose: () => void;
}

export function PWAInstallGuideSheet({
  open,
  isIOS,
  isAndroid,
  onClose,
}: PWAInstallGuideSheetProps) {
  return (
    <SpringSheet
      open={open}
      onClose={onClose}
      title={isIOS ? 'Install on iPhone / iPad' : 'Install EventHub PH'}
    >
      <div className="space-y-4 text-sm text-[var(--eh-ink)]">
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/80 p-3.5">
          <img
            src="/pwa-192x192.png"
            alt="EventHub PH"
            className="w-12 h-12 rounded-xl border border-[var(--eh-glass-border)] shrink-0"
          />
          <div>
            <p className="font-bold text-[var(--eh-ink)]">EventHub PH App</p>
            <p className="text-xs text-[var(--eh-mute)]">
              Launches full-screen in portrait mode from your home screen.
            </p>
          </div>
        </div>

        {isIOS ? (
          <ol className="space-y-2.5 text-xs text-[var(--eh-mute)] leading-relaxed list-decimal list-inside">
            <li>
              Tap the <strong className="text-[var(--eh-ink)]">Share</strong> icon in Safari’s bottom
              toolbar.
            </li>
            <li>
              Scroll down and tap{' '}
              <strong className="text-[var(--eh-ink)]">Add to Home Screen</strong>.
            </li>
            <li>
              Tap <strong className="text-[var(--eh-ink)]">Add</strong> in the top corner to install.
            </li>
          </ol>
        ) : (
          <ol className="space-y-2.5 text-xs text-[var(--eh-mute)] leading-relaxed list-decimal list-inside">
            <li>
              Open this page directly in{' '}
              <strong className="text-[var(--eh-ink)]">
                {isAndroid ? 'Chrome for Android' : 'Chrome or Edge'}
              </strong>{' '}
              (if viewing inside an embedded preview, open it in a new tab first).
            </li>
            <li>
              Tap the browser <strong className="text-[var(--eh-ink)]">⋮ menu</strong> at the top
              right.
            </li>
            <li>
              Select <strong className="text-[var(--eh-ink)]">Install app</strong> or{' '}
              <strong className="text-[var(--eh-ink)]">Add to Home screen</strong>.
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm cursor-pointer"
        >
          <Smartphone className="w-4 h-4" />
          <span>Got it</span>
        </button>
      </div>
    </SpringSheet>
  );
}

export function OfflineIndicator({ isOnline }: { isOnline: boolean }) {
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="mx-4 mt-2 rounded-xl border border-[var(--eh-sun)]/40 bg-[var(--eh-sun)]/15 px-3 py-2 flex items-center gap-2 text-xs font-medium text-[var(--eh-ink)]"
    >
      <WifiOff className="w-3.5 h-3.5 text-[var(--eh-sun)] shrink-0" />
      <span>Offline mode — cached pages are ready; live booking sync resumes online.</span>
    </div>
  );
}
