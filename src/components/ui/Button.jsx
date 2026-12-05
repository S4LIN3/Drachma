import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-brand-btn hover:bg-brand-btnHover active:brightness-95 text-white font-semibold',
  secondary:
    'bg-surface border border-inputBorder hover:bg-sunken active:bg-hairline text-ink-primary font-medium',
  ghost:
    'bg-transparent hover:bg-sunken active:bg-hairline text-ink-primary font-medium',
  danger:
    'bg-danger hover:bg-danger-hover active:brightness-95 text-white font-semibold',
};

const SIZE_CLASSES = {
  sm: 'h-[36px] min-h-[44px] sm:min-h-0 px-3 text-sub',
  md: 'h-[40px] min-h-[44px] sm:min-h-0 px-3 text-body',
  mobile: 'h-[44px] px-4 text-body',
  icon: 'w-8 h-8 min-w-[32px] min-h-[32px] p-0',
  iconMobile: 'w-11 h-11 min-w-[44px] min-h-[44px] p-0',
};

export const Button = React.forwardRef(function Button(
  {
    variant = 'secondary',
    size = 'md',
    loading = false,
    disabled = false,
    type = 'button',
    className = '',
    children,
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-disabled={isDisabled || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-sm transition-colors select-none whitespace-nowrap ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.secondary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${
        isDisabled ? 'opacity-45 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
      } ${className}`}
      {...props}
    >
      {loading && <Loader2 size={16} strokeWidth={1.75} className="animate-spin shrink-0" />}
      {children}
    </button>
  );
});
