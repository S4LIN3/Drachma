import React, { useState, useMemo } from 'react';
import { formatCurrency } from '../constants/currencies';
import { EXPENSE_CATEGORIES, getCategoryMeta } from '../constants/categories';
import { formatDateDisplay, normalizeDateStr } from '../utils/dateHelpers';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  CheckSquare,
  Square,
} from 'lucide-react';

export const ExpenseListView = ({
  expenses = [],
  selectedMonth,
  currency = 'INR',
  onOpenAddExpense,
  onEditExpense,
  onDeleteExpense,
  onDeleteMultipleExpenses,
  onBatchUpdateCategory,
  onSelectDate,
  onExportExcel,
  onExportPDF,
  onOpenLightbox,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc');
  const [selectedIds, setSelectedIds] = useState([]);
  const [batchCategory, setBatchCategory] = useState('');

  const monthPrefix = selectedMonth;
  const filtered = useMemo(() => {
    return expenses
      .filter((exp) => {
        const cleanDate = normalizeDateStr(exp.date);
        const matchesMonth = exp.month === selectedMonth || (cleanDate && cleanDate.startsWith(monthPrefix));
        if (!matchesMonth) return false;

        const matchesSearch =
          exp.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (exp.notes && exp.notes.toLowerCase().includes(searchTerm.toLowerCase()));

        const matchesCategory = selectedCategory === 'all' || exp.category === selectedCategory;

        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') return b.date.localeCompare(a.date);
        if (sortBy === 'date-asc') return a.date.localeCompare(b.date);
        if (sortBy === 'amount-desc') return (b.totalAmount || 0) - (a.totalAmount || 0);
        if (sortBy === 'amount-asc') return (a.totalAmount || 0) - (b.totalAmount || 0);
        return 0;
      });
  }, [expenses, selectedMonth, monthPrefix, searchTerm, selectedCategory, sortBy]);

  const filteredTotal = useMemo(() => {
    return filtered.reduce((sum, item) => sum + (Number(item.totalAmount) || 0), 0);
  }, [filtered]);

  const countLabel = filtered.length === 1 ? '1 transaction' : `${filtered.length} transactions`;

  const handleSelectAll = () => {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((item) => item.id));
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    if (onDeleteMultipleExpenses) {
      onDeleteMultipleExpenses(selectedIds);
      setSelectedIds([]);
    }
  };

  const handleBatchCategoryChange = (newCat) => {
    if (!newCat || selectedIds.length === 0) return;
    if (onBatchUpdateCategory) {
      onBatchUpdateCategory(selectedIds, newCat);
      setSelectedIds([]);
      setBatchCategory('');
    }
  };

  return (
    <div className="bg-white dark:bg-[#16191E] rounded-lg border border-neutral-200 dark:border-neutral-800 p-4 sm:p-5 space-y-4">
      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search transactions"
            placeholder="Search transactions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-750 bg-neutral-50 dark:bg-neutral-850 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-750 bg-neutral-50 dark:bg-neutral-850 text-neutral-900 dark:text-neutral-100"
          >
            <option value="all">All Categories</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort transactions"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-750 bg-neutral-50 dark:bg-neutral-850 text-neutral-900 dark:text-neutral-100"
          >
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="amount-desc">Highest Amount</option>
            <option value="amount-asc">Lowest Amount</option>
          </select>

          {onExportExcel && (
            <button
              type="button"
              onClick={onExportExcel}
              className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-white rounded-md border border-neutral-200 dark:border-neutral-750 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
              title="Export Excel"
              aria-label="Export Excel"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            </button>
          )}

          {onExportPDF && (
            <button
              type="button"
              onClick={onExportPDF}
              className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-white rounded-md border border-neutral-200 dark:border-neutral-750 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
              title="Export PDF"
              aria-label="Export PDF"
            >
              <FileText className="w-4 h-4 text-neutral-500" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenAddExpense()}
            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Bulk Operations */}
      {selectedIds.length > 0 && (
        <div className="p-2.5 bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750 rounded-md flex items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-neutral-800 dark:text-neutral-200 tabular-nums">
            {selectedIds.length} selected
          </span>

          <div className="flex items-center gap-2">
            <select
              aria-label="Move selected to category"
              value={batchCategory}
              onChange={(e) => handleBatchCategoryChange(e.target.value)}
              className="px-2 py-1 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200"
            >
              <option value="">Move Category...</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleBulkDelete}
              className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-semibold rounded flex items-center gap-1 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      )}

      {/* Count & Subtotal */}
      <div className="flex items-center justify-between text-xs text-neutral-500">
        <span className="tabular-nums">{countLabel}</span>
        <span className="font-semibold text-neutral-900 dark:text-white tabular-nums">
          Subtotal: {formatCurrency(filteredTotal, currency)}
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-md">
        {filtered.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              No matching expenses for this month.
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-850 text-neutral-500 uppercase text-[10px] font-semibold tracking-wider">
                <th className="py-2.5 px-3 w-8">
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    title="Select All"
                    aria-label="Select all transactions"
                    className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                  >
                    {selectedIds.length === filtered.length && filtered.length > 0 ? (
                      <CheckSquare className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 text-right">Price × Qty</th>
                <th className="py-2.5 px-3 text-right">Total</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {filtered.map((exp) => {
                const categoryMeta = getCategoryMeta(exp.category);
                const isSelected = selectedIds.includes(exp.id);
                return (
                  <tr
                    key={exp.id}
                    className={`hover:bg-neutral-50 dark:hover:bg-neutral-850 transition-colors ${
                      isSelected ? 'bg-emerald-50/40 dark:bg-emerald-950/20' : ''
                    }`}
                  >
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleToggleSelect(exp.id)}
                        aria-label={`Select ${exp.description}`}
                        className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap tabular-nums">
                      <button
                        type="button"
                        onClick={() => onSelectDate(exp.date)}
                        className="font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                      >
                        {formatDateDisplay(exp.date, 'short')}
                      </button>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-neutral-900 dark:text-white">
                          {exp.description}
                        </span>
                        {exp.attachment && (
                          <button
                            type="button"
                            onClick={() => onOpenLightbox(exp.attachment)}
                            title="View Receipt Attachment"
                            aria-label={`View receipt for ${exp.description}`}
                            className="p-0.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-emerald-700 dark:text-emerald-400"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {exp.notes && (
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                          {exp.notes}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="text-[11px] text-neutral-600 dark:text-neutral-400">
                        {categoryMeta.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-neutral-500 whitespace-nowrap tabular-nums">
                      {formatCurrency(exp.unitPrice, currency)} {exp.quantity > 1 ? `× ${exp.quantity}` : ''}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-neutral-900 dark:text-white whitespace-nowrap tabular-nums">
                      {formatCurrency(exp.totalAmount, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEditExpense(exp)}
                          className="p-1 text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 rounded"
                          title="Edit"
                          aria-label={`Edit ${exp.description}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteExpense(exp.id)}
                          className="p-1 text-neutral-400 hover:text-red-600 dark:hover:text-red-400 rounded"
                          title="Delete"
                          aria-label={`Delete ${exp.description}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
