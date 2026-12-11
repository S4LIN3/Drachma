import crypto from 'crypto';
import { db, formatDateStr, safeJsonParse } from './db.js';
import { extractUserFromRequest } from './auth.js';

const EXPO_TO_DRACHMA_CATEGORY = {
  Meals: 'food',
  Groceries: 'household',
  'Coffee & Snacks': 'food',
  'Food & Dining': 'food',
  'Bills & Utilities': 'bills',
  'Travel & Fuel': 'transportation',
  Shopping: 'shopping',
  Health: 'personal',
  Entertainment: 'entertainment',
  'EMI & Loans': 'bills',
  Education: 'other',
  Other: 'other',
};

const DRACHMA_TO_EXPO_CATEGORY = {
  food: 'Food & Dining',
  transportation: 'Travel & Fuel',
  shopping: 'Shopping',
  bills: 'Bills & Utilities',
  entertainment: 'Entertainment',
  personal: 'Health',
  household: 'Groceries',
  other: 'Other',
};

function mapExpoCategoryToDrachma(cat) {
  if (!cat) return 'other';
  if (DRACHMA_TO_EXPO_CATEGORY[cat]) return cat;
  return EXPO_TO_DRACHMA_CATEGORY[cat] || 'other';
}

function mapDrachmaCategoryToExpo(cat) {
  return DRACHMA_TO_EXPO_CATEGORY[cat] || 'Other';
}

function timingSafeTokenEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function authenticateSyncRequest(req, accountEmail) {
  const authHeader = req.headers['authorization'] || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!bearer) return null;

  // 1. Check dedicated DRACHMA_SYNC_TOKEN if configured
  const syncToken = process.env.DRACHMA_SYNC_TOKEN?.trim();
  if (syncToken && timingSafeTokenEqual(bearer, syncToken)) {
    if (!accountEmail) return null;
    const userRes = await db.execute({
      sql: 'SELECT id, email, name FROM users WHERE LOWER(email) = LOWER(?)',
      args: [accountEmail],
    });
    const row = userRes.rows[0];
    if (!row) return null;
    return { userId: String(row.id), email: String(row.email), name: String(row.name) };
  }

  // 2. Fallback: validate Drachma JWT
  const jwtUser = extractUserFromRequest(req);
  if (!jwtUser || !jwtUser.userId) return null;
  if (accountEmail && jwtUser.email && jwtUser.email.toLowerCase() !== accountEmail.toLowerCase()) {
    return null;
  }
  return { userId: String(jwtUser.userId), email: String(jwtUser.email || ''), name: String(jwtUser.name || '') };
}

async function applyMutation(userId, mutation, serverTime) {
  const { entityType, entityId, operation, payload } = mutation || {};
  if (!entityType || !entityId) return;

  const p = payload && typeof payload === 'object' ? payload : null;

  if (operation === 'delete') {
    switch (entityType) {
      case 'meal_template':
        await db.execute({ sql: 'DELETE FROM recurring_items WHERE id = ? AND user_id = ?', args: [entityId, userId] });
        break;
      case 'meal_log': {
        // entityId may be `${date}:${template_id}` or payload may have date & template_id
        const date = formatDateStr(p?.date || '');
        const templateId = p?.template_id;
        if (date && templateId) {
          const rowRes = await db.execute({
            sql: 'SELECT * FROM meal_tracker WHERE date = ? AND user_id = ?',
            args: [date, userId],
          });
          const row = rowRes.rows[0];
          if (row) {
            const marks = safeJsonParse(row.meals_marked, {});
            delete marks[templateId];
            const hasAny = Object.values(marks).some(Boolean);
            if (!hasAny && !row.notes) {
              await db.execute({ sql: 'DELETE FROM meal_tracker WHERE id = ? AND user_id = ?', args: [row.id, userId] });
            } else {
              await db.execute({
                sql: 'UPDATE meal_tracker SET meals_marked = ?, updated_at = ? WHERE id = ? AND user_id = ?',
                args: [JSON.stringify(marks), serverTime, row.id, userId],
              });
            }
          }
        }
        break;
      }
      case 'meal_note': {
        const date = formatDateStr(p?.date || '');
        if (date) {
          const rowRes = await db.execute({
            sql: 'SELECT * FROM meal_tracker WHERE date = ? AND user_id = ?',
            args: [date, userId],
          });
          const row = rowRes.rows[0];
          if (row) {
            const marks = safeJsonParse(row.meals_marked, {});
            const hasAny = Object.values(marks).some(Boolean);
            if (!hasAny) {
              await db.execute({ sql: 'DELETE FROM meal_tracker WHERE id = ? AND user_id = ?', args: [row.id, userId] });
            } else {
              await db.execute({
                sql: 'UPDATE meal_tracker SET notes = ?, updated_at = ? WHERE id = ? AND user_id = ?',
                args: ['', serverTime, row.id, userId],
              });
            }
          }
        }
        break;
      }
      case 'meal_settlement':
        await db.execute({ sql: 'DELETE FROM payments WHERE id = ? AND user_id = ?', args: [entityId, userId] });
        break;
      case 'expense':
        await db.execute({ sql: 'DELETE FROM expenses WHERE id = ? AND user_id = ?', args: [entityId, userId] });
        break;
      case 'emi_plan':
        await db.execute({ sql: 'DELETE FROM emi_payments WHERE emi_plan_id = ? AND user_id = ?', args: [entityId, userId] });
        await db.execute({ sql: 'DELETE FROM emi_plans WHERE id = ? AND user_id = ?', args: [entityId, userId] });
        break;
      case 'emi_installment':
        await db.execute({ sql: 'DELETE FROM emi_payments WHERE id = ? AND user_id = ?', args: [entityId, userId] });
        break;
      case 'budget':
        await db.execute({ sql: 'DELETE FROM budgets WHERE id = ? AND user_id = ?', args: [entityId, userId] });
        break;
      default:
        break;
    }
    return;
  }

  if (operation !== 'upsert' || !p) return;

  switch (entityType) {
    case 'settings': {
      const currency = String(p.currency_code || 'INR');
      const updatedAt = p.updated_at || serverTime;
      const existing = await db.execute({
        sql: 'SELECT key FROM settings WHERE key = ? AND user_id = ?',
        args: ['currency', userId],
      });
      if (existing.rows.length > 0) {
        await db.execute({
          sql: 'UPDATE settings SET value = ?, updated_at = ? WHERE key = ? AND user_id = ?',
          args: [JSON.stringify(currency), updatedAt, 'currency', userId],
        });
      } else {
        await db.execute({
          sql: 'INSERT INTO settings (key, value, updated_at, user_id) VALUES (?, ?, ?, ?)',
          args: ['currency', JSON.stringify(currency), updatedAt, userId],
        });
      }
      break;
    }

    case 'meal_template': {
      const id = String(p.id || entityId);
      const name = String(p.name || 'Meal');
      const price = Number(p.price) || 0;
      const isActive = p.is_active === 0 || p.is_active === false ? 0 : 1;
      const createdAt = p.created_at || serverTime;
      const updatedAt = p.updated_at || serverTime;

      const existing = await db.execute({
        sql: 'SELECT id FROM recurring_items WHERE id = ? AND user_id = ?',
        args: [id, userId],
      });
      if (existing.rows.length > 0) {
        await db.execute({
          sql: 'UPDATE recurring_items SET name = ?, price_per_occurrence = ?, is_active = ?, updated_at = ? WHERE id = ? AND user_id = ?',
          args: [name, price, isActive, updatedAt, id, userId],
        });
      } else {
        await db.execute({
          sql: `INSERT INTO recurring_items (id, name, price_per_occurrence, frequency, start_date, end_date, is_active, icon, description, price_history, created_at, updated_at, user_id)
                VALUES (?, ?, ?, 'daily', ?, NULL, ?, '🍽️', '', ?, ?, ?, ?)`,
          args: [id, name, price, serverTime.slice(0, 10), isActive, JSON.stringify([{ effectiveFrom: serverTime.slice(0, 10), price }]), createdAt, updatedAt, userId],
        });
      }
      break;
    }

    case 'meal_log': {
      const date = formatDateStr(p.date);
      const templateId = String(p.template_id || '');
      if (!date || !templateId) break;
      const month = date.slice(0, 7);
      const updatedAt = p.updated_at || serverTime;
      const createdAt = p.created_at || serverTime;

      const existingRes = await db.execute({
        sql: 'SELECT * FROM meal_tracker WHERE date = ? AND user_id = ?',
        args: [date, userId],
      });
      const existing = existingRes.rows[0];
      if (existing) {
        const marks = safeJsonParse(existing.meals_marked, {});
        const paid = safeJsonParse(existing.meals_paid, {});
        marks[templateId] = true;
        if (p.is_settled) {
          paid[templateId] = { paid: true, paymentId: p.settlement_id || null };
        }
        await db.execute({
          sql: 'UPDATE meal_tracker SET meals_marked = ?, meals_paid = ?, updated_at = ? WHERE id = ? AND user_id = ?',
          args: [JSON.stringify(marks), JSON.stringify(paid), updatedAt, existing.id, userId],
        });
      } else {
        const marks = { [templateId]: true };
        const paid = p.is_settled ? { [templateId]: { paid: true, paymentId: p.settlement_id || null } } : {};
        await db.execute({
          sql: `INSERT INTO meal_tracker (id, date, month, meals_marked, meals_paid, notes, created_at, updated_at, user_id)
                VALUES (?, ?, ?, ?, ?, '', ?, ?, ?)`,
          args: [`meal-track-${date}-${crypto.randomUUID().slice(0, 8)}`, date, month, JSON.stringify(marks), JSON.stringify(paid), createdAt, updatedAt, userId],
        });
      }
      break;
    }

    case 'meal_note': {
      const date = formatDateStr(p.date);
      if (!date) break;
      const month = date.slice(0, 7);
      const note = String(p.note || '');
      const updatedAt = p.updated_at || serverTime;
      const createdAt = p.created_at || serverTime;

      const existingRes = await db.execute({
        sql: 'SELECT * FROM meal_tracker WHERE date = ? AND user_id = ?',
        args: [date, userId],
      });
      const existing = existingRes.rows[0];
      if (existing) {
        await db.execute({
          sql: 'UPDATE meal_tracker SET notes = ?, updated_at = ? WHERE id = ? AND user_id = ?',
          args: [note, updatedAt, existing.id, userId],
        });
      } else {
        await db.execute({
          sql: `INSERT INTO meal_tracker (id, date, month, meals_marked, meals_paid, notes, created_at, updated_at, user_id)
                VALUES (?, ?, ?, '{}', '{}', ?, ?, ?, ?)`,
          args: [`meal-track-${date}-${crypto.randomUUID().slice(0, 8)}`, date, month, note, createdAt, updatedAt, userId],
        });
      }
      break;
    }

    case 'meal_settlement': {
      const id = String(p.id || entityId);
      const paidTillDate = formatDateStr(p.settled_up_to_date);
      const amount = Number(p.amount) || 0;
      const mealCount = Number(p.meal_count) || 0;
      const note = String(p.note || '');
      const settledAt = p.settled_at || serverTime;
      const paymentDate = formatDateStr(settledAt) || serverTime.slice(0, 10);

      const existing = await db.execute({
        sql: 'SELECT id FROM payments WHERE id = ? AND user_id = ?',
        args: [id, userId],
      });
      if (existing.rows.length > 0) {
        await db.execute({
          sql: 'UPDATE payments SET paid_till_date = ?, meal_count = ?, total_amount = ?, payment_date = ?, notes = ?, updated_at = ? WHERE id = ? AND user_id = ?',
          args: [paidTillDate, mealCount, amount, paymentDate, note, serverTime, id, userId],
        });
      } else {
        await db.execute({
          sql: `INSERT INTO payments (id, recurring_item_id, start_date, paid_till_date, meal_count, total_amount, payment_date, notes, created_at, updated_at, user_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [id, String(p.template_id || `rec-lunch-${userId}`), paidTillDate, paidTillDate, mealCount, amount, paymentDate, note, settledAt, serverTime, userId],
        });
      }
      break;
    }

    case 'expense': {
      const id = String(p.id || entityId);
      const date = formatDateStr(p.date) || serverTime.slice(0, 10);
      const month = date.slice(0, 7);
      const description = String(p.title || 'Expense');
      const amount = Number(p.amount) || 0;
      const category = mapExpoCategoryToDrachma(p.category);
      const notes = String(p.note || '');
      const attachment = String(p.receipt_uri || '');
      const createdAt = p.created_at || serverTime;
      const updatedAt = p.updated_at || serverTime;

      const existing = await db.execute({
        sql: 'SELECT id FROM expenses WHERE id = ? AND user_id = ?',
        args: [id, userId],
      });
      if (existing.rows.length > 0) {
        await db.execute({
          sql: `UPDATE expenses SET date = ?, month = ?, description = ?, category = ?, unit_price = ?, quantity = 1, total_amount = ?, notes = ?, attachment = ?, updated_at = ?
                WHERE id = ? AND user_id = ?`,
          args: [date, month, description, category, amount, amount, notes, attachment, updatedAt, id, userId],
        });
      } else {
        await db.execute({
          sql: `INSERT INTO expenses (id, date, month, description, category, unit_price, quantity, total_amount, notes, attachment, created_at, updated_at, user_id)
                VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`,
          args: [id, date, month, description, category, amount, amount, notes, attachment, createdAt, updatedAt, userId],
        });
      }
      break;
    }

    case 'emi_plan': {
      const id = String(p.id || entityId);
      const name = String(p.title || 'EMI');
      const monthlyAmount = Number(p.monthly_amount) || 0;
      const totalMonths = Number(p.total_installments) || 12;
      const startMonth = formatDateStr(p.start_date).slice(0, 7) || serverTime.slice(0, 7);
      const syncToExpenses = p.sync_to_expenses === 0 ? 0 : 1;
      const createdAt = p.created_at || serverTime;
      const updatedAt = p.updated_at || serverTime;

      const existing = await db.execute({
        sql: 'SELECT id FROM emi_plans WHERE id = ? AND user_id = ?',
        args: [id, userId],
      });
      if (existing.rows.length > 0) {
        await db.execute({
          sql: 'UPDATE emi_plans SET name = ?, monthly_amount = ?, total_months = ?, start_month = ?, sync_to_expenses = ?, updated_at = ? WHERE id = ? AND user_id = ?',
          args: [name, monthlyAmount, totalMonths, startMonth, syncToExpenses, updatedAt, id, userId],
        });
      } else {
        await db.execute({
          sql: `INSERT INTO emi_plans (id, name, monthly_amount, total_months, start_month, sync_to_expenses, created_at, updated_at, user_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [id, name, monthlyAmount, totalMonths, startMonth, syncToExpenses, createdAt, updatedAt, userId],
        });
      }
      break;
    }

    case 'emi_installment': {
      if (!p.is_paid) break;
      const id = String(p.id || entityId);
      const emiPlanId = String(p.plan_id || '');
      const installmentNumber = Number(p.installment_number) || 1;
      const dueMonth = formatDateStr(p.due_date).slice(0, 7) || serverTime.slice(0, 7);
      const amount = Number(p.amount) || 0;
      const paidDate = formatDateStr(p.paid_at) || serverTime.slice(0, 10);
      const expenseId = String(p.synced_expense_id || '');
      const createdAt = p.created_at || serverTime;
      const updatedAt = p.updated_at || serverTime;

      const existing = await db.execute({
        sql: 'SELECT id FROM emi_payments WHERE id = ? AND user_id = ?',
        args: [id, userId],
      });
      if (existing.rows.length > 0) {
        await db.execute({
          sql: 'UPDATE emi_payments SET amount = ?, paid_date = ?, expense_id = ?, updated_at = ? WHERE id = ? AND user_id = ?',
          args: [amount, paidDate, expenseId, updatedAt, id, userId],
        });
      } else {
        await db.execute({
          sql: `INSERT INTO emi_payments (id, emi_plan_id, installment_number, due_month, amount, paid_date, expense_id, notes, created_at, updated_at, user_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?)`,
          args: [id, emiPlanId, installmentNumber, dueMonth, amount, paidDate, expenseId, createdAt, updatedAt, userId],
        });
      }
      break;
    }

    case 'budget': {
      const id = String(p.id || entityId);
      const month = String(p.month_key || serverTime.slice(0, 7)).slice(0, 7);
      const category = mapExpoCategoryToDrachma(p.category);
      const amount = Number(p.amount) || 0;
      const createdAt = p.created_at || serverTime;
      const updatedAt = p.updated_at || serverTime;

      const existing = await db.execute({
        sql: 'SELECT id FROM budgets WHERE id = ? AND user_id = ?',
        args: [id, userId],
      });
      if (existing.rows.length > 0) {
        await db.execute({
          sql: 'UPDATE budgets SET month = ?, category = ?, amount = ?, updated_at = ? WHERE id = ? AND user_id = ?',
          args: [month, category, amount, updatedAt, id, userId],
        });
      } else {
        await db.execute({
          sql: `INSERT INTO budgets (id, month, category, amount, created_at, updated_at, user_id)
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
          args: [id, month, category, amount, createdAt, updatedAt, userId],
        });
      }
      break;
    }

    default:
      break;
  }
}

async function queryRemoteChanges(userId, lastPulledAt) {
  const changes = [];
  const since = lastPulledAt ? String(lastPulledAt) : null;
  const isAfter = (ts) => !since || !ts || String(ts) > since;

  const [setRes, recRes, mealRes, expRes, payRes, emiPlanRes, emiPayRes, budgetRes] = await Promise.all([
    db.execute({ sql: 'SELECT * FROM settings WHERE user_id = ?', args: [userId] }),
    db.execute({ sql: 'SELECT * FROM recurring_items WHERE user_id = ?', args: [userId] }),
    db.execute({ sql: 'SELECT * FROM meal_tracker WHERE user_id = ? ORDER BY date ASC', args: [userId] }),
    db.execute({ sql: 'SELECT * FROM expenses WHERE user_id = ? ORDER BY date DESC', args: [userId] }),
    db.execute({ sql: 'SELECT * FROM payments WHERE user_id = ? ORDER BY payment_date DESC', args: [userId] }),
    db.execute({ sql: 'SELECT * FROM emi_plans WHERE user_id = ?', args: [userId] }),
    db.execute({ sql: 'SELECT * FROM emi_payments WHERE user_id = ?', args: [userId] }),
    db.execute({ sql: 'SELECT * FROM budgets WHERE user_id = ?', args: [userId] }),
  ]);

  // Settings
  const currencyRow = setRes.rows.find((r) => r.key === 'currency');
  if (currencyRow && isAfter(currencyRow.updated_at)) {
    changes.push({
      entityType: 'settings',
      entityId: userId,
      operation: 'upsert',
      payload: {
        currency_code: safeJsonParse(currencyRow.value, 'INR'),
        monthly_meal_budget: 0,
        updated_at: String(currencyRow.updated_at || ''),
      },
    });
  }

  // Meal templates
  const templateMap = new Map();
  recRes.rows.forEach((r, idx) => {
    templateMap.set(String(r.id), r);
    if (isAfter(r.updated_at)) {
      changes.push({
        entityType: 'meal_template',
        entityId: String(r.id),
        operation: 'upsert',
        payload: {
          id: String(r.id),
          name: String(r.name),
          price: Number(r.price_per_occurrence) || 0,
          sort_order: idx,
          is_active: Number(r.is_active) === 1 || r.is_active === true ? 1 : 0,
          created_at: r.created_at ? String(r.created_at) : null,
          updated_at: r.updated_at ? String(r.updated_at) : null,
        },
      });
    }
  });

  // Meal logs & notes
  for (const m of mealRes.rows) {
    if (!isAfter(m.updated_at)) continue;
    const date = formatDateStr(m.date);
    const marks = safeJsonParse(m.meals_marked, {});
    const paid = safeJsonParse(m.meals_paid, {});

    for (const [templateId, isMarked] of Object.entries(marks)) {
      if (!isMarked) continue;
      const tpl = templateMap.get(templateId);
      const paidInfo = paid[templateId];
      const isSettled = !!(paidInfo?.paid || paidInfo === true);
      const logId = `mlog-${date}-${templateId}`;
      changes.push({
        entityType: 'meal_log',
        entityId: logId,
        operation: 'upsert',
        payload: {
          id: logId,
          date,
          template_id: templateId,
          template_name: tpl ? String(tpl.name) : 'Meal',
          unit_price: tpl ? Number(tpl.price_per_occurrence) || 0 : 0,
          quantity: 1,
          is_settled: isSettled ? 1 : 0,
          settlement_id: paidInfo?.paymentId || null,
          created_at: m.created_at ? String(m.created_at) : null,
          updated_at: m.updated_at ? String(m.updated_at) : null,
        },
      });
    }

    if (m.notes) {
      const noteId = `mnote-${date}`;
      changes.push({
        entityType: 'meal_note',
        entityId: noteId,
        operation: 'upsert',
        payload: {
          id: noteId,
          date,
          note: String(m.notes),
          created_at: m.created_at ? String(m.created_at) : null,
          updated_at: m.updated_at ? String(m.updated_at) : null,
        },
      });
    }
  }

  // Meal settlements
  for (const p of payRes.rows) {
    if (!isAfter(p.updated_at || p.created_at)) continue;
    changes.push({
      entityType: 'meal_settlement',
      entityId: String(p.id),
      operation: 'upsert',
      payload: {
        id: String(p.id),
        settled_up_to_date: formatDateStr(p.paid_till_date),
        amount: Number(p.total_amount) || 0,
        meal_count: Number(p.meal_count) || 0,
        note: p.notes ? String(p.notes) : null,
        settled_at: String(p.payment_date || p.created_at || ''),
      },
    });
  }

  // Expenses
  for (const e of expRes.rows) {
    if (!isAfter(e.updated_at)) continue;
    changes.push({
      entityType: 'expense',
      entityId: String(e.id),
      operation: 'upsert',
      payload: {
        id: String(e.id),
        date: formatDateStr(e.date),
        title: String(e.description || 'Expense'),
        amount: Number(e.total_amount) || 0,
        category: mapDrachmaCategoryToExpo(e.category),
        note: e.notes ? String(e.notes) : null,
        receipt_uri: e.attachment ? String(e.attachment) : null,
        emi_installment_id: null,
        created_at: e.created_at ? String(e.created_at) : null,
        updated_at: e.updated_at ? String(e.updated_at) : null,
      },
    });
  }

  // EMI plans
  for (const plan of emiPlanRes.rows) {
    if (!isAfter(plan.updated_at)) continue;
    changes.push({
      entityType: 'emi_plan',
      entityId: String(plan.id),
      operation: 'upsert',
      payload: {
        id: String(plan.id),
        title: String(plan.name),
        lender: null,
        monthly_amount: Number(plan.monthly_amount) || 0,
        total_installments: Number(plan.total_months) || 24,
        start_date: `${String(plan.start_month)}-01`,
        due_day: 5,
        sync_to_expenses: Number(plan.sync_to_expenses) === 1 || plan.sync_to_expenses === true ? 1 : 0,
        is_archived: 0,
        created_at: plan.created_at ? String(plan.created_at) : null,
        updated_at: plan.updated_at ? String(plan.updated_at) : null,
      },
    });
  }

  // EMI installments
  for (const inst of emiPayRes.rows) {
    if (!isAfter(inst.updated_at)) continue;
    changes.push({
      entityType: 'emi_installment',
      entityId: String(inst.id),
      operation: 'upsert',
      payload: {
        id: String(inst.id),
        plan_id: String(inst.emi_plan_id),
        installment_number: Number(inst.installment_number),
        due_date: `${String(inst.due_month)}-05`,
        amount: Number(inst.amount) || 0,
        is_paid: 1,
        paid_at: formatDateStr(inst.paid_date),
        synced_expense_id: inst.expense_id ? String(inst.expense_id) : null,
        created_at: inst.created_at ? String(inst.created_at) : null,
        updated_at: inst.updated_at ? String(inst.updated_at) : null,
      },
    });
  }

  // Budgets
  for (const b of budgetRes.rows) {
    if (!isAfter(b.updated_at)) continue;
    changes.push({
      entityType: 'budget',
      entityId: String(b.id),
      operation: 'upsert',
      payload: {
        id: String(b.id),
        month_key: String(b.month).slice(0, 7),
        category: mapDrachmaCategoryToExpo(b.category),
        amount: Number(b.amount) || 0,
        created_at: b.created_at ? String(b.created_at) : null,
        updated_at: b.updated_at ? String(b.updated_at) : null,
      },
    });
  }

  return changes;
}

export async function handleDrachmaSync(req, res, { parseJsonBody, sendJson, broadcastEvent }) {
  try {
    const body = await parseJsonBody(req);
    const accountEmail = typeof body.account?.email === 'string' ? body.account.email.trim() : '';
    const authUser = await authenticateSyncRequest(req, accountEmail);
    if (!authUser) {
      return sendJson(res, 401, { success: false, error: 'Unauthorized: Invalid sync token or account' });
    }

    const serverTime = new Date().toISOString();
    const mutations = Array.isArray(body.mutations) ? body.mutations : [];
    const lastPulledAt = typeof body.lastPulledAt === 'string' ? body.lastPulledAt : null;

    for (const mutation of mutations) {
      await applyMutation(authUser.userId, mutation, serverTime);
    }

    const changes = await queryRemoteChanges(authUser.userId, lastPulledAt);

    if (mutations.length > 0 && broadcastEvent) {
      broadcastEvent(authUser.userId, 'SYNC_COMPLETED', { pushedCount: mutations.length });
    }

    return sendJson(res, 200, {
      serverTime,
      changes,
    });
  } catch (err) {
    if (err.message === 'PAYLOAD_TOO_LARGE') return sendJson(res, 413, { success: false, error: 'Payload too large' });
    if (err.message === 'INVALID_JSON') return sendJson(res, 400, { success: false, error: 'Malformed JSON payload' });
    console.error('Error in /drachma/sync:', err);
    return sendJson(res, 500, { success: false, error: 'Sync failed' });
  }
}
