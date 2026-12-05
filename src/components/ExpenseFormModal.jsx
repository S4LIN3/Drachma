import React, { useState, useEffect, useRef, useMemo } from 'react';
import { EXPENSE_CATEGORIES } from '../constants/categories';
import { formatCurrency } from '../constants/currencies';
import { validateExpense } from '../utils/validation';
import { getTodayDateStr } from '../utils/dateHelpers';
import { Upload, X } from 'lucide-react';
import {
  Modal,
  Button,
  Field,
  Input,
  CurrencyInput,
  SearchableSelect,
  Textarea,
} from './ui';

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
    quantity: '1',
    notes: '',
    attachment: '',
  });
  const [showQuantity, setShowQuantity] = useState(false);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingExpense) {
      const qty = Number(editingExpense.quantity) || 1;
      setFormData({
        date: editingExpense.date || initialDate || getTodayDateStr(),
        description: editingExpense.description || '',
        category: editingExpense.category || 'food',
        unitPrice: editingExpense.unitPrice ? String(editingExpense.unitPrice) : '',
        quantity: String(qty),
        notes: editingExpense.notes || '',
        attachment: editingExpense.attachment || '',
      });
      setShowQuantity(qty > 1);
    } else {
      setFormData({
        date: initialDate || getTodayDateStr(),
        description: '',
        category: 'food',
        unitPrice: '',
        quantity: '1',
        notes: '',
        attachment: '',
      });
      setShowQuantity(false);
    }
    setTouched({});
    setSubmitted(false);
  }, [editingExpense, initialDate, isOpen]);

  const unitPriceNum = Number(formData.unitPrice) || 0;
  const quantityNum = Math.max(1, parseInt(formData.quantity, 10) || 1);
  const computedTotal = unitPriceNum * quantityNum;

  const validation = useMemo(
    () =>
      validateExpense({
        ...formData,
        unitPrice: unitPriceNum,
        quantity: quantityNum,
      }),
    [formData, unitPriceNum, quantityNum]
  );

  const isDirty = Boolean(
    formData.description.trim() || formData.unitPrice || formData.notes.trim() || formData.attachment
  );

  const categoryOptions = useMemo(
    () =>
      EXPENSE_CATEGORIES.map((c) => ({
        value: c.id,
        label: c.label,
        dotColor: c.dotColor,
      })),
    []
  );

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
        } else if (height > MAX_HEIGHT) {
          width *= MAX_HEIGHT / height;
          height = MAX_HEIGHT;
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
    e?.preventDefault();
    setSubmitted(true);
    if (!validation.isValid) return;

    onSave({
      ...formData,
      unitPrice: unitPriceNum,
      quantity: quantityNum,
      totalAmount: computedTotal,
    });
    onClose();
  };

  const fieldErr = (name) =>
    submitted || touched[name] ? validation.errors[name] : undefined;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingExpense ? 'Edit expense' : 'Add expense'}
      size="sm"
      showCloseX
      disableBackdropClose={isDirty}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!validation.isValid}
            onClick={handleSubmit}
          >
            {editingExpense ? 'Save expense' : 'Save expense'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field label="Date" htmlFor="expense-date" error={fieldErr('date')}>
          <Input
            id="expense-date"
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            onBlur={() => setTouched((p) => ({ ...p, date: true }))}
            error={fieldErr('date')}
            className="tabular-nums"
          />
        </Field>

        <Field label="Description" htmlFor="expense-desc" error={fieldErr('description')}>
          <Input
            id="expense-desc"
            type="text"
            placeholder="Coffee, metro fare, groceries"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            onBlur={() => setTouched((p) => ({ ...p, description: true }))}
            error={fieldErr('description')}
            autoFocus
          />
        </Field>

        <Field label="Category" htmlFor="expense-category" error={fieldErr('category')}>
          <SearchableSelect
            id="expense-category"
            options={categoryOptions}
            value={formData.category}
            onChange={(val) => setFormData({ ...formData, category: val })}
            error={fieldErr('category')}
          />
        </Field>

        {/* Amount + collapsible × quantity */}
        <div className="space-y-2">
          <div className="flex items-end gap-3">
            <Field
              label="Amount"
              htmlFor="expense-amount"
              error={fieldErr('unitPrice')}
              className="flex-1"
            >
              <CurrencyInput
                id="expense-amount"
                placeholder="0"
                value={formData.unitPrice}
                onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                onBlur={() => setTouched((p) => ({ ...p, unitPrice: true }))}
                error={fieldErr('unitPrice')}
              />
            </Field>

            {showQuantity ? (
              <Field label="Quantity" htmlFor="expense-qty" className="w-24">
                <Input
                  id="expense-qty"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="text-right tabular-nums"
                />
              </Field>
            ) : (
              <button
                type="button"
                onClick={() => setShowQuantity(true)}
                className="h-10 px-3 rounded-sm text-sub font-medium text-ink-secondary hover:text-ink-primary hover:bg-sunken transition-colors shrink-0"
              >
                × quantity
              </button>
            )}
          </div>
        </div>

        {/* Computed total as a labeled value line (never styled like an input) */}
        {showQuantity && (
          <div className="flex items-baseline justify-between py-2 border-t border-hairline">
            <span className="text-sub text-ink-secondary">Computed total</span>
            <span className="text-title text-ink-primary tabular-nums">
              {formatCurrency(computedTotal, currency)}
            </span>
          </div>
        )}

        {/* Receipt dropzone (44px) or thumbnail chip */}
        <Field label="Receipt">
          {formData.attachment ? (
            <div className="h-11 px-3 rounded-sm bg-sunken inline-flex items-center gap-3">
              <img
                src={formData.attachment}
                alt="Receipt thumbnail"
                className="w-7 h-7 object-cover rounded-sm"
              />
              <span className="text-sub text-ink-primary">Receipt attached</span>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, attachment: '' })}
                aria-label="Remove receipt"
                className="w-8 h-8 rounded-sm inline-flex items-center justify-center text-ink-secondary hover:text-danger transition-colors"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-11 px-3 border border-dashed border-inputBorder hover:border-brand rounded-sm text-sub text-ink-secondary hover:text-ink-primary flex items-center justify-center gap-2 transition-colors"
              >
                <Upload size={16} strokeWidth={1.75} />
                <span>Attach receipt · PNG or JPG</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageUpload}
                className="hidden"
              />
            </>
          )}
        </Field>

        <Field label="Notes" htmlFor="expense-notes">
          <Textarea
            id="expense-notes"
            rows={2}
            placeholder="Optional details"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          />
        </Field>
      </form>
    </Modal>
  );
};
