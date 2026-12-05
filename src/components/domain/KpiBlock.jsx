import React from 'react';

/**
 * KpiBlock — Single --bg-surface card, no internal borders, 24px gutters.
 * Label: 12/16 medium secondary (sentence case).
 * Value: 24–30px semibold tabular.
 * Only one KPI per screen may pass `progress`.
 */
export function KpiBlock({ items = [], columns = 5 }) {
  const gridCols =
    columns === 3
      ? 'grid-cols-1 md:grid-cols-3'
      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';

  return (
    <div className="bg-surface rounded-lg p-5">
      <div className={`grid ${gridCols} gap-6`}>
        {items.map((item) => {
          const Comp = item.onClick ? 'button' : 'div';
          return (
            <Comp
              key={item.id}
              type={item.onClick ? 'button' : undefined}
              onClick={item.onClick}
              className={`text-left min-w-0 flex flex-col justify-between gap-2 ${
                item.onClick ? 'cursor-pointer rounded-sm hover:bg-sunken p-2 -m-2 transition-colors' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-label text-ink-secondary truncate">{item.label}</span>
                {item.badge}
              </div>

              <div className="space-y-1">
                <div className="text-[24px] leading-[32px] font-semibold tracking-tight text-ink-primary tabular-nums truncate">
                  {item.value}
                </div>

                {typeof item.progress === 'number' && (
                  <div className="w-full h-1 rounded-full bg-sunken overflow-hidden">
                    <div
                      className="h-full rounded-full bg-brand transition-all"
                      style={{ width: `${Math.min(100, Math.max(0, item.progress))}%` }}
                    />
                  </div>
                )}

                {item.helper && (
                  <p className={`text-label tabular-nums truncate ${item.helperTone || 'text-ink-secondary'}`}>
                    {item.helper}
                  </p>
                )}
              </div>
            </Comp>
          );
        })}
      </div>
    </div>
  );
}
