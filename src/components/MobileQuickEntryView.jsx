import React, { useState } from 'react';
import {
  formatDateDisplay,
  getDayOfWeekName,
  getTodayDateStr,
} from '../utils/dateHelpers';
import { formatCurrency } from '../constants/currencies';
import { EXPENSE_CATEGORIES, getCategoryMeta } from '../constants/categories';
import {
  Check,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  LayoutDashboard,
  Moon,
  Sun,
} from 'lucide-react';

const QUICK_PRESETS = [
  { label: 'Tea / Coffee', category: 'food', amount: '20' },
  { label: 'Snacks', category: 'food', amount: '40' },
  { label: 'Auto / Bus', category: 'transportation', amount: '50' },
  { label: 'Groceries', category: 'shopping', amount: '150' },
];

export const MobileQuickEntryView = ({
  selectedDate,
  onSelectDate,
  dailyStats,
  recurringItems = [],
  currency = 'INR',
  onToggleMeal,
  onAddExpense,
  onDeleteExpense,
  onSwitchToDashboard,
  theme,
  onToggleTheme,
}) => {
  const isToday = selectedDate === getTodayDateStr();

  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');

  const currencySymbol = formatCurrency(0, currency).replace(/[\d.,\s]/g, '') || '₹';

  const {
    dailyMealTotal = 0,
    dailyMiscTotal = 0,
    dailyOverallTotal = 0,
    markedItems = [],
    expenses = [],
  } = dailyStats || {};

  const markedItemIds = new Set(markedItems.map((m) => m.id));

  const activeRecurringItems = recurringItems.filter((item) => {
    if (item.isActive === false) return false;
    if (item.endDate && selectedDate > item.endDate) return false;
    return true;
  });

  const handlePrevDay = () => {
    const d = new Date(`${selectedDate}T12:00:00`);
    d.setDate(d.getDate() - 1);
    onSelectDate(d.toISOString().slice(0, 10));
  };

  const handleNextDay = () => {
    const d = new Date(`${selectedDate}T12:00:00`);
    d.setDate(d.getDate() + 1);
    onSelectDate(d.toISOString().slice(0, 10));
  };

  const handleToday = () => {
    onSelectDate(getTodayDateStr());
  };

  const handleQuickAdd = (e) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!desc.trim() || isNaN(numAmount) || numAmount <= 0) return;

    onAddExpense({
      date: selectedDate,
      description: desc.trim(),
      category,
      unitPrice: numAmount,
      quantity: 1,
      totalAmount: numAmount,
    });

    setDesc('');
    setAmount('');
  };

  const applyPreset = (preset) => {
    setDesc(preset.label);
    setCategory(preset.category);
    setAmount(preset.amount);
  };

  return (
    <div className="min-h-screen bg-[#F8F8F9] dark:bg-[#0E1013] text-neutral-900 dark:text-neutral-100 flex flex-col max-w-lg mx-auto pb-8">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white dark:bg-[#16191E] border-b border-neutral-200 dark:border-neutral-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-emerald-700 text-white flex items-center justify-center font-semibold text-xs">
            ₹
          </div>
          <h1 className="text-sm font-semibold">Drachma</h1>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onSwitchToDashboard}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-750 bg-neutral-50 dark:bg-neutral-850 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            title="Switch to full dashboard"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="p-1.5 rounded-md border border-neutral-200 dark:border-neutral-750 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Date Navigation */}
      <div className="px-4 py-2.5 bg-white dark:bg-[#16191E] border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
        <button
          type="button"
          onClick={handlePrevDay}
          className="p-1.5 rounded-md text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          aria-label="Previous Day"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-semibold text-neutral-900 dark:text-white tabular-nums">
              {formatDateDisplay(selectedDate, 'short')}
            </span>
            {isToday && (
              <span className="text-[10px] font-semibold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 px-1.5 py-0.5 rounded">
                Today
              </span>
            )}
          </div>
          <span className="text-[11px] text-neutral-500">{getDayOfWeekName(selectedDate)}</span>
        </div>

        <div className="flex items-center gap-1">
          {!isToday && (
            <button
              type="button"
              onClick={handleToday}
              className="p-1.5 rounded-md text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
              title="Jump to Today"
              aria-label="Jump to Today"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleNextDay}
            className="p-1.5 rounded-md text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Next Day"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Daily Total Summary */}
      <div className="p-4">
        <div className="bg-white dark:bg-[#16191E] p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider">
              {isToday ? "Today's Total" : 'Daily Total'}
            </span>
            <div className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white mt-0.5 tabular-nums">
              {formatCurrency(dailyOverallTotal, currency)}
            </div>
          </div>
          <div className="text-right text-xs text-neutral-500 dark:text-neutral-400 space-y-0.5 tabular-nums">
            <div>Meals: {formatCurrency(dailyMealTotal, currency)}</div>
            <div>Misc: {formatCurrency(dailyMiscTotal, currency)}</div>
          </div>
        </div>
      </div>

      {/* Meals Checklist */}
      <div className="px-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Meals
          </span>
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {formatCurrency(dailyMealTotal, currency)}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {activeRecurringItems.map((item) => {
            const isMarked = markedItemIds.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                role="checkbox"
                aria-checked={isMarked}
                onClick={() => onToggleMeal(selectedDate, item.id)}
                className={`w-full p-3 rounded-lg border flex items-center justify-between transition-colors ${
                  isMarked
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800'
                    : 'bg-white dark:bg-[#16191E] border-neutral-200 dark:border-neutral-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                      isMarked
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800'
                    }`}
                  >
                    {isMarked && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                  <span className="text-base">{item.icon || '•'}</span>
                  <span className="text-sm font-medium text-neutral-900 dark:text-white">
                    {item.name}
                  </span>
                </div>

                <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 tabular-nums">
                  {formatCurrency(item.pricePerOccurrence, currency)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Expense Form */}
      <div className="p-4 mt-1">
        <div className="bg-white dark:bg-[#16191E] p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              Add Expense
            </span>
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
              {formatCurrency(dailyMiscTotal, currency)}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="text-[11px] font-medium px-2 py-1 rounded border border-neutral-200 dark:border-neutral-750 bg-neutral-50 dark:bg-neutral-850 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 transition-colors tabular-nums"
              >
                {preset.label} ({currencySymbol}
                {preset.amount})
              </button>
            ))}
          </div>

          <form onSubmit={handleQuickAdd} className="space-y-2">
            <div className="grid grid-cols-5 gap-2">
              <input
                type="text"
                aria-label="Expense description"
                placeholder="Description"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                className="col-span-3 px-2.5 py-2 text-xs rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:outline-none focus:border-emerald-600"
                required
              />
              <div className="col-span-2 relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400 font-medium">
                  {currencySymbol}
                </span>
                <input
                  type="number"
                  aria-label="Amount"
                  step="any"
                  min="1"
                  placeholder="Amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-6 pr-2.5 py-2 text-xs rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:outline-none focus:border-emerald-600 font-semibold tabular-nums"
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex-1 p-2 text-xs rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 text-neutral-700 dark:text-neutral-200"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md flex items-center gap-1 transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Day's Expenses */}
      {expenses.length > 0 && (
        <div className="px-4 space-y-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Recorded ({expenses.length})
          </h3>
          <div className="bg-white dark:bg-[#16191E] rounded-lg border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-200 dark:divide-neutral-800 overflow-hidden">
            {expenses.map((exp) => (
              <div key={exp.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                <div className="flex-1 min-w-0">
                  <span className="font-medium text-neutral-900 dark:text-white block truncate">
                    {exp.description}
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    {getCategoryMeta(exp.category).label}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-neutral-900 dark:text-white tabular-nums">
                    {formatCurrency(exp.totalAmount, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteExpense(exp.id)}
                    className="p-1 text-neutral-400 hover:text-red-600 rounded"
                    aria-label={`Delete ${exp.description}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
