import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const ToastNotification = ({ toasts, onDismiss }) => {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        let borderClass = 'border-neutral-200 dark:border-neutral-750';
        let icon = <Info className="w-4 h-4 text-neutral-500 shrink-0" />;

        if (toast.type === 'success') {
          borderClass = 'border-emerald-300 dark:border-emerald-800';
          icon = <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />;
        } else if (toast.type === 'error') {
          borderClass = 'border-red-300 dark:border-red-800';
          icon = <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />;
        } else if (toast.type === 'warning') {
          borderClass = 'border-amber-300 dark:border-amber-800';
          icon = <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />;
        }

        return (
          <div
            key={toast.id}
            role="status"
            aria-live="polite"
            className={`pointer-events-auto flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#16191E] text-neutral-900 dark:text-neutral-100 border shadow-md animate-fade-in-scale ${borderClass}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {icon}
              <p className="text-xs font-medium leading-snug truncate">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 p-1 rounded transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
