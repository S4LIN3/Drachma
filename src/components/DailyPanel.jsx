import React, { useState, useEffect } from 'react';
import { formatDateDisplay, getDayOfWeekName, getTodayDateStr } from '../utils/dateHelpers';
import { formatCurrency } from '../constants/currencies';
import { getCategoryMeta } from '../constants/categories';
import { Plus, Edit3, Trash2, X, Image as ImageIcon } from 'lucide-react';
import { Badge, Button, Checkbox, OverflowMenu } from './ui';
import { MealDot } from './domain/MealDot';

export const DailyPanel = ({
  selectedDate,
  dailyStats,
  recurringItems = [],
  currency = 'INR',
  onToggleMeal,
  onOpenBulkMealModal,
  onOpenAddExpense,
  onEditExpense,
  onDeleteExpense,
  onSaveNotes,
  onOpenLightbox,
  onClose,
  isModal = false,
}) => {
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [tempNotes, setTempNotes] = useState(dailyStats?.notes || '');

  useEffect(() => {
    setTempNotes(dailyStats?.notes || '');
    setIsEditingNotes(false);
  }, [selectedDate, dailyStats?.notes]);

  const activeRecurringItems = recurringItems.filter((item) => {
    if (item.isActive === false) return false;
    if (item.endDate && selectedDate > item.endDate) return false;
    return true;
  });

  const {
    dailyMealTotal = 0,
    dailyMiscTotal = 0,
    dailyOverallTotal = 0,
    markedItems = [],
    expenses = [],
  } = dailyStats || {};

  const isToday = selectedDate === getTodayDateStr();
  const hasAnything = markedItems.length > 0 || expenses.length > 0;

  const handleNotesBlurOrSave = () => {
    setIsEditingNotes(false);
    if (tempNotes !== (dailyStats?.notes || '')) {
      onSaveNotes(selectedDate, tempNotes);
    }
  };

  return (
    <aside
      aria-label="Selected day details"
      className={`bg-surface flex flex-col w-full ${
        isModal
          ? 'rounded-lg shadow-overlay max-w-md max-h-[85vh] overflow-hidden'
          : 'rounded-lg lg:rounded-none lg:border-l lg:border-hairline h-[calc(100vh-112px)] max-h-[760px]'
      }`}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-4 flex items-start justify-between gap-4 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-title text-ink-primary tabular-nums">
              {formatDateDisplay(selectedDate, 'short')}
            </h2>
            {isToday && <Badge variant="neutral">Today</Badge>}
          </div>
          <p className="text-sub text-ink-secondary mt-1">{getDayOfWeekName(selectedDate)}</p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-sm inline-flex items-center justify-center text-ink-secondary hover:text-ink-primary hover:bg-sunken transition-colors"
          >
            <X size={20} strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* Scrollable Body: two groups (Meals, Miscellaneous) + Notes */}
      <div className="px-5 pb-4 space-y-6 overflow-y-auto flex-1 min-h-0">
        {!hasAnything && activeRecurringItems.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sub text-ink-secondary">Nothing logged on this day.</p>
            <Button variant="secondary" size="sm" onClick={() => onOpenAddExpense(selectedDate)}>
              Add an expense
            </Button>
          </div>
        ) : null}

        {/* Group 1: Meals */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-body font-semibold text-ink-primary">Meals</h3>
              {onOpenBulkMealModal && activeRecurringItems.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenBulkMealModal}
                  className="text-label text-brand hover:underline"
                >
                  Bulk mark
                </button>
              )}
            </div>
            <span className="text-body text-ink-secondary tabular-nums">
              {formatCurrency(dailyMealTotal, currency)}
            </span>
          </div>

          {activeRecurringItems.length === 0 ? (
            <p className="text-sub text-ink-secondary py-2">No active meal templates.</p>
          ) : (
            <div className="space-y-1">
              {activeRecurringItems.map((item, idx) => {
                const markedDetail = markedItems.find((m) => m.id === item.id);
                const isMarked = !!markedDetail;
                const isPaid = markedDetail?.isPaid;

                return (
                  <div
                    key={item.id}
                    onClick={() => onToggleMeal(selectedDate, item.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onToggleMeal(selectedDate, item.id);
                      }
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-sm flex items-center justify-between gap-3 cursor-pointer transition-colors select-none ${
                      isMarked ? 'bg-brand-tint' : 'hover:bg-sunken'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Checkbox
                        checked={isMarked}
                        onChange={() => onToggleMeal(selectedDate, item.id)}
                        ariaLabel={`Toggle ${item.name} on ${selectedDate}`}
                      />
                      <MealDot item={item} indexHint={idx} size={8} />
                      <span className="text-body text-ink-primary truncate">{item.name}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isMarked && !isPaid && <Badge variant="warning">Unpaid</Badge>}
                      {isMarked && isPaid && <Badge variant="success">Paid</Badge>}
                      <span className="text-body text-ink-primary tabular-nums">
                        {formatCurrency(item.pricePerOccurrence, currency)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Group 2: Miscellaneous (plain 44px rows, no card boxes) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-body font-semibold text-ink-primary">Miscellaneous</h3>
            <div className="flex items-center gap-3">
              <span className="text-body text-ink-secondary tabular-nums">
                {formatCurrency(dailyMiscTotal, currency)}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onOpenAddExpense(selectedDate)}
                className="text-brand px-2"
              >
                <Plus size={16} strokeWidth={1.75} />
                <span>Add</span>
              </Button>
            </div>
          </div>

          {expenses.length === 0 ? (
            <div className="py-3 flex items-center justify-between text-sub text-ink-secondary">
              <span>Nothing logged on this day.</span>
              <button
                type="button"
                onClick={() => onOpenAddExpense(selectedDate)}
                className="text-sub font-medium text-brand hover:underline"
              >
                Add an expense →
              </button>
            </div>
          ) : (
            <div className="divide-y divide-hairline">
              {expenses.map((exp) => {
                const categoryMeta = getCategoryMeta(exp.category);
                const menuItems = [
                  {
                    id: 'edit',
                    label: 'Edit expense',
                    icon: Edit3,
                    onClick: () => onEditExpense(exp),
                  },
                  ...(exp.attachment && onOpenLightbox
                    ? [
                        {
                          id: 'receipt',
                          label: 'View receipt',
                          icon: ImageIcon,
                          onClick: () => onOpenLightbox(exp.attachment),
                        },
                      ]
                    : []),
                  {
                    id: 'delete',
                    label: 'Delete',
                    icon: Trash2,
                    danger: true,
                    onClick: () => onDeleteExpense(exp.id),
                  },
                ];

                return (
                  <div
                    key={exp.id}
                    className="min-h-[44px] py-2 flex items-center justify-between gap-2 group"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-body text-ink-primary truncate">{exp.description}</div>
                      <div className="text-label text-ink-secondary flex items-center gap-2 tabular-nums">
                        <span
                          className="w-[6px] h-[6px] rounded-full shrink-0"
                          style={{ backgroundColor: categoryMeta.dotColor }}
                        />
                        <span className="truncate">{categoryMeta.label}</span>
                        {exp.quantity > 1 && (
                          <span>
                            · {exp.quantity} × {formatCurrency(exp.unitPrice, currency)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-body font-medium text-ink-primary tabular-nums mr-1">
                        {formatCurrency(exp.totalAmount, currency)}
                      </span>
                      <OverflowMenu
                        ariaLabel={`Actions for ${exp.description}`}
                        items={menuItems}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Notes — single 2-line textarea, --bg-sunken, no border, hover edit */}
        <section className="space-y-2">
          <div className="flex items-center justify-between group">
            <h3 className="text-label text-ink-secondary">Notes</h3>
            {!isEditingNotes && (
              <button
                type="button"
                onClick={() => setIsEditingNotes(true)}
                className="text-label text-brand opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:underline"
              >
                {dailyStats?.notes ? 'Edit' : 'Add'}
              </button>
            )}
          </div>

          {isEditingNotes ? (
            <textarea
              value={tempNotes}
              onChange={(e) => setTempNotes(e.target.value)}
              onBlur={handleNotesBlurOrSave}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  handleNotesBlurOrSave();
                }
              }}
              placeholder="Add note for this date..."
              rows={2}
              autoFocus
              className="w-full p-3 rounded-sm bg-sunken text-sub text-ink-primary placeholder:text-ink-tertiary resize-none focus:outline-none"
            />
          ) : (
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsEditingNotes(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIsEditingNotes(true);
                }
              }}
              className="w-full min-h-[56px] p-3 rounded-sm bg-sunken text-sub cursor-text transition-colors hover:brightness-98"
            >
              {dailyStats?.notes ? (
                <p className="text-ink-primary whitespace-pre-wrap">{dailyStats.notes}</p>
              ) : (
                <p className="text-ink-tertiary">Add note for this date...</p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Pinned Footer: always visible without scrolling */}
      <div className="px-5 py-4 border-t border-hairline shrink-0 space-y-1">
        <div className="text-label text-ink-secondary tabular-nums">
          Meals {formatCurrency(dailyMealTotal, currency)} · Misc {formatCurrency(dailyMiscTotal, currency)}
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-sub font-medium text-ink-secondary">Daily total</span>
          <span className="text-title font-semibold text-ink-primary tabular-nums">
            {formatCurrency(dailyOverallTotal, currency)}
          </span>
        </div>
      </div>
    </aside>
  );
};
