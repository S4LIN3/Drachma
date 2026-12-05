import React, { useRef } from 'react';

/**
 * SegmentedControl — single implementation used across Auth, Header nav, Settings, Account, and Settle Meals.
 * 32px track, 6px radius, --bg-sunken fill, no outer border.
 * Active segment: --bg-surface, 1px --border-hairline, no shadow, 13px medium --text-primary.
 */
export function SegmentedControl({
  options = [],
  value,
  onChange,
  ariaLabel = 'View options',
  fullWidth = false,
  className = '',
}) {
  const btnRefs = useRef([]);

  const handleKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (idx + 1) % options.length;
      onChange(options[next].value);
      btnRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (idx - 1 + options.length) % options.length;
      onChange(options[prev].value);
      btnRefs.current[prev]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center min-h-[44px] sm:min-h-0 sm:h-8 p-[2px] rounded-sm bg-sunken ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {options.map((opt, idx) => {
        const isActive = opt.value === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            ref={(el) => (btnRefs.current[idx] = el)}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`min-h-[40px] sm:min-h-0 sm:h-7 px-2 sm:px-3 rounded-sm inline-flex items-center justify-center gap-1.5 sm:gap-2 text-label sm:text-sub transition-colors whitespace-nowrap ${
              fullWidth ? 'flex-1' : ''
            } ${
              isActive
                ? 'bg-surface border border-hairline text-ink-primary font-medium'
                : 'border border-transparent text-ink-secondary hover:text-ink-primary'
            }`}
          >
            {Icon && <Icon size={16} strokeWidth={1.75} className="shrink-0" />}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
