import React, { useState, useEffect, useMemo } from 'react';
import { formatCurrency } from '../../constants/currencies';
import { calculateUnpaidMealsAndAmount, getPaidTillDate } from '../../utils/calculations';
import { formatDateDisplay, getTodayDateStr } from '../../utils/dateHelpers';
import { X, CheckCircle2, Calendar, Receipt, History, AlertCircle, Trash2 } from 'lucide-react';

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
  const activeItems = useMemo(() => recurringItems.filter((i) => i.isActive !== false), [recurringItems]);

  const [selectedItemId, setSelectedItemId] = useState('');
  const [paidTillDate, setPaidTillDate] = useState(getTodayDateStr());
  const [notes, setNotes] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      const initialId = defaultItemId || activeItems[0]?.id || '';
      setSelectedItemId(initialId);
      setPaidTillDate(getTodayDateStr());
      setNotes('');
      setShowHistory(false);
      setErrorMsg('');
    }
  }, [isOpen, defaultItemId, activeItems]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const selectedItem = useMemo(() => activeItems.find((i) => i.id === selectedItemId), [activeItems, selectedItemId]);

  const calculation = useMemo(() => {
    if (!selectedItemId || !paidTillDate) {
      return { unpaidStartDate: null, paidTillDate, eligibleMeals: [], totalAmount: 0, mealCount: 0 };
    }
    return calculateUnpaidMealsAndAmount(selectedItemId, paidTillDate, mealTracker, recurringItems);
  }, [selectedItemId, paidTillDate, mealTracker, recurringItems]);

  const currentPaidTill = useMemo(() => {
    return getPaidTillDate(selectedItemId, mealTracker);
  }, [selectedItemId, mealTracker]);

  const itemPayments = useMemo(() => {
    return payments.filter((p) => p.recurringItemId === selectedItemId);
  }, [payments, selectedItemId]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (calculation.mealCount === 0) {
      setErrorMsg('No unpaid meals found up to the selected date.');
      return;
    }

    try {
      await onMarkAsPaid({
        recurringItemId: selectedItemId,
        paidTillDate,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to record payment');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in-scale">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="meal-payment-title"
        className="bg-white dark:bg-[#16191E] w-full max-w-lg rounded-lg shadow-xl border border-neutral-200 dark:border-neutral-800 flex flex-col max-h-[90vh] overflow-hidden text-neutral-900 dark:text-neutral-100"
      >
        <div className="px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-850 shrink-0">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <h2 id="meal-payment-title" className="text-sm font-semibold">
              Settle Meal Bills
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs flex-1">
          <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-2.5 gap-2">
            <div className="flex gap-1 bg-neutral-100 dark:bg-neutral-850 p-0.5 rounded-md border border-neutral-200 dark:border-neutral-750">
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className={`px-3 py-1 rounded font-medium transition-colors ${
                  !showHistory
                    ? 'bg-white dark:bg-neutral-750 text-neutral-900 dark:text-white shadow-sm font-semibold'
                    : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                Record Payment
              </button>
              <button
                type="button"
                onClick={() => setShowHistory(true)}
                className={`px-3 py-1 rounded font-medium flex items-center gap-1.5 transition-colors tabular-nums ${
                  showHistory
                    ? 'bg-white dark:bg-neutral-750 text-neutral-900 dark:text-white shadow-sm font-semibold'
                    : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>History ({itemPayments.length})</span>
              </button>
            </div>

            {currentPaidTill && (
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                Paid through {formatDateDisplay(currentPaidTill, 'short')}
              </span>
            )}
          </div>

          {!showHistory ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1.5">
                  Meal Item <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {activeItems.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => setSelectedItemId(item.id)}
                      className={`p-2 rounded-md border text-left flex items-center gap-2 transition-colors ${
                        selectedItemId === item.id
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-700 dark:border-emerald-500 font-semibold'
                          : 'bg-white dark:bg-neutral-850 border-neutral-200 dark:border-neutral-750 hover:border-neutral-300'
                      }`}
                    >
                      <span className="text-sm shrink-0">{item.icon || '•'}</span>
                      <span className="truncate text-xs text-neutral-900 dark:text-white">
                        {item.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {calculation.unpaidStartDate ? (
                <div className="p-2.5 rounded-md bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750 flex items-center gap-2 text-neutral-700 dark:text-neutral-200">
                  <Calendar className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>
                    Unpaid from <strong className="tabular-nums">{formatDateDisplay(calculation.unpaidStartDate, 'short')}</strong>
                  </span>
                </div>
              ) : (
                <div className="p-2.5 rounded-md bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 text-emerald-800 dark:text-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>All marked meals for {selectedItem?.name || 'this item'} are settled.</span>
                </div>
              )}

              <div>
                <label htmlFor="paid-till-date" className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                  Paid Through Date <span className="text-red-500">*</span>
                </label>
                <input
                  id="paid-till-date"
                  type="date"
                  value={paidTillDate}
                  onChange={(e) => setPaidTillDate(e.target.value)}
                  className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 font-medium focus:border-emerald-600 focus:outline-none text-xs tabular-nums"
                  required
                />
              </div>

              {calculation.mealCount > 0 && (
                <div className="p-3.5 rounded-md bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-800 space-y-2 tabular-nums">
                  <div className="flex items-center justify-between text-neutral-500">
                    <span>Period</span>
                    <span className="text-neutral-900 dark:text-white font-medium">
                      {formatDateDisplay(calculation.unpaidStartDate, 'short')} – {formatDateDisplay(calculation.paidTillDate, 'short')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-neutral-500">
                    <span>Portions</span>
                    <span className="text-neutral-900 dark:text-white font-medium">{calculation.mealCount}</span>
                  </div>

                  <div className="border-t border-neutral-200 dark:border-neutral-750 pt-2 flex items-center justify-between">
                    <span className="font-semibold text-neutral-800 dark:text-neutral-200">Amount Due</span>
                    <span className="text-lg font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatCurrency(calculation.totalAmount, currency)}
                    </span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-2.5 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label htmlFor="payment-notes" className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                  Reference / Notes (Optional)
                </label>
                <input
                  id="payment-notes"
                  type="text"
                  placeholder="e.g. Cash, UPI #9821"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-1.5 font-medium rounded-md border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={calculation.mealCount === 0}
                  className="px-4 py-1.5 font-semibold text-white rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:bg-neutral-300 dark:disabled:bg-neutral-800 disabled:text-neutral-500 disabled:cursor-not-allowed transition-colors tabular-nums"
                >
                  Confirm ({formatCurrency(calculation.totalAmount, currency)})
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-2.5">
              {itemPayments.length === 0 ? (
                <div className="py-8 text-center text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-md">
                  No payment history for {selectedItem?.name || 'this item'}.
                </div>
              ) : (
                itemPayments.map((pay) => (
                  <div
                    key={pay.id}
                    className="p-3 rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-850 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 tabular-nums">
                        <span className="font-semibold text-neutral-900 dark:text-white">
                          {formatDateDisplay(pay.startDate, 'short')} – {formatDateDisplay(pay.paidTillDate, 'short')}
                        </span>
                        <span className="text-[10px] font-medium bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.5 rounded">
                          {pay.mealCount} meals
                        </span>
                      </div>

                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Paid {formatDateDisplay(pay.paymentDate, 'short')} {pay.notes ? `· ${pay.notes}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-semibold text-sm text-neutral-900 dark:text-white tabular-nums">
                        {formatCurrency(pay.totalAmount, currency)}
                      </span>
                      {onDeletePayment && (
                        <button
                          type="button"
                          onClick={() => onDeletePayment(pay.id)}
                          className="p-1 text-neutral-400 hover:text-red-600 dark:hover:text-red-400 rounded"
                          title="Revert payment"
                          aria-label="Revert payment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
