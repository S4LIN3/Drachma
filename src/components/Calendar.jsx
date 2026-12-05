import React, { useMemo } from 'react';
import { getCalendarGrid } from '../utils/dateHelpers';
import { formatCurrency } from '../constants/currencies';
import { getMealDotColor } from './domain/MealDot';

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export const Calendar = ({
  selectedMonth,
  selectedDate,
  onSelectDate,
  dailyStatsMap = {},
  currency = 'INR',
}) => {
  const gridCells = useMemo(() => getCalendarGrid(selectedMonth), [selectedMonth]);

  return (
    <div className="bg-surface rounded-lg overflow-hidden flex flex-col w-full">
      {/* Weekday Header */}
      <div className="grid grid-cols-7 border-b border-hairline">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-3 text-center text-micro uppercase text-ink-tertiary"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Days Grid — hairline dividers only, no weekend wash, min-h-[96px] content-driven */}
      <div className="grid grid-cols-7">
        {gridCells.map((cell, idx) => {
          const stats = dailyStatsMap[cell.dateStr] || {
            dailyOverallTotal: 0,
            dailyMiscTotal: 0,
            markedItems: [],
            mealCount: 0,
            expenseCount: 0,
          };

          const isSelected = selectedDate === cell.dateStr;
          const hasMeals = stats.mealCount > 0;
          const hasExpenses = stats.expenseCount > 0;
          const hasActivity = hasMeals || hasExpenses;

          // Build unified entry chips (max 3 shown, collapse overflow into "+N more")
          const entries = [
            ...stats.markedItems.map((m) => ({
              id: `meal-${m.id}`,
              label: m.name,
              dotColor: getMealDotColor(m),
              isUnpaid: !m.isPaid,
            })),
            ...(hasExpenses
              ? [
                  {
                    id: 'misc-summary',
                    label: `${stats.expenseCount} misc · ${formatCurrency(stats.dailyMiscTotal, currency)}`,
                    dotColor: 'var(--data-accent)',
                    isUnpaid: false,
                  },
                ]
              : []),
          ];

          const visibleEntries = entries.slice(0, 3);
          const overflowCount = entries.length - visibleEntries.length;

          const isRightEdge = (idx + 1) % 7 === 0;
          const isLastRow = idx >= gridCells.length - 7;

          let bgClass = 'bg-transparent';
          if (isSelected && !cell.isToday) {
            bgClass = 'bg-brand-tint';
          }

          return (
            <div
              key={cell.dateStr}
              tabIndex={0}
              role="button"
              aria-label={`Select ${cell.dateStr}`}
              aria-pressed={isSelected}
              onClick={() => onSelectDate(cell.dateStr)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectDate(cell.dateStr);
                }
              }}
              className={`min-h-[96px] p-2 cursor-pointer transition-colors flex flex-col justify-between gap-2 select-none ${
                !isRightEdge ? 'border-r border-hairline' : ''
              } ${!isLastRow ? 'border-b border-hairline' : ''} ${bgClass} ${
                cell.isToday ? 'ring-2 ring-inset ring-brand' : ''
              } hover:bg-sunken focus-visible:outline-none`}
            >
              {/* Date top-left, Daily Total top-right */}
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-label tabular-nums ${
                    cell.isToday
                      ? 'text-brand font-semibold'
                      : cell.isCurrentMonth
                      ? 'text-ink-primary'
                      : 'text-ink-tertiary'
                  }`}
                >
                  {cell.dayNumber}
                </span>

                {hasActivity && (
                  <span className="text-label text-ink-secondary tabular-nums">
                    {formatCurrency(stats.dailyOverallTotal, currency)}
                  </span>
                )}
              </div>

              {/* Entry chips: 2px/6px dot + 12px label, --bg-sunken fill, no border */}
              <div className="flex flex-col gap-1 min-w-0">
                {visibleEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="h-5 px-2 rounded-sm bg-sunken flex items-center gap-2 min-w-0"
                  >
                    <span
                      className="w-[6px] h-[6px] rounded-full shrink-0"
                      style={{ backgroundColor: entry.dotColor }}
                    />
                    <span className="text-label text-ink-primary truncate flex-1">
                      {entry.label}
                    </span>
                    {entry.isUnpaid && (
                      <span
                        aria-label="Unpaid"
                        className="w-[6px] h-[6px] rounded-full bg-warning shrink-0"
                      />
                    )}
                  </div>
                ))}

                {overflowCount > 0 && (
                  <span className="text-label text-ink-secondary px-1">
                    +{overflowCount} more
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
