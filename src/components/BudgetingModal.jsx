import React, { useState, useEffect } from 'react';
import { formatCurrency } from '../constants/currencies';
import { getDaysInMonth, parseMonthKey } from '../utils/dateHelpers';
import { Modal, Button, Field, CurrencyInput } from './ui';

const PRESETS = [
  { label: '₹5k', value: 5000 },
  { label: '₹10k', value: 10000 },
  { label: '₹15k', value: 15000 },
  { label: '₹25k', value: 25000 },
  { label: '₹50k', value: 50000 },
];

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

  const { monthlyOverallTotal = 0 } = monthlyStats || {};
  const parsedAmount = parseFloat(budgetAmount);
  const isValidAmount = !isNaN(parsedAmount) && parsedAmount >= 0 && budgetAmount !== '';
  const hasPreview = !isNaN(parsedAmount) && parsedAmount > 0;
  const remainingBudget = hasPreview ? parsedAmount - monthlyOverallTotal : 0;

  const { year, monthIndex } = parseMonthKey(selectedMonth);
  const daysInMonth = getDaysInMonth(year, monthIndex);
  const today = new Date();
  const isCurrentMonth =
    today.getFullYear() === year && today.getMonth() === monthIndex;
  const remainingDays = isCurrentMonth
    ? Math.max(1, daysInMonth - today.getDate() + 1)
    : daysInMonth;
  const safeDailyLimit = hasPreview ? Math.max(0, remainingBudget / remainingDays) : 0;

  const handleSave = (e) => {
    e?.preventDefault();
    if (!isValidAmount) return;
    onSaveBudget({
      month: selectedMonth,
      category: 'overall',
      amount: parsedAmount,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={currentBudgetObj ? 'Monthly budget' : 'Set monthly budget'}
      size="sm"
      showCloseX
      disableBackdropClose={budgetAmount !== initialAmount}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!isValidAmount} onClick={handleSave}>
            Save budget
          </Button>
        </>
      }
    >
      <form onSubmit={handleSave} className="space-y-4">
        <Field label="Target amount" htmlFor="budget-amount-input">
          <CurrencyInput
            id="budget-amount-input"
            placeholder="15000"
            value={budgetAmount}
            onChange={(e) => setBudgetAmount(e.target.value)}
            autoFocus
          />
        </Field>

        <div className="space-y-2">
          <span className="text-label text-ink-secondary block">Presets</span>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => setBudgetAmount(String(preset.value))}
                className={`h-10 px-3 rounded-sm border text-sub font-medium tabular-nums transition-colors ${
                  Number(budgetAmount) === preset.value
                    ? 'border-brand bg-brand-tint text-brand'
                    : 'border-inputBorder bg-surface hover:bg-sunken text-ink-primary'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2-column definition list with hairline dividers — no gray inset box (§5.6) */}
        {hasPreview && (
          <dl className="divide-y divide-hairline pt-2 tabular-nums">
            <div className="py-3 flex items-center justify-between">
              <dt className="text-sub text-ink-secondary">Spent so far</dt>
              <dd className="text-body font-semibold text-ink-primary">
                {formatCurrency(monthlyOverallTotal, currency)}
              </dd>
            </div>

            <div className="py-3 flex items-center justify-between">
              <dt className="text-sub text-ink-secondary">Remaining</dt>
              <dd
                className={`text-body font-semibold ${
                  remainingBudget < 0 ? 'text-warning-text' : 'text-ink-primary'
                }`}
              >
                {formatCurrency(remainingBudget, currency)}
              </dd>
            </div>

            <div className="py-3 flex items-center justify-between">
              <dt className="text-sub text-ink-secondary">Daily allowance</dt>
              <dd className="text-body font-semibold text-ink-primary">
                {formatCurrency(safeDailyLimit, currency)} / day
              </dd>
            </div>
          </dl>
        )}
      </form>
    </Modal>
  );
};
