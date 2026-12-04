import React, { useState, useRef, useEffect } from 'react';
import { CURRENCIES } from '../constants/currencies';
import { validateImportData } from '../utils/validation';
import {
  X,
  Settings,
  Moon,
  Sun,
  Monitor,
  Upload,
  Trash2,
  FileSpreadsheet,
  FileText,
  Database,
  CheckCircle2,
  Wrench,
  Loader2,
} from 'lucide-react';

export const SettingsModal = ({
  isOpen,
  settings,
  onUpdateSettings,
  onExportExcel,
  onExportPDF,
  onExportJSON,
  onImportData,
  onRunMaintenance,
  onRequestClearAll,
  onClose,
}) => {
  const fileInputRef = useRef(null);
  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState('');
  const [importMode, setImportMode] = useState('replace');
  const [isMaintaining, setIsMaintaining] = useState(false);
  const [maintenanceResult, setMaintenanceResult] = useState(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        const validation = validateImportData(parsed);
        if (!validation.isValid) {
          setImportError(validation.message);
          setImportPreview(null);
        } else {
          setImportPreview({
            data: parsed,
            summary: validation.summary,
            fileName: file.name,
          });
        }
      } catch {
        setImportError('Invalid JSON format: Could not parse file.');
        setImportPreview(null);
      }
    };
    reader.readAsText(file);
  };

  const handleExecuteImport = () => {
    if (!importPreview?.data) return;
    onImportData(importPreview.data, importMode);
    setImportPreview(null);
    onClose();
  };

  const handleExecuteMaintenance = async () => {
    if (!onRunMaintenance) return;
    setIsMaintaining(true);
    setMaintenanceResult(null);
    try {
      const res = await onRunMaintenance();
      setMaintenanceResult(res);
    } catch (err) {
      setMaintenanceResult({ error: err.message });
    } finally {
      setIsMaintaining(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in-scale">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="bg-white dark:bg-[#16191E] rounded-lg border border-neutral-200 dark:border-neutral-800 shadow-xl max-w-md w-full max-h-[90vh] flex flex-col text-neutral-900 dark:text-neutral-100 overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-850">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-neutral-500" />
            <h3 id="settings-modal-title" className="text-sm font-semibold">
              Settings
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

        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1 text-xs">
          {/* Theme */}
          <div>
            <label className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-2">
              Appearance
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'light', label: 'Light', icon: <Sun className="w-3.5 h-3.5 text-amber-500" /> },
                { id: 'dark', label: 'Dark', icon: <Moon className="w-3.5 h-3.5 text-neutral-400" /> },
                { id: 'system', label: 'System', icon: <Monitor className="w-3.5 h-3.5 text-neutral-400" /> },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: t.id })}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-md border font-medium transition-colors ${
                    settings.theme === t.id
                      ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-semibold'
                      : 'border-neutral-200 dark:border-neutral-750 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Currency */}
          <div>
            <label htmlFor="settings-currency" className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-2">
              Currency
            </label>
            <select
              id="settings-currency"
              value={settings.currency || 'INR'}
              onChange={(e) => onUpdateSettings({ currency: e.target.value })}
              className="w-full p-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:border-emerald-600 focus:outline-none"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol} — {c.label}
                </option>
              ))}
            </select>
          </div>

          {/* Export Reports */}
          <div>
            <label className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-2">
              Monthly Exports
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportExcel}
                className="p-2 rounded-md border border-neutral-200 dark:border-neutral-750 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 font-medium flex items-center justify-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>Excel (.xlsx)</span>
              </button>

              <button
                type="button"
                onClick={onExportPDF}
                className="p-2 rounded-md border border-neutral-200 dark:border-neutral-750 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 font-medium flex items-center justify-center gap-1.5"
              >
                <FileText className="w-4 h-4 text-neutral-500" />
                <span>PDF Document</span>
              </button>
            </div>
          </div>

          {/* Database Diagnostics */}
          <div>
            <label className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-2">
              Database Diagnostics
            </label>
            <div className="p-3.5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-850 space-y-2.5">
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Verify database connectivity and inspect stored record counts for your account.
              </p>

              <button
                type="button"
                onClick={handleExecuteMaintenance}
                disabled={isMaintaining}
                className="w-full py-2 px-3 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-md font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                {isMaintaining ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Checking...</span>
                  </>
                ) : (
                  <>
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Run Check</span>
                  </>
                )}
              </button>

              {maintenanceResult && (
                <div className="p-2.5 rounded-md bg-white dark:bg-[#16191E] border border-neutral-200 dark:border-neutral-750 space-y-1 text-[11px]">
                  {maintenanceResult.error ? (
                    <span className="text-red-600 dark:text-red-400 font-medium">
                      {maintenanceResult.error}
                    </span>
                  ) : (
                    <>
                      <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Status: {maintenanceResult.integrityCheck || 'OK'}</span>
                      </div>
                      {maintenanceResult.recordsCount && (
                        <div className="text-neutral-600 dark:text-neutral-300 tabular-nums">
                          {maintenanceResult.recordsCount.expenses} expenses · {maintenanceResult.recordsCount.mealTrackerDays} meal days · {maintenanceResult.recordsCount.payments} payments
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Data Management */}
          <div>
            <label className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-2">
              Data Management
            </label>

            <div className="space-y-2">
              <div className="p-3 rounded-md border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-semibold text-neutral-900 dark:text-white">JSON Backup</h4>
                  <p className="text-[11px] text-neutral-500">Export all records as JSON.</p>
                </div>
                <button
                  type="button"
                  onClick={onExportJSON}
                  className="px-3 py-1.5 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 rounded-md font-medium hover:opacity-90 flex items-center gap-1.5"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>

              <div className="p-3 rounded-md border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-semibold text-neutral-900 dark:text-white">Restore Backup</h4>
                  <p className="text-[11px] text-neutral-500">Import records from a JSON file.</p>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 bg-white dark:bg-neutral-850 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 rounded-md font-medium flex items-center gap-1.5 border border-neutral-300 dark:border-neutral-700"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Select File</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {importError && (
                <p className="text-[11px] text-red-600 dark:text-red-400 px-1">{importError}</p>
              )}

              {importPreview && (
                <div className="p-3 rounded-md bg-neutral-50 dark:bg-neutral-850 border border-neutral-200 dark:border-neutral-750 space-y-2 animate-fade-in-scale">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-neutral-900 dark:text-white truncate">
                      {importPreview.fileName}
                    </span>
                    <span className="text-[11px] text-neutral-500 tabular-nums shrink-0">
                      {importPreview.summary.expensesCount} expenses · {importPreview.summary.recurringItemsCount} templates
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <select
                      aria-label="Import mode"
                      value={importMode}
                      onChange={(e) => setImportMode(e.target.value)}
                      className="px-2 py-1 text-[11px] rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800"
                    >
                      <option value="replace">Replace existing data</option>
                      <option value="merge">Merge with existing</option>
                    </select>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setImportPreview(null)}
                        className="px-2.5 py-1 text-xs text-neutral-600 dark:text-neutral-300 rounded-md border border-neutral-300 dark:border-neutral-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleExecuteImport}
                        className="px-2.5 py-1 text-xs font-semibold bg-emerald-700 text-white rounded-md hover:bg-emerald-800"
                      >
                        Import
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="p-3 rounded-md border border-red-200 dark:border-red-900/50 bg-red-50/30 dark:bg-red-950/15 flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-semibold text-red-700 dark:text-red-400">Clear All Records</h4>
                  <p className="text-[11px] text-neutral-500">Permanently erase all meal and expense records.</p>
                </div>
                <button
                  type="button"
                  onClick={onRequestClearAll}
                  className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md font-medium flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-850 flex items-center justify-between">
          <span className="text-[11px] text-neutral-400 font-medium">Drachma v1.1.0</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:opacity-90"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
