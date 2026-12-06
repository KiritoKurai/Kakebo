// Adaptador SQLite: tota la persistència de Kakebo.

import { getDb } from './db';
import {
  Account, Category, Goal, RecurringRule, Settings, ThemeSetting, Transaction, TxType,
} from './types';
import { DEFAULT_ACCOUNTS, DEFAULT_CATEGORIES } from '../lib/seed';
import { todayStr } from '../lib/dates';

const DEFAULT_SETTINGS: Settings = {
  monthStartDay: 1,
  monthlyIncomeCents: null,
  savingsGoalCents: null,
  savingsGoalPct: null,
  theme: 'system',
  onboarded: false,
};

// ---------- settings ----------

export async function getSettings(): Promise<Settings> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  const s = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    if (r.key === 'monthStartDay') s.monthStartDay = parseInt(r.value, 10) || 1;
    else if (r.key === 'monthlyIncomeCents') s.monthlyIncomeCents = r.value === '' ? null : parseInt(r.value, 10);
    else if (r.key === 'savingsGoalCents') s.savingsGoalCents = r.value === '' ? null : parseInt(r.value, 10);
    else if (r.key === 'savingsGoalPct') s.savingsGoalPct = r.value === '' ? null : parseInt(r.value, 10);
    else if (r.key === 'theme') s.theme = r.value as ThemeSetting;
    else if (r.key === 'onboarded') s.onboarded = r.value === '1';
  }
  return s;
}

export async function setSetting(key: keyof Settings, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, value);
}

// ---------- seed inicial ----------

export async function seedIfEmpty(): Promise<void> {
  const db = await getDb();
  const cat = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM categories');
  if ((cat?.n ?? 0) === 0) {
    let order = 0;
    for (const c of DEFAULT_CATEGORIES) {
      await db.runAsync(
        'INSERT INTO categories(name, icon, color, kind, budget_cents, sort_order) VALUES(?,?,?,?,?,?)',
        c.name, c.icon, c.color, c.kind, null, order++,
      );
    }
  }
  const acc = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM accounts');
  if ((acc?.n ?? 0) === 0) {
    for (const a of DEFAULT_ACCOUNTS) {
      await db.runAsync(
        'INSERT INTO accounts(name, kind, color, icon, created_at) VALUES(?,?,?,?,?)',
        a.name, a.kind, a.color, a.icon, new Date().toISOString(),
      );
    }
  }
}

// ---------- mappers ----------

function mapAccount(r: any): Account {
  return { id: r.id, name: r.name, kind: r.kind, color: r.color, icon: r.icon, createdAt: r.created_at };
}
function mapCategory(r: any): Category {
  return {
    id: r.id, name: r.name, icon: r.icon, color: r.color, kind: r.kind,
    budgetCents: r.budget_cents, sortOrder: r.sort_order, archived: !!r.archived,
  };
}
function mapTx(r: any): Transaction {
  return {
    id: r.id, type: r.type, amountCents: r.amount_cents, categoryId: r.category_id,
    accountId: r.account_id, date: r.date, note: r.note ?? '', recurringId: r.recurring_id,
    createdAt: r.created_at,
  };
}
function mapRecurring(r: any): RecurringRule {
  return {
    id: r.id, type: r.type, amountCents: r.amount_cents, categoryId: r.category_id,
    accountId: r.account_id, dayOfMonth: r.day_of_month, note: r.note ?? '',
    active: !!r.active, lastGeneratedDate: r.last_generated_date,
  };
}
function mapGoal(r: any): Goal {
  return {
    id: r.id, name: r.name, targetCents: r.target_cents, savedCents: r.saved_cents,
    deadline: r.deadline, color: r.color, icon: r.icon, createdAt: r.created_at,
    completedAt: r.completed_at,
  };
}

// ---------- comptes ----------

export async function listAccounts(): Promise<Account[]> {
  const db = await getDb();
  return (await db.getAllAsync('SELECT * FROM accounts ORDER BY id')).map(mapAccount);
}

export async function createAccount(a: Omit<Account, 'id' | 'createdAt'>): Promise<number> {
  const db = await getDb();
  const res = await db.runAsync(
    'INSERT INTO accounts(name, kind, color, icon, created_at) VALUES(?,?,?,?,?)',
    a.name, a.kind, a.color, a.icon, new Date().toISOString(),
  );
  return res.lastInsertRowId;
}

export async function updateAccount(a: Account): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE accounts SET name=?, kind=?, color=?, icon=? WHERE id=?', a.name, a.kind, a.color, a.icon, a.id);
}

export async function deleteAccount(id: number): Promise<void> {
  const db = await getDb();
  const other = await db.getFirstAsync<{ id: number }>('SELECT id FROM accounts WHERE id != ? ORDER BY id LIMIT 1', id);
  if (!other) throw new Error('no-altre-compte');
  await db.runAsync('UPDATE transactions SET account_id=? WHERE account_id=?', other.id, id);
  await db.runAsync('DELETE FROM accounts WHERE id=?', id);
}

// ---------- categories ----------

export async function listCategories(includeArchived = false): Promise<Category[]> {
  const db = await getDb();
  const q = includeArchived
    ? 'SELECT * FROM categories ORDER BY sort_order, id'
    : 'SELECT * FROM categories WHERE archived = 0 ORDER BY sort_order, id';
  return (await db.getAllAsync(q)).map(mapCategory);
}

export async function createCategory(c: Omit<Category, 'id' | 'sortOrder' | 'archived'>): Promise<number> {
  const db = await getDb();
  const max = await db.getFirstAsync<{ m: number | null }>('SELECT MAX(sort_order) AS m FROM categories');
  const res = await db.runAsync(
    'INSERT INTO categories(name, icon, color, kind, budget_cents, sort_order) VALUES(?,?,?,?,?,?)',
    c.name, c.icon, c.color, c.kind, c.budgetCents, (max?.m ?? 0) + 1,
  );
  return res.lastInsertRowId;
}

export async function updateCategory(c: Category): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE categories SET name=?, icon=?, color=?, kind=?, budget_cents=?, archived=? WHERE id=?',
    c.name, c.icon, c.color, c.kind, c.budgetCents, c.archived ? 1 : 0, c.id,
  );
}

// ---------- moviments ----------

export async function addTransaction(t: Omit<Transaction, 'id' | 'createdAt'>): Promise<number> {
  const db = await getDb();
  const res = await db.runAsync(
    'INSERT INTO transactions(type, amount_cents, category_id, account_id, date, note, recurring_id, created_at) VALUES(?,?,?,?,?,?,?,?)',
    t.type, t.amountCents, t.categoryId, t.accountId, t.date, t.note, t.recurringId, new Date().toISOString(),
  );
  return res.lastInsertRowId;
}

export async function updateTransaction(t: Transaction): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE transactions SET type=?, amount_cents=?, category_id=?, account_id=?, date=?, note=? WHERE id=?',
    t.type, t.amountCents, t.categoryId, t.accountId, t.date, t.note, t.id,
  );
}

export async function deleteTransaction(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM transactions WHERE id=?', id);
}

export async function txBetween(start: string, end: string): Promise<Transaction[]> {
  const db = await getDb();
  return (
    await db.getAllAsync(
      'SELECT * FROM transactions WHERE date >= ? AND date <= ? ORDER BY date DESC, id DESC',
      start, end,
    )
  ).map(mapTx);
}

export async function allTransactions(): Promise<Transaction[]> {
  const db = await getDb();
  return (await db.getAllAsync('SELECT * FROM transactions ORDER BY date DESC, id DESC')).map(mapTx);
}

// Inserció en bloc (importació d'extractes): tot o res.
export async function addTransactions(list: Array<Omit<Transaction, 'id' | 'createdAt'>>): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    for (const t of list) {
      await db.runAsync(
        'INSERT INTO transactions(type, amount_cents, category_id, account_id, date, note, recurring_id, created_at) VALUES(?,?,?,?,?,?,?,?)',
        t.type, t.amountCents, t.categoryId, t.accountId, t.date, t.note, t.recurringId, now,
      );
    }
  });
  return list.length;
}

// ---------- regles d'importació ----------

export async function getImportRules(): Promise<Record<string, number>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ concept_key: string; category_id: number }>('SELECT * FROM import_rules');
  const out: Record<string, number> = {};
  for (const r of rows) out[r.concept_key] = r.category_id;
  return out;
}

export async function saveImportRules(rules: Record<string, number>): Promise<void> {
  const db = await getDb();
  for (const [k, v] of Object.entries(rules)) {
    await db.runAsync(
      'INSERT INTO import_rules(concept_key, category_id) VALUES(?,?) ON CONFLICT(concept_key) DO UPDATE SET category_id=excluded.category_id',
      k, v,
    );
  }
}

// ---------- fixos (recurrents) ----------

export async function listRecurring(): Promise<RecurringRule[]> {
  const db = await getDb();
  return (await db.getAllAsync('SELECT * FROM recurring ORDER BY day_of_month, id')).map(mapRecurring);
}

export async function upsertRecurring(r: Omit<RecurringRule, 'id'> & { id?: number }): Promise<number> {
  const db = await getDb();
  if (r.id) {
    await db.runAsync(
      'UPDATE recurring SET type=?, amount_cents=?, category_id=?, account_id=?, day_of_month=?, note=?, active=? WHERE id=?',
      r.type, r.amountCents, r.categoryId, r.accountId, r.dayOfMonth, r.note, r.active ? 1 : 0, r.id,
    );
    return r.id;
  }
  const res = await db.runAsync(
    'INSERT INTO recurring(type, amount_cents, category_id, account_id, day_of_month, note, active) VALUES(?,?,?,?,?,?,?)',
    r.type, r.amountCents, r.categoryId, r.accountId, r.dayOfMonth, r.note, r.active ? 1 : 0,
  );
  return res.lastInsertRowId;
}

export async function deleteRecurring(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM recurring WHERE id=?', id);
}

export async function markRecurringGenerated(id: number, date: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE recurring SET last_generated_date=? WHERE id=?', date, id);
}

// ---------- objectius ----------

export async function listGoals(): Promise<Goal[]> {
  const db = await getDb();
  return (await db.getAllAsync('SELECT * FROM goals ORDER BY created_at, id')).map(mapGoal);
}

export async function addGoal(g: Omit<Goal, 'id' | 'createdAt' | 'completedAt' | 'savedCents'>): Promise<number> {
  const db = await getDb();
  const res = await db.runAsync(
    'INSERT INTO goals(name, target_cents, saved_cents, deadline, color, icon, created_at) VALUES(?,?,0,?,?,?,?)',
    g.name, g.targetCents, g.deadline, g.color, g.icon, new Date().toISOString(),
  );
  return res.lastInsertRowId;
}

export async function updateGoal(g: Goal): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE goals SET name=?, target_cents=?, saved_cents=?, deadline=?, color=?, icon=?, completed_at=? WHERE id=?',
    g.name, g.targetCents, g.savedCents, g.deadline, g.color, g.icon, g.completedAt, g.id,
  );
}

export async function deleteGoal(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM goals WHERE id=?', id);
}

// ---------- base d'ingressos mensual ----------

export async function getBasis(periodKey: string): Promise<number | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<{ amount_cents: number }>(
    'SELECT amount_cents FROM monthly_basis WHERE period_key = ?', periodKey,
  );
  return r?.amount_cents ?? null;
}

export async function setBasis(periodKey: string, cents: number): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO monthly_basis(period_key, amount_cents) VALUES(?,?) ON CONFLICT(period_key) DO UPDATE SET amount_cents=excluded.amount_cents',
    periodKey, cents,
  );
}

// ---------- backup ----------

export interface Backup {
  version: 1;
  exportedAt: string;
  settings: Settings;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  recurring: RecurringRule[];
  goals: Goal[];
  basis: Record<string, number>;
  importRules?: Record<string, number>; // afegit a 1.1.0 (opcional per compatibilitat)
}

export async function exportBackup(): Promise<Backup> {
  const db = await getDb();
  const basisRows = await db.getAllAsync<{ period_key: string; amount_cents: number }>('SELECT * FROM monthly_basis');
  const basis: Record<string, number> = {};
  for (const r of basisRows) basis[r.period_key] = r.amount_cents;
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: await getSettings(),
    accounts: await listAccounts(),
    categories: await listCategories(true),
    transactions: await allTransactions(),
    recurring: await listRecurring(),
    goals: await listGoals(),
    basis,
    importRules: await getImportRules(),
  };
}

export async function importBackup(b: Backup): Promise<void> {
  if (!b || b.version !== 1) throw new Error('backup-invàlid');
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.execAsync(
      'DELETE FROM transactions; DELETE FROM recurring; DELETE FROM goals; DELETE FROM categories; DELETE FROM accounts; DELETE FROM monthly_basis; DELETE FROM settings; DELETE FROM import_rules;',
    );
    for (const a of b.accounts) {
      await db.runAsync(
        'INSERT INTO accounts(id, name, kind, color, icon, created_at) VALUES(?,?,?,?,?,?)',
        a.id, a.name, a.kind, a.color, a.icon, a.createdAt,
      );
    }
    for (const c of b.categories) {
      await db.runAsync(
        'INSERT INTO categories(id, name, icon, color, kind, budget_cents, sort_order, archived) VALUES(?,?,?,?,?,?,?,?)',
        c.id, c.name, c.icon, c.color, c.kind, c.budgetCents, c.sortOrder, c.archived ? 1 : 0,
      );
    }
    for (const t of b.transactions) {
      await db.runAsync(
        'INSERT INTO transactions(id, type, amount_cents, category_id, account_id, date, note, recurring_id, created_at) VALUES(?,?,?,?,?,?,?,?,?)',
        t.id, t.type, t.amountCents, t.categoryId, t.accountId, t.date, t.note, t.recurringId, t.createdAt,
      );
    }
    for (const r of b.recurring) {
      await db.runAsync(
        'INSERT INTO recurring(id, type, amount_cents, category_id, account_id, day_of_month, note, active, last_generated_date) VALUES(?,?,?,?,?,?,?,?,?)',
        r.id, r.type, r.amountCents, r.categoryId, r.accountId, r.dayOfMonth, r.note, r.active ? 1 : 0, r.lastGeneratedDate,
      );
    }
    for (const g of b.goals) {
      await db.runAsync(
        'INSERT INTO goals(id, name, target_cents, saved_cents, deadline, color, icon, created_at, completed_at) VALUES(?,?,?,?,?,?,?,?,?)',
        g.id, g.name, g.targetCents, g.savedCents, g.deadline, g.color, g.icon, g.createdAt, g.completedAt,
      );
    }
    for (const [k, v] of Object.entries(b.basis)) {
      await db.runAsync('INSERT INTO monthly_basis(period_key, amount_cents) VALUES(?,?)', k, v);
    }
    for (const [k, v] of Object.entries(b.importRules ?? {})) {
      await db.runAsync('INSERT INTO import_rules(concept_key, category_id) VALUES(?,?)', k, v);
    }
    const s = b.settings;
    const pairs: Array<[keyof Settings, string]> = [
      ['monthStartDay', String(s.monthStartDay ?? 1)],
      ['monthlyIncomeCents', s.monthlyIncomeCents == null ? '' : String(s.monthlyIncomeCents)],
      ['savingsGoalCents', s.savingsGoalCents == null ? '' : String(s.savingsGoalCents)],
      ['savingsGoalPct', s.savingsGoalPct == null ? '' : String(s.savingsGoalPct)],
      ['theme', s.theme ?? 'system'],
      ['onboarded', s.onboarded ? '1' : '0'],
    ];
    for (const [k, v] of pairs) await setSetting(k, v);
  });
}

export async function deleteAllData(): Promise<void> {
  const db = await getDb();
  await db.execAsync(
    'DELETE FROM transactions; DELETE FROM recurring; DELETE FROM goals; DELETE FROM monthly_basis;',
  );
  // categories, comptes i settings es mantenen
}

export { todayStr };
export type { TxType };
