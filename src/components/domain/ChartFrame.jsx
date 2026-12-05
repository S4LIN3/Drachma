import React, { useState } from 'react';
import { formatCurrency } from '../../constants/currencies';
import { formatDateDisplay } from '../../utils/dateHelpers';

/**
 * ChartFrame — zero baseline, y-axis gridlines & 11px ticks, sensible x-axis ticks,
 * 2-color categorical ramp (--brand + --data-accent), 1-line legend, hover tooltip.
 * Uses a proportional 30-day trend + stacked activity bars fitted to tracked data (no 200px dead void).
 */
export function ChartFrame({
  title,
  entries = [],
  currency = 'INR',
  onSelectDate,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const maxVal = Math.max(...entries.map((e) => e.overallTotal), 0);
  // Nice rounded 3-interval y-axis ceiling & ticks (avoids awkward 33%/66% decimals)
  const rawMax = Math.max(maxVal, 300);
  const rawStep = rawMax / 3;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  const niceNorm = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  const step = Math.round(niceNorm * mag);
  const yMax = maxVal <= 0 ? 1000 : step * 3;
  const yTicks = [yMax, step * 2, step, 0];

  const trackedCount = entries.filter((e) => e.overallTotal > 0).length;
  const plotHeight = trackedCount <= 6 ? 136 : 168;

  // Sensible x-axis tick day numbers
  const showXTick = (dayNum, totalDays) => {
    if (dayNum === 1 || dayNum === totalDays) return true;
    return dayNum % 5 === 0 && dayNum < totalDays - 1;
  };

  const hovered = hoveredIdx !== null ? entries[hoveredIdx] : null;

  return (
    <div className="bg-surface rounded-lg p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-body font-semibold text-ink-primary">{title}</h3>
        <div className="flex items-center gap-4 text-label text-ink-secondary">
          <span className="inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-brand" />
            <span>Meals</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-dataAccent" />
            <span>Miscellaneous</span>
          </span>
        </div>
      </div>

      {maxVal === 0 ? (
        <div className="py-8 text-center text-sub text-ink-secondary">
          No daily spending recorded in this period.
        </div>
      ) : (
        <div className="relative">
          {/* Hover readout bar */}
          <div className="h-5 mb-2 flex items-center justify-end">
            {hovered ? (
              <div className="inline-flex items-center gap-3 text-label text-ink-primary tabular-nums">
                <span className="text-ink-secondary">
                  {formatDateDisplay(hovered.dateStr, 'short')}
                </span>
                <span>Meals {formatCurrency(hovered.mealTotal, currency)}</span>
                <span>Misc {formatCurrency(hovered.miscTotal, currency)}</span>
                <span className="font-semibold">
                  Total {formatCurrency(hovered.overallTotal, currency)}
                </span>
              </div>
            ) : (
              <span className="text-label text-ink-secondary">
                Hover a day to inspect breakdown
              </span>
            )}
          </div>

          <div className="flex items-stretch gap-3">
            {/* Y-axis ticks (11px uppercase-size slot, right aligned) */}
            <div
              className="flex flex-col justify-between text-right text-micro text-ink-tertiary tabular-nums select-none shrink-0 py-0"
              style={{ height: `${plotHeight}px` }}
            >
              {yTicks.map((tick) => (
                <span key={tick} className="leading-none">
                  {formatCurrency(tick, currency)}
                </span>
              ))}
            </div>

            {/* Plot area with gridlines & zero baseline */}
            <div className="flex-1 min-w-0">
              <div
                className="relative flex items-end gap-1 border-b border-inputBorder"
                style={{ height: `${plotHeight}px` }}
              >
                {/* Horizontal gridlines (3 upper lines; baseline is border-b) */}
                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                  {[0, 1, 2, 3].map((lineIdx) => (
                    <div
                      key={lineIdx}
                      className={lineIdx < 3 ? 'border-t border-hairline w-full' : 'w-full'}
                    />
                  ))}
                </div>

                {entries.map((day, idx) => {
                  const totalPct = yMax > 0 ? Math.min(100, (day.overallTotal / yMax) * 100) : 0;
                  const mealPct = day.overallTotal > 0 ? (day.mealTotal / day.overallTotal) * 100 : 0;
                  const miscPct = day.overallTotal > 0 ? (day.miscTotal / day.overallTotal) * 100 : 0;
                  const isHovered = hoveredIdx === idx;

                  return (
                    <button
                      key={day.dateStr}
                      type="button"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onFocus={() => setHoveredIdx(idx)}
                      onBlur={() => setHoveredIdx(null)}
                      onClick={() => onSelectDate?.(day.dateStr)}
                      aria-label={`${formatDateDisplay(day.dateStr, 'short')}: ${formatCurrency(
                        day.overallTotal,
                        currency
                      )}`}
                      className="relative z-10 flex-1 h-full flex flex-col justify-end items-center group focus:outline-none"
                    >
                      {day.overallTotal > 0 && (
                        <div
                          style={{ height: `${Math.max(3, totalPct)}%` }}
                          className={`w-full max-w-[18px] rounded-t-sm overflow-hidden flex flex-col transition-opacity ${
                            hoveredIdx !== null && !isHovered ? 'opacity-45' : 'opacity-100'
                          }`}
                        >
                          <div style={{ height: `${mealPct}%` }} className="w-full bg-brand" />
                          <div style={{ height: `${miscPct}%` }} className="w-full bg-dataAccent" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* X-axis ticks */}
              <div className="flex items-center gap-1 pt-2">
                {entries.map((day) => (
                  <div
                    key={day.dateStr}
                    className="flex-1 text-center text-micro text-ink-tertiary tabular-nums"
                  >
                    {showXTick(day.dayNumber, entries.length) ? day.dayNumber : ''}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
