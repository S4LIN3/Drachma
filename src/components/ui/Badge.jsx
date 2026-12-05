import React from 'react';

const VARIANT_CLASSES = {
  neutral: 'bg-sunken text-ink-secondary',
  brand: 'bg-brand-tint text-brand',
  success: 'bg-success-tint text-success',
  warning: 'bg-warning-tint text-warning-text',
  danger: 'bg-danger-tint text-danger',
};

const DOT_CLASSES = {
  neutral: 'bg-ink-secondary',
  brand: 'bg-brand',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

/**
 * Badge — 20px tall, 999px radius, 11px medium, tinted bg + matching text, optional 6px dot. Never bordered.
 */
export function Badge({ variant = 'neutral', dot = false, dotColor, children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 h-5 px-2 rounded-full text-[11px] leading-4 font-medium whitespace-nowrap ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral
      } ${className}`}
    >
      {dot && (
        <span
          className={`w-[6px] h-[6px] rounded-full shrink-0 ${
            dotColor ? '' : DOT_CLASSES[variant] || DOT_CLASSES.neutral
          }`}
          style={dotColor ? { backgroundColor: dotColor } : undefined}
        />
      )}
      <span>{children}</span>
    </span>
  );
}
