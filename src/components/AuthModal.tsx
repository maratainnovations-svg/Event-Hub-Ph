import { useState } from 'react';
import { X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { SpringSheet } from './SpringSheet';

interface AuthModalProps {
  open: boolean;
  reason: string;
  authBusy: boolean;
  authError: string;
  onClose: () => void;
  onGoogleSignIn: (mode: 'in' | 'up') => void;
  onOpenSupplierPortal: () => void;
}

const GoogleIcon = (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

export function AuthModal({
  open,
  reason,
  authBusy,
  authError,
  onClose,
  onGoogleSignIn,
  onOpenSupplierPortal,
}: AuthModalProps) {
  const [mode, setMode] = useState<'in' | 'up'>('in');

  return (
    <SpringSheet open={open} onClose={onClose} title="Welcome to EventHub PH">
      <div className="space-y-6 px-1 pb-6 pt-2">
        <div className="flex flex-col items-center text-center space-y-3">
          <BrandLogo size="lg" />
          <p className="text-sm font-medium text-[var(--eh-ink)]">{reason}</p>
          <p className="text-xs text-[var(--eh-mute)] max-w-xs leading-relaxed">
            Sign in with Google to message suppliers, submit booking requests, and manage your event plans across the Zamboanga Peninsula.
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            disabled={authBusy}
            onClick={() => onGoogleSignIn(mode)}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-3 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)] hover:border-[var(--eh-glass-border-hover)] text-[var(--eh-ink)] font-semibold text-sm px-5 py-2.5 transition-all disabled:opacity-50 cursor-pointer shadow-sm"
          >
            {GoogleIcon}
            <span className="whitespace-nowrap">
              {authBusy ? 'Connecting...' : mode === 'in' ? 'Sign in with Google' : 'Create Account with Google'}
            </span>
          </button>

          {authError && (
            <div role="alert" className="text-xs text-[var(--eh-brand)] text-center">
              {authError}
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-[var(--eh-mute)] pt-2">
            <span>{mode === 'in' ? 'New to EventHub PH?' : 'Already have an account?'}</span>
            <button
              type="button"
              onClick={() => setMode(mode === 'in' ? 'up' : 'in')}
              className="font-semibold text-[var(--eh-brand)] hover:underline cursor-pointer min-h-[44px] px-2 py-1 inline-flex items-center"
            >
              {mode === 'in' ? 'Create an account' : 'Sign in'}
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--eh-glass-border)] text-center text-xs text-[var(--eh-mute)]">
          Offer event services?{' '}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSupplierPortal();
            }}
            className="underline font-semibold text-[var(--eh-ink)] hover:text-[var(--eh-brand)] cursor-pointer min-h-[44px] px-1 py-1 inline-flex items-center"
          >
            Become a supplier
          </button>
        </div>
      </div>
    </SpringSheet>
  );
}
