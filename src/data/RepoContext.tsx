// Context de dades de Kakebo: carrega l'estat a memòria i escriu a SQLite.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as repo from './repo';
import {
  Account, Category, Goal, RecurringRule, Settings, ThemeSetting, Transaction,
} from './types';
import { Period, periodFor, todayStr } from '../lib/dates';
import { pendingOccurrences } from '../lib/recurring';
import { toCsv, CsvRow } from '../lib/csv';

export interface NewTx {
  type: 'despesa' | 'ingres';
  amountCents: number;
  categoryId: number;
  accountId: number;
  date: string;
  note: string;
  recurringId?: number | null;
}

export interface KakeboContextValue {
  ready: boolean;
  settings: Settings;
  accounts: Account[];
  categories: Category[];
  allCategories: Category[];
  goals: Goal[];
  recurring: RecurringRule[];
  period: Period;
  periodOffset: number;
  periodTxs: Transaction[];
  currentPeriodTxs: Transaction[];
  basis: number | null;
  currentPeriod: Period;
  currentBasis: number | null;

  setPeriodOffset: (n: number) => void;
  reload: () => Promise<void>;
  fetchTxs: (start: string, end: string) => Promise<Transaction[]>;

  addTx: (t: NewTx) => Promise<void>;
  updateTx: (t: Transaction) => Promise<void>;
  deleteTx: (id: number) => Promise<void>;

  saveCategory: (c: Omit<Category, 'id' | 'sortOrder' | 'archived'> & { id?: number; archived?: boolean }) => Promise<void>;
  saveAccount: (a: Omit<Account, 'id' | 'createdAt'> & { id?: number }) => Promise<void>;
  removeAccount: (id: number) => Promise<void>;

  saveRecurring: (r: Omit<RecurringRule, 'id' | 'lastGeneratedDate'> & { id?: number }) => Promise<void>;
  removeRecurring: (id: number) => Promise<void>;

  addGoal: (g: { name: string; targetCents: number; deadline: string | null; color: string; icon: string }) => Promise<void>;
  saveGoal: (g: Goal) => Promise<void>;
  removeGoal: (id: number) => Promise<void>;
  contributeGoal: (id: number, deltaCents: number) => Promise<boolean>; // true si acaba de completar-se

  setBasisForPeriod: (periodKey: string, cents: number) => Promise<void>;
  completeOnboarding: (patch: Partial<Settings>) => Promise<void>;
  setTheme: (t: ThemeSetting) => Promise<void>;
  setAppearance: (patch: Partial<Pick<Settings, 'appearancePreset' | 'customGlow1' | 'customGlow2' | 'customAccent'>>) => Promise<void>;

  exportCsvText: () => Promise<string>;
  exportBackupText: () => Promise<string>;
  importBackupText: (text: string) => Promise<void>;
  deleteAll: () => Promise<void>;
}

const Ctx = createContext<KakeboContextValue | null>(null);

export function useKakebo(): KakeboContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useKakebo fora de provider');
  return v;
}

export function KakeboProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>({
    monthStartDay: 1, monthlyIncomeCents: null, savingsGoalCents: null,
    savingsGoalPct: null, theme: 'system',
    appearancePreset: 'nebulosa', customGlow1: null, customGlow2: null, customAccent: null,
    onboarded: false,
  });
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [recurring, setRecurring] = useState<RecurringRule[]>([]);
  const [periodOffset, setPeriodOffset] = useState(0);
  const [periodTxs, setPeriodTxs] = useState<Transaction[]>([]);
  const [currentPeriodTxs, setCurrentPeriodTxs] = useState<Transaction[]>([]);
  const periodRequest = useRef(0);
  const [basisMap, setBasisMap] = useState<Record<string, number>>({});
  const [loadSeq, setLoadSeq] = useState(0);
  const initDone = useRef(false);

  const startDay = settings.monthStartDay;
  const currentPeriod = useMemo(() => periodFor(todayStr(), startDay), [startDay]);
  const period = useMemo(() => {
    if (periodOffset === 0) return currentPeriod;
    // període desplaçat enrere
    let p = currentPeriod;
    for (let i = 0; i < periodOffset; i++) {
      const prev = periodFor(addMonthsSafe(p.start, -1), startDay);
      p = prev;
    }
    return p;
  }, [currentPeriod, periodOffset, startDay]);

  const loadPeriod = useCallback(async (p: Period) => {
    const request = ++periodRequest.current;
    const selected = repo.txBetween(p.start, p.end);
    const current = p.start === currentPeriod.start && p.end === currentPeriod.end
      ? selected : repo.txBetween(currentPeriod.start, currentPeriod.end);
    const [txs, currentTxs] = await Promise.all([selected, current]);
    // Una consulta anterior no pot sobreescriure el mes triat més recent.
    if (request !== periodRequest.current) return;
    setPeriodTxs(txs);
    setCurrentPeriodTxs(currentTxs);
  }, [currentPeriod.start, currentPeriod.end]);

  const reload = useCallback(async () => {
    const [s, acc, cat, g, r] = await Promise.all([
      repo.getSettings(), repo.listAccounts(), repo.listCategories(false), repo.listGoals(), repo.listRecurring(),
    ]);
    setSettings(s);
    setAccounts(acc);
    setCategories(cat);
    setGoals(g);
    setRecurring(r);
    const backup = await repo.exportBackup();
    setBasisMap(backup.basis);
    setLoadSeq((n) => n + 1);
  }, []);

  // Init: seed, generació de recurrents, càrrega inicial.
  useEffect(() => {
    if (initDone.current) return;
    initDone.current = true;
    (async () => {
      try {
        await repo.seedIfEmpty();
        // Genera ocurrències pendents de fixos/subscripcions
        const rules = await repo.listRecurring();
        const today = todayStr();
        for (const r of rules) {
          // Regles creades amb versions antigues sense data inicial:
          // fixa una base segura abans de generar cap moviment.
          if (r.lastGeneratedDate == null) {
            await repo.markRecurringGenerated(r.id, today);
            continue;
          }
          if (!r.active) continue;
          const due = pendingOccurrences(r, today);
          for (const date of due) {
            await repo.addTransaction({
              type: r.type, amountCents: r.amountCents, categoryId: r.categoryId,
              accountId: r.accountId, date, note: r.note, recurringId: r.id,
            });
            await repo.markRecurringGenerated(r.id, date);
          }
        }
      } finally {
        await reload();
        setReady(true);
      }
    })();
  }, [reload]);

  useEffect(() => {
    if (ready) loadPeriod(period);
  }, [ready, period, loadSeq, loadPeriod]);

  const basis = basisMap[period.key] ?? null;
  const currentBasis = basisMap[currentPeriod.key] ?? null;

  const value: KakeboContextValue = {
    ready, settings, accounts,
    categories: categories.filter((c) => !c.archived),
    allCategories: categories,
    goals, recurring, period, periodOffset, periodTxs, currentPeriodTxs, basis, currentPeriod, currentBasis,
    setPeriodOffset,
    reload,
    fetchTxs: (start, end) => repo.txBetween(start, end),

    addTx: async (t) => {
      await repo.addTransaction({ ...t, recurringId: t.recurringId ?? null });
      await reload();
    },
    updateTx: async (t) => {
      await repo.updateTransaction(t);
      await reload();
    },
    deleteTx: async (id) => {
      await repo.deleteTransaction(id);
      await reload();
    },

    saveCategory: async (c) => {
      if (c.id) {
        const existing = categories.find((x) => x.id === c.id);
        await repo.updateCategory({
          id: c.id, name: c.name, icon: c.icon, color: c.color, kind: c.kind,
          budgetCents: c.budgetCents, sortOrder: existing?.sortOrder ?? 0,
          archived: c.archived ?? false,
        });
      } else {
        await repo.createCategory({ name: c.name, icon: c.icon, color: c.color, kind: c.kind, budgetCents: c.budgetCents });
      }
      await reload();
    },
    saveAccount: async (a) => {
      if (a.id) {
        const existing = accounts.find((x) => x.id === a.id);
        if (existing) await repo.updateAccount({ ...existing, ...a, id: a.id });
      } else {
        await repo.createAccount({ name: a.name, kind: a.kind, color: a.color, icon: a.icon });
      }
      await reload();
    },
    removeAccount: async (id) => {
      await repo.deleteAccount(id);
      await reload();
    },

    saveRecurring: async (r) => {
      const existing = r.id ? recurring.find((x) => x.id === r.id) : undefined;
      await repo.upsertRecurring({ ...r, id: r.id, lastGeneratedDate: existing?.lastGeneratedDate ?? null });
      await reload();
    },
    removeRecurring: async (id) => {
      await repo.deleteRecurring(id);
      await reload();
    },

    addGoal: async (g) => {
      await repo.addGoal(g);
      await reload();
    },
    saveGoal: async (g) => {
      await repo.updateGoal(g);
      await reload();
    },
    removeGoal: async (id) => {
      await repo.deleteGoal(id);
      await reload();
    },
    contributeGoal: async (id, delta) => {
      const g = goals.find((x) => x.id === id);
      if (!g) return false;
      const saved = Math.max(0, g.savedCents + delta);
      const justCompleted = g.completedAt == null && saved >= g.targetCents;
      await repo.updateGoal({
        ...g, savedCents: saved,
        completedAt: saved >= g.targetCents ? g.completedAt ?? new Date().toISOString() : null,
      });
      await reload();
      return justCompleted;
    },

    setBasisForPeriod: async (key, cents) => {
      await repo.setBasis(key, cents);
      await reload();
    },
    completeOnboarding: async (patch) => {
      for (const [k, v] of Object.entries(patch)) {
        const val = v == null ? '' : typeof v === 'boolean' ? (v ? '1' : '0') : String(v);
        await repo.setSetting(k as keyof Settings, val);
      }
      await repo.setSetting('onboarded', '1');
      await reload();
    },
    setTheme: async (t) => {
      await repo.setSetting('theme', t);
      setSettings((s) => ({ ...s, theme: t }));
    },
    setAppearance: async (patch) => {
      for (const [k, v] of Object.entries(patch)) {
        await repo.setSetting(k as keyof Settings, v == null ? '' : String(v));
      }
      setSettings((s) => ({ ...s, ...patch }));
    },

    exportCsvText: async () => {
      const rows: CsvRow[] = periodTxs.map((t) => ({
        date: t.date,
        type: t.type,
        category: categories.find((c) => c.id === t.categoryId)?.name ?? 'Altres',
        account: accounts.find((a) => a.id === t.accountId)?.name ?? 'Banc',
        amountCents: t.amountCents,
        note: t.note,
      }));
      return toCsv(rows);
    },
    exportBackupText: async () => JSON.stringify(await repo.exportBackup(), null, 2),
    importBackupText: async (text) => {
      const parsed = JSON.parse(text) as repo.Backup;
      await repo.importBackup(parsed);
      await reload();
    },
    deleteAll: async () => {
      await repo.deleteAllData();
      await reload();
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function addMonthsSafe(dateStr: string, n: number): string {
  const { y, m } = { y: parseInt(dateStr.slice(0, 4), 10), m: parseInt(dateStr.slice(5, 7), 10) };
  const dt = new Date(y, m - 1 + n, 1);
  return `${dt.getFullYear()}-${dt.getMonth() + 1 < 10 ? '0' : ''}${dt.getMonth() + 1}-01`;
}
