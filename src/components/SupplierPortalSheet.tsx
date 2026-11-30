import { useState, type ChangeEvent } from 'react';
import { CheckCircle2, ImagePlus, Mail, Upload } from 'lucide-react';
import { CATEGORIES, PENINSULA_LOCATIONS } from '../data/suppliers';
import type { SupplierApplication } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { compressCoverPhotoFile, processBusinessLogoFile } from '../utils/imageCompress';
import { uploadSupplierAsset } from '../utils/storageUpload';
import { SpringSheet } from './SpringSheet';

interface SupplierPortalSheetProps {
  open: boolean;
  applicantUid?: string;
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
    businessLogo: string;
    coverPhoto: string;
  }) => Promise<void>;
  onRequireAuthForApply: () => void;
  onEnterSupplierDashboard: (previewOnly: boolean) => void;
  onEnterAdminDashboard: (previewOnly: boolean) => void;
  isRealAdmin: boolean;
}

export function SupplierPortalSheet({
  open,
  applicantUid,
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
  const [businessLogo, setBusinessLogo] = useState('');
  const [coverPhoto, setCoverPhoto] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [formError, setFormError] = useState('');
  const [loginMessage, setLoginMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogoPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setUploadingLogo(true);
    try {
      const processed = await processBusinessLogoFile(file, 512, 220000);
      const uploaded = await uploadSupplierAsset(
        `applications/${applicantUid || 'anon'}/logo_${Date.now()}.${processed.ext}`,
        processed.blob,
        processed.dataUrl,
        Boolean(applicantUid)
      );
      setBusinessLogo(uploaded.url);
      triggerHaptic(6);
    } catch (err: unknown) {
      setFormError((err as { message?: string })?.message || 'Failed to upload business logo.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleCoverPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setUploadingCover(true);
    try {
      const compressed = await compressCoverPhotoFile(file, 1280, 240000);
      const uploaded = await uploadSupplierAsset(
        `applications/${applicantUid || 'anon'}/cover_${Date.now()}.jpg`,
        compressed.blob,
        compressed.dataUrl,
        Boolean(applicantUid)
      );
      setCoverPhoto(uploaded.url);
      triggerHaptic(6);
    } catch (err: unknown) {
      setFormError((err as { message?: string })?.message || 'Failed to upload cover photo.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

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
                setFormError('');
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
            setFormError('');
            if (!businessName.trim() || !phone.trim() || !city.trim()) {
              setFormError('Please fill out your business name, city, and phone number.');
              return;
            }
            if (!businessLogo) {
              setFormError('Business Logo is required. Please upload your PNG, JPG, or WebP logo.');
              return;
            }
            if (!coverPhoto) {
              setFormError('Business Cover Photo (16:9) is required. Please upload a cover photo.');
              return;
            }
            triggerHaptic(10);
            setSubmitting(true);
            try {
              await onSubmitApplication({
                businessName: businessName.trim(),
                category,
                city: city.trim(),
                email: email.trim(),
                phone: phone.trim(),
                businessLogo,
                coverPhoto,
              });
              setView('sent');
            } catch (err: unknown) {
              setFormError((err as { message?: string })?.message || 'Could not submit application.');
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <p className="text-sm text-[var(--eh-mute)]">
            An administrator reviews every application. You can sign in only after it’s approved.
          </p>

          {formError && (
            <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400 font-medium">
              {formError}
            </div>
          )}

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

          {/* Required Business Logo */}
          <div className="rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/70 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--eh-ink)]">Business Logo</span>
              <span className="text-[11px] font-semibold text-[var(--eh-brand)]">Required</span>
            </div>
            <p className="text-[11px] text-[var(--eh-mute)]">
              PNG (transparent supported), JPG, or WebP · Recommended 512×512 px · Max 5 MB
            </p>
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-xl border border-[var(--eh-line)] bg-white dark:bg-[var(--eh-elevated)] p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                {businessLogo ? (
                  <img
                    src={businessLogo}
                    alt="Business logo preview"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-[10px] text-[var(--eh-mute)] text-center leading-tight">
                    No logo
                  </span>
                )}
              </div>
              <label className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--eh-brand)]/40 bg-[var(--eh-brand)]/10 text-xs font-semibold text-[var(--eh-brand)] px-3 py-2 cursor-pointer hover:bg-[var(--eh-brand)] hover:text-white transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadingLogo
                    ? 'Uploading logo...'
                    : businessLogo
                    ? 'Replace Logo'
                    : 'Upload Logo'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoPick}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Required Business Cover Photo (16:9) */}
          <div className="rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)]/70 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--eh-ink)]">Business Cover Photo (16:9)</span>
              <span className="text-[11px] font-semibold text-[var(--eh-brand)]">Required</span>
            </div>
            <p className="text-[11px] text-[var(--eh-mute)]">
              Main portfolio cover shown on Explore and your Supplier Profile.
            </p>
            <div className="aspect-[16/9] w-full rounded-lg overflow-hidden border border-[var(--eh-line)] bg-[var(--eh-elevated)] flex items-center justify-center">
              {coverPhoto ? (
                <img
                  src={coverPhoto}
                  alt="Cover photo preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[11px] text-[var(--eh-mute)]">No cover photo selected</span>
              )}
            </div>
            <label className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-card)] text-xs font-semibold text-[var(--eh-ink)] px-3 py-2 cursor-pointer hover:border-[var(--eh-brand)] transition-colors">
              <ImagePlus className="w-4 h-4 text-[var(--eh-brand)]" />
              <span>
                {uploadingCover
                  ? 'Processing 16:9...'
                  : coverPhoto
                  ? 'Replace Cover Photo'
                  : 'Upload Cover Photo'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCoverPick}
                className="hidden"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting || uploadingLogo || uploadingCover}
            className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? 'Submitting...'
              : !businessLogo || !coverPhoto
              ? 'Upload Logo & Cover to Submit'
              : 'Submit application'}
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
