import { useState, type ChangeEvent } from 'react';
import { Check, Moon, Sun, Upload } from 'lucide-react';
import { ID_TYPES } from '../data/suppliers';
import type { UserAccount } from '../types';
import { compressImageFile } from '../utils/imageCompress';
import { BrandLogo } from './BrandLogo';
import { LiveSelfieCaptureModal } from './LiveSelfieCaptureModal';

interface AuthGateProps {
  step: 'gate' | 'terms' | 'id' | 'selfie';
  userAccount: UserAccount | null;
  authError: string;
  authBusy: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onGoogleSignIn: (mode: 'in' | 'up') => void;
  onAcceptTerms: (dob: string) => Promise<void>;
  onSubmitId: (payload: {
    idType: string;
    idExpiry: string;
    idNoExpiry: boolean;
    idFileName: string;
    idImagePreview: string;
  }) => Promise<void>;
  onSubmitSelfie: (payload: { selfieDataUrl: string; selfieFileName: string }) => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenSupplierPortal: () => void;
}

function calculateAge(dob: string): number | null {
  if (!dob) return null;
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - parsed.getFullYear();
  const monthDiff = now.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.getDate())) {
    age--;
  }
  return age;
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

export function AuthGate({
  step,
  userAccount,
  authError,
  authBusy,
  isDark,
  onToggleTheme,
  onGoogleSignIn,
  onAcceptTerms,
  onSubmitId,
  onSubmitSelfie,
  onSignOut,
  onOpenSupplierPortal,
}: AuthGateProps) {
  const [viewMode, setViewMode] = useState<'in' | 'up'>('in');
  const [dob, setDob] = useState(userAccount?.dob || '');
  const [agree, setAgree] = useState(false);
  const [saving, setSaving] = useState(false);

  const [idType, setIdType] = useState<string>(userAccount?.idType || ID_TYPES[0]);
  const [idExpiry, setIdExpiry] = useState(userAccount?.idExpiry || '');
  const [idNoExpiry, setIdNoExpiry] = useState(userAccount?.idNoExpiry || false);
  const [idFileName, setIdFileName] = useState(userAccount?.idFileName || '');
  const [idImagePreview, setIdImagePreview] = useState(userAccount?.idImagePreview || '');
  const [idError, setIdError] = useState('');

  const todayStr = new Date().toISOString().slice(0, 10);
  const age = calculateAge(dob);
  const canNoExpiry = idType === 'PhilSys National ID';
  const effectiveNoExpiry = canNoExpiry && idNoExpiry;
  const isExpired = !effectiveNoExpiry && Boolean(idExpiry) && idExpiry < todayStr;
  const canSubmitId = Boolean(idFileName && idImagePreview && (effectiveNoExpiry || (idExpiry && !isExpired)));

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIdError('');
    try {
      const compressed = await compressImageFile(file, 900, 160000);
      setIdFileName(file.name.slice(0, 140));
      setIdImagePreview(compressed);
    } catch {
      setIdError('Could not process that image. Please choose a JPG or PNG photo.');
    }
  };

  return (
    <div className="min-h-[100dvh] w-full max-w-[430px] mx-auto bg-[var(--eh-bg)] text-[var(--eh-ink)] flex flex-col justify-between px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] md:border-x md:border-[var(--eh-glass-border)] md:shadow-2xl relative overflow-x-hidden">
      <div className="w-full flex justify-end relative z-10">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-card)]/75 backdrop-blur-[16px] text-[var(--eh-ink)] hover:border-[var(--eh-glass-border-hover)] transition-all cursor-pointer shadow-sm"
        >
          {isDark ? <Sun className="w-4 h-4 text-[var(--eh-sun)]" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      <main className="w-full my-auto py-5 relative z-10">
        {step === 'gate' && (
          <div className="bg-[var(--eh-card)]/80 backdrop-blur-[16px] border border-[var(--eh-glass-border-prominent)] rounded-3xl px-6 py-9 text-center shadow-xl shadow-black/5 dark:shadow-black/30">
            <div className="flex justify-center">
              <BrandLogo size="lg" />
            </div>

            {viewMode === 'in' ? (
              <>
                <p className="mt-4 text-[15px] text-[var(--eh-mute)] leading-relaxed text-balance">
                  Book trusted wedding and event suppliers across the Zamboanga Peninsula.
                </p>

                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => onGoogleSignIn('in')}
                  className="mt-7 w-full min-h-[48px] inline-flex items-center justify-center gap-3 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/80 backdrop-blur-[16px] hover:border-[var(--eh-glass-border-hover)] text-[var(--eh-ink)] font-semibold text-sm px-5 py-2.5 transition-all disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {GoogleIcon}
                  <span className="whitespace-nowrap">{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
                </button>

                {authError && (
                  <div role="alert" className="mt-3 space-y-2 text-sm text-[var(--eh-brand)]">
                    <p>{authError}</p>
                    {authError.includes('new tab') && typeof window !== 'undefined' && (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center min-h-[44px] px-3 underline font-semibold text-[var(--eh-ink)] hover:text-[var(--eh-brand)]"
                      >
                        Open in new tab
                      </a>
                    )}
                  </div>
                )}

                <p className="mt-6 text-sm text-[var(--eh-mute)]">New to EventHub PH?</p>
                <button
                  type="button"
                  onClick={() => setViewMode('up')}
                  className="mt-2 w-full min-h-[48px] inline-flex items-center justify-center rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-5 py-2.5 transition-colors cursor-pointer shadow-md shadow-[var(--eh-brand)]/20"
                >
                  Create an account
                </button>

                <p className="mt-4 text-xs text-[var(--eh-mute)] leading-relaxed">
                  Sign in is required to browse, message suppliers and send booking requests.
                </p>

                <div className="mt-8 pt-4 border-t border-[var(--eh-glass-border)] text-sm text-[var(--eh-mute)]">
                  Offer event services?{' '}
                  <button
                    type="button"
                    onClick={onOpenSupplierPortal}
                    className="inline-flex items-center min-h-[44px] px-1.5 underline text-[var(--eh-ink)] hover:text-[var(--eh-brand)] font-medium cursor-pointer"
                  >
                    Become a supplier
                  </button>
                </div>
              </>
            ) : (
              <>
                <h1 className="mt-5 text-2xl font-bold text-[var(--eh-ink)]">Create your account</h1>
                <ol className="mt-4 text-left text-sm text-[var(--eh-mute)] space-y-2 list-decimal list-inside">
                  <li>Choose your Google account</li>
                  <li>Accept the terms and confirm you are 18 or older</li>
                  <li>Upload a valid, unexpired Philippine ID</li>
                </ol>

                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => onGoogleSignIn('up')}
                  className="mt-6 w-full min-h-[48px] inline-flex items-center justify-center gap-3 rounded-xl border border-[var(--eh-glass-border)] bg-[var(--eh-bg)]/80 backdrop-blur-[16px] hover:border-[var(--eh-glass-border-hover)] text-[var(--eh-ink)] font-semibold text-sm px-5 py-2.5 transition-all disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {GoogleIcon}
                  <span className="whitespace-nowrap">{authBusy ? 'Connecting...' : 'Sign up with Google'}</span>
                </button>

                {authError && (
                  <div role="alert" className="mt-3 space-y-2 text-sm text-[var(--eh-brand)]">
                    <p>{authError}</p>
                    {authError.includes('new tab') && typeof window !== 'undefined' && (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center min-h-[44px] px-3 underline font-semibold text-[var(--eh-ink)] hover:text-[var(--eh-brand)]"
                      >
                        Open in new tab
                      </a>
                    )}
                  </div>
                )}

                <div className="mt-7 pt-4 border-t border-[var(--eh-glass-border)] text-sm text-[var(--eh-mute)]">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setViewMode('in')}
                    className="inline-flex items-center min-h-[44px] px-1.5 underline text-[var(--eh-ink)] hover:text-[var(--eh-brand)] font-medium cursor-pointer"
                  >
                    Sign in
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {step === 'terms' && (
          <div className="bg-[var(--eh-card)]/80 backdrop-blur-[16px] border border-[var(--eh-glass-border-prominent)] rounded-3xl p-6 sm:p-7 shadow-xl shadow-black/5 dark:shadow-black/30">
            <h1 className="text-2xl font-bold text-[var(--eh-ink)]">Terms and Conditions</h1>
            <p className="mt-1 text-sm text-[var(--eh-mute)]">
              Please read and accept to continue to EventHub PH.
            </p>

            <div
              tabIndex={0}
              className="mt-4 max-h-64 overflow-y-auto rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-bg)] p-4 text-sm text-[var(--eh-ink)] space-y-3 leading-relaxed"
            >
              <p>
                <strong>1. Booking requests.</strong> A booking is a request until the supplier accepts it. You will be
                notified of their decision.
              </p>
              <p>
                <strong>2. Payments and fees.</strong> EventHub PH charges suppliers a commission on confirmed bookings
                made through the app. Every booking requires a reservation deposit of 5% of the package price, paid when
                you send your request.
              </p>
              <p>
                <strong>3. Cancellations and refunds.</strong> Cancellations and refund requests must be made within 2
                days of paying your reservation deposit. After 2 days, the deposit is not refundable. If a supplier
                declines your request, your deposit is refunded in full.
              </p>
              <p>
                <strong>4. Reviews.</strong> You may review a supplier only after your event date. Reviews must be
                honest and based on a real booking.
              </p>
              <p>
                <strong>5. Your information.</strong> Your Google name and email, and your booking details, are shared
                with the suppliers you contact or book. We handle personal data under the Data Privacy Act of 2012.
              </p>
              <p>
                <strong>6. Account use.</strong> Accounts that abuse suppliers, post false reviews or break these terms
                may be suspended.
              </p>
              <p>
                <strong>7. Age requirement.</strong> You must be at least 18 years old to create an account, message
                suppliers or send booking requests. By agreeing, you confirm that your date of birth is correct and that
                you are 18 or older. Accounts found to belong to anyone under 18 may be suspended.
              </p>
              <p>
                <strong>8. ID verification.</strong> To create an account you must provide a valid Philippine government
                ID that has not expired. The name on the ID must match your account. Accounts with false or expired IDs
                may be suspended.
              </p>
            </div>

            <div className="mt-5">
              <label htmlFor="dob-input" className="block text-sm text-[var(--eh-mute)] mb-1.5">
                Date of birth (you must be 18 or older)
              </label>
              <input
                id="dob-input"
                type="date"
                value={dob}
                max={todayStr}
                onChange={(e) => setDob(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
              />
              {age !== null && age < 18 && (
                <p className="mt-1.5 text-sm text-[var(--eh-brand)]">
                  You must be 18 or older to use EventHub PH.
                </p>
              )}
            </div>

            <label className="mt-4 flex items-start gap-3 text-sm cursor-pointer min-h-[44px] py-1">
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
                className="mt-0.5 h-5 w-5 accent-[var(--eh-brand)] rounded shrink-0"
              />
              <span>I have read and agree to the Terms and Conditions</span>
            </label>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                disabled={!agree || age === null || age < 18 || saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    await onAcceptTerms(dob);
                  } finally {
                    setSaving(false);
                  }
                }}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {saving ? 'Saving...' : 'I agree and continue'}
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full min-h-[46px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] font-semibold text-sm px-4 py-2.5 hover:opacity-85 transition-opacity cursor-pointer"
              >
                Decline and sign out
              </button>
            </div>
          </div>
        )}

        {step === 'id' && (
          <div className="bg-[var(--eh-card)]/80 backdrop-blur-[16px] border border-[var(--eh-glass-border-prominent)] rounded-3xl p-6 sm:p-7 shadow-xl shadow-black/5 dark:shadow-black/30">
            <h1 className="text-2xl font-bold text-[var(--eh-ink)]">Verify your ID</h1>
            <p className="mt-1 text-sm text-[var(--eh-mute)] leading-relaxed">
              Upload a valid Philippine government ID that hasn’t expired. The name must match your Google account
              {userAccount?.name ? ` (${userAccount.name})` : ''}.
            </p>

            {userAccount?.idStatus === 'rejected' && (
              <p className="mt-3 text-sm text-[var(--eh-brand)] font-medium">
                Your previous ID submission was not approved. Please upload a clearer, valid ID.
              </p>
            )}

            <div className="mt-4">
              <label htmlFor="id-type-select" className="block text-sm text-[var(--eh-mute)] mb-1.5">
                ID type
              </label>
              <select
                id="id-type-select"
                value={idType}
                onChange={(e) => {
                  setIdType(e.target.value);
                  if (e.target.value !== 'PhilSys National ID') {
                    setIdNoExpiry(false);
                  }
                }}
                className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
              >
                {ID_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {canNoExpiry && (
              <label className="mt-3 flex items-center gap-3 text-sm cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  checked={idNoExpiry}
                  onChange={(e) => setIdNoExpiry(e.target.checked)}
                  className="h-5 w-5 accent-[var(--eh-brand)] rounded shrink-0"
                />
                <span>My ID has no expiry date</span>
              </label>
            )}

            {!effectiveNoExpiry && (
              <div className="mt-3">
                <label htmlFor="id-expiry-input" className="block text-sm text-[var(--eh-mute)] mb-1.5">
                  Expiry date
                </label>
                <input
                  id="id-expiry-input"
                  type="date"
                  value={idExpiry}
                  onChange={(e) => setIdExpiry(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
                />
                {isExpired && (
                  <p className="mt-1.5 text-sm text-[var(--eh-brand)]">
                    This ID has expired. Please use a valid ID.
                  </p>
                )}
              </div>
            )}

            <label className="mt-4 w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] font-semibold text-sm px-4 py-2.5 cursor-pointer hover:opacity-85 transition-opacity">
              <Upload className="w-4 h-4" />
              <span>{idFileName ? 'Replace photo of ID' : 'Upload photo of ID'}</span>
              <input type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />
            </label>

            {idError && <p className="mt-2 text-sm text-[var(--eh-brand)]">{idError}</p>}

            {idImagePreview && (
              <div className="mt-3 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] p-2">
                <img
                  src={idImagePreview}
                  alt="Uploaded Philippine government ID preview"
                  className="w-full max-h-48 object-contain rounded-lg"
                />
                <p className="mt-1.5 text-xs text-[var(--eh-mute)] truncate px-1">{idFileName}</p>
              </div>
            )}

            <p className="mt-3 text-xs text-[var(--eh-mute)] leading-relaxed">
              Only the administrator can see your ID. It’s used to verify your identity.
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                disabled={!canSubmitId || saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    await onSubmitId({
                      idType,
                      idExpiry: effectiveNoExpiry ? '' : idExpiry,
                      idNoExpiry: effectiveNoExpiry,
                      idFileName,
                      idImagePreview,
                    });
                  } finally {
                    setSaving(false);
                  }
                }}
                className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {saving ? 'Submitting...' : 'Submit ID'}
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full min-h-[46px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] font-semibold text-sm px-4 py-2.5 hover:opacity-85 transition-opacity cursor-pointer"
              >
                Cancel and sign out
              </button>
            </div>
          </div>
        )}
      </main>

      <LiveSelfieCaptureModal
        open={step === 'selfie'}
        onCapture={onSubmitSelfie}
        onSignOut={onSignOut}
      />

      <div className="h-6" />
    </div>
  );
}
