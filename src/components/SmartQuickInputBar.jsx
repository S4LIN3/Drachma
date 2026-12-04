import React, { useState } from 'react';
import { parseNaturalLanguageExpense } from '../utils/naturalLanguageParser';
import { formatCurrency } from '../constants/currencies';
import { getCategoryMeta } from '../constants/categories';
import { Plus, CornerDownLeft } from 'lucide-react';

export const SmartQuickInputBar = ({ onAddExpense, currency = 'INR', addToast }) => {
  const [inputText, setInputText] = useState('');
  const [parsedPreview, setParsedPreview] = useState(null);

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
    if (!parsedPreview || parsedPreview.unitPrice <= 0) {
      if (addToast) addToast('Enter a description and amount (e.g. "Coffee 80")', 'warning');
      return;
    }

    onAddExpense(parsedPreview);
    setInputText('');
    setParsedPreview(null);
  };

  const categoryMeta = parsedPreview ? getCategoryMeta(parsedPreview.category) : null;

  return (
    <div className="bg-white dark:bg-[#16191E] rounded-lg border border-neutral-200 dark:border-neutral-800 px-3 py-2.5 space-y-2">
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            aria-label="Quick expense entry"
            value={inputText}
            onChange={handleInputChange}
            placeholder="Quick entry — e.g. 'Coffee 80' or 'Taxi 350 yesterday'"
            className="w-full px-3 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-750 bg-neutral-50 dark:bg-neutral-850 focus:bg-white dark:focus:bg-neutral-900 focus:border-emerald-600 focus:outline-none text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400"
          />
        </div>

        <button
          type="submit"
          disabled={!parsedPreview || parsedPreview.unitPrice <= 0}
          className="px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 disabled:hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1 transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Add</span>
        </button>
      </form>

      {parsedPreview && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] px-2.5 py-1.5 rounded-md bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-neutral-900 dark:text-white">
              {parsedPreview.description}
            </span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatCurrency(parsedPreview.unitPrice, currency)}
            </span>
            {categoryMeta && (
              <span className="px-1.5 py-0.5 rounded bg-neutral-200/70 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-[10px] font-medium">
                {categoryMeta.label}
              </span>
            )}
            <span className="text-neutral-500 tabular-nums">{parsedPreview.date}</span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-neutral-400">
            <CornerDownLeft className="w-3 h-3" />
            Enter to save
          </span>
        </div>
      )}
    </div>
  );
};
