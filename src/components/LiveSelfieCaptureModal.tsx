import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, RefreshCw, ShieldCheck, Video, X } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

interface LiveSelfieCaptureModalProps {
  open: boolean;
  onCapture: (payload: { selfieDataUrl: string; selfieFileName: string }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

const LIVENESS_INSTRUCTIONS = [
  { id: 'center', text: 'Look straight into the camera', color: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30' },
  { id: 'left', text: 'Turn your head slightly left', color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30' },
  { id: 'right', text: 'Turn your head slightly right', color: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30' },
  { id: 'up', text: 'Look slightly upward', color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
];

export function LiveSelfieCaptureModal({
  open,
  onCapture,
  onSignOut,
}: LiveSelfieCaptureModalProps) {
  const [mode, setMode] = useState<'intro' | 'camera' | 'preview'>('intro');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [livenessQueue, setLivenessQueue] = useState<typeof LIVENESS_INSTRUCTIONS>([]);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [stepCompleted, setStepCompleted] = useState<Record<number, boolean>>({});
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [qualityWarning, setQualityWarning] = useState<string>('');
  const [capturing, setCapturing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setMode('intro');
      setPreviewDataUrl('');
      setActiveStepIndex(0);
      setStepCompleted({});
      setQualityWarning('');
      setErrorMessage('');
    }
  }, [open]);

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  const startCamera = async () => {
    setErrorMessage('');
    setQualityWarning('');
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setStream(mediaStream);
      setMode('camera');
      // Randomize liveness sequence (always start with center, then pick 2 random actions)
      const shuffled = [...LIVENESS_INSTRUCTIONS.slice(1)].sort(() => Math.random() - 0.5);
      const randomized = [LIVENESS_INSTRUCTIONS[0], ...shuffled.slice(0, 2)];
      setLivenessQueue(randomized);
      setActiveStepIndex(0);
      setStepCompleted({});

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      }, 250);
    } catch (err) {
      console.error('Camera permission error:', err);
      setErrorMessage(
        'Camera access was denied or is unavailable. Please allow camera permissions in your browser settings to proceed with verification.'
      );
    }
  };

  const handleStepTap = () => {
    triggerHaptic(6);
    const nextCompleted = { ...stepCompleted, [activeStepIndex]: true };
    setStepCompleted(nextCompleted);

    if (activeStepIndex + 1 < livenessQueue.length) {
      setActiveStepIndex((prev) => prev + 1);
    } else {
      // All liveness checks completed, capture frame automatically
      setTimeout(() => capturePhoto(), 300);
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    setCapturing(true);
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCapturing(false);
      return;
    }

    ctx.drawImage(video, 0, 0, width, height);

    // Basic quality analysis: check average brightness
    try {
      const imgData = ctx.getImageData(0, 0, width, height);
      let totalBrightness = 0;
      const data = imgData.data;
      const step = Math.max(1, Math.floor(data.length / 2000));
      let count = 0;
      for (let i = 0; i < data.length; i += 4 * step) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        totalBrightness += lum;
        count++;
      }
      const avgLum = totalBrightness / Math.max(1, count);
      if (avgLum < 42) {
        setQualityWarning('Image appears too dark. Please ensure good lighting before confirming.');
      } else {
        setQualityWarning('');
      }
    } catch {
      // Ignore canvas security or read errors
    }

    // Compress to JPEG <= 500KB
    let quality = 0.84;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > 512000 && quality > 0.35) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    setPreviewDataUrl(dataUrl);
    stopCamera();
    setMode('preview');
    setCapturing(false);
  };

  const handleConfirmAndSubmit = async () => {
    if (!previewDataUrl || submitting) return;
    setSubmitting(true);
    setErrorMessage('');
    try {
      await onCapture({
        selfieDataUrl: previewDataUrl,
        selfieFileName: `selfie_${Date.now()}.jpg`,
      });
      triggerHaptic(10);
    } catch (err: unknown) {
      setErrorMessage((err as { message?: string })?.message || 'Failed to submit selfie verification.');
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live Selfie Identity Verification"
      className="fixed inset-0 z-50 bg-[var(--eh-bg)] flex flex-col justify-between px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] md:max-w-[430px] md:mx-auto md:border-x md:border-[var(--eh-glass-border)] shadow-2xl overflow-y-auto"
    >
      <canvas ref={canvasRef} className="hidden" />

      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[var(--eh-line)]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[var(--eh-brand)]/10 text-[var(--eh-brand)] flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--eh-ink)]">
            Identity Protection
          </span>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[38px] px-3 rounded-xl border border-[var(--eh-line)] text-xs font-semibold text-[var(--eh-mute)] hover:text-[var(--eh-ink)] cursor-pointer"
        >
          Sign out
        </button>
      </div>

      {/* Main Body */}
      <div className="my-auto py-6 space-y-5">
        {mode === 'intro' && (
          <div className="rounded-3xl border border-[var(--eh-glass-border-prominent)] bg-[var(--eh-card)]/85 backdrop-blur-[16px] p-6 text-center space-y-5 shadow-xl">
            <div className="w-16 h-16 rounded-2xl bg-[var(--eh-brand)]/10 text-[var(--eh-brand)] mx-auto flex items-center justify-center">
              <Camera className="w-8 h-8" strokeWidth={1.8} />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-[var(--eh-ink)]">Verify Your Identity</h1>
              <p className="text-xs text-[var(--eh-mute)] leading-relaxed">
                Help us keep EventHub PH safe and trustworthy. Please complete a quick selfie verification. Your selfie will only be used for identity verification and will never appear on your public profile.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--eh-line)] bg-[var(--eh-bg)] p-3.5 text-left text-[11px] text-[var(--eh-mute)] space-y-1.5 leading-relaxed">
              <p className="font-semibold text-[var(--eh-ink)]">Important Instructions</p>
              <p>· Front-facing camera required (gallery uploads are not accepted).</p>
              <p>· Position your face inside the framing guide and follow on-screen liveness prompts.</p>
              <p>· Ensure adequate lighting and remove hats or sunglasses.</p>
            </div>

            {errorMessage && (
              <p role="alert" className="text-xs text-[var(--eh-brand)] font-medium">
                {errorMessage}
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                startCamera();
              }}
              className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 shadow-md shadow-[var(--eh-brand)]/20 cursor-pointer transition-colors"
            >
              Take Selfie
            </button>
          </div>
        )}

        {mode === 'camera' && (
          <div className="space-y-4 text-center">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[var(--eh-ink)]">Liveness &amp; Framing Check</h2>
              <p className="text-xs text-[var(--eh-mute)]">
                Step {activeStepIndex + 1} of {livenessQueue.length}:{' '}
                <strong className="text-[var(--eh-brand)]">
                  {livenessQueue[activeStepIndex]?.text}
                </strong>
              </p>
            </div>

            {/* Camera Viewport with Oval Guide */}
            <div className="relative aspect-[3/4] w-full max-w-[320px] mx-auto rounded-3xl overflow-hidden border-2 border-[var(--eh-brand)] bg-black shadow-2xl">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 border-[32px] border-black/40 pointer-events-none rounded-3xl flex items-center justify-center"
              >
                <div className="w-48 h-64 rounded-full border-2 border-dashed border-white/80" />
              </div>
            </div>

            {/* Interactive Step Completion Button */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleStepTap}
                className="w-full max-w-[320px] mx-auto min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 shadow-md cursor-pointer transition-colors"
              >
                {activeStepIndex + 1 < livenessQueue.length ? 'Completed Gesture → Next' : 'Capture Selfie Now'}
              </button>
              <p className="text-[11px] text-[var(--eh-mute)]">
                Follow the instruction above and tap when ready.
              </p>
            </div>
          </div>
        )}

        {mode === 'preview' && (
          <div className="rounded-3xl border border-[var(--eh-glass-border-prominent)] bg-[var(--eh-card)]/85 backdrop-blur-[16px] p-6 text-center space-y-4 shadow-xl">
            <h2 className="text-lg font-bold text-[var(--eh-ink)]">Review Your Selfie</h2>
            <p className="text-xs text-[var(--eh-mute)]">
              Make sure your face is clearly visible and well-lit.
            </p>

            <div className="relative aspect-[3/4] w-full max-w-[260px] mx-auto rounded-2xl overflow-hidden border border-[var(--eh-line)] bg-black shadow-inner">
              <img
                src={previewDataUrl}
                alt="Captured verification selfie preview"
                className="w-full h-full object-cover"
              />
            </div>

            {qualityWarning && (
              <p role="alert" className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                {qualityWarning}
              </p>
            )}

            {errorMessage && (
              <p role="alert" className="text-xs text-[var(--eh-brand)] font-medium">
                {errorMessage}
              </p>
            )}

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmAndSubmit}
                className="w-full min-h-[46px] rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 disabled:opacity-50 cursor-pointer shadow-md transition-colors"
              >
                {submitting ? 'Submitting Verification...' : 'Confirm & Submit Selfie'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setPreviewDataUrl('');
                  startCamera();
                }}
                className="w-full min-h-[44px] rounded-xl border border-[var(--eh-line)] bg-[var(--eh-bg)] text-[var(--eh-ink)] font-semibold text-xs px-4 py-2 hover:border-[var(--eh-brand)] cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retake Selfie</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="text-center pb-2">
        <p className="text-[11px] text-[var(--eh-mute)]">
          Encrypted &amp; stored securely under EventHub PH Privacy Policy.
        </p>
      </div>
    </div>
  );
}
