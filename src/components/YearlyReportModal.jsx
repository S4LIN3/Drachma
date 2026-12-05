import React, { useState, useCallback, useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import { dbFetchYearlyReport } from '../utils/dbApi';
import { CURRENCIES } from '../constants/currencies';
import { getCategoryMeta } from '../constants/categories';
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DEJAVU_SANS_NORMAL, DEJAVU_SANS_BOLD } from '../utils/fontData';
import { sanitizeSpreadsheetCell } from '../utils/exportReports';
import {
  Modal,
  Button,
  Select,
  Field,
  Badge,
  Table,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableCell,
  YearlyReportSkeleton,
} from './ui';
import { ExportButtonPair } from './domain/MealDot';

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 10 }, (_, i) => CURRENT_YEAR - i);

function formatCurrency(amount, currency = 'INR') {
  const num = Number(amount) || 0;
  const sym = currency === 'INR' ? '₹' : (CURRENCIES.find((c) => c.code === currency)?.symbol || currency);
  return `${sym}${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(num)}`;
}

function formatReportDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = (dateStr.split('T')[0] || '').split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${parseInt(d, 10) || ''} ${months[parseInt(m, 10) - 1] || ''} ${y || ''}`.trim();
}

function getPaymentStatusLabel(status) {
  switch (status) {
    case 'paid': return 'Settled';
    case 'partially_paid': return 'Partial';
    case 'unpaid': return 'Unpaid';
    default: return 'None';
  }
}

async function exportYearlyPDF(reportData, currency) {
  const { user, year, generatedAt, summary, monthlyBreakdown, categoryBreakdown } = reportData;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

  doc.addFileToVFS('DejaVuSans.ttf', DEJAVU_SANS_NORMAL);
  doc.addFileToVFS('DejaVuSans-Bold.ttf', DEJAVU_SANS_BOLD);
  doc.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');
  doc.addFont('DejaVuSans-Bold.ttf', 'DejaVuSans', 'bold');
  doc.setFont('DejaVuSans', 'normal');

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const mx = 36;
  const cw = pageWidth - mx * 2;
  const today = generatedAt ? generatedAt.slice(0, 10) : new Date().toISOString().slice(0, 10);

  doc.setFillColor(15, 107, 79);
  doc.rect(mx, 36, cw, 3, 'F');
  doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(18); doc.setTextColor(20, 22, 26);
  doc.text('DRACHMA', mx, 58);
  doc.setFont('DejaVuSans', 'normal'); doc.setFontSize(10.5); doc.setTextColor(91, 96, 104);
  doc.text(`Annual Financial Report — ${year}`, mx, 73);
  doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(11); doc.setTextColor(20, 22, 26);
  doc.text(`${year}`, pageWidth - mx, 58, { align: 'right' });
  doc.setFont('DejaVuSans', 'normal'); doc.setFontSize(9.5); doc.setTextColor(91, 96, 104);
  doc.text(`Generated: ${formatReportDate(today)} | ${user.name}`, pageWidth - mx, 73, { align: 'right' });
  doc.setDrawColor(232, 232, 228); doc.setLineWidth(0.75);
  doc.line(mx, 86, pageWidth - mx, 86);

  let y = 104;
  doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(11); doc.setTextColor(20, 22, 26);
  doc.text('ANNUAL FINANCIAL SUMMARY', mx, y); y += 12;

  const totalMealAmount = summary.totalMealAmount ?? summary.totalMealPayments ?? 0;
  const totalPaidAmount = summary.totalPaidAmount ?? 0;
  const totalUnpaidAmount = summary.totalUnpaidAmount ?? 0;

  const cards = [
    { label: 'TOTAL EXPENSES', value: formatCurrency(summary.totalExpenses, currency), sub: `${summary.expenseCount} transactions` },
    { label: 'TOTAL MEAL AMOUNT', value: formatCurrency(totalMealAmount, currency), sub: `${summary.totalMealDays} days tracked` },
    { label: 'OVERALL TOTAL', value: formatCurrency(summary.totalOverall, currency), sub: 'Combined annual spend' },
    { label: 'PAID MEAL AMOUNT', value: formatCurrency(totalPaidAmount, currency), sub: `${summary.paymentCount} settlements` },
    { label: 'UNPAID MEAL AMOUNT', value: formatCurrency(totalUnpaidAmount, currency), sub: 'Outstanding dues' },
    { label: 'AVG / MONTH', value: formatCurrency(summary.totalOverall / 12, currency), sub: 'Average monthly spend' },
  ];

  const cols = 3;
  const cardGap = 8;
  const cardW = (cw - cardGap * (cols - 1)) / cols;
  const cardH = 44;

  cards.forEach((card, idx) => {
    const row = Math.floor(idx / cols);
    const col = idx % cols;
    const cx = mx + col * (cardW + cardGap);
    const cy = y + row * (cardH + cardGap);
    doc.setFillColor(244, 244, 242); doc.roundedRect(cx, cy, cardW, cardH, 4, 4, 'F');
    doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(7.5); doc.setTextColor(91, 96, 104);
    doc.text(card.label, cx + 8, cy + 12);
    doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(13); doc.setTextColor(20, 22, 26);
    doc.text(card.value, cx + 8, cy + 27);
    doc.setFont('DejaVuSans', 'normal'); doc.setFontSize(7.5); doc.setTextColor(107, 112, 120);
    doc.text(card.sub, cx + 8, cy + 38);
  });
  y += 2 * (cardH + cardGap) + 18;

  doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(11); doc.setTextColor(20, 22, 26);
  doc.text('MONTHLY BREAKDOWN', mx, y); y += 8;

  const monthRows = monthlyBreakdown.map((m) => [
    m.month,
    formatCurrency(m.mealAmount ?? m.mealTotal ?? 0, currency),
    formatCurrency(m.paidAmount ?? 0, currency),
    formatCurrency(m.unpaidAmount ?? 0, currency),
    getPaymentStatusLabel(m.paymentStatus),
    formatCurrency(m.miscTotal, currency),
  ]);

  autoTable(doc, {
    startY: y,
    head: [['Month', 'Meal Amount', 'Paid', 'Unpaid', 'Status', 'Misc']],
    body: monthRows,
    foot: [[
      'Year Total',
      formatCurrency(totalMealAmount, currency),
      formatCurrency(totalPaidAmount, currency),
      formatCurrency(totalUnpaidAmount, currency),
      '',
      formatCurrency(summary.totalExpenses, currency),
    ]],
    theme: 'plain',
    margin: { left: mx, right: mx, top: 48, bottom: 42 },
    tableWidth: cw,
    styles: { font: 'DejaVuSans', fontSize: 8.5, textColor: [20, 22, 26], cellPadding: { top: 4, bottom: 4, left: 6, right: 6 }, lineWidth: { bottom: 0.5 }, lineColor: [232, 232, 228], valign: 'middle' },
    headStyles: { font: 'DejaVuSans', fontStyle: 'bold', fontSize: 8.5, fillColor: [244, 244, 242], textColor: [20, 22, 26] },
    footStyles: { font: 'DejaVuSans', fontStyle: 'bold', fontSize: 8.5, fillColor: [244, 244, 242], textColor: [20, 22, 26] },
    columnStyles: {
      0: { cellWidth: 72 },
      1: { cellWidth: 72, halign: 'right' },
      2: { cellWidth: 68, halign: 'right' },
      3: { cellWidth: 68, halign: 'right' },
      4: { cellWidth: 70, halign: 'center' },
      5: { cellWidth: 65, halign: 'right' },
    },
    showHead: 'everyPage',
    showFoot: 'lastPage',
  });

  const afterTable = doc.lastAutoTable.finalY + 16;
  if (afterTable < pageHeight - 160 && categoryBreakdown.length > 0) {
    doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(11); doc.setTextColor(20, 22, 26);
    doc.text('CATEGORY BREAKDOWN', mx, afterTable);
    autoTable(doc, {
      startY: afterTable + 8,
      head: [['Category', 'Amount', 'Share (%)']],
      body: categoryBreakdown.map((c) => [
        getCategoryMeta(c.category).label,
        formatCurrency(c.amount, currency),
        `${c.percentage}%`,
      ]),
      theme: 'plain',
      margin: { left: mx, right: mx },
      tableWidth: cw,
      styles: { font: 'DejaVuSans', fontSize: 8.5, textColor: [20, 22, 26], cellPadding: { top: 4, bottom: 4, left: 6, right: 6 }, lineWidth: { bottom: 0.5 }, lineColor: [232, 232, 228] },
      headStyles: { font: 'DejaVuSans', fontStyle: 'bold', fillColor: [244, 244, 242], textColor: [20, 22, 26] },
      columnStyles: { 0: { cellWidth: 'auto' }, 1: { cellWidth: 100, halign: 'right' }, 2: { cellWidth: 80, halign: 'right' } },
    });
  }

  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('DejaVuSans', 'normal'); doc.setFontSize(8); doc.setTextColor(107, 112, 120);
    doc.text(`Drachma • Annual Report ${year} • ${user.name} • ${formatReportDate(today)}`, mx, pageHeight - 18);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - mx, pageHeight - 18, { align: 'right' });
  }

  doc.save(`annual-report-${year}.pdf`);
}

async function exportYearlyExcel(reportData, currency) {
  const { user, year, generatedAt, summary, monthlyBreakdown, categoryBreakdown } = reportData;
  const sym = currency === 'INR' ? '₹' : (CURRENCIES.find((c) => c.code === currency)?.symbol || currency);
  const totalMealAmount = summary.totalMealAmount ?? summary.totalMealPayments ?? 0;
  const totalPaidAmount = summary.totalPaidAmount ?? 0;
  const totalUnpaidAmount = summary.totalUnpaidAmount ?? 0;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Drachma';
  workbook.created = new Date();

  const ws = workbook.addWorksheet('Annual Summary');
  ws.columns = [{ width: 36 }, { width: 22 }, { width: 16 }];
  ws.addRow(['ANNUAL FINANCIAL EXPENSE REPORT', '']);
  ws.addRow(['Report Period', `Year ${year}`]);
  ws.addRow(['User', sanitizeSpreadsheetCell(`${user.name} (${user.email})`)]);
  ws.addRow(['Generated On', (generatedAt || new Date().toISOString()).slice(0, 10)]);
  ws.addRow(['Currency', `${currency} (${sym})`]);
  ws.addRow(['', '']);
  ws.addRow(['KEY METRICS', 'AMOUNT / VALUE']);
  ws.addRow(['Total Miscellaneous Expenses', `${sym} ${summary.totalExpenses}`]);
  ws.addRow(['Total Meal Amount', `${sym} ${totalMealAmount}`]);
  ws.addRow(['Total Paid Meal Amount', `${sym} ${totalPaidAmount}`]);
  ws.addRow(['Total Unpaid Meal Amount', `${sym} ${totalUnpaidAmount}`]);
  ws.addRow(['Overall Total', `${sym} ${summary.totalOverall}`]);
  ws.addRow(['Transaction Count', summary.expenseCount]);
  ws.addRow(['Settlement Records', summary.paymentCount]);
  ws.addRow(['Total Meal Days', summary.totalMealDays]);
  ws.addRow(['Total Meal Portions', summary.totalMealPortions]);

  const wsM = workbook.addWorksheet('Monthly Breakdown');
  wsM.columns = [
    { header: 'Month', key: 'month', width: 16 },
    { header: 'Meal Amount', key: 'mealAmount', width: 16 },
    { header: 'Paid Amount', key: 'paidAmount', width: 16 },
    { header: 'Unpaid Amount', key: 'unpaidAmount', width: 16 },
    { header: 'Status', key: 'paymentStatus', width: 16 },
    { header: 'Misc Total', key: 'miscTotal', width: 16 },
    { header: 'Combined Total', key: 'total', width: 16 },
  ];
  monthlyBreakdown.forEach((m) => wsM.addRow({
    month: m.month,
    mealAmount: m.mealAmount ?? m.mealTotal ?? 0,
    paidAmount: m.paidAmount ?? 0,
    unpaidAmount: m.unpaidAmount ?? 0,
    paymentStatus: getPaymentStatusLabel(m.paymentStatus),
    miscTotal: m.miscTotal,
    total: m.total,
  }));

  if (categoryBreakdown.length > 0) {
    const wsC = workbook.addWorksheet('Category Breakdown');
    wsC.columns = [
      { header: 'Category', key: 'category', width: 24 },
      { header: 'Amount', key: 'amount', width: 18 },
      { header: 'Share (%)', key: 'percentage', width: 14 },
    ];
    categoryBreakdown.forEach((c) => wsC.addRow({
      category: getCategoryMeta(c.category).label,
      amount: c.amount,
      percentage: c.percentage,
    }));
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `annual-report-${year}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

function exportYearlyCSV(reportData) {
  const { year, monthlyBreakdown, summary } = reportData;
  const totalMealAmount = summary.totalMealAmount ?? summary.totalMealPayments ?? 0;
  const totalPaidAmount = summary.totalPaidAmount ?? 0;

  const rows = [
    ['Month', 'Meal amount', 'Paid', 'Misc', 'Status'],
    ...monthlyBreakdown.map((m) => [
      m.month,
      m.mealAmount ?? m.mealTotal ?? 0,
      m.paidAmount ?? 0,
      m.miscTotal ?? 0,
      getPaymentStatusLabel(m.paymentStatus),
    ]),
    ['Year total', totalMealAmount, totalPaidAmount, summary.totalExpenses ?? 0, ''],
  ];

  const csv = rows
    .map((r) => r.map((cell) => `"${String(sanitizeSpreadsheetCell(cell)).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `annual-report-${year}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

export function YearlyReportModal({ isOpen, onClose, currency = 'INR' }) {
  const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR);
  const [reportData, setReportData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isExporting, setIsExporting] = useState('');

  const loadReport = useCallback(async (year) => {
    setIsLoading(true);
    setError('');
    try {
      const data = await dbFetchYearlyReport(year);
      setReportData(data);
    } catch (err) {
      setError(err.message || 'Failed to load yearly report');
      setReportData(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadReport(selectedYear);
    }
  }, [isOpen, selectedYear, loadReport]);

  const handleExport = async (format) => {
    if (!reportData) return;
    setIsExporting(format);
    try {
      if (format === 'pdf') {
        await exportYearlyPDF(reportData, currency);
      } else {
        await exportYearlyExcel(reportData, currency);
      }
    } catch (err) {
      setError(`Export failed: ${err.message}`);
    } finally {
      setIsExporting('');
    }
  };

  const summary = reportData?.summary || {};
  const totalMealAmount = summary.totalMealAmount ?? summary.totalMealPayments ?? 0;
  const totalPaidAmount = summary.totalPaidAmount ?? 0;
  const totalUnpaidAmount = summary.totalUnpaidAmount ?? 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Yearly report"
      size="lg"
      showCloseX={false}
      footer={
        <>
          {reportData?.hasData && (
            <Button variant="secondary" onClick={() => exportYearlyCSV(reportData)}>
              Export CSV
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {/* Top control row aligned to grid: year select + export actions */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Field label="Year" htmlFor="yearly-report-select" className="w-40">
            <Select
              id="yearly-report-select"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="tabular-nums"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Select>
          </Field>

          {reportData?.hasData && (
            <ExportButtonPair
              isExporting={isExporting}
              onExportExcel={() => handleExport('excel')}
              onExportPDF={() => handleExport('pdf')}
            />
          )}
        </div>

        {error && (
          <div className="py-4 flex items-center justify-between gap-4">
            <p className="flex items-center gap-2 text-sub text-danger">
              <AlertCircle size={16} strokeWidth={1.75} className="shrink-0" />
              <span>{error}</span>
            </p>
            <Button variant="secondary" size="sm" onClick={() => loadReport(selectedYear)}>
              Retry
            </Button>
          </div>
        )}

        {isLoading && <YearlyReportSkeleton />}

        {reportData && !isLoading && !error && (
          !reportData.hasData ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-body text-ink-primary">No records in {selectedYear}</p>
              <p className="text-sub text-ink-secondary">
                Log meals or expenses in {selectedYear} to view an annual summary.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Six summary tiles on one surface, 3x2, 24px gutters, no internal borders */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 tabular-nums">
                  <div>
                    <span className="text-label text-ink-secondary block">Total expenses</span>
                    <span className="text-[24px] leading-[32px] font-semibold text-ink-primary">
                      {formatCurrency(summary.totalExpenses, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-label text-ink-secondary block">Total meal amount</span>
                    <span className="text-[24px] leading-[32px] font-semibold text-ink-primary">
                      {formatCurrency(totalMealAmount, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-label text-ink-secondary block">Overall total</span>
                    <span className="text-[24px] leading-[32px] font-semibold text-ink-primary">
                      {formatCurrency(summary.totalOverall, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-label text-ink-secondary block">Paid meal amount</span>
                    <span className="text-[24px] leading-[32px] font-semibold text-ink-primary">
                      {formatCurrency(totalPaidAmount, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-label text-ink-secondary block">Unpaid meal amount</span>
                    <span
                      className={`text-[24px] leading-[32px] font-semibold ${
                        totalUnpaidAmount > 0 ? 'text-warning-text' : 'text-ink-primary'
                      }`}
                    >
                      {formatCurrency(totalUnpaidAmount, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-label text-ink-secondary block">Avg / month</span>
                    <span className="text-[24px] leading-[32px] font-semibold text-ink-primary">
                      {formatCurrency(summary.totalOverall / 12, currency)}
                    </span>
                  </div>
                </div>

                {/* Visible reconciliation caption (§5.8) */}
                <p className="text-label text-ink-secondary tabular-nums">
                  {formatCurrency(summary.totalExpenses, currency)} expenses +{' '}
                  {formatCurrency(totalMealAmount, currency)} meals ={' '}
                  {formatCurrency(summary.totalOverall, currency)} overall ·{' '}
                  {formatCurrency(totalPaidAmount, currency)} paid +{' '}
                  {formatCurrency(totalUnpaidAmount, currency)} unpaid ={' '}
                  {formatCurrency(totalMealAmount, currency)} meals
                </p>
              </div>

              {/* Monthly breakdown table (all 12 months scrollable inside Modal body) */}
              <div className="space-y-2">
                <h3 className="text-body font-semibold text-ink-primary">Monthly breakdown</h3>
                <Table>
                  <TableHead>
                    <TableHeaderCell>Month</TableHeaderCell>
                    <TableHeaderCell align="right">Meal amount</TableHeaderCell>
                    <TableHeaderCell align="right">Paid</TableHeaderCell>
                    <TableHeaderCell align="right">Misc</TableHeaderCell>
                    <TableHeaderCell align="right">Status</TableHeaderCell>
                  </TableHead>
                  <tbody>
                    {reportData.monthlyBreakdown.map((m) => {
                      const mealAmt = m.mealAmount ?? m.mealTotal ?? 0;
                      const paidAmt = m.paidAmount ?? 0;
                      const unpaidAmt = m.unpaidAmount ?? 0;

                      return (
                        <TableRow key={m.monthKey}>
                          <TableCell>{m.month}</TableCell>
                          <TableCell align="right">{formatCurrency(mealAmt, currency)}</TableCell>
                          <TableCell align="right">{formatCurrency(paidAmt, currency)}</TableCell>
                          <TableCell align="right">{formatCurrency(m.miscTotal, currency)}</TableCell>
                          <TableCell align="right">
                            {unpaidAmt > 0 ? (
                              <Badge variant="warning" dot>
                                Due {formatCurrency(unpaidAmt, currency)}
                              </Badge>
                            ) : m.paymentStatus === 'paid' ? (
                              <span className="inline-flex items-center gap-2 text-sub text-ink-secondary">
                                <span className="w-[6px] h-[6px] rounded-full bg-success" />
                                <span>Settled</span>
                              </span>
                            ) : (
                              <span className="text-sub text-ink-secondary">—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="h-11 border-t border-hairline font-semibold text-ink-primary tabular-nums">
                      <td className="px-3 text-body">Year total</td>
                      <td className="px-3 text-right text-body">
                        {formatCurrency(totalMealAmount, currency)}
                      </td>
                      <td className="px-3 text-right text-body">
                        {formatCurrency(totalPaidAmount, currency)}
                      </td>
                      <td className="px-3 text-right text-body">
                        {formatCurrency(summary.totalExpenses, currency)}
                      </td>
                      <td className="px-3 text-right text-sub">
                        {totalUnpaidAmount > 0 ? (
                          <span className="text-warning-text">
                            Due {formatCurrency(totalUnpaidAmount, currency)}
                          </span>
                        ) : (
                          <span className="text-ink-secondary">All settled</span>
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </Table>
              </div>
            </div>
          )
        )}
      </div>
    </Modal>
  );
}
