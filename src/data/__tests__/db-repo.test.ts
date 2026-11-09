// Proves d'integració del repositori sobre SQLite REAL (node:sqlite darrere
// d'un mock amb la mateixa API que expo-sqlite). Verifica migracions, CRUD,
// idempotència de fixos, clamp de dies i backup/restore atòmic.

jest.mock('expo-sqlite', () => {
  const { DatabaseSync } = require('node:sqlite');
  class MockDb {
    d: any;
    constructor() { this.d = new DatabaseSync(':memory:'); }
    async execAsync(sql: string) { this.d.exec(sql); }
    private params(p: any[]): any[] { return p.length === 1 && Array.isArray(p[0]) ? p[0] : p; }
    async runAsync(sql: string, ...p: any[]) {
      const r = this.d.prepare(sql).run(...this.params(p));
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    }
    async getAllAsync(sql: string, ...p: any[]) { return this.d.prepare(sql).all(...this.params(p)); }
    async getFirstAsync(sql: string, ...p: any[]) {
      const rows = this.d.prepare(sql).all(...this.params(p));
      return rows.length ? rows[0] : null;
    }
    async withTransactionAsync(fn: () => Promise<void>) {
      this.d.exec('BEGIN');
      try { await fn(); this.d.exec('COMMIT'); } catch (e) { this.d.exec('ROLLBACK'); throw e; }
    }
  }
  return { openDatabaseAsync: async (_name: string) => new MockDb() };
});

import * as repo from '../repo';
import { pendingOccurrences, pendingFixedInPeriod } from '../../lib/recurring';
import { totals } from '../../lib/finance';

beforeAll(async () => { await repo.seedIfEmpty(); });

test('migracions + seed inicial creen taules, categories i comptes', async () => {
  expect((await repo.listAccounts()).length).toBeGreaterThan(0);
  expect((await repo.listCategories()).length).toBeGreaterThan(5);
});

test('CRUD moviment amb cèntims enters (sense floats)', async () => {
  const accs = await repo.listAccounts();
  const cat = (await repo.listCategories()).find((c) => c.kind === 'despesa')!;
  const id = await repo.addTransaction({ type: 'despesa', amountCents: 1050, categoryId: cat.id, accountId: accs[0].id, date: '2026-11-08', note: 'prova', recurringId: null });
  const tx = (await repo.txBetween('2026-11-01', '2026-11-30')).find((t) => t.id === id)!;
  expect(tx.amountCents).toBe(1050);
  await repo.updateTransaction({ ...tx, amountCents: 1299 });
  expect((await repo.allTransactions()).find((t) => t.id === id)!.amountCents).toBe(1299);
  await repo.deleteTransaction(id);
  expect((await repo.allTransactions()).find((t) => t.id === id)).toBeUndefined();
});

test('reemborsament (despesa negativa) redueix la despesa neta; ingrés genèric no', () => {
  const t = totals([
    { type: 'despesa', amountCents: 5000 } as any,
    { type: 'despesa', amountCents: -5000 } as any, // reemborsament de la compra
    { type: 'ingres', amountCents: 3000 } as any, // ingrés genèric
  ]);
  expect(t.expenseCents).toBe(0);
  expect(t.incomeCents).toBe(3000);
});

test('fixos pendents del període es compten una sola vegada i respecten actiu/inactiu', () => {
  const rules = [
    { amountCents: 65000, dayOfMonth: 5, active: true },
    { amountCents: 999, dayOfMonth: 28, active: true },
    { amountCents: 1, dayOfMonth: 10, active: false },
  ];
  expect(pendingFixedInPeriod(rules, { start: '2026-11-01', end: '2026-11-30' }, '2026-11-08')).toBe(999);
  expect(pendingFixedInPeriod(rules, { start: '2026-11-01', end: '2026-11-30' }, '2026-11-04')).toBe(65999);
  expect(pendingFixedInPeriod(rules, { start: '2026-11-01', end: '2026-11-30' }, '2026-11-28')).toBe(0);
  expect(pendingFixedInPeriod(rules, { start: '2026-11-01', end: '2026-11-30' }, '2026-10-25')).toBe(65999);
});

test('fixos: 31 de gener → clamp febrer, any de traspàs, idempotència SQL real', async () => {
  expect(pendingOccurrences({ dayOfMonth: 31, lastGeneratedDate: '2026-01-31' }, '2026-02-28')).toEqual(['2026-02-28']);
  expect(pendingOccurrences({ dayOfMonth: 31, lastGeneratedDate: '2024-01-31' }, '2024-02-29')).toEqual(['2024-02-29']);
  const accs = await repo.listAccounts();
  const cat = (await repo.listCategories()).find((c) => c.kind === 'despesa')!;
  const rid = await repo.upsertRecurring({ type: 'despesa', amountCents: 999, categoryId: cat.id, accountId: accs[0].id, dayOfMonth: 31, note: 'lloguer', active: true, lastGeneratedDate: '2026-01-31' });
  for (let round = 0; round < 2; round++) {
    const rule = (await repo.listRecurring()).find((r) => r.id === rid)!;
    for (const date of pendingOccurrences(rule, '2026-02-28')) {
      await repo.addTransaction({ type: rule.type, amountCents: rule.amountCents, categoryId: rule.categoryId, accountId: rule.accountId, date, note: rule.note, recurringId: rid });
      await repo.markRecurringGenerated(rid, date);
    }
  }
  const feb = (await repo.txBetween('2026-02-01', '2026-02-28')).filter((t) => t.recurringId === rid);
  expect(feb.length).toBe(1);
  expect(feb[0].date).toBe('2026-02-28');
  await repo.deleteTransaction(feb[0].id);
  await repo.deleteRecurring(rid);
});

test('backup/restore: anada i tornada íntegra', async () => {
  await repo.setSetting('monthlyIncomeCents', '210000');
  await repo.setBasis('2026-10', 200000);
  const accs = await repo.listAccounts();
  const cat = (await repo.listCategories()).find((c) => c.kind === 'despesa')!;
  await repo.addGoal({ name: 'Viatge', targetCents: 50000, deadline: '2027-06-01', color: '#22D3EE', icon: 'plane' });
  await repo.addTransaction({ type: 'despesa', amountCents: 4321, categoryId: cat.id, accountId: accs[0].id, date: '2026-11-05', note: 'sopar', recurringId: null });
  const b1 = await repo.exportBackup();
  await repo.importBackup(JSON.parse(JSON.stringify(b1)));
  const b2 = await repo.exportBackup();
  expect(b2.transactions).toEqual(b1.transactions);
  expect(b2.accounts).toEqual(b1.accounts);
  expect(b2.categories).toEqual(b1.categories);
  expect(b2.goals).toEqual(b1.goals);
  expect(b2.recurring).toEqual(b1.recurring);
  expect(b2.basis).toEqual(b1.basis);
  expect(b2.settings.monthlyIncomeCents).toBe(b1.settings.monthlyIncomeCents);
});

test('restore corrupte falla atòmicament, no es perd res', async () => {
  const before = await repo.exportBackup();
  const bad = JSON.parse(JSON.stringify(before));
  bad.transactions = [{ id: 99999, type: 'despesa', amountCents: 100, categoryId: 987654, accountId: 1, date: '2026-11-01', note: '', recurringId: null, createdAt: 'x' }];
  await expect(repo.importBackup(bad)).rejects.toThrow();
  const after = await repo.exportBackup();
  expect(after.transactions.length).toBe(before.transactions.length);
  expect(after.accounts.length).toBe(before.accounts.length);
  expect(after.goals.length).toBe(before.goals.length);
});


test('fix nou: data inicial avui, cap retroactiu i següent mes una sola vegada', async () => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 10, 9, 12));
  try {
    const accs = await repo.listAccounts();
    const cat = (await repo.listCategories()).find((c) => c.kind === 'despesa')!;
    for (const dayOfMonth of [1, 9, 28]) {
      const rid = await repo.upsertRecurring({ type: 'despesa', amountCents: 1140, categoryId: cat.id, accountId: accs[0].id, dayOfMonth, note: 'prova nou fix', active: true, lastGeneratedDate: null });
      const rule = (await repo.listRecurring()).find((r) => r.id === rid)!;
      expect(rule.lastGeneratedDate).toBe('2026-11-09');
      expect(pendingOccurrences(rule, '2026-11-09')).toEqual([]);
      const due = pendingOccurrences(rule, '2026-12-28');
      expect(due.every((date) => date > '2026-11-09')).toBe(true);
      expect(due).toContain(`2026-12-${String(dayOfMonth).padStart(2, '0')}`);
      for (const date of due) await repo.markRecurringGenerated(rid, date);
      const updated = (await repo.listRecurring()).find((r) => r.id === rid)!;
      expect(pendingOccurrences(updated, '2026-12-28')).toEqual([]);
      await repo.upsertRecurring({ ...updated, amountCents: 1200 });
      expect((await repo.listRecurring()).find((r) => r.id === rid)!.lastGeneratedDate).toBe(updated.lastGeneratedDate);
      await repo.deleteRecurring(rid);
    }
  } finally {
    jest.useRealTimers();
  }
});
