import React, { useState, useEffect, useRef } from 'react';
import { EXPENSE_CATEGORIES } from '../constants/categories';
import { formatCurrency } from '../constants/currencies';
import { validateExpense } from '../utils/validation';
import { getTodayDateStr } from '../utils/dateHelpers';
import { X, ShoppingBag, Camera, Trash2 } from 'lucide-react';

export const ExpenseFormModal = ({
  isOpen,
  initialDate,
  editingExpense = null,
  currency = 'INR',
  onSave,
  onClose,
}) => {
  const fileInputRef = useRef(null);
  const [formData, setFormData] = useState({
    date: initialDate || getTodayDateStr(),
    description: '',
    category: 'food',
    unitPrice: '',
    quantity: 1,
    notes: '',
    attachment: '',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (editingExpense) {
      setFormData({
        date: editingExpense.date || initialDate || getTodayDateStr(),
        description: editingExpense.description || '',
        category: editingExpense.category || 'food',
        unitPrice: editingExpense.unitPrice || '',
        quantity: editingExpense.quantity || 1,
        notes: editingExpense.notes || '',
        attachment: editingExpense.attachment || '',
      });
    } else {
      setFormData({
        date: initialDate || getTodayDateStr(),
        description: '',
        category: 'food',
        unitPrice: '',
        quantity: 1,
        notes: '',
        attachment: '',
      });
    }
    setErrors({});
  }, [editingExpense, initialDate, isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const unitPriceNum = Number(formData.unitPrice) || 0;
  const quantityNum = Number(formData.quantity) || 1;
  const computedTotal = unitPriceNum * quantityNum;

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
        setFormData((prev) => ({ ...prev, attachment: compressedBase64 }));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validation = validateExpense(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    onSave({
      ...formData,
      unitPrice: unitPriceNum,
      quantity: quantityNum,
      totalAmount: computedTotal,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in-scale">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-form-title"
        className="bg-white dark:bg-[#16191E] rounded-lg border border-neutral-200 dark:border-neutral-800 shadow-xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden text-neutral-900 dark:text-neutral-100"
      >
        <div className="px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-850">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-neutral-500" />
            <h3 id="expense-form-title" className="text-sm font-semibold">
              {editingExpense ? 'Edit Expense' : 'Add Expense'}
            </h3>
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

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 text-xs overflow-y-auto flex-1">
          <div>
            <label htmlFor="expense-date" className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
              Date <span className="text-red-500">*</span>
            </label>
            <input
              id="expense-date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:outline-none focus:border-emerald-600 tabular-nums"
              required
            />
            {errors.date && <p className="mt-1 text-red-500 text-[11px]">{errors.date}</p>}
          </div>

          <div>
            <label htmlFor="expense-desc" className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
              Description <span className="text-red-500">*</span>
            </label>
            <input
              id="expense-desc"
              type="text"
              placeholder="e.g. Coffee, Bus ticket, Groceries"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:outline-none focus:border-emerald-600"
              required
              autoFocus
            />
            {errors.description && <p className="mt-1 text-red-500 text-[11px]">{errors.description}</p>}
          </div>

          <div>
            <label htmlFor="expense-category" className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
              Category <span className="text-red-500">*</span>
            </label>
            <select
              id="expense-category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:outline-none focus:border-emerald-600"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="expense-price" className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Unit Price <span className="text-red-500">*</span>
              </label>
              <input
                id="expense-price"
                type="number"
                step="any"
                min="0.01"
                placeholder="40"
                value={formData.unitPrice}
                onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:outline-none focus:border-emerald-600 tabular-nums"
                required
              />
              {errors.unitPrice && <p className="mt-1 text-red-500 text-[11px]">{errors.unitPrice}</p>}
            </div>

            <div>
              <label htmlFor="expense-qty" className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Quantity <span className="text-red-500">*</span>
              </label>
              <input
                id="expense-qty"
                type="number"
                min="1"
                step="1"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:outline-none focus:border-emerald-600 tabular-nums"
                required
              />
            </div>
          </div>

          <div className="p-2.5 rounded-md bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750 flex items-center justify-between">
            <span className="text-neutral-500 font-medium">Total</span>
            <span className="text-sm font-semibold text-neutral-900 dark:text-white tabular-nums">
              {formatCurrency(computedTotal, currency)}
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
              Receipt Attachment (Optional)
            </label>
            {formData.attachment ? (
              <div className="rounded-md border border-neutral-200 dark:border-neutral-750 p-2 bg-neutral-50 dark:bg-neutral-850 flex items-center justify-between">
                <div className="flex items-center gap-2 overflow-hidden">
                  <img src={formData.attachment} alt="Receipt preview" className="w-10 h-10 object-cover rounded" />
                  <span className="text-[11px] text-neutral-500 truncate">Receipt attached</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, attachment: '' })}
                  className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded"
                  aria-label="Remove attachment"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full p-2.5 border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-emerald-600 rounded-md text-neutral-500 hover:text-emerald-700 dark:hover:text-emerald-400 flex items-center justify-center gap-2 transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>Attach Receipt Image</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="expense-notes" className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
              Notes (Optional)
            </label>
            <textarea
              id="expense-notes"
              rows={2}
              placeholder="Additional details..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-md border border-neutral-300 dark:border-neutral-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors"
            >
              {editingExpense ? 'Update' : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
