import { type ReactNode, useEffect } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { X } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

interface SpringSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function SpringSheet({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'sm:max-w-md',
}: SpringSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 480) {
      triggerHaptic(6);
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 360, mass: 0.9 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={handleDragEnd}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`w-full ${maxWidthClass} bg-[var(--eh-card)]/85 backdrop-blur-[20px] border border-[var(--eh-glass-border-prominent)] rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 pb-safe shadow-2xl max-h-[88vh] flex flex-col`}
          >
            {/* Mobile drag handle */}
            <div className="sm:hidden flex justify-center pb-2 -mt-1">
              <div className="w-10 h-1.5 rounded-full bg-[var(--eh-line)]" />
            </div>

            <div className="flex items-center justify-between gap-3 pb-3 shrink-0">
              <h2 className="text-xl font-bold text-[var(--eh-ink)] truncate">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="min-h-[44px] min-w-[44px] -mr-2 inline-flex items-center justify-center rounded-xl text-[var(--eh-mute)] hover:text-[var(--eh-ink)] active:scale-95 transition-transform cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 pr-0.5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
