import React, { useState, useRef, useEffect } from 'react';
import { MoreHorizontal } from 'lucide-react';

/**
 * OverflowMenu — 20px '...' inside 32x32 (44x44 mobile) hit area.
 * Items 36px tall, 14px, danger items colored --danger.
 */
export function OverflowMenu({
  items = [],
  ariaLabel = 'More actions',
  mobile = false,
  align = 'right',
  icon: TriggerIcon = MoreHorizontal,
  triggerContent = null,
  triggerClassName = '',
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative inline-flex" ref={menuRef}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={`inline-flex items-center justify-center rounded-sm text-ink-secondary hover:text-ink-primary hover:bg-sunken transition-colors ${
          mobile ? 'w-11 h-11 min-w-[44px] min-h-[44px]' : 'w-8 h-8 min-w-[32px] min-h-[32px]'
        } ${triggerClassName}`}
      >
        {triggerContent || <TriggerIcon size={20} strokeWidth={1.75} />}
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute ${
            align === 'left' ? 'left-0' : 'right-0'
          } top-full mt-1 z-50 min-w-[196px] bg-surface rounded-lg shadow-overlay border border-hairline py-1 animate-overlay`}
        >
          {items.map((item, idx) => {
            if (item.type === 'divider') {
              return <div key={`div-${idx}`} className="my-1 border-t border-hairline" />;
            }
            if (item.type === 'label') {
              return (
                <div
                  key={`lbl-${idx}`}
                  className="px-3 py-1 text-label text-ink-secondary"
                >
                  {item.label}
                </div>
              );
            }
            const Icon = item.icon;
            return (
              <button
                key={item.id || item.label}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                  item.onClick?.();
                }}
                className={`w-full h-[36px] px-3 flex items-center gap-2 text-body font-normal text-left transition-colors ${
                  item.danger
                    ? 'text-danger hover:bg-danger-tint'
                    : 'text-ink-primary hover:bg-sunken'
                } ${item.disabled ? 'opacity-45 cursor-not-allowed' : ''}`}
              >
                {Icon && <Icon size={16} strokeWidth={1.75} className="shrink-0" />}
                <span className="truncate flex-1">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
