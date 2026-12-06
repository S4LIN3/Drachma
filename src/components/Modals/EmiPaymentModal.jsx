import React, { useState, useEffect, useMemo } from 'react';
import { formatCurrency } from '../../constants/currencies';
import {
  formatDateDisplay,
  formatMonthTitle,
  getAdjacentMonthKey,
  getCurrentMonthKey,
  getTodayDateStr,
} from '../../utils/dateHelpers';
import { AlertCircle, Check, Edit3, RotateCcw } from 'lucide-react';
import { Modal, Button, Field, Input, CurrencyInput, Switch, Badge } from '../ui';

const DEFAULT_EMI_AMOUNT = 5272;
const DEFAULT_EMI_MONTHS = 24;

function formatMonthShort(monthKey) {
  const full = formatMonthTitle(monthKey);
  const [monthName, year] = full.split(' ');
  if (!monthName || !year) return monthKey;
  return `${monthName.slice(0, 3)} ${year}`;
}

export const EmiPaymentModal = ({
  isOpen,
  emiPlans = [],
  emiPayments = [],
  currency = 'INR',
  onSavePlan,
  onMarkPaid,
  onRevertPayment,
  onClose,
}) => {
  const activePlan = useMemo(() => {
    if (emiPlans.length > 0) return emiPlans[0];
    return {
      id: 'emi-default',
      name: 'Monthly EMI',
      monthlyAmount: DEFAULT_EMI_AMOUNT,
      totalMonths: DEFAULT_EMI_MONTHS,
      startMonth: getCurrentMonthKey(),
      syncToExpenses: true,
    };
  }, [emiPlans]);

  const [paidDate, setPaidDate] = useState(getTodayDateStr());
  const [notes, setNotes] = useState('');
  const [isEditingPlan, setIsEditingPlan] = useState(false);
  const [planName, setPlanName] = useState(activePlan.name);
  const [planAmount, setPlanAmount] = useState(String(activePlan.monthlyAmount));
  const [planMonths, setPlanMonths] = useState(String(activePlan.totalMonths));
  const [planStartMonth, setPlanStartMonth] = useState(activePlan.startMonth);
  const [planSync, setPlanSync] = useState(activePlan.syncToExpenses !== false);

  const [busyKey, setBusyKey] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPaidDate(getTodayDateStr());
      setNotes('');
      setIsEditingPlan(false);
      setPlanName(activePlan.name || 'Monthly EMI');
      setPlanAmount(String(activePlan.monthlyAmount || DEFAULT_EMI_AMOUNT));
      setPlanMonths(String(activePlan.totalMonths || DEFAULT_EMI_MONTHS));
      setPlanStartMonth(activePlan.startMonth || getCurrentMonthKey());
      setPlanSync(activePlan.syncToExpenses !== false);
      setErrorMsg('');
    }
  }, [isOpen, activePlan]);

  const currentMonth = getCurrentMonthKey();

  const planPayments = useMemo(() => {
    return emiPayments.filter((p) => p.emiPlanId === activePlan.id);
  }, [emiPayments, activePlan.id]);

  const paymentByInstallment = useMemo(() => {
    const map = new Map();
    for (const p of planPayments) {
      map.set(p.installmentNumber, p);
    }
    return map;
  }, [planPayments]);

  const totalMonths = Math.max(1, Number(activePlan.totalMonths) || DEFAULT_EMI_MONTHS);
  const monthlyAmount = Number(activePlan.monthlyAmount) || DEFAULT_EMI_AMOUNT;

  const schedule = useMemo(() => {
    return Array.from({ length: totalMonths }, (_, idx) => {
      const installmentNumber = idx + 1;
      const dueMonth = getAdjacentMonthKey(activePlan.startMonth || currentMonth, idx);
      const payment = paymentByInstallment.get(installmentNumber) || null;
      return {
        installmentNumber,
        dueMonth,
        amount: payment ? payment.amount : monthlyAmount,
        payment,
        isDueOrPast: dueMonth <= currentMonth,
      };
    });
  }, [totalMonths, activePlan.startMonth, currentMonth, paymentByInstallment, monthlyAmount]);

  const paidCount = schedule.filter((row) => !!row.payment).length;
  const paidTotal = schedule.reduce((sum, row) => sum + (row.payment ? row.payment.amount : 0), 0);
  const totalScheduleAmount = monthlyAmount * totalMonths;
  const remainingCount = Math.max(0, totalMonths - paidCount);
  const remainingAmount = Math.max(0, totalScheduleAmount - paidTotal);
  const progressPct = totalMonths > 0 ? Math.min(100, Math.round((paidCount / totalMonths) * 100)) : 0;

  const nextUnpaid = schedule.find((row) => !row.payment) || null;

  const handleSavePlan = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const amt = Number(planAmount);
    const months = parseInt(planMonths, 10);
    if (!planName.trim()) {
      setErrorMsg('Please enter an EMI title.');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setErrorMsg('Monthly EMI amount must be greater than zero.');
      return;
    }
    if (!Number.isInteger(months) || months < 1 || months > 360) {
      setErrorMsg('Tenure must be between 1 and 360 months.');
      return;
    }
    if (!/^\d{4}-\d{2}$/.test(planStartMonth)) {
      setErrorMsg('Select a valid starting month.');
      return;
    }

    setBusyKey('save-plan');
    try {
      await onSavePlan({
        id: activePlan.id,
        name: planName.trim(),
        monthlyAmount: amt,
        totalMonths: months,
        startMonth: planStartMonth,
        syncToExpenses: planSync,
      });
      setIsEditingPlan(false);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update EMI schedule');
    } finally {
      setBusyKey('');
    }
  };

  const handleMarkInstallmentPaid = async (installmentNumber) => {
    setErrorMsg('');
    setBusyKey(`mark-${installmentNumber}`);
    try {
      await onMarkPaid({
        emiPlanId: activePlan.id,
        installmentNumber,
        paidDate: paidDate || getTodayDateStr(),
        notes: notes.trim(),
      });
      setNotes('');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to record EMI payment');
    } finally {
      setBusyKey('');
    }
  };

  const handleRevertInstallment = async (payment) => {
    if (!payment?.id) return;
    setErrorMsg('');
    setBusyKey(`revert-${payment.installmentNumber}`);
    try {
      await onRevertPayment(payment.id);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to revert EMI payment');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={activePlan.name || 'Monthly EMI'}
      subtitle={`${formatCurrency(monthlyAmount, currency)} / month · ${totalMonths} months`}
      size="md"
      showCloseX
      footerLeft={
        <span className="hidden sm:inline text-label text-ink-secondary tabular-nums">
          {paidCount} of {totalMonths} installments settled
        </span>
      }
      footer={
        isEditingPlan ? (
          <>
            <Button variant="secondary" onClick={() => setIsEditingPlan(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={busyKey === 'save-plan'}
              onClick={handleSavePlan}
            >
              Save schedule
            </Button>
          </>
        ) : nextUnpaid ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={busyKey === `mark-${nextUnpaid.installmentNumber}`}
              disabled={!!busyKey}
              onClick={() => handleMarkInstallmentPaid(nextUnpaid.installmentNumber)}
              className="tabular-nums"
            >
              Mark #{nextUnpaid.installmentNumber} paid ({formatCurrency(monthlyAmount, currency)})
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        )
      }
    >
      <div className="space-y-5">
        {/* Progress KPI block */}
        <div className="bg-sunken rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sub font-medium text-ink-primary tabular-nums">
                Progress ({progressPct}%)
              </span>
              {remainingCount === 0 && <Badge variant="success">Completed</Badge>}
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsEditingPlan((v) => !v)}
              className="text-ink-secondary"
            >
              <Edit3 size={16} strokeWidth={1.75} />
              <span>{isEditingPlan ? 'Close editor' : 'Edit schedule'}</span>
            </Button>
          </div>

          <div className="w-full h-1 rounded-full bg-surface overflow-hidden">
            <div
              className="h-full rounded-full bg-brand transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-3 pt-1 tabular-nums">
            <div>
              <div className="text-label text-ink-secondary">Paid</div>
              <div className="text-body font-semibold text-ink-primary">
                {formatCurrency(paidTotal, currency)}
              </div>
              <div className="text-label text-ink-secondary">
                {paidCount} {paidCount === 1 ? 'month' : 'months'}
              </div>
            </div>

            <div>
              <div className="text-label text-ink-secondary">Remaining</div>
              <div className="text-body font-semibold text-ink-primary">
                {formatCurrency(remainingAmount, currency)}
              </div>
              <div className="text-label text-ink-secondary">
                {remainingCount} {remainingCount === 1 ? 'month' : 'months'}
              </div>
            </div>

            <div>
              <div className="text-label text-ink-secondary">Total plan</div>
              <div className="text-body font-semibold text-ink-primary">
                {formatCurrency(totalScheduleAmount, currency)}
              </div>
              <div className="text-label text-ink-secondary">
                From {formatMonthShort(activePlan.startMonth)}
              </div>
            </div>
          </div>
        </div>

        {/* Inline Schedule Editor */}
        {isEditingPlan && (
          <form onSubmit={handleSavePlan} className="bg-sunken rounded-lg p-4 space-y-4">
            <Field label="EMI name" htmlFor="emi-plan-name">
              <Input
                id="emi-plan-name"
                type="text"
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                placeholder="Monthly EMI"
                required
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="Monthly amount" htmlFor="emi-plan-amount">
                <CurrencyInput
                  id="emi-plan-amount"
                  value={planAmount}
                  onChange={(e) => setPlanAmount(e.target.value)}
                  required
                />
              </Field>

              <Field label="Tenure (months)" htmlFor="emi-plan-months">
                <Input
                  id="emi-plan-months"
                  type="number"
                  min="1"
                  max="360"
                  value={planMonths}
                  onChange={(e) => setPlanMonths(e.target.value)}
                  className="tabular-nums"
                  required
                />
              </Field>

              <Field label="Start month" htmlFor="emi-plan-start">
                <Input
                  id="emi-plan-start"
                  type="month"
                  value={planStartMonth}
                  onChange={(e) => setPlanStartMonth(e.target.value)}
                  className="tabular-nums"
                  required
                />
              </Field>
            </div>

            <div className="pt-1">
              <Switch
                id="emi-plan-sync"
                checked={planSync}
                onChange={setPlanSync}
                label="Also log marked EMIs under Bills & Utilities expenses"
              />
            </div>
          </form>
        )}

        {/* Payment metadata bar */}
        {!isEditingPlan && remainingCount > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Payment date" htmlFor="emi-pay-date">
              <Input
                id="emi-pay-date"
                type="date"
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
                className="tabular-nums"
              />
            </Field>

            <Field label="Reference / note (optional)" htmlFor="emi-pay-note">
              <Input
                id="emi-pay-note"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Auto-debit, UPI, or NEFT ref"
              />
            </Field>
          </div>
        )}

        {errorMsg && (
          <p className="flex items-center gap-1.5 text-label text-danger" role="alert">
            <AlertCircle size={16} strokeWidth={1.75} className="shrink-0" />
            <span>{errorMsg}</span>
          </p>
        )}

        {/* 24-Month Schedule Checklist */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-micro uppercase text-ink-tertiary px-1">
            <span>Installment schedule</span>
            <span>Amount &amp; status</span>
          </div>

          <div className="border border-hairline rounded-lg divide-y divide-hairline overflow-hidden">
            {schedule.map((row) => {
              const isPaid = !!row.payment;
              const isNext = nextUnpaid?.installmentNumber === row.installmentNumber;
              const isBusy =
                busyKey === `mark-${row.installmentNumber}` ||
                busyKey === `revert-${row.installmentNumber}`;

              return (
                <div
                  key={row.installmentNumber}
                  className={`min-h-[52px] px-3 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 ${
                    isPaid ? 'bg-brand-tint/40' : isNext ? 'bg-surface' : 'bg-surface'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-sm flex items-center justify-center text-label font-semibold tabular-nums shrink-0 ${
                        isPaid
                          ? 'bg-brand-btn text-white'
                          : isNext
                          ? 'bg-brand-tint text-brand'
                          : 'bg-sunken text-ink-secondary'
                      }`}
                    >
                      {isPaid ? (
                        <Check size={14} strokeWidth={2.25} />
                      ) : (
                        String(row.installmentNumber).padStart(2, '0')
                      )}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-body font-medium text-ink-primary truncate">
                          {formatMonthTitle(row.dueMonth)}
                        </span>
                        {isPaid ? (
                          <Badge variant="success">Paid</Badge>
                        ) : row.isDueOrPast ? (
                          <Badge variant="warning">Due</Badge>
                        ) : (
                          <Badge variant="neutral">Upcoming</Badge>
                        )}
                      </div>

                      {isPaid ? (
                        <div className="text-label text-ink-secondary tabular-nums truncate">
                          Paid on {formatDateDisplay(row.payment.paidDate, 'short')}
                          {row.payment.notes ? ` · ${row.payment.notes}` : ''}
                        </div>
                      ) : (
                        <div className="text-label text-ink-tertiary tabular-nums">
                          EMI {row.installmentNumber} of {totalMonths}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-auto">
                    <span className="text-body font-medium text-ink-primary tabular-nums">
                      {formatCurrency(row.amount, currency)}
                    </span>

                    {isPaid ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={isBusy}
                        disabled={!!busyKey}
                        onClick={() => handleRevertInstallment(row.payment)}
                        title="Unmark payment"
                        className="text-ink-secondary hover:text-danger"
                      >
                        <RotateCcw size={14} strokeWidth={1.75} />
                        <span>Undo</span>
                      </Button>
                    ) : (
                      <Button
                        variant={isNext ? 'primary' : 'secondary'}
                        size="sm"
                        loading={isBusy}
                        disabled={!!busyKey}
                        onClick={() => handleMarkInstallmentPaid(row.installmentNumber)}
                      >
                        Mark paid
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
};
