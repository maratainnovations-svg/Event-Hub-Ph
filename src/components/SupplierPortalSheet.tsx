import { useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { CATEGORIES, PENINSULA_LOCATIONS } from '../data/suppliers';
import type { SupplierApplication } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { SpringSheet } from './SpringSheet';

interface SupplierPortalSheetProps {
  open: boolean;
  userEmail?: string;
  myApplication: SupplierApplication | null;
  canSignInToApp: boolean;
  onClose: () => void;
  onSubmitApplication: (payload: {
    businessName: string;
    category: string;
    city: string;
    email: string;
    phone: string;
  }) => Promise<void>;
  onRequireAuthForApply: () => void;
  onEnterSupplierDashboard: (previewOnly: boolean) => void;
  onEnterAdminDashboard: (previewOnly: boolean) => void;
  isRealAdmin: boolean;
}

export function SupplierPortalSheet({
  open,
  userEmail,
  myApplication,
  canSignInToApp,
  onClose,
  onSubmitApplication,
  onRequireAuthForApply,
  onEnterSupplierDashboard,
  onEnterAdminDashboard,
  isRealAdmin,
}: SupplierPortalSheetProps) {
  const [view, setView] = useState<'login' | 'reg' | 'sent'>('login');
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[1]);
  const [city, setCity] = useState('');
  const [email, setEmail] = useState(userEmail || '');
  const [phone, setPhone] = useState('');
  const [loginMessage, setLoginMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const mailtoHref = `mailto:johnmichaelmarata021999@gmail.com?subject=${encodeURIComponent(
    `EventHub PH supplier application: ${businessName}`
  )}&body=${encodeURIComponent(
    [
      `Business name: ${businessName}`,
      `Category: ${category}`,
      `Town or city: ${city}`,
      `Email: ${email}`,
      `Phone: ${phone}`,
    ].join('\n')
  )}`;

  const handleLoginAttempt = () => {
    triggerHaptic(8);
    if (myApplication?.status === 'Approved') {
      onClose();
      onEnterSupplierDashboard(false);
      return;
    }
    if (myApplication?.status === 'Rejected') {
      setLoginMessage('Your application wasn’t approved. Contact the administrator for details.');
      return;
    }
    if (myApplication?.status === 'Pending') {
      setLoginMessage(
        'Your application is still under review. You can sign in once an administrator approves it.'
      );
      return;
    }
    setLoginMessage('No approved supplier account found. Apply to become a supplier first.');
  };

  const title =
    view === 'reg'
      ? 'Apply to become a supplier'
      : view === 'sent'
      ? 'Application submitted'
      : 'Supplier sign-in';

  return (
    <SpringSheet open={open} onClose={onClose} title={title}>
      {view === 'login' && (
        <div className="space-y-3">
          <p className="text-sm text-[var(--eh-mute)] leading-relaxed">
            {myApplication
              ? `Your application for ${myApplication.businessName} is ${myApplication.status.toLowerCase()}.`
              : 'Only suppliers approved by an administrator can sign in.'}
          </p>

          {loginMessage && (
            <p className="text-sm text-[var(--eh-brand)] font-medium">{loginMessage}</p>
          )}

          <button
            type="button"
            onClick={handleLoginAttempt}
            className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 active:scale-[0.98] transition-all cursor-pointer"
          >
            {myApplication?.status === 'Approved'
              ? 'Open supplier dashboard'
              : 'Check supplier access'}
          </button>

          {!myApplication && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(6);
                if (!canSignInToApp) {
                  onRequireAuthForApply();
                  return;
                }
                setLoginMessage('');
                setView('reg');
              }}
              className="w-full min-h-[46px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] font-semibold text-sm px-4 py-2.5 hover:opacity-85 active:scale-[0.98] transition-all cursor-pointer"
            >
              Apply to become a supplier
            </button>
          )}

          <div className="pt-3 border-t border-[var(--eh-line)] space-y-1 text-center text-xs text-[var(--eh-mute)]">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEnterSupplierDashboard(true);
              }}
              className="w-full min-h-[44px] inline-flex items-center justify-center underline hover:text-[var(--eh-ink)] cursor-pointer py-2"
            >
              Preview the approved-supplier dashboard (prototype only)
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEnterAdminDashboard(!isRealAdmin);
              }}
              className="w-full min-h-[44px] inline-flex items-center justify-center underline hover:text-[var(--eh-ink)] cursor-pointer py-2"
            >
              {isRealAdmin
                ? 'Open the admin dashboard'
                : 'Preview the admin dashboard (prototype only)'}
            </button>
          </div>
        </div>
      )}

      {view === 'reg' && (
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!businessName.trim() || !phone.trim() || !city.trim()) return;
            triggerHaptic(10);
            setSubmitting(true);
            try {
              await onSubmitApplication({
                businessName: businessName.trim(),
                category,
                city: city.trim(),
                email: email.trim(),
                phone: phone.trim(),
              });
              setView('sent');
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <p className="text-sm text-[var(--eh-mute)]">
            An administrator reviews every application. You can sign in only after it’s approved.
          </p>
          <input
            required
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Business name"
            aria-label="Business name"
            className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Category"
            className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
          >
            {CATEGORIES.slice(1).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            required
            list="zamboanga-peninsula-cities"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Town or city (e.g. Dipolog, Zamboanga del Norte)"
            aria-label="Town or city"
            className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
          />
          <datalist id="zamboanga-peninsula-cities">
            {PENINSULA_LOCATIONS.filter((l) => l.value !== 'All').map((loc) => (
              <option key={loc.value} value={loc.label} />
            ))}
          </datalist>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            aria-label="Email"
            className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
          />
          <input
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number (e.g. 0917 123 4567)"
            aria-label="Phone number"
            className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 active:scale-[0.98] transition-all cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit application'}
          </button>
          <button
            type="button"
            onClick={() => setView('login')}
            className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] font-semibold text-sm px-4 py-2 active:scale-[0.98] transition-transform cursor-pointer"
          >
            Back to sign in
          </button>
        </form>
      )}

      {view === 'sent' && (
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <CheckCircle2 className="w-12 h-12 text-[var(--eh-ok)]" />
          </div>
          <p className="text-sm text-[var(--eh-mute)] leading-relaxed">
            An administrator will review {businessName}. You’ll be notified once it’s approved, and
            then you can sign in.
          </p>
          <a
            href={mailtoHref}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 transition-colors"
          >
            <Mail className="w-4 h-4" />
            <span>Email application to administrator</span>
          </a>
          <button
            type="button"
            onClick={() => {
              setView('login');
              onClose();
            }}
            className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] font-semibold text-sm px-4 py-2 active:scale-[0.98] transition-transform cursor-pointer"
          >
            Done
          </button>
        </div>
      )}
    </SpringSheet>
  );
}
