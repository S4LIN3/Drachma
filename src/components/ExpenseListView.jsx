import React, { useState, useMemo, useEffect } from 'react';
import { formatCurrency } from '../constants/currencies';
import { EXPENSE_CATEGORIES, getCategoryMeta } from '../constants/categories';
import { formatDateDisplay, normalizeDateStr } from '../utils/dateHelpers';
import {
  Plus,
  Edit3,
  Trash2,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Download,
} from 'lucide-react';
import {
  Button,
  Input,
  Select,
  Checkbox,
  OverflowMenu,
  Table,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableCell,
} from './ui';

const PAGE_SIZE = 25;

function splitCurrency(amount, currency) {
  const formatted = formatCurrency(amount, currency);
  const match = formatted.match(/^([^\d-]+)(.+)$/);
  if (!match) return { symbol: '', value: formatted };
  return { symbol: match[1], value: match[2] };
}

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
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setSelectedIds([]);
    setVisibleCount(PAGE_SIZE);
  }, [selectedMonth, searchTerm, selectedCategory, sortBy]);

  const monthPrefix = selectedMonth;
  const filtered = useMemo(() => {
    return expenses
      .filter((exp) => {
        const cleanDate = normalizeDateStr(exp.date);
        const matchesMonth =
          exp.month === selectedMonth || (cleanDate && cleanDate.startsWith(monthPrefix));
        if (!matchesMonth) return false;

        const matchesSearch =
          exp.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (exp.notes && exp.notes.toLowerCase().includes(searchTerm.toLowerCase()));

        const matchesCategory =
          selectedCategory === 'all' || exp.category === selectedCategory;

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

  const visibleRows = filtered.slice(0, visibleCount);
  const filteredTotal = useMemo(
    () => filtered.reduce((sum, item) => sum + (Number(item.totalAmount) || 0), 0),
    [filtered]
  );

  const countLabel =
    filtered.length === 1 ? '1 transaction' : `${filtered.length} transactions`;

  const handleSelectAll = () => {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((item) => item.id));
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    onDeleteMultipleExpenses?.(selectedIds);
    setSelectedIds([]);
  };

  const handleBatchCategoryChange = (newCat) => {
    if (!newCat || selectedIds.length === 0) return;
    onBatchUpdateCategory?.(selectedIds, newCat);
    setSelectedIds([]);
    setBatchCategory('');
  };

  const exportMenuItems = [
    ...(onExportExcel
      ? [{ id: 'excel', label: 'Export Excel (.xlsx)', icon: FileSpreadsheet, onClick: onExportExcel }]
      : []),
    ...(onExportPDF
      ? [{ id: 'pdf', label: 'Export PDF (.pdf)', icon: FileText, onClick: onExportPDF }]
      : []),
  ];

  const subtotalParts = splitCurrency(filteredTotal, currency);

  return (
    <div className="bg-surface rounded-lg p-5 space-y-4">
      {/* Toolbar: search max 320px, category, sort, export overflow, primary Add */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
          <div className="w-full sm:max-w-[320px]">
            <Input
              type="text"
              aria-label="Search transactions"
              placeholder="Search transactions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="w-full sm:w-44">
            <Select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="all">All categories</option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="w-full sm:w-40">
            <Select
              aria-label="Sort transactions"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="date-desc">Newest first</option>
              <option value="date-asc">Oldest first</option>
              <option value="amount-desc">Highest amount</option>
              <option value="amount-asc">Lowest amount</option>
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {exportMenuItems.length > 0 && (
            <OverflowMenu
              ariaLabel="Export expenses"
              icon={Download}
              items={exportMenuItems}
            />
          )}

          <Button variant="primary" size="md" onClick={() => onOpenAddExpense()}>
            <Plus size={16} strokeWidth={1.75} />
            <span>Add expense</span>
          </Button>
        </div>
      </div>

      {/* Bulk Action Selection Bar (Tier 1 with Undo) */}
      {selectedIds.length > 0 && (
        <div className="px-4 py-2 rounded-sm bg-brand-tint flex flex-wrap items-center justify-between gap-3">
          <span className="text-body font-semibold text-brand tabular-nums">
            {selectedIds.length} selected
          </span>

          <div className="flex items-center gap-2">
            <div className="w-44">
              <Select
                aria-label="Move selected to category"
                value={batchCategory}
                onChange={(e) => handleBatchCategoryChange(e.target.value)}
              >
                <option value="">Move category...</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </div>

            <Button variant="danger" size="sm" onClick={handleBulkDelete}>
              <Trash2 size={16} strokeWidth={1.75} />
              <span>Delete</span>
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <p className="text-sub text-ink-secondary">
            {searchTerm || selectedCategory !== 'all'
              ? 'No matching expenses in this month.'
              : 'No expenses logged in this month yet.'}
          </p>
          <Button variant="secondary" size="sm" onClick={() => onOpenAddExpense()}>
            Add an expense
          </Button>
        </div>
      ) : (
        <>
          <Table>
            <TableHead>
              <TableHeaderCell className="w-10">
                <Checkbox
                  checked={selectedIds.length === filtered.length && filtered.length > 0}
                  onChange={handleSelectAll}
                  ariaLabel="Select all transactions"
                />
              </TableHeaderCell>
              <TableHeaderCell>Date</TableHeaderCell>
              <TableHeaderCell>Description</TableHeaderCell>
              <TableHeaderCell>Category</TableHeaderCell>
              <TableHeaderCell align="right">Rate × Qty</TableHeaderCell>
              <TableHeaderCell align="right">Amount</TableHeaderCell>
              <TableHeaderCell align="right" className="w-24">
                Actions
              </TableHeaderCell>
            </TableHead>

            <tbody>
              {visibleRows.map((exp) => {
                const categoryMeta = getCategoryMeta(exp.category);
                const isSelected = selectedIds.includes(exp.id);
                const unitParts = splitCurrency(exp.unitPrice, currency);
                const totalParts = splitCurrency(exp.totalAmount, currency);

                return (
                  <TableRow key={exp.id} selected={isSelected} className="group">
                    <TableCell>
                      <Checkbox
                        checked={isSelected}
                        onChange={() => handleToggleSelect(exp.id)}
                        ariaLabel={`Select ${exp.description}`}
                      />
                    </TableCell>

                    <TableCell className="whitespace-nowrap tabular-nums">
                      <button
                        type="button"
                        onClick={() => onSelectDate(exp.date)}
                        className="text-body font-medium text-brand hover:underline"
                      >
                        {formatDateDisplay(exp.date, 'medium')}
                      </button>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="text-body text-ink-primary">{exp.description}</span>
                        {exp.attachment && (
                          <button
                            type="button"
                            onClick={() => onOpenLightbox(exp.attachment)}
                            title="View receipt"
                            aria-label={`View receipt for ${exp.description}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-sm text-brand hover:bg-brand-tint transition-colors"
                          >
                            <ImageIcon size={16} strokeWidth={1.75} />
                          </button>
                        )}
                      </div>
                      {exp.notes && (
                        <p className="text-label text-ink-secondary">{exp.notes}</p>
                      )}
                    </TableCell>

                    <TableCell className="whitespace-nowrap">
                      <span className="inline-flex items-center gap-2 text-sub text-ink-secondary">
                        <span
                          className="w-[6px] h-[6px] rounded-full shrink-0"
                          style={{ backgroundColor: categoryMeta.dotColor }}
                        />
                        <span>{categoryMeta.label}</span>
                      </span>
                    </TableCell>

                    <TableCell align="right" className="whitespace-nowrap">
                      <span className="text-ink-secondary">{unitParts.symbol}</span>
                      <span className="text-ink-primary">{unitParts.value}</span>
                      {exp.quantity > 1 && (
                        <span className="text-ink-secondary"> × {exp.quantity}</span>
                      )}
                    </TableCell>

                    <TableCell align="right" className="whitespace-nowrap font-semibold">
                      <span className="text-ink-secondary font-normal">{totalParts.symbol}</span>
                      <span>{totalParts.value}</span>
                    </TableCell>

                    <TableCell align="right" className="whitespace-nowrap">
                      <div className="inline-flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => onDeleteExpense(exp.id)}
                          aria-label={`Delete ${exp.description}`}
                          title="Delete"
                          className="w-10 h-10 inline-flex items-center justify-center rounded-sm text-ink-tertiary hover:text-danger focus-visible:text-danger hover:bg-danger-tint transition-colors"
                        >
                          <Trash2 size={16} strokeWidth={1.75} />
                        </button>
                        <OverflowMenu
                          ariaLabel={`More actions for ${exp.description}`}
                          items={[
                            {
                              id: 'edit',
                              label: 'Edit',
                              icon: Edit3,
                              onClick: () => onEditExpense(exp),
                            },
                            {
                              id: 'delete',
                              label: 'Delete',
                              icon: Trash2,
                              danger: true,
                              onClick: () => onDeleteExpense(exp.id),
                            },
                          ]}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </tbody>

            <tfoot>
              <tr className="h-11 border-t border-hairline">
                <td colSpan={5} className="px-3 text-sub text-ink-secondary tabular-nums">
                  {countLabel}
                </td>
                <td className="px-3 text-right text-body font-semibold text-ink-primary tabular-nums whitespace-nowrap">
                  <span className="text-ink-secondary font-normal mr-2">Subtotal</span>
                  <span className="text-ink-secondary font-normal">{subtotalParts.symbol}</span>
                  <span>{subtotalParts.value}</span>
                </td>
                <td />
              </tr>
            </tfoot>
          </Table>

          {filtered.length > visibleCount && (
            <div className="pt-2 flex justify-center">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              >
                Show {Math.min(PAGE_SIZE, filtered.length - visibleCount)} more
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
