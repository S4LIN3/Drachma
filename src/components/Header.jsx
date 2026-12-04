import React, { useState, useRef, useEffect } from 'react';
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
  FileSpreadsheet,
  FileText,
  Database,
  Smartphone,
  Receipt,
  User,
  LogOut,
  CalendarRange,
  ChevronDown,
  MoreHorizontal,
} from 'lucide-react';
import { formatMonthTitle } from '../utils/dateHelpers';
import { useAuth } from '../context/AuthContext';

export const Header = ({
  selectedMonth,
  onPreviousMonth,
  onNextMonth,
  onCurrentMonth,
  onOpenMonthPicker,
  onOpenAddExpense,
  onOpenRecurringPanel,
  onOpenMarkAsPaid,
  onOpenSettings,
  activeView,
  setActiveView,
  theme,
  onToggleTheme,
  onExportExcel,
  onExportPDF,
  onExportJSON,
  onToggleMobileQuickMode,
  onOpenProfile,
  onOpenYearlyReport,
}) => {
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const moreRef = useRef(null);
  const userMenuRef = useRef(null);
  const { user, logout } = useAuth();

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setIsMoreOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsMoreOpen(false);
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const navItems = [
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'list', label: 'Expenses', icon: ListOrdered },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white dark:bg-[#16191E] border-b border-neutral-200 dark:border-neutral-800">
      <div className="w-full px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-2 sm:gap-4">
          {/* Brand + Month Navigator */}
          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-7 h-7 rounded-md bg-emerald-700 text-white flex items-center justify-center font-semibold text-xs shrink-0 select-none">
                ₹
              </div>
              <span className="hidden sm:inline text-sm font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                Drachma
              </span>
            </div>

            <div className="flex items-center bg-neutral-100 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750 rounded-md p-0.5 text-xs">
              <button
                type="button"
                onClick={onPreviousMonth}
                className="p-1 rounded text-neutral-600 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-750 hover:text-neutral-900 dark:hover:text-white transition-colors"
                title="Previous Month"
                aria-label="Previous Month"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onOpenMonthPicker}
                className="px-2.5 py-0.5 text-xs font-semibold text-neutral-900 dark:text-neutral-100 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors whitespace-nowrap tabular-nums"
                title="Change Month & Year"
              >
                {formatMonthTitle(selectedMonth)}
              </button>

              <button
                type="button"
                onClick={onNextMonth}
                className="p-1 rounded text-neutral-600 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-750 hover:text-neutral-900 dark:hover:text-white transition-colors"
                title="Next Month"
                aria-label="Next Month"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <div className="w-px h-3.5 bg-neutral-200 dark:bg-neutral-700 mx-0.5 hidden sm:block" />

              <button
                type="button"
                onClick={onCurrentMonth}
                className="hidden sm:block px-2 py-0.5 text-[11px] font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-white dark:hover:bg-neutral-750 rounded transition-colors"
                title="Jump to Current Month"
              >
                Today
              </button>
            </div>
          </div>

          {/* Primary View Tabs (Desktop) */}
          <nav
            aria-label="Primary Views"
            className="hidden md:flex items-center bg-neutral-100 dark:bg-neutral-850 p-0.5 rounded-md border border-neutral-200 dark:border-neutral-750 text-xs font-medium"
          >
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveView(id)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded transition-colors ${
                  activeView === id
                    ? 'bg-white dark:bg-neutral-750 text-neutral-900 dark:text-white shadow-sm font-semibold'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {/* Right Utilities & Primary Action */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Mobile View Switcher */}
            <div className="flex md:hidden items-center bg-neutral-100 dark:bg-neutral-850 p-0.5 rounded-md border border-neutral-200 dark:border-neutral-750">
              {navItems.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveView(id)}
                  className={`p-1.5 rounded ${
                    activeView === id
                      ? 'bg-white dark:bg-neutral-750 text-emerald-700 dark:text-emerald-400 shadow-sm'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                  title={`${label} View`}
                  aria-label={`${label} View`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>

            {/* Tools & Reports Menu */}
            <div className="relative" ref={moreRef}>
              <button
                type="button"
                onClick={() => setIsMoreOpen((v) => !v)}
                className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                  isMoreOpen
                    ? 'bg-neutral-100 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white'
                    : 'border-neutral-200 dark:border-neutral-750 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                }`}
                title="Tools & Reports"
                aria-label="Tools & Reports"
                aria-expanded={isMoreOpen}
              >
                <MoreHorizontal className="w-3.5 h-3.5 text-neutral-500 sm:hidden" />
                <span className="hidden sm:inline">Tools</span>
                <ChevronDown className={`w-3 h-3 text-neutral-400 transition-transform ${isMoreOpen ? 'rotate-180' : ''}`} />
              </button>

              {isMoreOpen && (
                <div className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-[#16191E] rounded-lg border border-neutral-200 dark:border-neutral-750 shadow-lg py-1 z-50 text-xs animate-fade-in-scale">
                  <div className="px-3 py-1 text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                    Meals &amp; Billing
                  </div>

                  {onOpenMarkAsPaid && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenMarkAsPaid();
                        setIsMoreOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-neutral-700 dark:text-neutral-200"
                    >
                      <Receipt className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="flex-1 font-medium">Settle Meal Bills</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onOpenRecurringPanel();
                      setIsMoreOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-neutral-700 dark:text-neutral-200"
                  >
                    <UtensilsCrossed className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="flex-1 font-medium">Meal Templates</span>
                  </button>

                  <div className="my-1 border-t border-neutral-100 dark:border-neutral-800" />

                  <div className="px-3 py-1 text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                    Reports &amp; Export
                  </div>

                  {onOpenYearlyReport && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenYearlyReport();
                        setIsMoreOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-neutral-700 dark:text-neutral-200"
                    >
                      <CalendarRange className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                      <span className="flex-1 font-medium">Yearly Report</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onExportExcel();
                      setIsMoreOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-neutral-700 dark:text-neutral-200"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="flex-1">Export Excel (.xlsx)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onExportPDF();
                      setIsMoreOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-neutral-700 dark:text-neutral-200"
                  >
                    <FileText className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                    <span className="flex-1">Export PDF (.pdf)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onExportJSON();
                      setIsMoreOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-neutral-700 dark:text-neutral-200"
                  >
                    <Database className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                    <span className="flex-1">JSON Backup</span>
                  </button>

                  <div className="my-1 border-t border-neutral-100 dark:border-neutral-800" />

                  <button
                    type="button"
                    onClick={() => {
                      onToggleMobileQuickMode();
                      setIsMoreOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-neutral-700 dark:text-neutral-200"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                    <span className="flex-1">Quick Entry View</span>
                  </button>
                </div>
              )}
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              onClick={onOpenAddExpense}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white rounded-md text-xs font-semibold transition-colors shrink-0"
              title="Add Expense"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span className="hidden sm:inline">Add Expense</span>
              <span className="sm:hidden">Add</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              title="Settings"
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>

            {user && (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen((v) => !v)}
                  className="flex items-center p-0.5 rounded-full hover:ring-2 hover:ring-neutral-300 dark:hover:ring-neutral-700 transition-all"
                  title={`Signed in as ${user.name || user.email}`}
                  aria-label="Account menu"
                  aria-expanded={isUserMenuOpen}
                >
                  <div className="w-7 h-7 rounded-full bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 flex items-center justify-center font-semibold text-xs select-none">
                    {user.name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || 'U'}
                  </div>
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-[#16191E] rounded-lg border border-neutral-200 dark:border-neutral-750 shadow-lg py-1 z-50 text-xs animate-fade-in-scale">
                    <div className="px-3.5 py-2 border-b border-neutral-100 dark:border-neutral-800">
                      <p className="font-semibold text-neutral-900 dark:text-white text-xs truncate">
                        {user.name || 'User'}
                      </p>
                      <p className="text-neutral-500 dark:text-neutral-400 text-[11px] truncate mt-0.5">
                        {user.email}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onOpenProfile?.();
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-2 text-neutral-700 dark:text-neutral-200"
                    >
                      <User className="w-3.5 h-3.5 text-neutral-400" />
                      <span>Profile</span>
                    </button>

                    {onOpenYearlyReport && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenYearlyReport();
                          setIsUserMenuOpen(false);
                        }}
                        className="w-full text-left px-3.5 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center gap-2 text-neutral-700 dark:text-neutral-200"
                      >
                        <CalendarRange className="w-3.5 h-3.5 text-neutral-400" />
                        <span>Yearly Report</span>
                      </button>
                    )}

                    <div className="my-1 border-t border-neutral-100 dark:border-neutral-800" />

                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2 text-red-600 dark:text-red-400"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
