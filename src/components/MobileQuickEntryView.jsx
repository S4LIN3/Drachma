import React, { useState } from 'react';
import {
  formatDateDisplay,
  getDayOfWeekName,
  getTodayDateStr,
} from '../utils/dateHelpers';
import { formatCurrency } from '../constants/currencies';
import { EXPENSE_CATEGORIES, getCategoryMeta } from '../constants/categories';
import { useAuth } from '../context/AuthContext';
import {
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Moon,
  Sun,
  User,
  LogOut,
  Settings,
  Landmark,
} from 'lucide-react';
import {
  Button,
  Badge,
  Checkbox,
  Field,
  Input,
  CurrencyInput,
  Select,
  OverflowMenu,
} from './ui';
import { MealDot } from './domain/MealDot';

const QUICK_PRESETS = [
  { label: 'Tea / Coffee', category: 'food', amount: 20 },
  { label: 'Snacks', category: 'food', amount: 40 },
  { label: 'Auto / Bus', category: 'transportation', amount: 50 },
  { label: 'Groceries', category: 'shopping', amount: 150 },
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
  onOpenSettings,
  onOpenProfile,
  onOpenEmiModal,
  theme,
  onToggleTheme,
}) => {
  const { user, logout } = useAuth();
  const isToday = selectedDate === getTodayDateStr();

  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');

  const {
    dailyMealTotal = 0,
    dailyMiscTotal = 0,
    dailyOverallTotal = 0,
    markedItems = [],
    expenses = [],
  } = dailyStats || {};

  const markedItemMap = new Map(markedItems.map((m) => [m.id, m]));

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

  const handleQuickPresetTap = (preset) => {
    onAddExpense({
      date: selectedDate,
      description: preset.label,
      category: preset.category,
      unitPrice: preset.amount,
      quantity: 1,
      totalAmount: preset.amount,
    });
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

  const canSubmit = desc.trim().length > 0 && parseFloat(amount) > 0;

  return (
    <div className="min-h-screen bg-page text-ink-primary flex flex-col max-w-lg mx-auto">
      {/* Header: brand mark + wordmark left, 44px avatar overflow menu right */}
      <header className="sticky top-0 z-30 h-16 bg-surface border-b border-hairline px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-sm bg-brand-btn text-white flex items-center justify-center font-semibold text-body select-none">
            ₹
          </div>
          <h1 className="text-body font-semibold text-ink-primary">Drachma</h1>
        </div>

        <OverflowMenu
          mobile
          ariaLabel="Account and navigation"
          triggerContent={
            <span className="w-8 h-8 rounded-full bg-brand-tint text-brand flex items-center justify-center font-semibold text-sub select-none">
              {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
            </span>
          }
          items={[
            {
              id: 'dashboard',
              label: 'Dashboard view',
              icon: LayoutDashboard,
              onClick: onSwitchToDashboard,
            },
            ...(onOpenEmiModal
              ? [{ id: 'emi', label: 'EMI payments', icon: Landmark, onClick: onOpenEmiModal }]
              : []),
            {
              id: 'theme',
              label: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
              icon: theme === 'dark' ? Sun : Moon,
              onClick: onToggleTheme,
            },
            ...(onOpenSettings
              ? [{ id: 'settings', label: 'Settings', icon: Settings, onClick: onOpenSettings }]
              : []),
            ...(onOpenProfile
              ? [{ id: 'account', label: 'Account', icon: User, onClick: onOpenProfile }]
              : []),
            { type: 'divider' },
            { id: 'logout', label: 'Sign out', icon: LogOut, danger: true, onClick: logout },
          ]}
        />
      </header>

      {/* Date row: 44px chevrons at edges, centered date, Today beneath */}
      <div className="bg-surface border-b border-hairline px-4 py-2 flex items-center justify-between">
        <button
          type="button"
          onClick={handlePrevDay}
          aria-label="Previous day"
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-sm inline-flex items-center justify-center text-ink-secondary hover:text-ink-primary hover:bg-sunken transition-colors"
        >
          <ChevronLeft size={20} strokeWidth={1.75} />
        </button>

        <div className="flex flex-col items-center justify-center text-center">
          <span className="text-body font-semibold text-ink-primary tabular-nums">
            {formatDateDisplay(selectedDate, 'short')}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-label text-ink-secondary">{getDayOfWeekName(selectedDate)}</span>
            {isToday ? (
              <span className="text-label text-brand font-medium">Today</span>
            ) : (
              <button
                type="button"
                onClick={handleToday}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center px-2 text-label text-brand font-medium hover:underline"
              >
                Jump to today
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleNextDay}
          aria-label="Next day"
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-sm inline-flex items-center justify-center text-ink-secondary hover:text-ink-primary hover:bg-sunken transition-colors"
        >
          <ChevronRight size={20} strokeWidth={1.75} />
        </button>
      </div>

      {/* Main Content */}
      <main className="flex-1 px-4 py-6 space-y-6">
        {/* Day Total Card — --bg-surface, no border */}
        <section className="bg-surface rounded-lg p-5 flex items-center justify-between gap-4">
          <div>
            <span className="text-sub text-ink-secondary block">
              {isToday ? "Today's total" : 'Day total'}
            </span>
            <div className="text-hero text-ink-primary tabular-nums mt-1">
              {formatCurrency(dailyOverallTotal, currency)}
            </div>
          </div>

          <div className="text-right text-label text-ink-secondary space-y-1 tabular-nums">
            <div>Meals {formatCurrency(dailyMealTotal, currency)}</div>
            <div>Misc {formatCurrency(dailyMiscTotal, currency)}</div>
          </div>
        </section>

        {/* Meals: 56px full-row tap targets, checked = --brand-tint (matches desktop!) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sub font-medium text-ink-primary">Meals</h2>
            <span className="text-sub font-medium text-ink-primary tabular-nums">
              {formatCurrency(dailyMealTotal, currency)}
            </span>
          </div>

          <div className="bg-surface rounded-lg divide-y divide-hairline overflow-hidden">
            {activeRecurringItems.length === 0 ? (
              <p className="p-4 text-sub text-ink-secondary">No active meal templates.</p>
            ) : (
              activeRecurringItems.map((item, idx) => {
                const detail = markedItemMap.get(item.id);
                const isMarked = !!detail;
                const isPaid = detail?.isPaid;

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="checkbox"
                    aria-checked={isMarked}
                    onClick={() => onToggleMeal(selectedDate, item.id)}
                    className={`w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
                      isMarked ? 'bg-brand-tint' : 'bg-surface hover:bg-sunken'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`w-[22px] h-[22px] rounded-sm flex items-center justify-center border shrink-0 transition-colors ${
                          isMarked
                            ? 'bg-brand-btn border-brand-btn text-white'
                            : 'bg-surface border-inputBorder'
                        }`}
                      >
                        {isMarked && (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </span>
                      <MealDot item={item} indexHint={idx} size={8} />
                      <span className="text-[15px] leading-5 font-medium text-ink-primary truncate">
                        {item.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isMarked && !isPaid && <Badge variant="warning">Unpaid</Badge>}
                      {isMarked && isPaid && <Badge variant="success">Paid</Badge>}
                      <span className="text-body text-ink-primary tabular-nums">
                        {formatCurrency(item.pricePerOccurrence, currency)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Quick add: 2-column grid of 44px chips, tapping adds immediately with Undo toast */}
        <section className="space-y-3">
          <h2 className="text-sub font-medium text-ink-primary">Quick add</h2>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleQuickPresetTap(preset)}
                className="min-h-[44px] px-3 rounded-sm bg-surface border border-inputBorder hover:bg-sunken active:bg-hairline flex items-center justify-between gap-2 text-sub text-ink-primary transition-colors"
              >
                <span className="truncate font-medium">{preset.label}</span>
                <span className="text-ink-secondary tabular-nums shrink-0">
                  {formatCurrency(preset.amount, currency)}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* New expense form: one field per row, full width, 44px */}
        <section className="bg-surface rounded-lg p-4 space-y-4">
          <h2 className="text-body font-semibold text-ink-primary">New expense</h2>
          <form onSubmit={handleQuickAdd} className="space-y-4" noValidate>
            <Field label="Description" htmlFor="mobile-exp-desc">
              <Input
                id="mobile-exp-desc"
                mobile
                type="text"
                placeholder="Coffee, bus fare"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                required
              />
            </Field>

            <Field label="Amount" htmlFor="mobile-exp-amt">
              <CurrencyInput
                id="mobile-exp-amt"
                mobile
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </Field>

            <Field label="Category" htmlFor="mobile-exp-cat">
              <Select
                id="mobile-exp-cat"
                mobile
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Button
              type="submit"
              variant="primary"
              size="mobile"
              disabled={!canSubmit}
              className="w-full"
            >
              <Plus size={16} strokeWidth={1.75} />
              <span>Add expense</span>
            </Button>
          </form>
        </section>

        {/* Recorded expenses: 56px rows with overflow menu at 44px target */}
        {expenses.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sub font-medium text-ink-primary tabular-nums">
              Recorded ({expenses.length})
            </h2>
            <div className="bg-surface rounded-lg divide-y divide-hairline overflow-hidden">
              {expenses.map((exp) => {
                const meta = getCategoryMeta(exp.category);
                return (
                  <div
                    key={exp.id}
                    className="min-h-[56px] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-body text-ink-primary truncate">
                        {exp.description}
                      </div>
                      <div className="text-label text-ink-secondary">{meta.label}</div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-body font-medium text-ink-primary tabular-nums">
                        {formatCurrency(exp.totalAmount, currency)}
                      </span>
                      <OverflowMenu
                        mobile
                        ariaLabel={`Actions for ${exp.description}`}
                        items={[
                          {
                            id: 'delete',
                            label: 'Delete',
                            icon: Trash2,
                            danger: true,
                            onClick: () => onDeleteExpense(exp.id),
                          },
                        ]}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Sticky bottom total above safe-area-inset */}
      <footer
        className="sticky bottom-0 z-20 bg-surface border-t border-hairline px-4 py-3 flex items-center justify-between"
        style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
      >
        <span className="text-sub text-ink-secondary">Day total</span>
        <span className="text-title text-ink-primary tabular-nums">
          {formatCurrency(dailyOverallTotal, currency)}
        </span>
      </footer>
    </div>
  );
};
