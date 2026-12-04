import React from 'react';
import { formatCurrency } from '../constants/currencies';

export const SummaryCards = ({ stats, currency = 'INR', onOpenBudgetingModal }) => {
  const {
    monthlyOverallTotal = 0,
    mealDaysCount = 0,
    monthlyMealTotal = 0,
    monthlyMiscTotal = 0,
    averageDailyExpense = 0,
    daysInMonth = 30,
    paidMealTotal = 0,
    unpaidMealTotal = 0,
    budgetStats = {},
  } = stats || {};

  const {
    overallBudget = 0,
    remainingBudget = 0,
    safeDailyLimit = 0,
    budgetPercentage = 0,
    status = 'none',
  } = budgetStats;

  const miscPercentage = monthlyOverallTotal > 0
    ? Math.round((monthlyMiscTotal / monthlyOverallTotal) * 100)
    : 0;

  const budgetTone =
    status === 'exceeded'
      ? 'text-red-700 dark:text-red-400'
      : status === 'warning'
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-emerald-700 dark:text-emerald-400';

  const budgetTag =
    status === 'exceeded'
      ? 'Over'
      : status === 'warning'
      ? 'Near limit'
      : status === 'on_track'
      ? 'On track'
      : null;

  const mealStatusLabel =
    monthlyMealTotal === 0
      ? null
      : unpaidMealTotal === 0
      ? { text: 'Settled', cls: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800' }
      : {
          text: `${paidMealTotal > 0 ? 'Due' : 'Unpaid'}: ${formatCurrency(unpaidMealTotal, currency)}`,
          cls: 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800',
        };

  const metrics = [
    {
      id: 'total',
      label: 'Total Spend',
      value: formatCurrency(monthlyOverallTotal, currency),
      detail: `${daysInMonth}-day period`,
    },
    {
      id: 'budget-goal',
      label: 'Monthly Budget',
      value: overallBudget > 0 ? formatCurrency(overallBudget, currency) : 'Not set',
      detail:
        overallBudget > 0
          ? `${budgetPercentage}% used · ${formatCurrency(remainingBudget, currency)} left`
          : 'Set a monthly target',
      onClick: onOpenBudgetingModal,
      tag: overallBudget > 0 && budgetTag ? (
        <span className={`text-[11px] font-medium ${budgetTone}`}>{budgetTag}</span>
      ) : null,
    },
    {
      id: 'safe-daily',
      label: overallBudget > 0 ? 'Daily Allowance' : 'Daily Average',
      value: formatCurrency(overallBudget > 0 ? safeDailyLimit : averageDailyExpense, currency),
      detail: overallBudget > 0 ? 'Remaining days pace' : 'Average per day',
    },
    {
      id: 'meal-total',
      label: 'Meals',
      value: formatCurrency(monthlyMealTotal, currency),
      detail:
        monthlyMealTotal > 0
          ? `${formatCurrency(paidMealTotal, currency)} paid · ${formatCurrency(unpaidMealTotal, currency)} due`
          : `${mealDaysCount} active days`,
      badge: mealStatusLabel ? (
        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${mealStatusLabel.cls}`}>
          {mealStatusLabel.text}
        </span>
      ) : null,
    },
    {
      id: 'misc-total',
      label: 'Miscellaneous',
      value: formatCurrency(monthlyMiscTotal, currency),
      detail: `${miscPercentage}% of total spend`,
    },
  ];

  return (
    <section aria-label="Monthly Summary" className="w-full">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 bg-white dark:bg-[#16191E] rounded-lg border border-neutral-200 dark:border-neutral-800 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-neutral-800 overflow-hidden">
        {metrics.map((m) => {
          const Comp = m.onClick ? 'button' : 'div';
          return (
            <Comp
              key={m.id}
              type={m.onClick ? 'button' : undefined}
              onClick={m.onClick}
              className={`p-3.5 sm:p-4 text-left flex flex-col justify-between gap-2 min-w-0 ${
                m.onClick
                  ? 'hover:bg-neutral-50 dark:hover:bg-neutral-850 transition-colors cursor-pointer'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 uppercase tracking-wider truncate">
                  {m.label}
                </span>
                {m.tag}
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-lg sm:text-xl font-semibold tracking-tight text-neutral-900 dark:text-white tabular-nums truncate">
                    {m.value}
                  </span>
                  {m.badge}
                </div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 truncate tabular-nums">
                  {m.detail}
                </p>
              </div>
            </Comp>
          );
        })}
      </div>
    </section>
  );
};
