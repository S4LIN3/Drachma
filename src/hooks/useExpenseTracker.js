import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { loadStoredData, saveStoredData, clearAllData, exportDataAsJSON } from '../utils/storage';
import { getCurrentMonthKey, getAdjacentMonthKey, getTodayDateStr, normalizeDateStr } from '../utils/dateHelpers';
import { calculateMonthlyTotals, calculateDailyTotals } from '../utils/calculations';
import { 
  fetchDbData, 
  dbToggleMeal, 
  dbBulkMarkMeals,
  dbSaveMealNotes, 
  dbSaveExpense, 
  dbDeleteExpense, 
  dbSaveRecurringItem, 
  dbToggleRecurringActive, 
  dbDeleteRecurringItem, 
  dbSaveSettings, 
  dbSaveBudget,
  dbDeleteBudget,
  dbMarkMealsAsPaid,
  dbDeletePayment,
  dbSaveEmiPlan,
  dbMarkEmiPaid,
  dbDeleteEmiPayment,
  dbRunMaintenance,
  dbClearAll, 
  subscribeToDbSync 
} from '../utils/dbApi';

export const useExpenseTracker = (addToast) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [selectedDate, setSelectedDate] = useState(getTodayDateStr());
  const [recurringItems, setRecurringItems] = useState([]);
  const [mealTracker, setMealTracker] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [payments, setPayments] = useState([]);
  const [emiPlans, setEmiPlans] = useState([]);
  const [emiPayments, setEmiPayments] = useState([]);
  const [settings, setSettings] = useState({
    theme: 'light',
    currency: 'INR',
    notificationsEnabled: true,
  });

  const activeMutationsRef = useRef(0);
  const mutationVersionRef = useRef(0);

  // Reload data from Database helper
  const reloadFromDb = useCallback(async () => {
    if (activeMutationsRef.current > 0) return;
    const startVersion = mutationVersionRef.current;
    try {
      const dbData = await fetchDbData();
      if (activeMutationsRef.current > 0 || mutationVersionRef.current !== startVersion) {
        return;
      }
      if (dbData) {
        if (Array.isArray(dbData.recurringItems)) setRecurringItems(dbData.recurringItems);
        if (Array.isArray(dbData.mealTracker)) {
          setMealTracker(dbData.mealTracker.map(m => ({
            ...m,
            date: normalizeDateStr(m.date),
            month: (m.month && String(m.month).slice(0, 7)) || normalizeDateStr(m.date).slice(0, 7),
          })));
        }
        if (Array.isArray(dbData.expenses)) {
          setExpenses(dbData.expenses.map(e => ({
            ...e,
            date: normalizeDateStr(e.date),
            month: (e.month && String(e.month).slice(0, 7)) || normalizeDateStr(e.date).slice(0, 7),
          })));
        }
        if (Array.isArray(dbData.budgets)) setBudgets(dbData.budgets);
        if (Array.isArray(dbData.payments)) setPayments(dbData.payments);
        if (Array.isArray(dbData.emiPlans)) setEmiPlans(dbData.emiPlans);
        if (Array.isArray(dbData.emiPayments)) setEmiPayments(dbData.emiPayments);
        if (dbData.settings && Object.keys(dbData.settings).length > 0) {
          setSettings(prev => ({ ...prev, ...dbData.settings }));
        }
      }
    } catch (err) {
      // Offline fallback: load from localStorage
      console.warn('Backend DB not reachable, using offline cache:', err.message);
      const localData = loadStoredData();
      setRecurringItems(localData.recurringItems || []);
      setMealTracker(localData.mealTracker || []);
      setExpenses(localData.expenses || []);
      if (localData.settings) setSettings(localData.settings);
    }
  }, []);

  // Initial load from SQLite Database + Real-time Sync Subscription & PWA Auto-Refresh
  useEffect(() => {
    let isMounted = true;

    async function init() {
      await reloadFromDb();
      if (isMounted) setIsLoaded(true);
    }

    init();

    // Subscribe to Real-Time SSE Server updates and BroadcastChannel
    const unsubscribe = subscribeToDbSync(() => {
      reloadFromDb();
    });

    // Auto re-fetch when PWA/app comes to foreground or tab gains focus
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        reloadFromDb();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    // Periodic polling fallback (every 8 seconds when app is active)
    const pollInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        reloadFromDb();
      }
    }, 8000);

    return () => {
      isMounted = false;
      unsubscribe();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      clearInterval(pollInterval);
    };
  }, [reloadFromDb]);

  // Sync theme changes with DOM
  useEffect(() => {
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (settings.theme === 'light') {
      document.documentElement.classList.remove('dark');
    } else if (settings.theme === 'system') {
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, [settings.theme]);

  // Cache latest state in localStorage for offline resilience
  useEffect(() => {
    if (isLoaded) {
      saveStoredData(recurringItems, mealTracker, expenses, settings, selectedMonth);
    }
  }, [recurringItems, mealTracker, expenses, settings, selectedMonth, isLoaded]);

  // Real-time calculated monthly summary
  const monthlyStats = useMemo(() => {
    return calculateMonthlyTotals(selectedMonth, mealTracker, expenses, recurringItems, budgets);
  }, [selectedMonth, mealTracker, expenses, recurringItems, budgets]);

  // Real-time calculated selected date details
  const selectedDateStats = useMemo(() => {
    return calculateDailyTotals(selectedDate, mealTracker, expenses, recurringItems);
  }, [selectedDate, mealTracker, expenses, recurringItems]);

  // Navigation handlers
  const goToPreviousMonth = useCallback(() => {
    setSelectedMonth(prev => getAdjacentMonthKey(prev, -1));
  }, []);

  const goToNextMonth = useCallback(() => {
    setSelectedMonth(prev => getAdjacentMonthKey(prev, 1));
  }, []);

  const goToCurrentMonth = useCallback(() => {
    const cur = getCurrentMonthKey();
    setSelectedMonth(cur);
    setSelectedDate(getTodayDateStr());
  }, []);

  // Meal Tracking (Calendar marking) -> Persisted to DB
  const toggleMealMark = useCallback((dateStr, recurringItemId) => {
    const cleanDate = normalizeDateStr(dateStr);
    const monthKey = cleanDate.slice(0, 7);
    
    // 1. Optimistic UI update
    setMealTracker(prev => {
      const existingIndex = prev.findIndex(entry => normalizeDateStr(entry.date) === cleanDate);
      
      if (existingIndex >= 0) {
        const existing = prev[existingIndex];
        const currentMark = !!existing.mealsMarked?.[recurringItemId];
        const updatedMeals = {
          ...(existing.mealsMarked || {}),
          [recurringItemId]: !currentMark,
        };
        
        const hasAnyMealMarked = Object.values(updatedMeals).some(Boolean);
        if (!hasAnyMealMarked && !existing.notes) {
          return prev.filter((_, idx) => idx !== existingIndex);
        }
        
        const updatedList = [...prev];
        updatedList[existingIndex] = {
          ...existing,
          date: cleanDate,
          month: monthKey,
          mealsMarked: updatedMeals,
          updatedAt: new Date().toISOString(),
        };
        return updatedList;
      } else {
        const newRecord = {
          id: `meal-track-${cleanDate}-${Date.now()}`,
          date: cleanDate,
          month: monthKey,
          mealsMarked: { [recurringItemId]: true },
          notes: '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        return [...prev, newRecord];
      }
    });

    // 2. Persist to DB
    activeMutationsRef.current += 1;
    mutationVersionRef.current += 1;
    dbToggleMeal(cleanDate, recurringItemId)
      .catch(err => {
        console.error('Failed to sync meal toggle to DB:', err);
        reloadFromDb();
      })
      .finally(() => {
        activeMutationsRef.current = Math.max(0, activeMutationsRef.current - 1);
      });
  }, [reloadFromDb]);

  const bulkMarkMeals = useCallback(async ({ startDate, endDate, recurringItemIds, action = 'mark' }) => {
    const cleanStart = normalizeDateStr(startDate);
    const cleanEnd = normalizeDateStr(endDate);
    const markValue = action !== 'unmark';

    const [sy, sm, sd] = cleanStart.split('-').map(Number);
    const [ey, em, ed] = cleanEnd.split('-').map(Number);
    const startUtc = Date.UTC(sy, sm - 1, sd);
    const endUtc = Date.UTC(ey, em - 1, ed);
    const dayCount = Math.round((endUtc - startUtc) / 86400000) + 1;

    const targetDates = [];
    for (let i = 0; i < dayCount; i++) {
      targetDates.push(new Date(startUtc + i * 86400000).toISOString().slice(0, 10));
    }

    // 1. Optimistic UI update
    const now = new Date().toISOString();
    setMealTracker((prev) => {
      const byDate = new Map(prev.map((entry) => [normalizeDateStr(entry.date), entry]));

      for (const dateStr of targetDates) {
        const existing = byDate.get(dateStr);
        if (existing) {
          const updatedMeals = { ...(existing.mealsMarked || {}) };
          for (const id of recurringItemIds) {
            updatedMeals[id] = markValue;
          }
          const hasAnyMealMarked = Object.values(updatedMeals).some(Boolean);
          if (!hasAnyMealMarked && !existing.notes) {
            byDate.delete(dateStr);
          } else {
            byDate.set(dateStr, {
              ...existing,
              date: dateStr,
              month: dateStr.slice(0, 7),
              mealsMarked: updatedMeals,
              updatedAt: now,
            });
          }
        } else if (markValue) {
          const mealsMarked = {};
          for (const id of recurringItemIds) {
            mealsMarked[id] = true;
          }
          byDate.set(dateStr, {
            id: `meal-track-${dateStr}-${Date.now()}`,
            date: dateStr,
            month: dateStr.slice(0, 7),
            mealsMarked,
            notes: '',
            createdAt: now,
            updatedAt: now,
          });
        }
      }

      return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
    });

    // 2. Persist to DB (revert via reloadFromDb on error)
    activeMutationsRef.current += 1;
    mutationVersionRef.current += 1;
    let decremented = false;
    try {
      return await dbBulkMarkMeals({
        startDate: cleanStart,
        endDate: cleanEnd,
        recurringItemIds,
        action: markValue ? 'mark' : 'unmark',
      });
    } catch (err) {
      activeMutationsRef.current = Math.max(0, activeMutationsRef.current - 1);
      decremented = true;
      await reloadFromDb();
      throw err;
    } finally {
      if (!decremented) {
        activeMutationsRef.current = Math.max(0, activeMutationsRef.current - 1);
      }
    }
  }, [reloadFromDb]);

  const setDayMealNotes = useCallback((dateStr, notes) => {
    const cleanDate = normalizeDateStr(dateStr);
    const monthKey = cleanDate.slice(0, 7);
    
    // 1. Optimistic UI update
    setMealTracker(prev => {
      const existingIndex = prev.findIndex(entry => normalizeDateStr(entry.date) === cleanDate);
      if (existingIndex >= 0) {
        const existing = prev[existingIndex];
        const updatedList = [...prev];
        updatedList[existingIndex] = {
          ...existing,
          date: cleanDate,
          month: monthKey,
          notes,
          updatedAt: new Date().toISOString(),
        };
        return updatedList;
      } else if (notes) {
        return [...prev, {
          id: `meal-track-${cleanDate}-${Date.now()}`,
          date: cleanDate,
          month: monthKey,
          mealsMarked: {},
          notes,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }];
      }
      return prev;
    });

    // 2. Persist to DB
    dbSaveMealNotes(cleanDate, notes).catch(err => {
      console.error('Failed to sync notes to DB:', err);
    });
  }, []);

  // Recurring Items CRUD -> Persisted to SQLite DB
  const addRecurringItem = useCallback((itemData) => {
    const newItem = {
      id: `rec-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      name: itemData.name.trim(),
      pricePerOccurrence: Number(itemData.pricePerOccurrence),
      frequency: itemData.frequency || 'daily',
      startDate: itemData.startDate || getTodayDateStr(),
      endDate: itemData.endDate || null,
      isActive: itemData.isActive !== false,
      icon: itemData.icon || '',
      description: itemData.description?.trim() || '',
      priceHistory: [
        { effectiveFrom: itemData.startDate || getTodayDateStr(), price: Number(itemData.pricePerOccurrence) }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setRecurringItems(prev => [...prev, newItem]);
    if (addToast) addToast(`Recurring item "${newItem.name}" saved`, 'success');

    // Persist to DB
    dbSaveRecurringItem(newItem).catch(err => {
      console.error('Failed to save recurring item to DB:', err);
    });

    return newItem;
  }, [addToast]);

  const updateRecurringItem = useCallback((itemId, updatedData) => {
    let savedObj = null;

    setRecurringItems(prev => {
      return prev.map(item => {
        if (item.id !== itemId) return item;
        
        const oldPrice = item.pricePerOccurrence;
        const newPrice = Number(updatedData.pricePerOccurrence);
        let updatedHistory = Array.isArray(item.priceHistory) ? [...item.priceHistory] : [];
        
        if (oldPrice !== newPrice) {
          const effectiveDate = getTodayDateStr();
          const existingHistoryIdx = updatedHistory.findIndex(h => h.effectiveFrom === effectiveDate);
          if (existingHistoryIdx >= 0) {
            updatedHistory[existingHistoryIdx].price = newPrice;
          } else {
            updatedHistory.push({
              effectiveFrom: effectiveDate,
              price: newPrice,
            });
          }
        }

        savedObj = {
          ...item,
          ...updatedData,
          pricePerOccurrence: newPrice,
          priceHistory: updatedHistory,
          updatedAt: new Date().toISOString(),
        };

        return savedObj;
      });
    });

    if (savedObj) {
      dbSaveRecurringItem(savedObj).catch(err => {
        console.error('Failed to update recurring item in DB:', err);
      });
    }

    if (addToast) addToast('Recurring item updated', 'success');
  }, [addToast]);

  const toggleRecurringItemActive = useCallback((itemId) => {
    setRecurringItems(prev => {
      return prev.map(item => {
        if (item.id !== itemId) return item;
        const newActiveState = !item.isActive;
        if (addToast) {
          addToast(`"${item.name}" ${newActiveState ? 'activated' : 'paused'}`, 'info');
        }
        return {
          ...item,
          isActive: newActiveState,
          updatedAt: new Date().toISOString(),
        };
      });
    });

    dbToggleRecurringActive(itemId).catch(err => {
      console.error('Failed to toggle recurring item in DB:', err);
    });
  }, [addToast]);

  const deleteRecurringItem = useCallback((itemId) => {
    const target = recurringItems.find((i) => i.id === itemId);
    const deletedName = target ? target.name : 'Item';
    setRecurringItems((prev) => prev.filter((i) => i.id !== itemId));

    setMealTracker((prev) => {
      return prev
        .map((entry) => {
          if (!entry.mealsMarked || !(itemId in entry.mealsMarked)) return entry;
          const updatedMarks = { ...entry.mealsMarked };
          delete updatedMarks[itemId];
          return {
            ...entry,
            mealsMarked: updatedMarks,
            updatedAt: new Date().toISOString(),
          };
        })
        .filter((entry) => Object.values(entry.mealsMarked).some(Boolean) || !!entry.notes);
    });

    dbDeleteRecurringItem(itemId).catch((err) => {
      console.error('Failed to delete recurring item in DB:', err);
    });

    if (addToast) addToast(`"${deletedName}" deleted`, 'info');
  }, [recurringItems, addToast]);

  // Expenses CRUD -> Persisted to SQLite DB
  const addExpense = useCallback((expenseData) => {
    const unitPrice = Number(expenseData.unitPrice) || 0;
    const quantity = Number(expenseData.quantity) || 1;
    const totalAmount = unitPrice * quantity;
    const dateStr = expenseData.date || getTodayDateStr();
    const monthKey = dateStr.slice(0, 7);

    const newExpense = {
      id: `exp-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      date: dateStr,
      month: monthKey,
      description: expenseData.description.trim(),
      category: expenseData.category || 'other',
      unitPrice,
      quantity,
      totalAmount,
      notes: expenseData.notes?.trim() || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setExpenses(prev => [newExpense, ...prev]);
    if (addToast) addToast(`Added ${newExpense.description} (${unitPrice * quantity})`, 'success');

    // Persist to DB
    dbSaveExpense(newExpense).catch(err => {
      console.error('Failed to save expense to DB:', err);
    });

    return newExpense;
  }, [addToast]);

  const updateExpense = useCallback((expenseId, updatedData) => {
    const unitPrice = Number(updatedData.unitPrice) || 0;
    const quantity = Number(updatedData.quantity) || 1;
    const totalAmount = unitPrice * quantity;
    const dateStr = updatedData.date || getTodayDateStr();
    const monthKey = dateStr.slice(0, 7);

    const updatedExpense = {
      id: expenseId,
      ...updatedData,
      date: dateStr,
      month: monthKey,
      unitPrice,
      quantity,
      totalAmount,
      updatedAt: new Date().toISOString(),
    };

    setExpenses(prev => {
      return prev.map(exp => (exp.id === expenseId ? updatedExpense : exp));
    });

    dbSaveExpense(updatedExpense).catch(err => {
      console.error('Failed to update expense in DB:', err);
    });

    if (addToast) addToast('Expense updated', 'success');
  }, [addToast]);

  const deleteExpense = useCallback((expenseId) => {
    const removedExpense = expenses.find((exp) => exp.id === expenseId) || null;
    setExpenses((prev) => prev.filter((exp) => exp.id !== expenseId));
    dbDeleteExpense(expenseId).catch((err) => {
      console.error('Failed to delete expense in DB:', err);
    });
    if (addToast) {
      addToast('Expense deleted', 'info', {
        duration: 6000,
        actionLabel: removedExpense ? 'Undo' : null,
        onAction: removedExpense
          ? () => {
              setExpenses((prev) => [removedExpense, ...prev]);
              dbSaveExpense(removedExpense).catch((err) => {
                console.error('Failed to restore expense in DB:', err);
              });
            }
          : null,
      });
    }
  }, [expenses, addToast]);

  // Settings & Data Management
  const updateSettings = useCallback((newSettings) => {
    const merged = { ...settings, ...newSettings };
    setSettings(merged);
    dbSaveSettings(merged).catch((err) => {
      console.error('Failed to save settings in DB:', err);
    });
  }, [settings]);

  const exportData = useCallback(() => {
    exportDataAsJSON(recurringItems, mealTracker, expenses, settings);
    if (addToast) addToast('Backup downloaded successfully', 'success');
  }, [recurringItems, mealTracker, expenses, settings, addToast]);

  const importData = useCallback(async (importedJson, mode = 'replace') => {
    try {
      if (mode === 'replace') {
        await dbClearAll();
      }

      for (const item of importedJson.recurringItems || []) {
        await dbSaveRecurringItem(item);
      }
      for (const exp of importedJson.expenses || []) {
        await dbSaveExpense(exp);
      }
      if (importedJson.settings) {
        await dbSaveSettings(importedJson.settings);
      }

      await reloadFromDb();
      if (addToast) addToast('Data imported and synced to database', 'success');
      return true;
    } catch (err) {
      console.error('Import failed:', err);
      if (addToast) addToast('Failed to import data', 'error');
      return false;
    }
  }, [addToast, reloadFromDb]);

  const saveBudget = useCallback((budgetData) => {
    const budgetId = budgetData.id || `bgt-${budgetData.month}-${budgetData.category}`;
    const newBudgetObj = { ...budgetData, id: budgetId, updatedAt: new Date().toISOString() };

    setBudgets((prev) => {
      const idx = prev.findIndex((b) => b.month === budgetData.month && b.category === budgetData.category);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = newBudgetObj;
        return updated;
      }
      return [...prev, newBudgetObj];
    });

    dbSaveBudget(newBudgetObj).catch((err) => console.error('Failed to save budget:', err));
    if (addToast) addToast('Monthly budget goal saved', 'success');
  }, [addToast]);

  const deleteMultipleExpenses = useCallback((expenseIds = []) => {
    if (expenseIds.length === 0) return;
    const removedExpenses = expenses.filter((exp) => expenseIds.includes(exp.id));
    setExpenses((prev) => prev.filter((exp) => !expenseIds.includes(exp.id)));
    for (const id of expenseIds) {
      dbDeleteExpense(id).catch((err) => console.error('Failed to delete expense:', err));
    }
    if (addToast) {
      addToast(`Deleted ${expenseIds.length} ${expenseIds.length === 1 ? 'expense' : 'expenses'}`, 'info', {
        duration: 6000,
        actionLabel: removedExpenses.length > 0 ? 'Undo' : null,
        onAction:
          removedExpenses.length > 0
            ? () => {
                setExpenses((prev) => [...removedExpenses, ...prev]);
                for (const exp of removedExpenses) {
                  dbSaveExpense(exp).catch((err) => console.error('Failed to restore expense:', err));
                }
              }
            : null,
      });
    }
  }, [expenses, addToast]);

  const batchUpdateCategory = useCallback((expenseIds = [], newCategory) => {
    if (expenseIds.length === 0 || !newCategory) return;
    const now = new Date().toISOString();

    setExpenses((prev) =>
      prev.map((exp) => {
        if (!expenseIds.includes(exp.id)) return exp;
        const updated = { ...exp, category: newCategory, updatedAt: now };
        dbSaveExpense(updated).catch((err) => console.error('Failed to batch update category:', err));
        return updated;
      })
    );
    if (addToast) addToast(`Updated category for ${expenseIds.length} items`, 'success');
  }, [addToast]);

  const clearData = useCallback(async () => {
    try {
      await dbClearAll();
      clearAllData();
      setRecurringItems([]);
      setMealTracker([]);
      setExpenses([]);
      setBudgets([]);
      setPayments([]);
      setEmiPayments([]);
      await reloadFromDb();
      if (addToast) addToast('All database records cleared', 'info');
    } catch (err) {
      console.error('Clear data error:', err);
    }
  }, [addToast]);

  const markMealsAsPaid = useCallback(async ({ recurringItemId, paidTillDate, notes }) => {
    try {
      const resData = await dbMarkMealsAsPaid({ recurringItemId, paidTillDate, notes });
      await reloadFromDb();
      if (addToast) {
        addToast(`Payment recorded through ${paidTillDate}`, 'success');
      }
      return resData;
    } catch (err) {
      console.error('Failed to mark meals as paid:', err);
      if (addToast) addToast(err.message || 'Failed to record meal payment', 'error');
      throw err;
    }
  }, [addToast, reloadFromDb]);

  const deletePayment = useCallback(async (paymentId) => {
    try {
      await dbDeletePayment(paymentId);
      await reloadFromDb();
      if (addToast) addToast('Payment record reversed', 'info');
    } catch (err) {
      console.error('Failed to delete payment record:', err);
      if (addToast) addToast('Failed to revert payment', 'error');
    }
  }, [addToast, reloadFromDb]);

  const saveEmiPlan = useCallback(async (planData) => {
    try {
      const saved = await dbSaveEmiPlan(planData);
      await reloadFromDb();
      if (addToast) addToast('EMI schedule updated', 'success');
      return saved;
    } catch (err) {
      console.error('Failed to save EMI plan:', err);
      if (addToast) addToast(err.message || 'Failed to save EMI schedule', 'error');
      throw err;
    }
  }, [addToast, reloadFromDb]);

  const markEmiPaid = useCallback(async ({ emiPlanId, installmentNumber, paidDate, notes }) => {
    try {
      const created = await dbMarkEmiPaid({ emiPlanId, installmentNumber, paidDate, notes });
      await reloadFromDb();
      if (addToast) {
        addToast(`EMI #${installmentNumber} marked paid`, 'success');
      }
      return created;
    } catch (err) {
      console.error('Failed to mark EMI paid:', err);
      if (addToast) addToast(err.message || 'Failed to mark EMI paid', 'error');
      throw err;
    }
  }, [addToast, reloadFromDb]);

  const revertEmiPayment = useCallback(async (paymentId) => {
    try {
      await dbDeleteEmiPayment(paymentId);
      await reloadFromDb();
      if (addToast) addToast('EMI payment reverted', 'info');
    } catch (err) {
      console.error('Failed to revert EMI payment:', err);
      if (addToast) addToast(err.message || 'Failed to revert EMI payment', 'error');
      throw err;
    }
  }, [addToast, reloadFromDb]);

  const runMaintenance = useCallback(async () => {
    try {
      const results = await dbRunMaintenance();
      await reloadFromDb();
      if (addToast) addToast('Database maintenance & integrity check completed', 'success');
      return results;
    } catch (err) {
      console.error('Maintenance execution failed:', err);
      if (addToast) addToast('Failed to run database maintenance', 'error');
      throw err;
    }
  }, [addToast, reloadFromDb]);

  return {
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
  };
};
