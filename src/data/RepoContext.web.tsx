// Provider web NOMÉS per a captures de pantalla de verificació visual.
// Mai no forma part del flux de dades real de l'app (Android usa SQLite).

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  Account, Category, Goal, RecurringRule, Settings, ThemeSetting, Transaction,
} from './types';
import { Period, periodFor, todayStr, addDays, previousPeriods } from '../lib/dates';
import { DEFAULT_ACCOUNTS, DEFAULT_CATEGORIES } from '../lib/seed';
import { toCsv } from '../lib/csv';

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
  basis: number | null;
  currentPeriod: Period;
  currentBasis: number | null;
  currentBasisSource: 'manual' | 'auto' | null;
  basisReady: boolean;
  previousPeriodLabel: string;
  basisFor: (p: Period) => Promise<number>;
  setPeriodOffset: (n: number) => void;
  reload: () => Promise<void>;
  fetchTxs: (start: string, end: string) => Promise<Transaction[]>;
  addTx: (t: NewTx) => Promise<void>;
  updateTx: (t: Transaction) => Promise<void>;
  deleteTx: (id: number) => Promise<void>;
  saveCategory: (c: any) => Promise<void>;
  saveAccount: (a: any) => Promise<void>;
  removeAccount: (id: number) => Promise<void>;
  saveRecurring: (r: any) => Promise<void>;
  removeRecurring: (id: number) => Promise<void>;
  addGoal: (g: any) => Promise<void>;
  saveGoal: (g: Goal) => Promise<void>;
  removeGoal: (id: number) => Promise<void>;
  contributeGoal: (id: number, deltaCents: number) => Promise<boolean>;
  setBasisForPeriod: (k2: string, cents: number) => Promise<void>;
  completeOnboarding: (patch: Partial<Settings>) => Promise<void>;
  setTheme: (t: ThemeSetting) => Promise<void>;
  getImportRules: () => Promise<Record<string, number>>;
  importBankTxs: (txs: NewTx[], learn: Record<string, number>) => Promise<number>;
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

// ---------- dades de demostració (només web) ----------

function demoData() {
  const today = todayStr();
  const p = periodFor(today, 1);
  const accounts: Account[] = DEFAULT_ACCOUNTS.map((a, i) => ({
    id: i + 1, name: a.name, kind: a.kind, color: a.color, icon: a.icon, createdAt: today,
  }));
  const budgets: Record<string, number> = {
    'Menjar i casa': 30000, 'Restaurants': 12000, 'Transport': 15000, 'Oci': 8000, 'Habitatge': 68000,
  };
  const categories: Category[] = DEFAULT_CATEGORIES.map((c, i) => ({
    id: i + 1, name: c.name, icon: c.icon, color: c.color, kind: c.kind,
    budgetCents: budgets[c.name] ?? null, sortOrder: i, archived: false,
  }));
  const cid = (name: string) => categories.find((c) => c.name === name)!.id;

  const recurring: RecurringRule[] = [
    { id: 1, type: 'despesa', amountCents: 65000, categoryId: cid('Habitatge'), accountId: 1, dayOfMonth: 5, note: 'Lloguer', active: true, lastGeneratedDate: `${p.key}-05` },
    { id: 2, type: 'despesa', amountCents: 1140, categoryId: cid('Subscripcions'), accountId: 1, dayOfMonth: 12, note: 'Spotify', active: true, lastGeneratedDate: null },
  ];

  let idc = 1;
  const T = (type: 'despesa' | 'ingres', amount: number, cat: string, date: string, note = '', recurringId: number | null = null): Transaction => ({
    id: idc++, type, amountCents: Math.round(amount * 100), categoryId: cid(cat), accountId: 1,
    date, note, recurringId, createdAt: `${date}T10:00:00.000Z`,
  });

  const [py, pm] = [parseInt(p.key.slice(0, 4), 10), parseInt(p.key.slice(5, 7), 10)];
  const prevKey = (back: number) => {
    const d = new Date(py, pm - 1 - back, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };
  const d = (key: string, day: number) => `${key}-${String(day).padStart(2, '0')}`;
  const cur = p.key;
  const m1 = prevKey(1);
  const m2 = prevKey(2);
  const m3 = prevKey(3);

  const transactions: Transaction[] = [
    // mes actual
    T('despesa', 35, 'Transport', d(cur, 1), 'Gasolina 95'),
    T('despesa', 62.4, 'Menjar i casa', d(cur, 2), 'Mercadona'),
    T('ingres', 45, 'Extra', d(cur, 3), 'Venda Wallapop'),
    T('despesa', 40, 'Transport', d(cur, 3), 'Gasolina 95'),
    T('despesa', 28.5, 'Restaurants', d(cur, 4), 'Ramen amb l’Anna'),
    T('despesa', 650, 'Habitatge', d(cur, 5), 'Lloguer', 1),
    T('despesa', 34.99, 'Oci', d(cur, 5), 'Videojoc en oferta'),
    T('despesa', 4.2, 'Restaurants', d(cur, 6), 'Cafè i croissant'),
    T('despesa', 23.15, 'Menjar i casa', d(cur, 7), 'Mercadona'),
    T('despesa', 18.9, 'Oci', d(cur, 7), 'Cinema'),
    T('despesa', 12.3, 'Salut', today, 'Farmàcia'),
    T('despesa', 31.8, 'Restaurants', today, 'Sopar de tapes'),
    // mes -1
    T('despesa', 650, 'Habitatge', d(m1, 5), 'Lloguer', 1),
    T('despesa', 11.4, 'Subscripcions', d(m1, 12), 'Spotify', 2),
    T('despesa', 54.2, 'Menjar i casa', d(m1, 3)),
    T('despesa', 58.9, 'Menjar i casa', d(m1, 10)),
    T('despesa', 61.3, 'Menjar i casa', d(m1, 17)),
    T('despesa', 49.8, 'Menjar i casa', d(m1, 24)),
    T('despesa', 42, 'Transport', d(m1, 6), 'Gasolina 95'),
    T('despesa', 38, 'Transport', d(m1, 19), 'Gasolina 95'),
    T('despesa', 22.4, 'Restaurants', d(m1, 9)),
    T('despesa', 26, 'Restaurants', d(m1, 21)),
    T('despesa', 15.5, 'Oci', d(m1, 14)),
    T('despesa', 44.95, 'Roba', d(m1, 26)),
    T('ingres', 30, 'Reemborsament', d(m1, 15)),
    // mes -2
    T('despesa', 650, 'Habitatge', d(m2, 5), 'Lloguer', 1),
    T('despesa', 11.4, 'Subscripcions', d(m2, 12), 'Spotify', 2),
    T('despesa', 51, 'Menjar i casa', d(m2, 4)),
    T('despesa', 57.4, 'Menjar i casa', d(m2, 12)),
    T('despesa', 55, 'Menjar i casa', d(m2, 20)),
    T('despesa', 60.2, 'Menjar i casa', d(m2, 27)),
    T('despesa', 40, 'Transport', d(m2, 8), 'Gasolina 95'),
    T('despesa', 41, 'Transport', d(m2, 22), 'Gasolina 95'),
    T('despesa', 19.9, 'Restaurants', d(m2, 11)),
    T('despesa', 21.5, 'Restaurants', d(m2, 25)),
    T('despesa', 12.99, 'Oci', d(m2, 16)),
    // mes -3
    T('despesa', 650, 'Habitatge', d(m3, 5), 'Lloguer', 1),
    T('despesa', 11.4, 'Subscripcions', d(m3, 12), 'Spotify', 2),
    T('despesa', 48.5, 'Menjar i casa', d(m3, 6)),
    T('despesa', 52.3, 'Menjar i casa', d(m3, 14)),
    T('despesa', 50.9, 'Menjar i casa', d(m3, 21)),
    T('despesa', 56.7, 'Menjar i casa', d(m3, 28)),
    T('despesa', 44, 'Transport', d(m3, 9), 'Gasolina 95'),
    T('despesa', 120, 'Viatges', d(m3, 18), 'Vol cap a Girona'),
    T('despesa', 24.9, 'Restaurants', d(m3, 19)),
    T('despesa', 23.4, 'Restaurants', d(m3, 27)),
  ];

  const goals: Goal[] = [
    { id: 1, name: 'Viatge al Japó', targetCents: 120000, savedCents: 34000, deadline: null, color: '#6A5CFF', icon: 'plane', createdAt: today, completedAt: null },
  ];

  const basisMap: Record<string, number> = { [cur]: 185000, [m1]: 185000, [m2]: 185000 };

  const settings: Settings = {
    monthStartDay: 1,
    monthlyIncomeCents: 185000,
    savingsGoalCents: 30000,
    savingsGoalPct: null,
    theme: 'system',
    onboarded: !(typeof window !== 'undefined' && window.location?.search?.includes('onboarding')),
  };

  return { accounts, categories, recurring, transactions, goals, basisMap, settings };
}

export function KakeboProvider({ children }: { children: React.ReactNode }) {
  const demo = useMemo(demoData, []);
  const [settings, setSettings] = useState(demo.settings);
  const [accounts, setAccounts] = useState(demo.accounts);
  const [categories, setCategories] = useState(demo.categories);
  const [goals, setGoals] = useState(demo.goals);
  const [recurring, setRecurring] = useState(demo.recurring);
  const [txs, setTxs] = useState(demo.transactions);
  const [basisMap, setBasisMap] = useState(demo.basisMap);
  const [periodOffset, setPeriodOffset] = useState(0);
  const [seq, setSeq] = useState(1);

  const currentPeriod = useMemo(() => periodFor(todayStr(), settings.monthStartDay), [settings.monthStartDay]);
  const period = useMemo(() => {
    let p = currentPeriod;
    for (let i = 0; i < periodOffset; i++) p = previousPeriods(p, 1, settings.monthStartDay)[0];
    return p;
  }, [currentPeriod, periodOffset, settings.monthStartDay]);

  const periodTxs = useMemo(
    () => txs.filter((t) => t.date >= period.start && t.date <= period.end).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id)),
    [txs, period],
  );

  const bump = () => setSeq((n) => n + 1);

  const value: KakeboContextValue = {
    ready: true,
    settings, accounts,
    categories: categories.filter((c) => !c.archived),
    allCategories: categories,
    goals, recurring, period, periodOffset, periodTxs,
    basis: basisMap[period.key] ?? null,
    currentPeriod,
    currentBasis: basisMap[currentPeriod.key] ?? null,
    currentBasisSource: basisMap[currentPeriod.key] != null ? 'manual' : null,
    previousPeriodLabel: 'el mes passat',
    basisReady: true,
    basisFor: async (p) => basisMap[p.key] ?? settings.monthlyIncomeCents ?? 0,
    setPeriodOffset,
    reload: async () => bump(),
    fetchTxs: async (start, end) => txs.filter((t) => t.date >= start && t.date <= end),
    addTx: async (t) => {
      setTxs((prev) => [{ ...t, id: Math.max(0, ...prev.map((x) => x.id)) + 1, recurringId: t.recurringId ?? null, createdAt: new Date().toISOString() }, ...prev]);
      bump();
    },
    updateTx: async (t) => {
      setTxs((prev) => prev.map((x) => (x.id === t.id ? t : x)));
      bump();
    },
    deleteTx: async (id) => {
      setTxs((prev) => prev.filter((x) => x.id !== id));
      bump();
    },
    saveCategory: async (c) => {
      setCategories((prev) => {
        if (c.id) return prev.map((x) => (x.id === c.id ? { ...x, ...c } : x));
        return [...prev, { ...c, id: Math.max(0, ...prev.map((x) => x.id)) + 1, sortOrder: prev.length, archived: false }];
      });
      bump();
    },
    saveAccount: async (a) => {
      setAccounts((prev) => {
        if (a.id) return prev.map((x) => (x.id === a.id ? { ...x, ...a } : x));
        return [...prev, { ...a, id: Math.max(0, ...prev.map((x) => x.id)) + 1, createdAt: todayStr() }];
      });
      bump();
    },
    removeAccount: async (id) => {
      setAccounts((prev) => prev.filter((x) => x.id !== id));
      bump();
    },
    saveRecurring: async (r) => {
      setRecurring((prev) => {
        if (r.id) return prev.map((x) => (x.id === r.id ? { ...x, ...r, lastGeneratedDate: x.lastGeneratedDate } : x));
        return [...prev, { ...r, id: Math.max(0, ...prev.map((x) => x.id)) + 1, lastGeneratedDate: null }];
      });
      bump();
    },
    removeRecurring: async (id) => {
      setRecurring((prev) => prev.filter((x) => x.id !== id));
      bump();
    },
    addGoal: async (g) => {
      setGoals((prev) => [...prev, { ...g, id: Math.max(0, ...prev.map((x) => x.id)) + 1, savedCents: 0, createdAt: todayStr(), completedAt: null }]);
      bump();
    },
    saveGoal: async (g) => {
      setGoals((prev) => prev.map((x) => (x.id === g.id ? g : x)));
      bump();
    },
    removeGoal: async (id) => {
      setGoals((prev) => prev.filter((x) => x.id !== id));
      bump();
    },
    contributeGoal: async (id, delta) => {
      let done = false;
      setGoals((prev) =>
        prev.map((x) => {
          if (x.id !== id) return x;
          const saved = Math.max(0, x.savedCents + delta);
          done = x.completedAt == null && saved >= x.targetCents;
          return { ...x, savedCents: saved, completedAt: saved >= x.targetCents ? x.completedAt ?? new Date().toISOString() : null };
        }),
      );
      bump();
      return done;
    },
    setBasisForPeriod: async (k2, cents) => {
      setBasisMap((prev) => ({ ...prev, [k2]: cents }));
      bump();
    },
    completeOnboarding: async (patch) => {
      setSettings((s) => ({ ...s, ...patch, onboarded: true }));
      bump();
    },
    setTheme: async (t) => setSettings((s) => ({ ...s, theme: t })),
    getImportRules: async () => ({}),
    importBankTxs: async (list) => {
      setTxs((prev) => {
        let id = Math.max(0, ...prev.map((x) => x.id));
        const now = new Date().toISOString();
        return [...list.map((t) => ({ ...t, id: ++id, recurringId: t.recurringId ?? null, createdAt: now })), ...prev];
      });
      return list.length;
    },
    exportCsvText: async () =>
      toCsv(periodTxs.map((t) => ({
        date: t.date, type: t.type,
        category: categories.find((c) => c.id === t.categoryId)?.name ?? 'Altres',
        account: accounts.find((a) => a.id === t.accountId)?.name ?? 'Banc',
        amountCents: t.amountCents, note: t.note,
      }))),
    exportBackupText: async () => '{}',
    importBackupText: async () => {},
    deleteAll: async () => {
      setTxs([]);
      bump();
    },
  };

  void seq;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
