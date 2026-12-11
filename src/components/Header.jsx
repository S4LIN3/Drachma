import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Settings,
  UtensilsCrossed,
  BarChart3,
  Moon,
  Sun,
  ListOrdered,
  Calendar,
  Database,
  Smartphone,
  Receipt,
  User,
  LogOut,
  CalendarRange,
  Landmark,
  CalendarCheck,
} from 'lucide-react';
import { formatMonthTitle } from '../utils/dateHelpers';
import { useAuth } from '../context/AuthContext';
import { Button, SegmentedControl, OverflowMenu } from './ui';

export const Header = ({
  selectedMonth,
  onPreviousMonth,
  onNextMonth,
  onCurrentMonth,
  onOpenMonthPicker,
  onOpenAddExpense,
  onOpenRecurringPanel,
  onOpenMarkAsPaid,
  onOpenBulkMealModal,
  onOpenEmiModal,
  onOpenSettings,
  activeView,
  setActiveView,
  theme,
  onToggleTheme,
  onExportJSON,
  onToggleMobileQuickMode,
  onOpenProfile,
  onOpenYearlyReport,
}) => {
  const { user, logout } = useAuth();

  const viewOptions = [
    { value: 'calendar', label: 'Calendar', icon: Calendar },
    { value: 'list', label: 'Expenses', icon: ListOrdered },
    { value: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  const overflowItems = [
    ...(onOpenMarkAsPaid
      ? [{ id: 'settle', label: 'Settle meal bills', icon: Receipt, onClick: () => onOpenMarkAsPaid() }]
      : []),
    ...(onOpenBulkMealModal
      ? [{ id: 'bulk-meals', label: 'Bulk mark meals', icon: CalendarCheck, onClick: () => onOpenBulkMealModal() }]
      : []),
    ...(onOpenEmiModal
      ? [{ id: 'emi', label: 'EMI payments', icon: Landmark, onClick: () => onOpenEmiModal() }]
      : []),
    { id: 'templates', label: 'Meal templates', icon: UtensilsCrossed, onClick: onOpenRecurringPanel },
    ...(onOpenYearlyReport
      ? [{ id: 'yearly', label: 'Yearly report', icon: CalendarRange, onClick: onOpenYearlyReport }]
      : []),
    { id: 'backup', label: 'Download JSON backup', icon: Database, onClick: onExportJSON },
    { id: 'quick-mode', label: 'Mobile day view', icon: Smartphone, onClick: onToggleMobileQuickMode },
    { type: 'divider' },
    {
      id: 'theme',
      label: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
      icon: theme === 'dark' ? Sun : Moon,
      onClick: onToggleTheme,
    },
    { id: 'settings', label: 'Settings', icon: Settings, onClick: onOpenSettings },
    ...(user
      ? [
          { type: 'divider' },
          { type: 'label', label: user.email || user.name },
          { id: 'account', label: 'Account', icon: User, onClick: () => onOpenProfile?.() },
          { id: 'logout', label: 'Sign out', icon: LogOut, danger: true, onClick: logout },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-30 h-16 bg-surface border-b border-hairline">
      <div className="w-full h-full px-4 sm:px-8 flex items-center justify-between gap-4">
        {/* Left: Brand + Month Navigation */}
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-sm bg-brand-btn text-white flex items-center justify-center font-semibold text-body select-none">
              ₹
            </div>
            <span className="hidden sm:inline text-body font-semibold text-ink-primary">
              Drachma
            </span>
          </div>

          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={onPreviousMonth}
              className="w-8 h-8 max-sm:w-11 max-sm:h-11 rounded-sm inline-flex items-center justify-center text-ink-secondary hover:text-ink-primary hover:bg-sunken transition-colors"
              title="Previous month"
              aria-label="Previous month"
            >
              <ChevronLeft size={20} strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={onOpenMonthPicker}
              className="h-8 px-2 rounded-sm text-body font-semibold text-ink-primary hover:bg-sunken transition-colors whitespace-nowrap tabular-nums"
              title="Change month and year"
            >
              {formatMonthTitle(selectedMonth)}
            </button>

            <button
              type="button"
              onClick={onNextMonth}
              className="w-8 h-8 max-sm:w-11 max-sm:h-11 rounded-sm inline-flex items-center justify-center text-ink-secondary hover:text-ink-primary hover:bg-sunken transition-colors"
              title="Next month"
              aria-label="Next month"
            >
              <ChevronRight size={20} strokeWidth={1.75} />
            </button>

            <Button
              variant="ghost"
              size="sm"
              onClick={onCurrentMonth}
              className="hidden sm:inline-flex text-ink-secondary"
              title="Jump to current month"
            >
              Today
            </Button>
          </div>
        </div>

        {/* Center: View Switcher (Single SegmentedControl) */}
        <div className="hidden md:flex">
          <SegmentedControl
            ariaLabel="Primary views"
            value={activeView}
            onChange={setActiveView}
            options={viewOptions}
          />
        </div>

        {/* Right: Primary Add Expense + Overflow menu */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex md:hidden">
            <SegmentedControl
              ariaLabel="Mobile views"
              value={activeView}
              onChange={setActiveView}
              options={viewOptions.map((o) => ({ value: o.value, label: '', icon: o.icon }))}
            />
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={onOpenAddExpense}
            title="Add expense"
          >
            <Plus size={16} strokeWidth={1.75} />
            <span className="hidden sm:inline">Add expense</span>
            <span className="sm:hidden">Add</span>
          </Button>

          <OverflowMenu
            ariaLabel="Tools, settings, and account"
            items={overflowItems}
          />
        </div>
      </div>
    </header>
  );
};
