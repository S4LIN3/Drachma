/**
 * YearlyReportModal — generates and exports a yearly expense report for the authenticated user.
 * Data is fetched from the backend /api/reports/yearly endpoint (user-scoped).
 * Supports PDF and Excel export using the existing exportReports utilities.
 */
import React, { useState, useCallback, useEffect } from 'react';
import { X, Calendar, FileText, FileSpreadsheet, Loader2, AlertCircle, TrendingDown } from 'lucide-react';
import { dbFetchYearlyReport } from '../utils/dbApi';
import { CURRENCIES } from '../constants/currencies';
import { getCategoryMeta } from '../constants/categories';
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DEJAVU_SANS_NORMAL, DEJAVU_SANS_BOLD } from '../utils/fontData';
import { sanitizeSpreadsheetCell } from '../utils/exportReports';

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
  return `${d || ''} ${months[parseInt(m, 10) - 1] || ''} ${y || ''}`;
}

function getPaymentStatusLabel(status) {
  switch (status) {
    case 'paid': return 'Paid';
    case 'partially_paid': return 'Partially Paid';
    case 'unpaid': return 'Unpaid';
    default: return '—';
  }
}

function getPaymentStatusColors(status) {
  switch (status) {
    case 'paid': return 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300';
    case 'partially_paid': return 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300';
    case 'unpaid': return 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300';
    default: return 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500';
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

  // Header
  doc.setFillColor(21, 128, 61);
  doc.rect(mx, 36, cw, 3, 'F');
  doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(18); doc.setTextColor(31, 41, 51);
  doc.text('EXPENSE TRACKER', mx, 58);
  doc.setFont('DejaVuSans', 'normal'); doc.setFontSize(10.5); doc.setTextColor(102, 112, 133);
  doc.text(`Annual Financial Report — ${year}`, mx, 73);
  doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(11); doc.setTextColor(31, 41, 51);
  doc.text(`${year}`, pageWidth - mx, 58, { align: 'right' });
  doc.setFont('DejaVuSans', 'normal'); doc.setFontSize(9.5); doc.setTextColor(102, 112, 133);
  doc.text(`Generated: ${formatReportDate(today)} | ${user.name}`, pageWidth - mx, 73, { align: 'right' });
  doc.setDrawColor(229, 231, 235); doc.setLineWidth(0.75);
  doc.line(mx, 86, pageWidth - mx, 86);

  // Summary cards
  let y = 104;
  doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(11); doc.setTextColor(31, 41, 51);
  doc.text('ANNUAL FINANCIAL SUMMARY', mx, y); y += 12;

  const totalMealAmount = summary.totalMealAmount ?? summary.totalMealPayments ?? 0;
  const totalPaidAmount = summary.totalPaidAmount ?? 0;
  const totalUnpaidAmount = summary.totalUnpaidAmount ?? 0;

  const cards = [
    { label: 'TOTAL EXPENSES', value: formatCurrency(summary.totalExpenses, currency), sub: `${summary.expenseCount} transactions` },
    { label: 'TOTAL MEAL AMOUNT', value: formatCurrency(totalMealAmount, currency), sub: `${summary.totalMealDays} days tracked` },
    { label: 'OVERALL TOTAL', value: formatCurrency(summary.totalOverall, currency), sub: 'Combined annual spend' },
    { label: 'PAID MEAL AMOUNT', value: formatCurrency(totalPaidAmount, currency), sub: `${summary.paymentCount} payment records` },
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
    doc.setFillColor(248, 250, 252); doc.roundedRect(cx, cy, cardW, cardH, 4, 4, 'F');
    doc.setDrawColor(226, 232, 240); doc.setLineWidth(0.5); doc.roundedRect(cx, cy, cardW, cardH, 4, 4, 'S');
    doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(7.5); doc.setTextColor(102, 112, 133);
    doc.text(card.label, cx + 8, cy + 12);
    doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(13); doc.setTextColor(31, 41, 51);
    doc.text(card.value, cx + 8, cy + 27);
    doc.setFont('DejaVuSans', 'normal'); doc.setFontSize(7.5); doc.setTextColor(148, 163, 184);
    doc.text(card.sub, cx + 8, cy + 38);
  });
  y += 2 * (cardH + cardGap) + 18;

  // Monthly breakdown table — now includes Meal Amt, Paid, Unpaid, Status
  doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(11); doc.setTextColor(31, 41, 51);
  doc.text('MONTHLY MEAL PAYMENT BREAKDOWN', mx, y); y += 8;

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
    styles: { font: 'DejaVuSans', fontSize: 8.5, textColor: [31, 41, 51], cellPadding: { top: 4, bottom: 4, left: 6, right: 6 }, lineWidth: { bottom: 0.5 }, lineColor: [229, 231, 235], valign: 'middle' },
    headStyles: { font: 'DejaVuSans', fontStyle: 'bold', fontSize: 8.5, fillColor: [241, 245, 249], textColor: [31, 41, 51], lineWidth: { top: 0.5, bottom: 1 }, lineColor: [203, 213, 225] },
    footStyles: { font: 'DejaVuSans', fontStyle: 'bold', fontSize: 8.5, fillColor: [241, 245, 249], textColor: [31, 41, 51], lineWidth: { top: 1, bottom: 1 }, lineColor: [203, 213, 225] },
    columnStyles: {
      0: { cellWidth: 72 },
      1: { cellWidth: 72, halign: 'right' },
      2: { cellWidth: 68, halign: 'right' },
      3: { cellWidth: 68, halign: 'right' },
      4: { cellWidth: 70, halign: 'center' },
      5: { cellWidth: 65, halign: 'right' },
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    showHead: 'everyPage',
    showFoot: 'lastPage',
    didDrawPage: (data) => {
      if (data.pageNumber > 1) {
        doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(8.5); doc.setTextColor(102, 112, 133);
        doc.text(`Expense Tracker • Annual Report ${year} (Continued)`, mx, 34);
        doc.setDrawColor(229, 231, 235); doc.setLineWidth(0.5);
        doc.line(mx, 40, pageWidth - mx, 40);
      }
    },
  });

  // Category breakdown (if space allows on same page)
  const afterTable = doc.lastAutoTable.finalY + 16;
  if (afterTable < pageHeight - 160 && categoryBreakdown.length > 0) {
    doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(11); doc.setTextColor(31, 41, 51);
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
      styles: { font: 'DejaVuSans', fontSize: 8.5, textColor: [31, 41, 51], cellPadding: { top: 4, bottom: 4, left: 6, right: 6 }, lineWidth: { bottom: 0.5 }, lineColor: [229, 231, 235] },
      headStyles: { font: 'DejaVuSans', fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [31, 41, 51] },
      columnStyles: { 0: { cellWidth: 'auto' }, 1: { cellWidth: 100, halign: 'right' }, 2: { cellWidth: 80, halign: 'right' } },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  }

  // Footer
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('DejaVuSans', 'normal'); doc.setFontSize(8); doc.setTextColor(148, 163, 184);
    doc.setDrawColor(229, 231, 235); doc.setLineWidth(0.5);
    doc.line(mx, pageHeight - 30, pageWidth - mx, pageHeight - 30);
    doc.text(`Expense Tracker • Annual Report ${year} • ${user.name} • ${formatReportDate(today)}`, mx, pageHeight - 18);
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
  workbook.creator = 'Drachma Expense Tracker';
  workbook.created = new Date();

  // Sheet 1: Summary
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
  ws.addRow(['Payment Records', summary.paymentCount]);
  ws.addRow(['Total Meal Days', summary.totalMealDays]);
  ws.addRow(['Total Meal Portions', summary.totalMealPortions]);
  ws.addRow(['Average Monthly Spend', `${sym} ${Math.round(summary.totalOverall / 12 * 100) / 100}`]);
  ws.addRow(['', '']);

  // Sheet 2: Monthly with payment columns
  const wsM = workbook.addWorksheet('Monthly Breakdown');
  wsM.columns = [
    { header: 'Month', key: 'month', width: 16 },
    { header: 'Meal Amount', key: 'mealAmount', width: 16 },
    { header: 'Paid Amount', key: 'paidAmount', width: 16 },
    { header: 'Unpaid Amount', key: 'unpaidAmount', width: 16 },
    { header: 'Payment Status', key: 'paymentStatus', width: 18 },
    { header: 'Misc Total', key: 'miscTotal', width: 16 },
    { header: 'Combined Total', key: 'total', width: 16 },
    { header: 'Meal Days', key: 'mealDays', width: 12 },
    { header: 'Meal Portions', key: 'mealPortions', width: 14 },
    { header: 'Expense Count', key: 'expenseCount', width: 14 },
  ];
  monthlyBreakdown.forEach((m) => wsM.addRow({
    month: m.month,
    mealAmount: m.mealAmount ?? m.mealTotal ?? 0,
    paidAmount: m.paidAmount ?? 0,
    unpaidAmount: m.unpaidAmount ?? 0,
    paymentStatus: getPaymentStatusLabel(m.paymentStatus),
    miscTotal: m.miscTotal,
    total: m.total,
    mealDays: m.mealDays,
    mealPortions: m.mealPortions,
    expenseCount: m.expenseCount,
  }));

  wsM.addRow({
    month: 'Year Total',
    mealAmount: totalMealAmount,
    paidAmount: totalPaidAmount,
    unpaidAmount: totalUnpaidAmount,
    paymentStatus: '',
    miscTotal: summary.totalExpenses,
    total: summary.totalOverall,
    mealDays: summary.totalMealDays,
    mealPortions: summary.totalMealPortions,
    expenseCount: summary.expenseCount,
  });

  // Sheet 3: Categories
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

export function YearlyReportModal({ isOpen, onClose, currency = 'INR' }) {
  const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR);
  const [reportData, setReportData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isExporting, setIsExporting] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleGenerate = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setReportData(null);
    try {
      const data = await dbFetchYearlyReport(selectedYear);
      setReportData(data);
    } catch (err) {
      setError(err.message || 'Failed to generate report');
    } finally {
      setIsLoading(false);
    }
  }, [selectedYear]);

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

  if (!isOpen) return null;

  const summary = reportData?.summary || {};
  const totalMealAmount = summary.totalMealAmount ?? summary.totalMealPayments ?? 0;
  const totalPaidAmount = summary.totalPaidAmount ?? 0;
  const totalUnpaidAmount = summary.totalUnpaidAmount ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in-scale">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="yearly-report-title"
        className="bg-white dark:bg-[#16191E] rounded-lg border border-neutral-200 dark:border-neutral-800 shadow-xl max-w-3xl w-full max-h-[90vh] flex flex-col text-neutral-900 dark:text-neutral-100 overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-850">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-neutral-500" />
            <h3 id="yearly-report-title" className="text-sm font-semibold">Yearly Report</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 border-b border-neutral-200 dark:border-neutral-800 flex items-end gap-3">
          <div className="flex-1">
            <label htmlFor="yearly-report-select" className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-1.5">Year</label>
            <select
              id="yearly-report-select"
              value={selectedYear}
              onChange={(e) => { setSelectedYear(Number(e.target.value)); setReportData(null); setError(''); }}
              className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:outline-none focus:border-emerald-600 text-sm tabular-nums"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isLoading}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white rounded-md text-xs font-semibold flex items-center gap-2 transition-colors"
          >
            {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" /><span>Generating...</span></> : 'Generate Report'}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 text-xs">

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!reportData && !isLoading && !error && (
            <div className="flex flex-col items-center justify-center py-12 text-neutral-400">
              <Calendar className="w-10 h-10 mb-2.5 opacity-30" />
              <p className="text-xs font-medium">Select a year and generate your annual summary</p>
            </div>
          )}

          {isLoading && (
            <div className="flex flex-col items-center justify-center py-12 text-neutral-400">
              <Loader2 className="w-7 h-7 animate-spin mb-2.5 text-emerald-700 dark:text-emerald-400" />
              <p className="text-xs">Loading report...</p>
            </div>
          )}

          {reportData && !isLoading && (
            <>
              {!reportData.hasData ? (
                <div className="text-center py-12 text-neutral-400">
                  <TrendingDown className="w-9 h-9 mx-auto mb-2.5 opacity-30" />
                  <p className="text-sm font-medium text-neutral-600 dark:text-neutral-300">No data for {selectedYear}</p>
                  <p className="text-[11px] mt-1">Record meals or expenses in {selectedYear} to view this report.</p>
                </div>
              ) : (
                <>
                  <div>
                    <h4 className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-3">Annual Summary — {reportData.year}</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {[
                        { label: 'Total Expenses', value: formatCurrency(summary.totalExpenses, currency) },
                        { label: 'Total Meal Amount', value: formatCurrency(totalMealAmount, currency) },
                        { label: 'Overall Total', value: formatCurrency(summary.totalOverall, currency), highlight: true },
                        { label: 'Paid Meal Amount', value: formatCurrency(totalPaidAmount, currency), positive: true },
                        { label: 'Unpaid Meal Amount', value: formatCurrency(totalUnpaidAmount, currency), warning: totalUnpaidAmount > 0 },
                        { label: 'Avg / Month', value: formatCurrency(summary.totalOverall / 12, currency) },
                      ].map((card) => (
                        <div
                          key={card.label}
                          className={`p-3 rounded-md border ${
                            card.highlight
                              ? 'border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-850'
                              : card.positive
                              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
                              : card.warning
                              ? 'border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/30'
                              : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-850'
                          }`}
                        >
                          <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">{card.label}</p>
                          <p className={`text-base font-semibold mt-0.5 tabular-nums ${
                            card.positive ? 'text-emerald-700 dark:text-emerald-400'
                            : card.warning ? 'text-amber-700 dark:text-amber-400'
                            : 'text-neutral-900 dark:text-white'
                          }`}>{card.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-3">Monthly Breakdown</h4>
                    <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-md">
                      <table className="w-full text-[11px] tabular-nums">
                        <thead>
                          <tr className="bg-neutral-50 dark:bg-neutral-850 border-b border-neutral-200 dark:border-neutral-800">
                            <th className="text-left px-3 py-2 font-semibold">Month</th>
                            <th className="text-right px-3 py-2 font-semibold">Meal Amount</th>
                            <th className="text-right px-3 py-2 font-semibold">Paid</th>
                            <th className="text-right px-3 py-2 font-semibold">Unpaid</th>
                            <th className="text-center px-3 py-2 font-semibold">Status</th>
                            <th className="text-right px-3 py-2 font-semibold">Misc</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                          {reportData.monthlyBreakdown.map((m) => {
                            const mealAmt = m.mealAmount ?? m.mealTotal ?? 0;
                            const paidAmt = m.paidAmount ?? 0;
                            const unpaidAmt = m.unpaidAmount ?? 0;
                            return (
                              <tr key={m.monthKey} className="bg-white dark:bg-[#16191E]">
                                <td className="px-3 py-2 font-medium">{m.month}</td>
                                <td className="px-3 py-2 text-right">{formatCurrency(mealAmt, currency)}</td>
                                <td className="px-3 py-2 text-right text-emerald-700 dark:text-emerald-400 font-semibold">{formatCurrency(paidAmt, currency)}</td>
                                <td className={`px-3 py-2 text-right font-semibold ${unpaidAmt > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-neutral-400'}`}>
                                  {formatCurrency(unpaidAmt, currency)}
                                </td>
                                <td className="px-3 py-2 text-center">
                                  {m.paymentStatus && m.paymentStatus !== 'none' ? (
                                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${getPaymentStatusColors(m.paymentStatus)}`}>
                                      {getPaymentStatusLabel(m.paymentStatus)}
                                    </span>
                                  ) : (
                                    <span className="text-neutral-400">—</span>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-right text-neutral-500">{formatCurrency(m.miscTotal, currency)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot>
                          <tr className="bg-neutral-50 dark:bg-neutral-850 border-t border-neutral-200 dark:border-neutral-800 font-semibold">
                            <td className="px-3 py-2">Year Total</td>
                            <td className="px-3 py-2 text-right">{formatCurrency(totalMealAmount, currency)}</td>
                            <td className="px-3 py-2 text-right text-emerald-700 dark:text-emerald-400">{formatCurrency(totalPaidAmount, currency)}</td>
                            <td className={`px-3 py-2 text-right ${totalUnpaidAmount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-neutral-500'}`}>
                              {formatCurrency(totalUnpaidAmount, currency)}
                            </td>
                            <td className="px-3 py-2" />
                            <td className="px-3 py-2 text-right">{formatCurrency(summary.totalExpenses, currency)}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  {reportData.categoryBreakdown.length > 0 && (
                    <div>
                      <h4 className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-3">Categories</h4>
                      <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden">
                        {reportData.categoryBreakdown.map((c) => {
                          const meta = getCategoryMeta(c.category);
                          return (
                            <div key={c.category} className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-[#16191E] tabular-nums">
                              <span className="flex-1 font-medium">{meta.label}</span>
                              <span className="text-neutral-500">{c.percentage}%</span>
                              <span className="font-semibold text-right min-w-[80px]">{formatCurrency(c.amount, currency)}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div>
                    <h4 className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-2">Export</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleExport('pdf')}
                        disabled={!!isExporting}
                        className="p-2 rounded-md border border-neutral-200 dark:border-neutral-750 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-60 font-medium flex items-center justify-center gap-1.5 transition-colors"
                      >
                        {isExporting === 'pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4 text-neutral-500" />}
                        <span>PDF Document</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExport('excel')}
                        disabled={!!isExporting}
                        className="p-2 rounded-md border border-neutral-200 dark:border-neutral-750 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-60 font-medium flex items-center justify-center gap-1.5 transition-colors"
                      >
                        {isExporting === 'excel' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4 text-emerald-600" />}
                        <span>Excel (.xlsx)</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>

        <div className="px-4 py-3 border-t border-neutral-200 dark:border-neutral-800 flex justify-end bg-neutral-50 dark:bg-neutral-850">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:opacity-90"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
