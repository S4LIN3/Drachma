import React from 'react';
import { formatCurrency } from '../constants/currencies';
import { KpiBlock } from './domain/KpiBlock';
import { Badge } from './ui';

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

  const miscPercentage =
    monthlyOverallTotal > 0 ? Math.round((monthlyMiscTotal / monthlyOverallTotal) * 100) : 0;

  const budgetVerdictText =
    status === 'exceeded'
      ? 'over budget'
      : status === 'warning'
      ? 'close to limit'
      : status === 'on_track'
      ? 'on track'
      : '';

  const budgetBadge =
    overallBudget > 0 && status === 'exceeded' ? (
      <Badge variant="danger">Over</Badge>
    ) : overallBudget > 0 && status === 'warning' ? (
      <Badge variant="warning">Close</Badge>
    ) : null;

  const items = [
    {
      id: 'total',
      label: 'Total spend',
      value: formatCurrency(monthlyOverallTotal, currency),
      helper: `${daysInMonth}-day period`,
    },
    {
      id: 'budget-goal',
      label: 'Monthly budget',
      value: overallBudget > 0 ? formatCurrency(overallBudget, currency) : 'Not set',
      progress: overallBudget > 0 ? budgetPercentage : undefined,
      badge: budgetBadge,
      helper:
        overallBudget > 0
          ? `${formatCurrency(remainingBudget, currency)} left · ${budgetVerdictText}`
          : 'Set a monthly budget',
      helperTone:
        status === 'exceeded'
          ? 'text-danger'
          : status === 'warning'
          ? 'text-warning-text'
          : 'text-ink-secondary',
      onClick: onOpenBudgetingModal,
    },
    {
      id: 'safe-daily',
      label: overallBudget > 0 ? 'Daily allowance' : 'Daily average',
      value: formatCurrency(overallBudget > 0 ? safeDailyLimit : averageDailyExpense, currency),
      helper: overallBudget > 0 ? 'Remaining days' : 'Average per day',
    },
    {
      id: 'meal-total',
      label: 'Meals',
      value: formatCurrency(monthlyMealTotal, currency),
      helper:
        monthlyMealTotal > 0
          ? `${formatCurrency(paidMealTotal, currency)} paid · ${formatCurrency(unpaidMealTotal, currency)} due`
          : `${mealDaysCount} tracked days`,
      helperTone: unpaidMealTotal > 0 ? 'text-warning-text' : 'text-ink-secondary',
    },
    {
      id: 'misc-total',
      label: 'Miscellaneous',
      value: formatCurrency(monthlyMiscTotal, currency),
      helper: `${miscPercentage}% of total spend`,
    },
  ];

  return (
    <section aria-label="Monthly summary" className="w-full">
      <KpiBlock items={items} columns={5} />
    </section>
  );
};
