import React, { useState, useMemo } from 'react';
import { formatCurrency } from '../constants/currencies';
import { validateRecurringItem } from '../utils/validation';
import { getTodayDateStr, formatDateDisplay } from '../utils/dateHelpers';
import { getPaidTillDate } from '../utils/calculations';
import { Edit3, Trash2 } from 'lucide-react';
import {
  Drawer,
  Button,
  Field,
  Input,
  CurrencyInput,
  Switch,
  OverflowMenu,
} from './ui';
import { MealDot } from './domain/MealDot';

function sortByTimeOfDay(items) {
  const rank = (name) => {
    const n = String(name || '').toLowerCase();
    if (n.includes('breakfast') || n.includes('morning')) return 1;
    if (n.includes('lunch')) return 2;
    if (n.includes('tea') || n.includes('snack')) return 3;
    if (n.includes('dinner')) return 4;
    return 5;
  };
  return [...items].sort((a, b) => rank(a.name) - rank(b.name));
}

function getSettlementVerdict(itemId, mealTracker, todayStr) {
  const markedDates = mealTracker
    .filter((entry) => !!entry.mealsMarked?.[itemId])
    .map((e) => e.date)
    .sort();
  if (markedDates.length === 0) return { text: 'No meals logged yet', behind: false };

  const paidTill = getPaidTillDate(itemId, mealTracker);
  const unpaidDates = mealTracker
    .filter((entry) => {
      const marked = !!entry.mealsMarked?.[itemId];
      const paid = !!(entry.mealsPaid?.[itemId]?.paid || entry.mealsPaid?.[itemId] === true);
      return marked && !paid && entry.date <= todayStr;
    })
    .map((e) => e.date)
    .sort();

  if (unpaidDates.length === 0 && paidTill) {
    return {
      text: `Settled through ${formatDateDisplay(paidTill, 'short')} · on schedule`,
      behind: false,
    };
  }
  const count = unpaidDates.length;
  return {
    text: `${count} ${count === 1 ? 'day' : 'days'} behind`,
    behind: true,
  };
}

export const RecurringItemsPanel = ({
  isOpen,
  recurringItems = [],
  mealTracker = [],
  currency = 'INR',
  onClose,
  onAdd,
  onUpdate,
  onToggleActive,
  onDeleteRequest,
  onOpenMarkAsPaid,
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [confirmDeactivateId, setConfirmDeactivateId] = useState(null);

  const [formState, setFormState] = useState({
    name: '',
    pricePerOccurrence: '',
    frequency: 'daily',
    startDate: getTodayDateStr(),
    endDate: '',
    isActive: true,
    icon: '',
    description: '',
  });
  const [formErrors, setFormErrors] = useState({});

  const todayStr = getTodayDateStr();
  const sortedItems = useMemo(() => sortByTimeOfDay(recurringItems), [recurringItems]);
  const nextActive = sortedItems.find((i) => i.isActive !== false);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormState({
      name: '',
      pricePerOccurrence: '',
      frequency: 'daily',
      startDate: getTodayDateStr(),
      endDate: '',
      isActive: true,
      icon: '',
      description: '',
    });
    setFormErrors({});
    setIsFormOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormState({
      name: item.name,
      pricePerOccurrence: String(item.pricePerOccurrence),
      frequency: item.frequency || 'daily',
      startDate: item.startDate || getTodayDateStr(),
      endDate: item.endDate || '',
      isActive: item.isActive !== false,
      icon: '',
      description: item.description || '',
    });
    setFormErrors({});
    setIsFormOpen(true);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const validation = validateRecurringItem(formState);
    if (!validation.isValid) {
      setFormErrors(validation.errors);
      return;
    }

    const payload = {
      ...formState,
      pricePerOccurrence: Number(formState.pricePerOccurrence),
      endDate: formState.endDate || null,
    };

    if (editingItem) {
      onUpdate(editingItem.id, payload);
    } else {
      onAdd(payload);
    }

    setIsFormOpen(false);
  };

  const handleSwitchToggle = (item) => {
    const isActive = item.isActive !== false;
    if (isActive) {
      // Tier 2: inline confirmation when deactivating
      setConfirmDeactivateId(item.id);
    } else {
      onToggleActive(item.id);
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Meal templates"
      subtitle={
        nextActive
          ? `Next: ${nextActive.name}, ${formatCurrency(nextActive.pricePerOccurrence, currency)}, ${formatDateDisplay(todayStr, 'short')}`
          : undefined
      }
      showCloseX={false}
      disableBackdropClose={isFormOpen}
      footer={
        isFormOpen ? (
          <>
            <Button variant="secondary" onClick={() => setIsFormOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleFormSubmit}>
              {editingItem ? 'Save template' : 'Add template'}
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Done
            </Button>
            <Button variant="primary" onClick={handleOpenAdd}>
              Add template
            </Button>
          </>
        )
      }
    >
      {isFormOpen ? (
        <form onSubmit={handleFormSubmit} className="space-y-4" noValidate>
          <Field label="Template name" htmlFor="rec-item-name" error={formErrors.name}>
            <Input
              id="rec-item-name"
              type="text"
              placeholder="Lunch, Dinner, Tea & Snacks"
              value={formState.name}
              onChange={(e) => setFormState({ ...formState, name: e.target.value })}
              error={formErrors.name}
              autoFocus
            />
          </Field>

          <Field
            label="Rate per meal"
            htmlFor="rec-item-price"
            error={formErrors.pricePerOccurrence}
          >
            <CurrencyInput
              id="rec-item-price"
              placeholder="110"
              value={formState.pricePerOccurrence}
              onChange={(e) =>
                setFormState({ ...formState, pricePerOccurrence: e.target.value })
              }
              error={formErrors.pricePerOccurrence}
            />
          </Field>
        </form>
      ) : sortedItems.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <p className="text-sub text-ink-secondary">
            No recurring meals yet. Add one and Drachma will fill it in for you each day.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-hairline">
          {sortedItems.map((item, idx) => {
            const isActive = item.isActive !== false;
            const verdict = getSettlementVerdict(item.id, mealTracker, todayStr);
            const isConfirmingDeactivate = confirmDeactivateId === item.id;

            if (isConfirmingDeactivate) {
              return (
                <div
                  key={item.id}
                  className="py-4 flex items-center justify-between gap-3"
                >
                  <span className="text-body text-ink-primary">
                    Deactivate {item.name}?
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setConfirmDeactivateId(null)}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        onToggleActive(item.id);
                        setConfirmDeactivateId(null);
                      }}
                    >
                      Deactivate
                    </Button>
                  </div>
                </div>
              );
            }

            return (
              <div key={item.id} className="py-4 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-3">
                    <MealDot item={item} indexHint={idx} size={8} />
                    <div className="min-w-0">
                      <div className="text-body text-ink-primary truncate">
                        {item.name}
                      </div>
                      <div className="text-label text-ink-secondary tabular-nums">
                        {formatCurrency(item.pricePerOccurrence, currency)} per meal
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Switch
                      id={`tpl-switch-${item.id}`}
                      checked={isActive}
                      onChange={() => handleSwitchToggle(item)}
                      label={isActive ? 'Active' : 'Paused'}
                    />
                    <OverflowMenu
                      ariaLabel={`Actions for ${item.name}`}
                      items={[
                        {
                          id: 'edit',
                          label: 'Edit',
                          icon: Edit3,
                          onClick: () => handleOpenEdit(item),
                        },
                        {
                          id: 'delete',
                          label: 'Delete',
                          icon: Trash2,
                          danger: true,
                          onClick: () => onDeleteRequest(item),
                        },
                      ]}
                    />
                  </div>
                </div>

                <div className="pl-5 flex items-center justify-between gap-3">
                  <span
                    className={`text-label tabular-nums ${
                      verdict.behind ? 'text-warning-text' : 'text-ink-secondary'
                    }`}
                  >
                    {verdict.text}
                  </span>

                  {onOpenMarkAsPaid && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onOpenMarkAsPaid(item.id)}
                    >
                      Settle
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Drawer>
  );
};
