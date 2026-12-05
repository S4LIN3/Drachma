import React, { useState, useRef, useEffect } from 'react';
import { AlertCircle, Check, ChevronDown } from 'lucide-react';

export function Field({ label, htmlFor, helper, error, required, children, className = '' }) {
  return (
    <div className={`space-y-1 ${className}`}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-sub font-medium text-ink-primary"
        >
          {label}
          {required && <span className="text-danger ml-1">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="flex items-center gap-1 text-label text-danger" role="alert">
          <AlertCircle size={16} strokeWidth={1.75} className="shrink-0" />
          <span>{error}</span>
        </p>
      ) : helper ? (
        <p className="text-label text-ink-secondary">{helper}</p>
      ) : null}
    </div>
  );
}

const controlBase =
  'w-full rounded-sm border bg-surface text-ink-primary text-body placeholder:text-ink-tertiary transition-colors focus:outline-none';

const controlState = (hasError) =>
  hasError
    ? 'border-danger focus:ring-2 focus:ring-danger/20'
    : 'border-inputBorder focus:border-brand focus:ring-2 focus:ring-[var(--brand-ring)]';

export const Input = React.forwardRef(function Input(
  { error, mobile = false, className = '', ...props },
  ref
) {
  return (
    <input
      ref={ref}
      className={`${controlBase} ${controlState(!!error)} ${
        mobile ? 'h-[44px]' : 'h-[40px]'
      } px-3 ${className}`}
      aria-invalid={error ? true : undefined}
      {...props}
    />
  );
});

export const CurrencyInput = React.forwardRef(function CurrencyInput(
  { error, mobile = false, value, onChange, prefix = '₹', className = '', ...props },
  ref
) {
  const handleChange = (e) => {
    const raw = e.target.value.replace(/[^0-9.]/g, '');
    const parts = raw.split('.');
    const clean = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : raw;
    onChange?.({ ...e, target: { ...e.target, value: clean } });
  };

  return (
    <div className="relative flex items-center">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 text-body text-ink-secondary select-none"
      >
        {prefix}
      </span>
      <input
        ref={ref}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={handleChange}
        aria-invalid={error ? true : undefined}
        className={`${controlBase} ${controlState(!!error)} ${
          mobile ? 'h-[44px]' : 'h-[40px]'
        } pl-7 pr-3 text-right tabular-nums ${className}`}
        {...props}
      />
    </div>
  );
});

export const Select = React.forwardRef(function Select(
  { error, mobile = false, className = '', children, ...props },
  ref
) {
  return (
    <div className="relative">
      <select
        ref={ref}
        aria-invalid={error ? true : undefined}
        className={`${controlBase} ${controlState(!!error)} ${
          mobile ? 'h-[44px]' : 'h-[40px]'
        } pl-3 pr-8 appearance-none cursor-pointer ${className}`}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        strokeWidth={1.75}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-secondary"
      />
    </div>
  );
});

/**
 * SearchableSelect — 40/44px trigger opening a 10px popover with search + dot/label items.
 */
export function SearchableSelect({
  id,
  options = [],
  value,
  onChange,
  placeholder = 'Select...',
  mobile = false,
  error,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const selected = options.find((o) => o.value === value);
  const filtered = options.filter((o) =>
    o.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="relative" ref={wrapRef}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          setQuery('');
        }}
        className={`${controlBase} ${controlState(!!error)} ${
          mobile ? 'h-[44px]' : 'h-[40px]'
        } px-3 flex items-center justify-between gap-2 text-left`}
      >
        <span className="flex items-center gap-2 truncate">
          {selected?.dotColor && (
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: selected.dotColor }}
            />
          )}
          <span className={selected ? 'text-ink-primary' : 'text-ink-tertiary'}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown size={16} strokeWidth={1.75} className="text-ink-secondary shrink-0" />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-1 z-50 bg-surface rounded-lg shadow-overlay border border-hairline p-2 space-y-2 animate-overlay"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter..."
            autoFocus
            className="w-full h-[36px] px-3 rounded-sm border border-inputBorder bg-sunken text-sub text-ink-primary placeholder:text-ink-tertiary focus:outline-none focus:border-brand"
          />
          <div className="max-h-48 overflow-y-auto space-y-1">
            {filtered.length === 0 ? (
              <p className="px-3 py-2 text-sub text-ink-secondary">No matches</p>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full h-[36px] px-3 rounded-sm flex items-center justify-between gap-2 text-sub text-left transition-colors ${
                      isSelected
                        ? 'bg-brand-tint text-brand font-medium'
                        : 'text-ink-primary hover:bg-sunken'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {opt.dotColor && (
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: opt.dotColor }}
                        />
                      )}
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {isSelected && <Check size={16} strokeWidth={1.75} className="shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export const Textarea = React.forwardRef(function Textarea(
  { error, className = '', ...props },
  ref
) {
  return (
    <textarea
      ref={ref}
      aria-invalid={error ? true : undefined}
      className={`${controlBase} ${controlState(!!error)} p-3 ${className}`}
      {...props}
    />
  );
});

export function Checkbox({ checked, onChange, label, ariaLabel, className = '', ...props }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={!!checked}
      aria-label={ariaLabel || label}
      onClick={(e) => {
        e.stopPropagation();
        onChange?.(!checked);
      }}
      className={`inline-flex items-center justify-center rounded-sm transition-colors ${className}`}
      {...props}
    >
      <span
        className={`w-5 h-5 rounded-sm flex items-center justify-center border transition-colors ${
          checked
            ? 'bg-brand-btn border-brand-btn text-white'
            : 'bg-surface border-inputBorder hover:border-brand'
        }`}
      >
        {checked && <Check size={16} strokeWidth={2} />}
      </span>
    </button>
  );
}

export function Switch({ checked, onChange, label, id, disabled = false }) {
  return (
    <label
      htmlFor={id}
      className={`inline-flex items-center gap-2 select-none ${
        disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={!!checked}
        disabled={disabled}
        onClick={() => !disabled && onChange?.(!checked)}
        className={`relative inline-flex items-center w-8 h-[18px] rounded-full transition-colors p-[1px] ${
          checked ? 'bg-brand-btn' : 'bg-inputBorder'
        }`}
      >
        <span
          className={`w-4 h-4 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-[14px]' : 'translate-x-0'
          }`}
        />
      </button>
      <span className="text-sub font-medium text-ink-primary">{label}</span>
    </label>
  );
}
