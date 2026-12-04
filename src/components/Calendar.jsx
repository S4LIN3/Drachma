import React, { useMemo } from 'react';
import { getCalendarGrid } from '../utils/dateHelpers';
import { formatCurrency } from '../constants/currencies';
import { Plus, ShoppingBag } from 'lucide-react';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const Calendar = ({
  selectedMonth,
  selectedDate,
  onSelectDate,
  dailyStatsMap = {},
  currency = 'INR',
  onOpenAddExpenseForDate,
}) => {
  const gridCells = useMemo(() => getCalendarGrid(selectedMonth), [selectedMonth]);

  return (
    <div className="bg-white dark:bg-[#16191E] rounded-lg border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col w-full">
      <div className="grid grid-cols-7 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-850">
        {WEEKDAYS.map((day, idx) => (
          <div
            key={day}
            className={`py-2.5 text-center text-[11px] font-semibold tracking-wider uppercase ${
              idx === 0 || idx === 6
                ? 'text-neutral-400 dark:text-neutral-500'
                : 'text-neutral-600 dark:text-neutral-300'
            }`}
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-px bg-neutral-200 dark:bg-neutral-800 flex-1">
        {gridCells.map((cell) => {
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

          let cellBgClass = 'bg-white dark:bg-[#16191E]';
          if (!cell.isCurrentMonth) {
            cellBgClass = 'bg-neutral-50/70 dark:bg-[#111317] text-neutral-400 dark:text-neutral-600';
          } else if (isSelected) {
            cellBgClass = 'bg-emerald-50/40 dark:bg-emerald-950/20';
          }

          const borderState = isSelected ? 'ring-2 ring-inset ring-emerald-700 dark:ring-emerald-500 z-10' : '';
          const mealCountLabel = stats.mealCount === 1 ? '1 meal' : `${stats.mealCount} meals`;

          return (
            <div
              key={cell.dateStr}
              tabIndex={0}
              role="button"
              aria-label={`Select date ${cell.dateStr}`}
              aria-pressed={isSelected}
              onClick={() => onSelectDate(cell.dateStr)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectDate(cell.dateStr);
                }
              }}
              className={`min-h-[92px] sm:min-h-[108px] xl:min-h-[118px] p-2 sm:p-2.5 cursor-pointer transition-colors flex flex-col justify-between group relative select-none ${cellBgClass} ${borderState} hover:bg-neutral-50 dark:hover:bg-neutral-850 focus:outline-none`}
            >
              {/* Header: Date + Total */}
              <div className="flex items-center justify-between gap-1 leading-none">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-xs sm:text-sm font-semibold tabular-nums ${
                      cell.isToday
                        ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                        : isSelected
                        ? 'text-emerald-800 dark:text-emerald-300 font-bold'
                        : cell.isCurrentMonth
                        ? 'text-neutral-800 dark:text-neutral-200'
                        : 'text-neutral-400 dark:text-neutral-600'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  {cell.isToday && (
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-1 py-0.5 rounded">
                      Today
                    </span>
                  )}
                </div>

                {hasActivity ? (
                  <span className="text-[11px] font-semibold text-neutral-800 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded tabular-nums">
                    {formatCurrency(stats.dailyOverallTotal, currency)}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenAddExpenseForDate(cell.dateStr);
                    }}
                    className="sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity text-[11px] font-medium text-neutral-400 hover:text-emerald-700 dark:hover:text-emerald-400 flex items-center gap-0.5"
                    title={`Add expense for ${cell.dateStr}`}
                    aria-label={`Add expense for ${cell.dateStr}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Activity Chips */}
              <div className="my-1.5 flex flex-col gap-1 min-w-0">
                {hasMeals && (
                  <div className="flex flex-wrap gap-1 items-center">
                    {stats.markedItems.map((item) => (
                      <span
                        key={item.id}
                        title={`${item.name} (${formatCurrency(item.price, currency)}) — ${item.isPaid ? 'Paid' : 'Unpaid'}`}
                        className={`inline-flex items-center gap-1 h-[22px] px-1.5 rounded text-[11px] font-medium truncate max-w-full ${
                          item.isPaid
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        <span className="text-[11px] shrink-0">{item.icon || '•'}</span>
                        <span className="truncate">{item.name}</span>
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            item.isPaid ? 'bg-emerald-600' : 'bg-amber-500'
                          }`}
                        />
                      </span>
                    ))}
                  </div>
                )}

                {hasExpenses && (
                  <div className="flex items-center gap-1 h-[22px] px-1.5 rounded text-[11px] font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-750 truncate tabular-nums">
                    <ShoppingBag className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="truncate">
                      {stats.expenseCount === 1 ? '1 misc' : `${stats.expenseCount} misc`} · {formatCurrency(stats.dailyMiscTotal, currency)}
                    </span>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between text-[11px] text-neutral-400 dark:text-neutral-500 pt-0.5">
                <span className="truncate">{hasMeals ? mealCountLabel : ''}</span>

                {hasActivity && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenAddExpenseForDate(cell.dateStr);
                    }}
                    className="sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity text-neutral-400 hover:text-emerald-700 dark:hover:text-emerald-400 p-0.5"
                    title={`Add expense for ${cell.dateStr}`}
                    aria-label={`Add expense for ${cell.dateStr}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
