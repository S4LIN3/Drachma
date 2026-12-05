import React from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { Button } from '../ui';

const DOT_PALETTE = [
  'var(--dot-meal-0)',
  'var(--dot-meal-1)',
  'var(--dot-meal-2)',
  'var(--dot-meal-3)',
];

/**
 * Deterministic non-semantic dot color per meal item (replaces emoji icons).
 */
export function getMealDotColor(item, indexHint = 0) {
  const name = String(item?.name || '').toLowerCase();
  if (name.includes('lunch')) return DOT_PALETTE[0];
  if (name.includes('dinner')) return DOT_PALETTE[1];
  if (name.includes('tea') || name.includes('snack')) return DOT_PALETTE[2];
  const key = String(item?.id || item?.name || indexHint);
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return DOT_PALETTE[hash % DOT_PALETTE.length];
}

export function MealDot({ item, indexHint = 0, size = 8 }) {
  return (
    <span
      aria-hidden="true"
      className="rounded-full shrink-0 inline-block"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: getMealDotColor(item, indexHint),
      }}
    />
  );
}

/**
 * Reusable secondary Export buttons (Analytics & Settings).
 */
export function ExportButtonPair({ onExportExcel, onExportPDF, isExporting = '' }) {
  return (
    <div className="flex items-center gap-2">
      {onExportExcel && (
        <Button
          variant="secondary"
          size="sm"
          loading={isExporting === 'excel'}
          disabled={!!isExporting}
          onClick={onExportExcel}
        >
          <FileSpreadsheet size={16} strokeWidth={1.75} className="text-ink-secondary" />
          <span>Excel</span>
        </Button>
      )}
      {onExportPDF && (
        <Button
          variant="secondary"
          size="sm"
          loading={isExporting === 'pdf'}
          disabled={!!isExporting}
          onClick={onExportPDF}
        >
          <FileText size={16} strokeWidth={1.75} className="text-ink-secondary" />
          <span>PDF</span>
        </Button>
      )}
    </div>
  );
}

/**
 * SettingRow — 56px min height, title 14/20 + description 13/18 secondary + right control.
 */
export function SettingRow({ title, description, action, className = '' }) {
  return (
    <div
      className={`min-h-[56px] py-3 flex flex-col items-stretch sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 ${className}`}
    >
      <div className="min-w-0">
        <div className="text-body text-ink-primary">{title}</div>
        {description && (
          <div className="text-sub text-ink-secondary">{description}</div>
        )}
      </div>
      <div className="shrink-0 flex flex-wrap items-center gap-2">{action}</div>
    </div>
  );
}
