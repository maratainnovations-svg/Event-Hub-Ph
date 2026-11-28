import { useEffect, useState, type ChangeEvent } from 'react';
import { Check, ShieldCheck, Upload } from 'lucide-react';
import { ID_TYPES } from '../data/suppliers';
import type { UserAccount } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { compressImageFile } from '../utils/imageCompress';
import { SpringSheet } from './SpringSheet';

interface IdReuploadSheetProps {
  open: boolean;
  userAccount: UserAccount;
  onClose: () => void;
  onSubmitId: (payload: {
    idType: string;
    idExpiry: string;
    idNoExpiry: boolean;
    idFileName: string;
    idImagePreview: string;
  }) => Promise<void>;
}

export function IdReuploadSheet({
  open,
  userAccount,
  onClose,
  onSubmitId,
}: IdReuploadSheetProps) {
  const [idType, setIdType] = useState<string>(userAccount.idType || ID_TYPES[0]);
  const [idExpiry, setIdExpiry] = useState<string>(userAccount.idExpiry || '');
  const [idNoExpiry, setIdNoExpiry] = useState<boolean>(userAccount.idNoExpiry || false);
  const [idFileName, setIdFileName] = useState<string>('');
  const [idImagePreview, setIdImagePreview] = useState<string>('');
  const [idError, setIdError] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    setIdType(userAccount.idType || ID_TYPES[0]);
    setIdExpiry(userAccount.idExpiry || '');
    setIdNoExpiry(userAccount.idNoExpiry || false);
    setIdFileName('');
    setIdImagePreview('');
    setIdError('');
  }, [open, userAccount.idType, userAccount.idExpiry, userAccount.idNoExpiry]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const canNoExpiry = idType === 'PhilSys National ID';
  const effectiveNoExpiry = canNoExpiry && idNoExpiry;
  const isExpired = !effectiveNoExpiry && Boolean(idExpiry) && idExpiry < todayStr;
  const canSubmit = Boolean(
    idFileName && idImagePreview && (effectiveNoExpiry || (idExpiry && !isExpired))
  );

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIdError('');
    try {
      const compressed = await compressImageFile(file, 900, 160000);
      setIdFileName(file.name.slice(0, 140));
      setIdImagePreview(compressed);
    } catch {
      setIdError('Could not process that image. Please choose a clear JPG or PNG photo.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <SpringSheet
      open={open}
      onClose={onClose}
      title={userAccount.idStatus === 'rejected' ? 'Re-upload valid ID' : 'Update ID photo'}
    >
      <div className="space-y-4">
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed flex items-start gap-2.5 ${
            userAccount.idStatus === 'rejected'
              ? 'border-[var(--eh-brand)]/35 bg-[var(--eh-brand)]/10 text-[var(--eh-ink)]'
              : 'border-[var(--eh-sun)]/35 bg-[var(--eh-sun)]/10 text-[var(--eh-ink)]'
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[var(--eh-brand)]" />
          <p>
            {userAccount.idStatus === 'rejected'
              ? 'Your previous ID could not be verified. Upload a clear, glare-free photo of an unexpired Philippine ID to return your account to review.'
              : 'Upload a clearer or updated photo of your Philippine ID. Our admin team will review the new copy.'}
          </p>
        </div>

        <div>
          <label htmlFor="reupload-id-type" className="block text-sm font-medium text-[var(--eh-ink)]">
            ID type
          </label>
          <select
            id="reupload-id-type"
            value={idType}
            onChange={(e) => {
              setIdType(e.target.value);
              if (e.target.value !== 'PhilSys National ID') {
                setIdNoExpiry(false);
              }
            }}
            className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)]"
          >
            {ID_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="reupload-id-expiry" className="block text-sm font-medium text-[var(--eh-ink)]">
            Expiry date
          </label>
          <input
            id="reupload-id-expiry"
            type="date"
            min={todayStr}
            disabled={effectiveNoExpiry}
            value={effectiveNoExpiry ? '' : idExpiry}
            onChange={(e) => setIdExpiry(e.target.value)}
            className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] px-3.5 py-2.5 text-sm text-[var(--eh-ink)] disabled:opacity-50 tabular-nums"
          />
          {canNoExpiry && (
            <button
              type="button"
              role="checkbox"
              aria-checked={idNoExpiry}
              onClick={() => setIdNoExpiry((prev) => !prev)}
              className="mt-2.5 min-h-[44px] flex items-center gap-2.5 text-sm text-[var(--eh-ink)] text-left cursor-pointer"
            >
              <span
                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                  idNoExpiry
                    ? 'bg-[var(--eh-brand)] border-[var(--eh-brand)] text-white'
                    : 'border-[var(--eh-line)] bg-[var(--eh-bg)] text-transparent'
                }`}
              >
                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              </span>
              <span>PhilSys National ID (no expiry)</span>
            </button>
          )}
          {isExpired && (
            <p className="mt-1 text-xs text-[var(--eh-brand)]">
              This ID appears expired. Please upload an unexpired ID.
            </p>
          )}
        </div>

        <div>
          <span className="block text-sm font-medium text-[var(--eh-ink)] mb-1.5">
            New ID photo
          </span>
          <label className="min-h-[48px] w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--eh-line)] bg-[var(--eh-bg)] px-4 py-3 text-sm font-semibold text-[var(--eh-ink)] hover:border-[var(--eh-brand)] transition-colors cursor-pointer">
            <Upload className="w-4 h-4 text-[var(--eh-brand)]" />
            <span>{idFileName ? 'Choose another photo' : 'Select ID photo'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>

          {idError && (
            <p className="mt-1.5 text-xs text-[var(--eh-brand)]" role="alert">
              {idError}
            </p>
          )}

          {idImagePreview && (
            <div className="mt-3 rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] p-2 space-y-1.5">
              <img
                src={idImagePreview}
                alt="Updated ID preview"
                className="w-full max-h-48 object-contain rounded-lg"
              />
              <p className="text-xs text-[var(--eh-mute)] truncate px-1">{idFileName}</p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[46px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-sm font-semibold text-[var(--eh-ink)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSubmit || saving}
            onClick={async () => {
              if (!canSubmit || saving) return;
              triggerHaptic(10);
              setSaving(true);
              try {
                await onSubmitId({
                  idType,
                  idExpiry: effectiveNoExpiry ? '' : idExpiry,
                  idNoExpiry: effectiveNoExpiry,
                  idFileName,
                  idImagePreview,
                });
                onClose();
              } finally {
                setSaving(false);
              }
            }}
            className="flex-1 min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            {saving ? 'Uploading...' : 'Submit new ID'}
          </button>
        </div>
      </div>
    </SpringSheet>
  );
}
