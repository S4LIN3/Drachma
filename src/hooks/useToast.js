import { useState, useCallback, useRef } from 'react';

export const useToast = () => {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const removeToast = useCallback((id) => {
    const t = timersRef.current.get(id);
    if (t) {
      clearTimeout(t);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  /**
   * addToast(message, type?, durationOrOptions?)
   * Supports optional { duration, actionLabel, onAction } while preserving legacy (msg, type, duration).
   * Spec §3.8: max 2 stacked, 4s default, 6s when carrying Undo action, never duplicates active identical toast.
   */
  const addToast = useCallback(
    (message, type = 'success', durationOrOptions = undefined) => {
      const opts =
        typeof durationOrOptions === 'object' && durationOrOptions !== null
          ? durationOrOptions
          : { duration: durationOrOptions };

      const hasAction = Boolean(opts.actionLabel && opts.onAction);
      const duration = opts.duration ?? (hasAction ? 6000 : 4000);
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      setToasts((prev) => {
        const filtered = prev.filter((t) => !(t.message === message && t.type === type));
        const next = [
          ...filtered,
          {
            id,
            message,
            type,
            duration,
            actionLabel: opts.actionLabel || null,
            onAction: opts.onAction || null,
          },
        ];
        // Max two stacked (§3.8)
        return next.slice(-2);
      });

      if (duration > 0) {
        const timer = setTimeout(() => {
          removeToast(id);
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [removeToast]
  );

  return {
    toasts,
    addToast,
    removeToast,
  };
};
