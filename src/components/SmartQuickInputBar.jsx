import React, { useState, useRef, useEffect } from 'react';
import { parseNaturalLanguageExpense } from '../utils/naturalLanguageParser';
import { formatCurrency } from '../constants/currencies';
import { getCategoryMeta } from '../constants/categories';
import { formatDateDisplay } from '../utils/dateHelpers';
import { Plus } from 'lucide-react';
import { Button, Badge, Input } from './ui';

/**
 * SmartQuickInputBar — 640px max-width quick entry with `/` shortcut hint
 * and an explicit confirmation preview before committing ("Coffee · ₹80 · Dec 5").
 */
export const SmartQuickInputBar = ({ onAddExpense, currency = 'INR' }) => {
  const [inputText, setInputText] = useState('');
  const [parsedPreview, setParsedPreview] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const handleGlobalKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputText(val);
    if (val.trim().length >= 2) {
      setParsedPreview(parseNaturalLanguageExpense(val));
    } else {
      setParsedPreview(null);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!parsedPreview || parsedPreview.unitPrice <= 0) return;

    onAddExpense(parsedPreview);
    setInputText('');
    setParsedPreview(null);
  };

  const canSubmit = Boolean(parsedPreview && parsedPreview.unitPrice > 0);
  const categoryMeta = parsedPreview ? getCategoryMeta(parsedPreview.category) : null;

  return (
    <div className="w-full max-w-[640px] space-y-2">
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <Input
            ref={inputRef}
            type="text"
            aria-label="Quick entry"
            value={inputText}
            onChange={handleInputChange}
            placeholder="Quick entry — e.g. Coffee 80, Taxi 350 yesterday"
            className="pr-10"
          />
          {!inputText && (
            <kbd
              aria-hidden="true"
              className="hidden sm:inline-flex items-center justify-center w-6 h-6 rounded-sm bg-sunken text-label text-ink-tertiary absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
            >
              /
            </kbd>
          )}
        </div>

        <Button
          type="submit"
          variant={canSubmit ? 'primary' : 'secondary'}
          size="md"
          disabled={!canSubmit}
        >
          <Plus size={16} strokeWidth={1.75} />
          <span className="hidden sm:inline">Add</span>
        </Button>
      </form>

      {parsedPreview && parsedPreview.unitPrice > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-sm bg-surface text-sub tabular-nums">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-ink-primary">{parsedPreview.description}</span>
            <span className="text-ink-tertiary">·</span>
            <span className="font-semibold text-ink-primary">
              {formatCurrency(parsedPreview.unitPrice, currency)}
            </span>
            <span className="text-ink-tertiary">·</span>
            <span className="text-ink-secondary">{formatDateDisplay(parsedPreview.date, 'short')}</span>
            {categoryMeta && (
              <Badge variant="neutral" dot dotColor={categoryMeta.dotColor}>
                {categoryMeta.label}
              </Badge>
            )}
          </div>
          <span className="text-label text-ink-secondary">Press Enter to save</span>
        </div>
      )}
    </div>
  );
};
