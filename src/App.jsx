import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useToast } from './hooks/useToast';
import { useExpenseTracker } from './hooks/useExpenseTracker';
import { exportMonthToExcel, exportMonthToPDF } from './utils/exportReports';
import { formatMonthTitle } from './utils/dateHelpers';
import { AuthPage } from './components/AuthPage';
import { Header } from './components/Header';
import { SummaryCards } from './components/SummaryCards';
import { SmartQuickInputBar } from './components/SmartQuickInputBar';
import { BudgetingModal } from './components/BudgetingModal';
import { ReceiptLightboxModal } from './components/ReceiptLightboxModal';
import { LunchPaymentModal } from './components/Modals/LunchPaymentModal';
import { BulkMealModal } from './components/Modals/BulkMealModal';
import { EmiPaymentModal } from './components/Modals/EmiPaymentModal';
import { Calendar } from './components/Calendar';
import { DailyPanel } from './components/DailyPanel';
import { MobileQuickEntryView } from './components/MobileQuickEntryView';
import { ExpenseFormModal } from './components/ExpenseFormModal';
import { RecurringItemsPanel } from './components/RecurringItemsPanel';
import { MonthPickerModal } from './components/MonthPickerModal';
import { AnalyticsView } from './components/AnalyticsView';
import { ExpenseListView } from './components/ExpenseListView';
import { SettingsModal } from './components/SettingsModal';
import { ConfirmationModal } from './components/Modals/ConfirmationModal';
import { ToastNotification } from './components/Modals/ToastNotification';
import { UserProfileModal } from './components/UserProfileModal';
import { YearlyReportModal } from './components/YearlyReportModal';
import { TokenReferencePage } from './components/domain/TokenReferencePage';
import { Skeleton } from './components/ui';

function AppInner() {
  const { toasts, addToast, removeToast } = useToast();
  const { isAuthenticated, isLoading: authLoading, logout } = useAuth();

  const {
    isLoaded,
    selectedMonth,
    setSelectedMonth,
    selectedDate,
    setSelectedDate,
    recurringItems,
    mealTracker,
    expenses,
    budgets,
    payments,
    emiPlans,
    emiPayments,
    settings,
    monthlyStats,
    selectedDateStats,
    goToPreviousMonth,
    goToNextMonth,
    goToCurrentMonth,
    toggleMealMark,
    bulkMarkMeals,
    setDayMealNotes,
    addRecurringItem,
    updateRecurringItem,
    toggleRecurringItemActive,
    deleteRecurringItem,
    addExpense,
    updateExpense,
    deleteExpense,
    deleteMultipleExpenses,
    batchUpdateCategory,
    saveBudget,
    markMealsAsPaid,
    deletePayment,
    saveEmiPlan,
    markEmiPaid,
    revertEmiPayment,
    runMaintenance,
    updateSettings,
    exportData,
    importData,
    clearData,
  } = useExpenseTracker(addToast);

  useEffect(() => {
    const handle = () => {
      addToast('Session expired. Please sign in again.', 'error');
      logout();
    };
    window.addEventListener('drachma:unauthorized', handle);
    return () => window.removeEventListener('drachma:unauthorized', handle);
  }, [logout, addToast]);

  const [activeView, setActiveView] = useState('calendar');
  const [isMobileQuickMode, setIsMobileQuickMode] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone;
    const isSmallScreen = window.innerWidth < 640;
    if (isStandalone || isSmallScreen) {
      setIsMobileQuickMode(true);
    }
  }, []);

  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [expenseFormTargetDate, setExpenseFormTargetDate] = useState(null);

  const [isRecurringPanelOpen, setIsRecurringPanelOpen] = useState(false);
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [isMobileDailyModalOpen, setIsMobileDailyModalOpen] = useState(false);
  const [isLunchPaymentModalOpen, setIsLunchPaymentModalOpen] = useState(false);
  const [isBulkMealModalOpen, setIsBulkMealModalOpen] = useState(false);
  const [selectedPaymentItemId, setSelectedPaymentItemId] = useState(null);
  const [isEmiModalOpen, setIsEmiModalOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isYearlyReportOpen, setIsYearlyReportOpen] = useState(false);

  const [lightboxImage, setLightboxImage] = useState(null);

  const [confirmConfig, setConfirmConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Delete',
    isDestructive: true,
    requireTyped: '',
    onConfirm: () => {},
  });

  const [isTokensRoute, setIsTokensRoute] = useState(
    () => typeof window !== 'undefined' && window.location.hash === '#tokens'
  );

  useEffect(() => {
    const onHashChange = () => setIsTokensRoute(window.location.hash === '#tokens');
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (isTokensRoute) {
    return <TokenReferencePage />;
  }

  const handleOpenMarkAsPaid = (recurringItemId = null) => {
    setSelectedPaymentItemId(recurringItemId);
    setIsLunchPaymentModalOpen(true);
  };

  const handleExportExcel = () => {
    try {
      exportMonthToExcel({
        selectedMonth,
        monthlyStats,
        mealTracker,
        expenses,
        recurringItems,
        currency: 'INR',
      });
    } catch (err) {
      console.error('Failed to export Excel:', err);
      addToast('Failed to export Excel report', 'error');
    }
  };

  const handleExportPDF = () => {
    try {
      exportMonthToPDF({
        selectedMonth,
        monthlyStats,
        mealTracker,
        expenses,
        recurringItems,
        currency: 'INR',
      });
    } catch (err) {
      console.error('Failed to export PDF:', err);
      addToast('Failed to export PDF report', 'error');
    }
  };

  const handleOpenAddExpense = (targetDate = null) => {
    setEditingExpense(null);
    setExpenseFormTargetDate(targetDate || selectedDate);
    setIsExpenseModalOpen(true);
  };

  const handleOpenEditExpense = (expense) => {
    setEditingExpense(expense);
    setExpenseFormTargetDate(expense.date);
    setIsExpenseModalOpen(true);
  };

  const handleSaveExpense = (expenseData) => {
    if (editingExpense) {
      updateExpense(editingExpense.id, expenseData);
    } else {
      addExpense(expenseData);
    }
  };

  // Tier 1: Single expense delete — direct with Undo toast (§4)
  const handleDeleteExpenseDirect = (expenseId) => {
    deleteExpense(expenseId);
  };

  // Tier 1: Bulk expense delete — direct with Undo toast (§5.3)
  const handleDeleteMultipleDirect = (expenseIds = []) => {
    deleteMultipleExpenses(expenseIds);
  };

  // Tier 1: Meal template delete — direct or confirmed; keep simple Tier 1 delete
  const handleDeleteRecurringItemDirect = (item) => {
    deleteRecurringItem(item.id);
  };

  // Tier 3: Irreversible bulk clear requires typed "DELETE" (§4 & §5.9)
  const handleClearAllRequest = () => {
    setConfirmConfig({
      isOpen: true,
      title: 'Clear all records',
      message:
        'This permanently erases all logged meals, miscellaneous expenses, budgets, and settlements.',
      confirmText: 'Clear all records',
      isDestructive: true,
      requireTyped: 'DELETE',
      onConfirm: () => {
        clearData();
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        setIsSettingsOpen(false);
      },
    });
  };

  const handleSelectDate = (dateStr) => {
    setSelectedDate(dateStr);
    const dateMonth = dateStr.slice(0, 7);
    if (dateMonth !== selectedMonth) {
      setSelectedMonth(dateMonth);
    }
    if (window.innerWidth < 1280) {
      setIsMobileDailyModalOpen(true);
    }
  };

  const toggleTheme = () => {
    const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
    updateSettings({ theme: nextTheme });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-page p-8">
        <div className="w-full max-w-[400px] space-y-4">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-page p-4 sm:p-8 space-y-6">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  // Mobile Day View
  if (isMobileQuickMode) {
    return (
      <>
        <MobileQuickEntryView
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          dailyStats={selectedDateStats}
          recurringItems={recurringItems}
          currency="INR"
          onToggleMeal={toggleMealMark}
          onAddExpense={addExpense}
          onDeleteExpense={handleDeleteExpenseDirect}
          onSwitchToDashboard={() => setIsMobileQuickMode(false)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenProfile={() => setIsProfileOpen(true)}
          onOpenEmiModal={() => setIsEmiModalOpen(true)}
          theme={settings.theme}
          onToggleTheme={toggleTheme}
        />

        <SettingsModal
          isOpen={isSettingsOpen}
          selectedMonth={selectedMonth}
          settings={settings}
          onUpdateSettings={updateSettings}
          onExportExcel={handleExportExcel}
          onExportPDF={handleExportPDF}
          onExportJSON={exportData}
          onImportData={importData}
          onRunMaintenance={runMaintenance}
          onRequestClearAll={handleClearAllRequest}
          onClose={() => setIsSettingsOpen(false)}
        />

        <UserProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />

        <EmiPaymentModal
          isOpen={isEmiModalOpen}
          emiPlans={emiPlans}
          emiPayments={emiPayments}
          currency="INR"
          onSavePlan={saveEmiPlan}
          onMarkPaid={markEmiPaid}
          onRevertPayment={revertEmiPayment}
          onClose={() => setIsEmiModalOpen(false)}
        />

        <ConfirmationModal
          isOpen={confirmConfig.isOpen}
          title={confirmConfig.title}
          message={confirmConfig.message}
          confirmText={confirmConfig.confirmText}
          isDestructive={confirmConfig.isDestructive}
          requireTyped={confirmConfig.requireTyped}
          onConfirm={confirmConfig.onConfirm}
          onCancel={() => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))}
        />

        <ToastNotification toasts={toasts} onDismiss={removeToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink-primary antialiased">
      <Header
        selectedMonth={selectedMonth}
        onPreviousMonth={goToPreviousMonth}
        onNextMonth={goToNextMonth}
        onCurrentMonth={goToCurrentMonth}
        onOpenMonthPicker={() => setIsMonthPickerOpen(true)}
        onOpenAddExpense={() => handleOpenAddExpense()}
        onOpenRecurringPanel={() => setIsRecurringPanelOpen(true)}
        onOpenMarkAsPaid={(itemId) => handleOpenMarkAsPaid(itemId)}
        onOpenBulkMealModal={() => setIsBulkMealModalOpen(true)}
        onOpenEmiModal={() => setIsEmiModalOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        activeView={activeView}
        setActiveView={setActiveView}
        theme={settings.theme}
        onToggleTheme={toggleTheme}
        onExportJSON={exportData}
        onToggleMobileQuickMode={() => setIsMobileQuickMode(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenYearlyReport={() => setIsYearlyReportOpen(true)}
      />

      <main className="w-full px-4 sm:px-8 py-6 flex-1 flex flex-col gap-6">
        {/* Top row: Month title left, 640px quick entry right (§5.2) */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="shrink-0 pt-2">
            <h1 className="text-title text-ink-primary">{formatMonthTitle(selectedMonth)}</h1>
          </div>

          <SmartQuickInputBar onAddExpense={addExpense} currency="INR" />
        </div>

        <SummaryCards
          stats={monthlyStats}
          currency="INR"
          onOpenBudgetingModal={() => setIsBudgetModalOpen(true)}
        />

        {activeView === 'calendar' && (
          <div className="flex flex-col xl:flex-row gap-6 items-start flex-1 w-full">
            <div className="flex-1 min-w-0 w-full">
              <Calendar
                selectedMonth={selectedMonth}
                selectedDate={selectedDate}
                onSelectDate={handleSelectDate}
                dailyStatsMap={monthlyStats.dailyMap || {}}
                currency="INR"
              />
            </div>

            <div className="hidden xl:block w-[380px] shrink-0 sticky top-20">
              <DailyPanel
                selectedDate={selectedDate}
                dailyStats={selectedDateStats}
                recurringItems={recurringItems}
                currency="INR"
                onToggleMeal={toggleMealMark}
                onOpenBulkMealModal={() => setIsBulkMealModalOpen(true)}
                onOpenAddExpense={(dateStr) => handleOpenAddExpense(dateStr)}
                onEditExpense={handleOpenEditExpense}
                onDeleteExpense={handleDeleteExpenseDirect}
                onSaveNotes={setDayMealNotes}
                onOpenLightbox={(imgSrc) => setLightboxImage(imgSrc)}
              />
            </div>
          </div>
        )}

        {activeView === 'list' && (
          <ExpenseListView
            expenses={expenses}
            selectedMonth={selectedMonth}
            currency="INR"
            onOpenAddExpense={() => handleOpenAddExpense()}
            onEditExpense={handleOpenEditExpense}
            onDeleteExpense={handleDeleteExpenseDirect}
            onDeleteMultipleExpenses={handleDeleteMultipleDirect}
            onBatchUpdateCategory={batchUpdateCategory}
            onExportExcel={handleExportExcel}
            onExportPDF={handleExportPDF}
            onOpenLightbox={(imgSrc) => setLightboxImage(imgSrc)}
            onSelectDate={(dateStr) => {
              setSelectedDate(dateStr);
              setActiveView('calendar');
            }}
          />
        )}

        {activeView === 'analytics' && (
          <AnalyticsView
            monthlyStats={monthlyStats}
            recurringItems={recurringItems}
            currency="INR"
            onExportExcel={handleExportExcel}
            onExportPDF={handleExportPDF}
            onSelectDate={(dateStr) => {
              setSelectedDate(dateStr);
              setActiveView('calendar');
            }}
          />
        )}
      </main>

      {/* Mobile Selected-Day Modal */}
      {isMobileDailyModalOpen && (
        <div
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsMobileDailyModalOpen(false);
          }}
          className="xl:hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--scrim)]"
        >
          <DailyPanel
            selectedDate={selectedDate}
            dailyStats={selectedDateStats}
            recurringItems={recurringItems}
            currency="INR"
            onToggleMeal={toggleMealMark}
            onOpenBulkMealModal={() => setIsBulkMealModalOpen(true)}
            onOpenAddExpense={(dateStr) => handleOpenAddExpense(dateStr)}
            onEditExpense={handleOpenEditExpense}
            onDeleteExpense={handleDeleteExpenseDirect}
            onSaveNotes={setDayMealNotes}
            onOpenLightbox={(imgSrc) => setLightboxImage(imgSrc)}
            onClose={() => setIsMobileDailyModalOpen(false)}
            isModal
          />
        </div>
      )}

      <ExpenseFormModal
        isOpen={isExpenseModalOpen}
        initialDate={expenseFormTargetDate || selectedDate}
        editingExpense={editingExpense}
        currency="INR"
        onSave={handleSaveExpense}
        onClose={() => setIsExpenseModalOpen(false)}
      />

      <BudgetingModal
        isOpen={isBudgetModalOpen}
        selectedMonth={selectedMonth}
        monthlyStats={monthlyStats}
        budgets={budgets}
        currency="INR"
        onSaveBudget={saveBudget}
        onClose={() => setIsBudgetModalOpen(false)}
      />

      <ReceiptLightboxModal
        isOpen={!!lightboxImage}
        imageSrc={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />

      <RecurringItemsPanel
        isOpen={isRecurringPanelOpen}
        recurringItems={recurringItems}
        mealTracker={mealTracker}
        currency="INR"
        onClose={() => setIsRecurringPanelOpen(false)}
        onAdd={addRecurringItem}
        onUpdate={updateRecurringItem}
        onToggleActive={toggleRecurringItemActive}
        onDeleteRequest={handleDeleteRecurringItemDirect}
        onOpenMarkAsPaid={(itemId) => handleOpenMarkAsPaid(itemId)}
      />

      <LunchPaymentModal
        isOpen={isLunchPaymentModalOpen}
        recurringItems={recurringItems}
        mealTracker={mealTracker}
        payments={payments}
        currency="INR"
        defaultItemId={selectedPaymentItemId}
        onClose={() => setIsLunchPaymentModalOpen(false)}
        onMarkAsPaid={markMealsAsPaid}
        onDeletePayment={deletePayment}
      />

      <BulkMealModal
        isOpen={isBulkMealModalOpen}
        recurringItems={recurringItems}
        selectedDate={selectedDate}
        currency="INR"
        onClose={() => setIsBulkMealModalOpen(false)}
        onBulkMark={async (payload) => {
          const res = await bulkMarkMeals(payload);
          addToast(
            payload.action === 'unmark'
              ? `Unmarked meals across ${payload.startDate} to ${payload.endDate}`
              : `Marked meals across ${payload.startDate} to ${payload.endDate}`,
            'success'
          );
          return res;
        }}
      />

      <EmiPaymentModal
        isOpen={isEmiModalOpen}
        emiPlans={emiPlans}
        emiPayments={emiPayments}
        currency="INR"
        onSavePlan={saveEmiPlan}
        onMarkPaid={markEmiPaid}
        onRevertPayment={revertEmiPayment}
        onClose={() => setIsEmiModalOpen(false)}
      />

      <MonthPickerModal
        isOpen={isMonthPickerOpen}
        currentSelectedMonth={selectedMonth}
        onSelectMonth={(newMonthKey) => setSelectedMonth(newMonthKey)}
        onClose={() => setIsMonthPickerOpen(false)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        selectedMonth={selectedMonth}
        settings={settings}
        onUpdateSettings={updateSettings}
        onExportExcel={handleExportExcel}
        onExportPDF={handleExportPDF}
        onExportJSON={exportData}
        onImportData={importData}
        onRunMaintenance={runMaintenance}
        onRequestClearAll={handleClearAllRequest}
        onClose={() => setIsSettingsOpen(false)}
      />

      <UserProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />

      <YearlyReportModal
        isOpen={isYearlyReportOpen}
        onClose={() => setIsYearlyReportOpen(false)}
        currency="INR"
      />

      <ConfirmationModal
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        confirmText={confirmConfig.confirmText}
        isDestructive={confirmConfig.isDestructive}
        requireTyped={confirmConfig.requireTyped}
        onConfirm={confirmConfig.onConfirm}
        onCancel={() => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))}
      />

      <ToastNotification toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
