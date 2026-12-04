import React, { useState, useEffect } from 'react';
import { formatCurrency } from '../constants/currencies';
import { getDaysInMonth, parseMonthKey } from '../utils/dateHelpers';
import { X, Target } from 'lucide-react';

export const BudgetingModal = ({
  isOpen,
  selectedMonth,
  monthlyStats,
  budgets = [],
  currency = 'INR',
  onSaveBudget,
  onClose,
}) => {
  const currentBudgetObj = budgets.find(
    (b) => b.month === selectedMonth && b.category === 'overall'
  );
  const initialAmount = currentBudgetObj ? String(currentBudgetObj.amount) : '';

  const [budgetAmount, setBudgetAmount] = useState(initialAmount);

  useEffect(() => {
    if (isOpen) {
      setBudgetAmount(initialAmount);
    }
  }, [isOpen, initialAmount]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const { monthlyOverallTotal = 0 } = monthlyStats || {};
  const parsedAmount = parseFloat(budgetAmount);
  const hasPreview = !isNaN(parsedAmount) && parsedAmount > 0;
  const remainingBudget = hasPreview ? parsedAmount - monthlyOverallTotal : 0;

  const { year, monthIndex } = parseMonthKey(selectedMonth);
  const daysInMonth = getDaysInMonth(year, monthIndex);
  const today = new Date();
  const isCurrentMonth =
    today.getFullYear() === year && today.getMonth() === monthIndex;
  const remainingDays = isCurrentMonth ? Math.max(1, daysInMonth - today.getDate() + 1) : daysInMonth;
  const safeDailyLimit = hasPreview ? Math.max(0, remainingBudget / remainingDays) : 0;

  const currencySymbol = formatCurrency(0, currency).replace(/[\d.,\s]/g, '') || '₹';

  const handleSave = (e) => {
    e.preventDefault();
    if (!isNaN(parsedAmount) && parsedAmount >= 0) {
      onSaveBudget({
        month: selectedMonth,
        category: 'overall',
        amount: parsedAmount,
      });
      onClose();
    }
  };

  const PRESETS = [5000, 10000, 15000, 25000, 50000];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in-scale">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="budget-modal-title"
        className="bg-white dark:bg-[#16191E] rounded-lg border border-neutral-200 dark:border-neutral-800 shadow-xl max-w-md w-full flex flex-col text-neutral-900 dark:text-neutral-100 overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-850">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <h3 id="budget-modal-title" className="text-sm font-semibold tabular-nums">
              Monthly Budget — {selectedMonth}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
          <div>
            <label htmlFor="budget-amount-input" className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-1.5">
              Target Amount
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 font-medium">
                {currencySymbol}
              </span>
              <input
                id="budget-amount-input"
                type="number"
                min="0"
                step="100"
                placeholder="15000"
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 text-sm font-semibold tabular-nums focus:border-emerald-600 focus:outline-none"
                autoFocus
              />
            </div>
          </div>

          <div>
            <span className="text-[11px] font-medium text-neutral-500 block mb-1.5">Presets</span>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setBudgetAmount(String(preset))}
                  className="px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-750 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[11px] font-medium transition-colors tabular-nums"
                >
                  {formatCurrency(preset, currency)}
                </button>
              ))}
            </div>
          </div>

          {hasPreview && (
            <div className="p-3.5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-850 space-y-2 tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Spent So Far</span>
                <span className="font-semibold">{formatCurrency(monthlyOverallTotal, currency)}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Remaining</span>
                <span className={`font-semibold ${remainingBudget >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                  {formatCurrency(remainingBudget, currency)}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-neutral-200 dark:border-neutral-750 pt-2">
                <span className="text-neutral-500">Daily Allowance</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {formatCurrency(safeDailyLimit, currency)} / day
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium rounded-md border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-semibold rounded-md bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
            >
              Save Goal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
