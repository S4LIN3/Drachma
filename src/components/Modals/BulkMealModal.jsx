import React, { useState, useEffect, useMemo, useRef } from 'react';
import { formatCurrency } from '../../constants/currencies';
import { getTodayDateStr } from '../../utils/dateHelpers';
import { AlertCircle } from 'lucide-react';
import { Modal, Button, Field, Input, Checkbox, SegmentedControl } from '../ui';
import { MealDot } from '../domain/MealDot';

const MAX_RANGE_DAYS = 366;

export const BulkMealModal = ({
  isOpen,
  recurringItems = [],
  selectedDate,
  currency = 'INR',
  onClose,
  onBulkMark,
}) => {
  const activeItems = useMemo(
    () => recurringItems.filter((i) => i.isActive !== false),
    [recurringItems]
  );

  const [action, setAction] = useState('mark');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const baseDate = selectedDate || getTodayDateStr();
      setAction('mark');
      setStartDate(`${baseDate.slice(0, 7)}-01`);
      setEndDate(baseDate);
      setSelectedIds(activeItems.map((i) => i.id));
      setErrorMsg('');
      setIsSubmitting(false);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, selectedDate, activeItems]);

  const dayCount = useMemo(() => {
    if (!startDate || !endDate || startDate > endDate) return 0;
    const [sy, sm, sd] = startDate.split('-').map(Number);
    const [ey, em, ed] = endDate.split('-').map(Number);
    if (!sy || !sm || !sd || !ey || !em || !ed) return 0;
    const startUtc = Date.UTC(sy, sm - 1, sd);
    const endUtc = Date.UTC(ey, em - 1, ed);
    return Math.round((endUtc - startUtc) / 86400000) + 1;
  }, [startDate, endDate]);

  const toggleItem = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setErrorMsg('');

    if (!startDate || !endDate) {
      setErrorMsg('Please select both start and end dates.');
      return;
    }
    if (startDate > endDate) {
      setErrorMsg('Start date must be on or before end date.');
      return;
    }
    if (dayCount > MAX_RANGE_DAYS) {
      setErrorMsg(`Date range cannot exceed ${MAX_RANGE_DAYS} days.`);
      return;
    }
    if (selectedIds.length === 0) {
      setErrorMsg('Select at least one meal template.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onBulkMark({
        startDate,
        endDate,
        recurringItemIds: selectedIds,
        action,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to update meals.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const entryCount = dayCount * selectedIds.length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Bulk mark meals"
      subtitle="Apply meal marks across a date range."
      size="md"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant={action === 'unmark' ? 'danger' : 'primary'}
            onClick={handleSubmit}
            loading={isSubmitting}
            disabled={activeItems.length === 0 || selectedIds.length === 0 || dayCount < 1 || dayCount > MAX_RANGE_DAYS}
          >
            {action === 'mark' ? 'Mark meals' : 'Unmark meals'}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sub font-medium text-ink-primary">Action</span>
          <SegmentedControl
            ariaLabel="Bulk meal action"
            value={action}
            onChange={setAction}
            options={[
              { value: 'mark', label: 'Mark' },
              { value: 'unmark', label: 'Unmark' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="From date" htmlFor="bulk-meal-start">
            <Input
              id="bulk-meal-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </Field>
          <Field label="To date" htmlFor="bulk-meal-end">
            <Input
              id="bulk-meal-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </Field>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sub font-medium text-ink-primary">Meal templates</span>
            {activeItems.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setSelectedIds(
                    selectedIds.length === activeItems.length ? [] : activeItems.map((i) => i.id)
                  )
                }
                className="text-label text-brand hover:underline"
              >
                {selectedIds.length === activeItems.length ? 'Clear all' : 'Select all'}
              </button>
            )}
          </div>

          {activeItems.length === 0 ? (
            <p className="text-sub text-ink-secondary py-2">No active meal templates found.</p>
          ) : (
            <div className="space-y-1 max-h-56 overflow-y-auto">
              {activeItems.map((item, idx) => {
                const checked = selectedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleItem(item.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleItem(item.id);
                      }
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-sm flex items-center justify-between gap-3 cursor-pointer transition-colors select-none ${
                      checked ? 'bg-brand-tint' : 'hover:bg-sunken'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Checkbox
                        checked={checked}
                        onChange={() => toggleItem(item.id)}
                        ariaLabel={`Select ${item.name}`}
                      />
                      <MealDot item={item} indexHint={idx} size={8} />
                      <span className="text-body text-ink-primary truncate">{item.name}</span>
                    </div>
                    <span className="text-body text-ink-secondary tabular-nums shrink-0">
                      {formatCurrency(item.pricePerOccurrence, currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {dayCount > 0 && selectedIds.length > 0 && (
          <div className="px-3 py-2 rounded-sm bg-sunken text-sub text-ink-secondary tabular-nums">
            {action === 'mark' ? 'Marking' : 'Unmarking'} {selectedIds.length}{' '}
            {selectedIds.length === 1 ? 'meal' : 'meals'} across {dayCount}{' '}
            {dayCount === 1 ? 'day' : 'days'} ({entryCount} {entryCount === 1 ? 'entry' : 'entries'})
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-2 text-sub text-danger">
            <AlertCircle size={16} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </form>
    </Modal>
  );
};
