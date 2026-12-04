import React, { useState, useEffect } from 'react';
import { formatCurrency } from '../constants/currencies';
import { validateRecurringItem } from '../utils/validation';
import { getTodayDateStr, formatDateDisplay } from '../utils/dateHelpers';
import { getPaidTillDate } from '../utils/calculations';
import {
  X,
  Plus,
  UtensilsCrossed,
  Edit3,
  Trash2,
  Power,
  Receipt,
} from 'lucide-react';

const COMMON_ICONS = ['🍽️', '🥘', '☕', '🥪', '🥗', '🍕', '🍲', '🥛', '🍎', '🍜'];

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

  const [formState, setFormState] = useState({
    name: '',
    pricePerOccurrence: '',
    frequency: 'daily',
    startDate: getTodayDateStr(),
    endDate: '',
    isActive: true,
    icon: '🍽️',
    description: '',
  });

  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormState({
      name: '',
      pricePerOccurrence: '',
      frequency: 'daily',
      startDate: getTodayDateStr(),
      endDate: '',
      isActive: true,
      icon: '🍽️',
      description: '',
    });
    setFormErrors({});
    setIsFormOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormState({
      name: item.name,
      pricePerOccurrence: item.pricePerOccurrence,
      frequency: item.frequency || 'daily',
      startDate: item.startDate || getTodayDateStr(),
      endDate: item.endDate || '',
      isActive: item.isActive !== false,
      icon: item.icon || '🍽️',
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/50">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recurring-panel-title"
        className="bg-white dark:bg-[#16191E] h-full w-full max-w-md shadow-xl border-l border-neutral-200 dark:border-neutral-800 flex flex-col text-neutral-900 dark:text-neutral-100 animate-slide-in-right"
      >
        <div className="px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-850">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <div>
              <h2 id="recurring-panel-title" className="text-sm font-semibold leading-none">
                Meal Templates
              </h2>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                Manage recurring meals and settlement dates
              </p>
            </div>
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

        <div className="p-4 flex-1 overflow-y-auto space-y-4 text-xs">
          {isFormOpen ? (
            <form onSubmit={handleFormSubmit} className="p-3.5 rounded-md border border-neutral-200 dark:border-neutral-750 bg-neutral-50 dark:bg-neutral-850 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold">
                  {editingItem ? 'Edit Meal Template' : 'New Meal Template'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="text-[11px] text-neutral-500 hover:underline"
                >
                  Cancel
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                  Marker
                </label>
                <div className="flex flex-wrap gap-1">
                  {COMMON_ICONS.map((icon) => (
                    <button
                      type="button"
                      key={icon}
                      onClick={() => setFormState({ ...formState, icon })}
                      className={`text-base p-1.5 rounded-md border transition-colors ${
                        formState.icon === icon
                          ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60'
                          : 'border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="rec-item-name" className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="rec-item-name"
                  type="text"
                  placeholder="e.g. Lunch, Dinner, Morning Tea"
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 focus:border-emerald-600 focus:outline-none"
                  required
                />
                {formErrors.name && <p className="text-[11px] text-red-500 mt-1">{formErrors.name}</p>}
              </div>

              <div>
                <label htmlFor="rec-item-price" className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                  Price per occurrence <span className="text-red-500">*</span>
                </label>
                <input
                  id="rec-item-price"
                  type="number"
                  step="any"
                  min="1"
                  placeholder="100"
                  value={formState.pricePerOccurrence}
                  onChange={(e) => setFormState({ ...formState, pricePerOccurrence: e.target.value })}
                  className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 focus:border-emerald-600 focus:outline-none tabular-nums"
                  required
                />
                {formErrors.pricePerOccurrence && (
                  <p className="text-[11px] text-red-500 mt-1">{formErrors.pricePerOccurrence}</p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-3 py-1.5 font-medium rounded-md border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md"
                >
                  {editingItem ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="w-full py-2 px-3 rounded-md border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-emerald-600 text-neutral-700 dark:text-neutral-300 hover:text-emerald-700 dark:hover:text-emerald-400 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Meal Template</span>
            </button>
          )}

          <div className="space-y-2.5">
            {recurringItems.length === 0 ? (
              <div className="py-6 text-center border border-dashed border-neutral-200 dark:border-neutral-800 rounded-md text-neutral-400">
                No templates configured.
              </div>
            ) : (
              recurringItems.map((item) => {
                const isActive = item.isActive !== false;
                const paidTillDate = getPaidTillDate(item.id, mealTracker);

                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-md border transition-colors space-y-2.5 ${
                      isActive
                        ? 'bg-white dark:bg-neutral-850 border-neutral-200 dark:border-neutral-750'
                        : 'bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-lg p-1.5 rounded bg-neutral-100 dark:bg-neutral-800 shrink-0">
                          {item.icon || '•'}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-semibold text-neutral-900 dark:text-white truncate">
                              {item.name}
                            </h4>
                            <span
                              className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                                isActive
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800'
                              }`}
                            >
                              {isActive ? 'Active' : 'Paused'}
                            </span>
                          </div>
                          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                            {formatCurrency(item.pricePerOccurrence, currency)} / occurrence
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleActive(item.id)}
                          className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800"
                          title={isActive ? 'Pause' : 'Activate'}
                          aria-label={isActive ? `Pause ${item.name}` : `Activate ${item.name}`}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800"
                          title="Edit"
                          aria-label={`Edit ${item.name}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRequest(item)}
                          className="p-1.5 text-neutral-400 hover:text-red-600 dark:hover:text-red-400 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800"
                          title="Delete"
                          aria-label={`Delete ${item.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-neutral-200 dark:border-neutral-750 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {paidTillDate ? (
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                            Paid through {formatDateDisplay(paidTillDate, 'short')}
                          </span>
                        ) : (
                          <span>No settlements yet</span>
                        )}
                      </span>

                      {onOpenMarkAsPaid && (
                        <button
                          type="button"
                          onClick={() => onOpenMarkAsPaid(item.id)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md flex items-center gap-1 transition-colors"
                        >
                          <Receipt className="w-3 h-3" />
                          <span>Settle</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-850 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium rounded-md border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
