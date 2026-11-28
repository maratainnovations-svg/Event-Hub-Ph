import { type ReactNode, useEffect } from 'react';
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'motion/react';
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
}: SpringSheetProps) {
  const dragControls = useDragControls();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 75 || info.velocity.y > 420) {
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
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end justify-center p-0"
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
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.5 }}
            onDragEnd={handleDragEnd}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="w-full max-w-[430px] mx-auto bg-[var(--eh-card)]/95 backdrop-blur-[20px] border border-[var(--eh-glass-border-prominent)] border-b-0 rounded-t-3xl px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl max-h-[90dvh] flex flex-col"
          >
            {/* Swipe-to-dismiss handle & header zone */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="touch-none select-none cursor-grab active:cursor-grabbing shrink-0"
            >
              <div className="flex justify-center pb-2.5 pt-0.5">
                <div className="w-10 h-1.5 rounded-full bg-[var(--eh-line)]" />
              </div>

              <div className="flex items-center justify-between gap-3 pb-3">
                <h2 className="text-xl font-bold text-[var(--eh-ink)] truncate">{title}</h2>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={onClose}
                  aria-label={`Close ${title}`}
                  className="min-h-[44px] min-w-[44px] -mr-2 inline-flex items-center justify-center rounded-xl text-[var(--eh-mute)] hover:text-[var(--eh-ink)] active:scale-95 transition-transform cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto overscroll-contain flex-1 pr-0.5 pb-3">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
