import React, { useState, useEffect, useMemo } from 'react';
import { formatCurrency } from '../../constants/currencies';
import { calculateUnpaidMealsAndAmount, getPaidTillDate } from '../../utils/calculations';
import { formatDateDisplay, getTodayDateStr } from '../../utils/dateHelpers';
import { AlertCircle, Trash2 } from 'lucide-react';
import { Modal, Button, Field, Input, SegmentedControl, Badge } from '../ui';
import { MealDot } from '../domain/MealDot';

export const LunchPaymentModal = ({
  isOpen,
  recurringItems = [],
  mealTracker = [],
  payments = [],
  currency = 'INR',
  defaultItemId = null,
  onClose,
  onMarkAsPaid,
  onDeletePayment,
}) => {
  const activeItems = useMemo(
    () => recurringItems.filter((i) => i.isActive !== false),
    [recurringItems]
  );

  const [selectedItemId, setSelectedItemId] = useState('');
  const [paidTillDate, setPaidTillDate] = useState(getTodayDateStr());
  const [notes, setNotes] = useState('');
  const [tab, setTab] = useState('record');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedItemId(defaultItemId || activeItems[0]?.id || '');
      setPaidTillDate(getTodayDateStr());
      setNotes('');
      setTab('record');
      setErrorMsg('');
    }
  }, [isOpen, defaultItemId, activeItems]);

  const selectedItem = useMemo(
    () => activeItems.find((i) => i.id === selectedItemId),
    [activeItems, selectedItemId]
  );

  const calculation = useMemo(() => {
    if (!selectedItemId || !paidTillDate) {
      return { unpaidStartDate: null, paidTillDate, eligibleMeals: [], totalAmount: 0, mealCount: 0 };
    }
    return calculateUnpaidMealsAndAmount(
      selectedItemId,
      paidTillDate,
      mealTracker,
      recurringItems
    );
  }, [selectedItemId, paidTillDate, mealTracker, recurringItems]);

  const currentPaidTill = useMemo(
    () => getPaidTillDate(selectedItemId, mealTracker),
    [selectedItemId, mealTracker]
  );

  const itemPayments = useMemo(
    () => payments.filter((p) => p.recurringItemId === selectedItemId),
    [payments, selectedItemId]
  );

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setErrorMsg('');

    if (calculation.mealCount === 0) {
      setErrorMsg('No unpaid meals found up to the selected date.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onMarkAsPaid({
        recurringItemId: selectedItemId,
        paidTillDate,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to record settlement');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Settle meal bills"
      size="sm"
      showCloseX
      footer={
        tab === 'record' ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={isSubmitting}
              disabled={calculation.mealCount === 0}
              onClick={handleSubmit}
              className="tabular-nums"
            >
              Confirm ({formatCurrency(calculation.totalAmount, currency)})
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        )
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl
            ariaLabel="Settlement view"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'record', label: 'Record settlement' },
              { value: 'history', label: `History (${itemPayments.length})` },
            ]}
          />
          {currentPaidTill && (
            <span className="text-label text-ink-secondary tabular-nums">
              Settled through {formatDateDisplay(currentPaidTill, 'short')}
            </span>
          )}
        </div>

        {tab === 'record' ? (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <span className="text-sub font-medium text-ink-primary block">Meal template</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {activeItems.map((item, idx) => {
                  const active = selectedItemId === item.id;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => setSelectedItemId(item.id)}
                      className={`min-h-[44px] sm:min-h-0 sm:h-10 px-3 rounded-sm border flex items-center gap-2 text-sub transition-colors ${
                        active
                          ? 'border-brand bg-brand-tint text-brand font-medium'
                          : 'border-inputBorder bg-surface hover:bg-sunken text-ink-primary'
                      }`}
                    >
                      <MealDot item={item} indexHint={idx} size={8} />
                      <span className="truncate">{item.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {!calculation.unpaidStartDate && (
              <p className="text-sub text-ink-secondary">
                All logged meals for {selectedItem?.name || 'this template'} are settled.
              </p>
            )}

            <Field
              label="Settle through date"
              htmlFor="paid-till-date"
              helper={
                calculation.unpaidStartDate
                  ? `Unpaid starting ${formatDateDisplay(calculation.unpaidStartDate, 'short')}`
                  : undefined
              }
            >
              <Input
                id="paid-till-date"
                type="date"
                value={paidTillDate}
                onChange={(e) => setPaidTillDate(e.target.value)}
                className="tabular-nums"
                required
              />
            </Field>

            {calculation.mealCount > 0 && (
              <dl className="divide-y divide-hairline tabular-nums">
                <div className="py-3 flex items-center justify-between">
                  <dt className="text-sub text-ink-secondary">Period</dt>
                  <dd className="text-body text-ink-primary">
                    {formatDateDisplay(calculation.unpaidStartDate, 'short')} –{' '}
                    {formatDateDisplay(calculation.paidTillDate, 'short')}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between">
                  <dt className="text-sub text-ink-secondary">Meals included</dt>
                  <dd className="text-body text-ink-primary">{calculation.mealCount}</dd>
                </div>
                <div className="py-3 flex items-center justify-between">
                  <dt className="text-sub text-ink-secondary">Amount due</dt>
                  <dd className="text-title text-ink-primary">
                    {formatCurrency(calculation.totalAmount, currency)}
                  </dd>
                </div>
              </dl>
            )}

            {errorMsg && (
              <p className="flex items-center gap-1 text-label text-danger" role="alert">
                <AlertCircle size={16} strokeWidth={1.75} className="shrink-0" />
                <span>{errorMsg}</span>
              </p>
            )}

            <Field label="Reference" htmlFor="payment-notes">
              <Input
                id="payment-notes"
                type="text"
                placeholder="Cash or UPI reference"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
          </form>
        ) : itemPayments.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sub text-ink-secondary">
              No settlements recorded for {selectedItem?.name || 'this template'}.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-hairline tabular-nums">
            {itemPayments.map((pay) => (
              <div
                key={pay.id}
                className="py-3 flex items-center justify-between gap-3 group"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-body text-ink-primary">
                      {formatDateDisplay(pay.startDate, 'short')} –{' '}
                      {formatDateDisplay(pay.paidTillDate, 'short')}
                    </span>
                    <Badge variant="neutral">{pay.mealCount} meals</Badge>
                  </div>
                  <p className="text-label text-ink-secondary truncate">
                    Settled {formatDateDisplay(pay.paymentDate, 'short')}
                    {pay.notes ? ` · ${pay.notes}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-body font-semibold text-ink-primary">
                    {formatCurrency(pay.totalAmount, currency)}
                  </span>
                  {onDeletePayment && (
                    <button
                      type="button"
                      onClick={() => onDeletePayment(pay.id)}
                      aria-label="Revert settlement"
                      title="Revert settlement"
                      className="w-10 h-10 inline-flex items-center justify-center rounded-sm text-danger opacity-[0.12] group-hover:opacity-100 focus-visible:opacity-100 hover:bg-danger-tint transition-opacity"
                    >
                      <Trash2 size={16} strokeWidth={1.75} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
};
