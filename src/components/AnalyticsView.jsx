import React from 'react';
import { formatCurrency } from '../constants/currencies';
import { getCategoryMeta } from '../constants/categories';
import { formatDateDisplay } from '../utils/dateHelpers';
import { Button } from './ui';
import { ExportButtonPair, MealDot } from './domain/MealDot';
import { ChartFrame } from './domain/ChartFrame';

export const AnalyticsView = ({
  monthlyStats,
  recurringItems = [],
  currency = 'INR',
  onSelectDate,
  onExportExcel,
  onExportPDF,
}) => {
  const {
    monthKey = '',
    monthlyOverallTotal = 0,
    monthlyMealTotal = 0,
    monthlyMiscTotal = 0,
    mealDaysCount = 0,
    daysInMonth = 30,
    categoryBreakdown = [],
    mealTypeTotals = {},
    dailyMap = {},
  } = monthlyStats || {};

  const dailyEntries = Object.entries(dailyMap)
    .filter(([dateStr]) => !monthKey || dateStr.startsWith(`${monthKey}-`))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateStr, data]) => ({
      dateStr,
      dayNumber: parseInt(dateStr.split('-')[2], 10),
      mealTotal: data.dailyMealTotal,
      miscTotal: data.dailyMiscTotal,
      overallTotal: data.dailyOverallTotal,
    }));

  const highestSpendDay = [...dailyEntries].sort(
    (a, b) => b.overallTotal - a.overallTotal
  )[0];

  const mealRatio =
    monthlyOverallTotal > 0 ? Math.round((monthlyMealTotal / monthlyOverallTotal) * 100) : 0;
  const miscRatio =
    monthlyOverallTotal > 0 ? Math.max(0, 100 - mealRatio) : 0;
  const trackedRatio = daysInMonth > 0 ? Math.round((mealDaysCount / daysInMonth) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-title text-ink-primary">Monthly analytics</h2>
          <p className="text-sub text-ink-secondary mt-1">
            Breakdown of recurring meals and miscellaneous expenses
          </p>
        </div>

        <ExportButtonPair
          onExportExcel={onExportExcel}
          onExportPDF={onExportPDF}
        />
      </div>

      {/* Three stat blocks on single surface, 24px gutters, no internal borders */}
      <div className="bg-surface rounded-lg p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Expense Split */}
          <div className="space-y-3">
            <span className="text-label text-ink-secondary">Expense split</span>
            <div className="w-full h-1 rounded-full bg-sunken overflow-hidden flex">
              <div style={{ width: `${mealRatio}%` }} className="bg-brand h-full" />
              <div style={{ width: `${miscRatio}%` }} className="bg-dataAccent h-full" />
            </div>
            <div className="space-y-1 text-sub tabular-nums">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-ink-secondary">
                  <span className="w-2 h-2 rounded-full bg-brand" />
                  <span>Meals ({mealRatio}%)</span>
                </span>
                <span className="font-medium text-ink-primary">
                  {formatCurrency(monthlyMealTotal, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-ink-secondary">
                  <span className="w-2 h-2 rounded-full bg-dataAccent" />
                  <span>Miscellaneous ({miscRatio}%)</span>
                </span>
                <span className="font-medium text-ink-primary">
                  {formatCurrency(monthlyMiscTotal, currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Highest Spend Day */}
          <div className="space-y-2">
            <span className="text-label text-ink-secondary">Highest spend day</span>
            {highestSpendDay && highestSpendDay.overallTotal > 0 ? (
              <div className="space-y-1">
                <div className="text-[24px] leading-[32px] font-semibold text-ink-primary tabular-nums">
                  {formatCurrency(highestSpendDay.overallTotal, currency)}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label text-ink-secondary">
                    {formatDateDisplay(highestSpendDay.dateStr, 'short')}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onSelectDate(highestSpendDay.dateStr)}
                    className="h-7 px-2 text-brand"
                  >
                    View day →
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sub text-ink-secondary">No recorded expenses</p>
            )}
          </div>

          {/* Meal Tracking Days with 4px progress bar (§5.4) */}
          <div className="space-y-2">
            <span className="text-label text-ink-secondary">Meal tracking days</span>
            <div className="text-[24px] leading-[32px] font-semibold text-ink-primary tabular-nums">
              {mealDaysCount} / {daysInMonth}
            </div>
            <div className="w-full h-1 rounded-full bg-sunken overflow-hidden">
              <div
                style={{ width: `${trackedRatio}%` }}
                className="h-full rounded-full bg-brand"
              />
            </div>
            <p className="text-label text-ink-secondary tabular-nums">
              {trackedRatio}% of month tracked
            </p>
          </div>
        </div>
      </div>

      {/* Focal Point: Daily Spend Timeline */}
      <ChartFrame
        title="Daily spend timeline"
        entries={dailyEntries}
        currency={currency}
        onSelectDate={onSelectDate}
      />

      {/* Category & Recurring Meal Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Categories */}
        <div className="bg-surface rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-body font-semibold text-ink-primary">Miscellaneous categories</h3>
            <span className="text-sub text-ink-secondary tabular-nums">
              {formatCurrency(monthlyMiscTotal, currency)}
            </span>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="text-sub text-ink-secondary py-4">
              No miscellaneous expenses recorded in this month.
            </p>
          ) : (
            <div className="divide-y divide-hairline">
              {categoryBreakdown.map((cat) => {
                const meta = getCategoryMeta(cat.categoryId);
                return (
                  <div key={cat.categoryId} className="min-h-[40px] py-2 space-y-1">
                    <div className="flex items-center justify-between gap-3 text-sub">
                      <span className="text-ink-primary font-medium truncate">
                        {meta.label}{' '}
                        <span className="text-ink-secondary font-normal tabular-nums">
                          ({cat.count})
                        </span>
                      </span>
                      <span className="text-ink-primary font-medium tabular-nums shrink-0">
                        {formatCurrency(cat.amount, currency)}{' '}
                        <span className="text-ink-secondary font-normal">({cat.percentage}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-1 rounded-full bg-sunken overflow-hidden">
                      <div
                        style={{ width: `${cat.percentage}%` }}
                        className="h-full rounded-full bg-dataAccent"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recurring Meals */}
        <div className="bg-surface rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-body font-semibold text-ink-primary">Recurring meals</h3>
            <span className="text-sub text-ink-secondary tabular-nums">
              {formatCurrency(monthlyMealTotal, currency)}
            </span>
          </div>

          {Object.keys(mealTypeTotals).length === 0 ? (
            <p className="text-sub text-ink-secondary py-4">
              No meals logged in this month.
            </p>
          ) : (
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-hairline text-micro uppercase text-ink-tertiary">
                <span>Meal</span>
                <div className="flex items-center gap-6">
                  <span>Per occurrence</span>
                  <span className="w-24 text-right">Month total</span>
                </div>
              </div>
              <div className="divide-y divide-hairline">
                {Object.entries(mealTypeTotals).map(([name, amount], idx) => {
                  const pct =
                    monthlyMealTotal > 0 ? Math.round((amount / monthlyMealTotal) * 100) : 0;
                  const template = recurringItems.find((r) => r.name === name);
                  return (
                    <div key={name} className="min-h-[40px] py-2 space-y-1">
                      <div className="flex items-center justify-between gap-3 text-sub">
                        <span className="inline-flex items-center gap-2 text-ink-primary font-medium truncate">
                          <MealDot item={template || { name }} indexHint={idx} size={8} />
                          <span className="truncate">{name}</span>
                        </span>
                        <div className="flex items-center gap-6 shrink-0 tabular-nums">
                          <span className="text-ink-secondary">
                            {template ? formatCurrency(template.pricePerOccurrence, currency) : '—'}
                          </span>
                          <span className="w-24 text-right text-ink-primary font-medium">
                            {formatCurrency(amount, currency)}{' '}
                            <span className="text-ink-secondary font-normal">({pct}%)</span>
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-1 rounded-full bg-sunken overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-brand"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
