import React, { useState, useEffect } from 'react';
import { parseMonthKey, getCurrentMonthKey } from '../utils/dateHelpers';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Modal, Button } from './ui';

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
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Select month"
      size="sm"
      showCloseX
      footerLeft={
        <button
          type="button"
          onClick={handleCurrentMonth}
          className="text-sub font-medium text-brand hover:underline"
        >
          Current month
        </button>
      }
      footer={
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Button
            variant="secondary"
            size="icon"
            onClick={() => setTargetYear((prev) => prev - 1)}
            aria-label="Previous year"
          >
            <ChevronLeft size={16} strokeWidth={1.75} />
          </Button>
          <span className="text-body font-semibold text-ink-primary tabular-nums">
            {targetYear}
          </span>
          <Button
            variant="secondary"
            size="icon"
            onClick={() => setTargetYear((prev) => prev + 1)}
            aria-label="Next year"
          >
            <ChevronRight size={16} strokeWidth={1.75} />
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {MONTH_NAMES.map((name, idx) => {
            const isSelected = targetYear === currentYear && idx === currentMonthIdx;
            const isTodayMonth = targetYear === todayYear && idx === todayMonthIdx;

            return (
              <button
                key={name}
                type="button"
                onClick={() => handlePick(idx)}
                className={`h-10 px-2 rounded-sm text-sub font-medium transition-colors ${
                  isSelected
                    ? 'bg-brand-btn text-white font-semibold'
                    : isTodayMonth
                    ? 'bg-brand-tint text-brand font-semibold'
                    : 'bg-sunken hover:bg-hairline text-ink-primary'
                }`}
              >
                {name.slice(0, 3)}
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
};
