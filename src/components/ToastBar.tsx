import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw, X } from 'lucide-react';

interface ToastBarProps {
  message: string | null;
  canUndo: boolean;
  onUndo: () => void;
  onDismiss: () => void;
}

export function ToastBar({ message, canUndo, onUndo, onDismiss }: ToastBarProps) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--fs-border-strong)] bg-[var(--fs-surface-raised)] px-4 py-3 text-sm text-[var(--fs-text)]"
        >
          <span>{message}</span>
          <div className="flex items-center gap-2">
            {canUndo && (
              <button
                type="button"
                onClick={onUndo}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[var(--fs-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--fs-accent-ink)] transition-colors hover:bg-[var(--fs-accent-hover)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Undo</span>
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--fs-text-muted)] transition-colors hover:bg-[var(--fs-surface)] hover:text-[var(--fs-text)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
