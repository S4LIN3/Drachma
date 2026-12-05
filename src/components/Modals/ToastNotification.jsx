import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

/**
 * ToastNotification — max 2 stacked, bottom-right desktop / bottom-center mobile, 16px offset.
 * Uses the one overlay shadow and 10px radius. Supports Undo action.
 */
export const ToastNotification = ({ toasts, onDismiss }) => {
  if (!toasts || toasts.length === 0) return null;

  const visible = toasts.slice(-2);

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-50 flex flex-col items-center sm:items-end gap-2 pointer-events-none">
      {visible.map((toast) => {
        let icon = <Info size={20} strokeWidth={1.75} className="text-brand shrink-0" />;
        if (toast.type === 'success') {
          icon = <CheckCircle2 size={20} strokeWidth={1.75} className="text-success shrink-0" />;
        } else if (toast.type === 'error') {
          icon = <AlertCircle size={20} strokeWidth={1.75} className="text-danger shrink-0" />;
        } else if (toast.type === 'warning') {
          icon = <AlertCircle size={20} strokeWidth={1.75} className="text-warning-text shrink-0" />;
        }

        return (
          <div
            key={toast.id}
            role="status"
            aria-live="polite"
            className="pointer-events-auto w-full sm:w-auto sm:min-w-[300px] sm:max-w-[380px] flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-surface text-ink-primary border border-hairline shadow-overlay animate-overlay"
          >
            <div className="flex items-center gap-2 min-w-0">
              {icon}
              <p className="text-sub font-medium text-ink-primary truncate">{toast.message}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onAction();
                    onDismiss(toast.id);
                  }}
                  className="px-2 h-7 rounded-sm text-sub font-semibold text-brand hover:bg-brand-tint transition-colors"
                >
                  {toast.actionLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="w-8 h-8 rounded-sm inline-flex items-center justify-center text-ink-secondary hover:text-ink-primary hover:bg-sunken transition-colors"
                aria-label="Dismiss notification"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
