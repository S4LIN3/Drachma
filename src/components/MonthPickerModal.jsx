import React, { useState, useEffect } from 'react';
import { parseMonthKey, getCurrentMonthKey } from '../utils/dateHelpers';
import { X, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const MonthPickerModal = ({
  isOpen,
  currentSelectedMonth,
  onSelectMonth,
  onClose,
}) => {
  const { year: currentYear, monthIndex: currentMonthIdx } = parseMonthKey(currentSelectedMonth);
  const [targetYear, setTargetYear] = useState(currentYear);

  useEffect(() => {
    if (isOpen) {
      setTargetYear(currentYear);
    }
  }, [isOpen, currentYear]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const todayMonthKey = getCurrentMonthKey();
  const { year: todayYear, monthIndex: todayMonthIdx } = parseMonthKey(todayMonthKey);

  const handlePick = (monthIdx) => {
    const mStr = String(monthIdx + 1).padStart(2, '0');
    onSelectMonth(`${targetYear}-${mStr}`);
    onClose();
  };

  const handleCurrentMonth = () => {
    onSelectMonth(todayMonthKey);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in-scale">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="month-picker-title"
        className="bg-white dark:bg-[#16191E] rounded-lg border border-neutral-200 dark:border-neutral-800 shadow-xl max-w-xs w-full p-4 text-neutral-900 dark:text-neutral-100"
      >
        <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-neutral-500" />
            <h3 id="month-picker-title" className="font-semibold text-xs text-neutral-900 dark:text-white">
              Select Month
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

        <div className="flex items-center justify-between my-3 px-1">
          <button
            type="button"
            onClick={() => setTargetYear((prev) => prev - 1)}
            className="p-1 rounded-md border border-neutral-200 dark:border-neutral-750 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Previous Year"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-sm font-semibold tabular-nums">{targetYear}</span>
          <button
            type="button"
            onClick={() => setTargetYear((prev) => prev + 1)}
            className="p-1 rounded-md border border-neutral-200 dark:border-neutral-750 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Next Year"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 my-1">
          {MONTH_NAMES.map((name, idx) => {
            const isSelected = targetYear === currentYear && idx === currentMonthIdx;
            const isTodayMonth = targetYear === todayYear && idx === todayMonthIdx;

            return (
              <button
                key={name}
                type="button"
                onClick={() => handlePick(idx)}
                className={`py-2 px-1 rounded-md text-xs font-medium transition-colors ${
                  isSelected
                    ? 'bg-emerald-700 text-white font-semibold'
                    : isTodayMonth
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                }`}
              >
                {name.slice(0, 3)}
              </button>
            );
          })}
        </div>

        <div className="mt-3 pt-2.5 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <button
            type="button"
            onClick={handleCurrentMonth}
            className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            Current Month
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 text-xs text-neutral-600 dark:text-neutral-300 rounded-md border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
