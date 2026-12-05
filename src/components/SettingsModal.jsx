import React, { useState, useRef } from 'react';
import { validateImportData } from '../utils/validation';
import { formatMonthTitle } from '../utils/dateHelpers';
import { Moon, Sun, Monitor } from 'lucide-react';
import { Modal, Button, SegmentedControl, Select } from './ui';
import { SettingRow, ExportButtonPair } from './domain/MealDot';

export const SettingsModal = ({
  isOpen,
  selectedMonth,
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
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isMaintaining, setIsMaintaining] = useState(false);
  const [maintenanceResult, setMaintenanceResult] = useState(null);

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

  const periodLabel = selectedMonth ? formatMonthTitle(selectedMonth) : 'Current month';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Settings"
      size="sm"
      showCloseX={false}
      footerLeft="Drachma v1.1.0"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Group 1: Preferences */}
        <section className="space-y-2">
          <h3 className="text-body font-semibold text-ink-primary">Preferences</h3>
          <div className="bg-sunken rounded-lg px-4 py-1 divide-y divide-hairline">
            <SettingRow
              title="Appearance"
              description="Applies immediately"
              action={
                <SegmentedControl
                  ariaLabel="Appearance theme"
                  value={settings.theme || 'light'}
                  onChange={(theme) => onUpdateSettings({ theme })}
                  options={[
                    { value: 'light', label: 'Light', icon: Sun },
                    { value: 'dark', label: 'Dark', icon: Moon },
                    { value: 'system', label: 'System', icon: Monitor },
                  ]}
                />
              }
            />
          </div>
        </section>

        {/* Group 2: Data */}
        <section className="space-y-2">
          <h3 className="text-body font-semibold text-ink-primary">Data</h3>
          <div className="bg-sunken rounded-lg px-4 py-1 divide-y divide-hairline">
            <SettingRow
              title={`Export ${periodLabel}`}
              description="Download spreadsheet or report"
              action={
                <ExportButtonPair
                  onExportExcel={onExportExcel}
                  onExportPDF={onExportPDF}
                />
              }
            />

            <SettingRow
              title="Download JSON"
              description="Full backup of meals and expenses"
              action={
                <Button variant="secondary" size="sm" onClick={onExportJSON}>
                  Download JSON
                </Button>
              }
            />

            <SettingRow
              title="Restore backup"
              description="Import from a JSON backup file"
              action={
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose file
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </>
              }
            />
          </div>

          {importError && (
            <p className="text-label text-danger pt-1" role="alert">
              {importError}
            </p>
          )}

          {importPreview && (
            <div className="p-4 rounded-lg bg-sunken space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-body text-ink-primary truncate">
                  {importPreview.fileName}
                </span>
                <span className="text-label text-ink-secondary tabular-nums shrink-0">
                  {importPreview.summary.expensesCount} expenses ·{' '}
                  {importPreview.summary.recurringItemsCount} templates
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="w-48">
                  <Select
                    aria-label="Import mode"
                    value={importMode}
                    onChange={(e) => setImportMode(e.target.value)}
                  >
                    <option value="replace">Replace existing data</option>
                    <option value="merge">Merge with existing</option>
                  </Select>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setImportPreview(null)}
                  >
                    Cancel
                  </Button>
                  <Button variant="primary" size="sm" onClick={handleExecuteImport}>
                    Import
                  </Button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Group 3: Danger zone */}
        <section className="space-y-2">
          <h3 className="text-body font-semibold text-danger">Danger zone</h3>
          <div className="bg-danger-tint rounded-lg px-4 py-1">
            <SettingRow
              title="Clear all records"
              description="Permanently delete all meals, expenses, and budgets"
              action={
                <Button variant="danger" size="sm" onClick={onRequestClearAll}>
                  Clear all records
                </Button>
              }
            />
          </div>
        </section>

        {/* Hidden Advanced link (§5.9) */}
        <div className="pt-1 space-y-2">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="min-h-[44px] sm:min-h-0 inline-flex items-center text-sub font-medium text-ink-secondary hover:text-ink-primary transition-colors"
          >
            {showAdvanced ? 'Hide advanced' : 'Advanced'}
          </button>

          {showAdvanced && (
            <div className="p-4 rounded-lg bg-sunken space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div>
                  <div className="text-sub font-medium text-ink-primary">Database check</div>
                  <div className="text-label text-ink-secondary">
                    Verify database connectivity and stored record counts
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={isMaintaining}
                  onClick={handleExecuteMaintenance}
                >
                  Run check
                </Button>
              </div>

              {maintenanceResult && (
                <div className="text-label tabular-nums">
                  {maintenanceResult.error ? (
                    <span className="text-danger">{maintenanceResult.error}</span>
                  ) : (
                    <span className="text-ink-secondary">
                      Status: {maintenanceResult.integrityCheck || 'OK'} ·{' '}
                      {maintenanceResult.recordsCount?.expenses ?? 0} expenses ·{' '}
                      {maintenanceResult.recordsCount?.mealTrackerDays ?? 0} meal days
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
