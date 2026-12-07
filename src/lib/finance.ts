// Lògica financera pura (sense RN ni SQLite): totals, pressupostos,
// comparació amb historial i avisos. Tot en cèntims.

import { Transaction, TxType } from '../data/types';
import { Period, daysBetween, todayStr } from './dates';

export interface Totals {
  incomeCents: number;
  expenseCents: number;
}

export function totals(txs: Transaction[]): Totals {
  let incomeCents = 0;
  let expenseCents = 0;
  for (const t of txs) {
    if (t.type === 'ingres') incomeCents += t.amountCents;
    else expenseCents += t.amountCents;
  }
  return { incomeCents, expenseCents };
}

export function byCategory(txs: Transaction[], type: TxType): Map<number, number> {
  const m = new Map<number, number>();
  for (const t of txs) {
    if (t.type !== type) continue;
    m.set(t.categoryId, (m.get(t.categoryId) ?? 0) + t.amountCents);
  }
  return m;
}

// Dies que queden del període, incloent avui. Si avui és fora, retorna 0.
export function daysLeftInPeriod(period: Period, today: string = todayStr()): number {
  if (today > period.end) return 0;
  if (today < period.start) return daysBetween(period.start, period.end) + 1;
  return daysBetween(today, period.end) + 1;
}

// Pressupost global del mes: suma de pressupostos de categoria; si no n'hi ha
// cap definit, s'estima com ingressos - objectiu d'estalvi.
export function effectiveBudgetCents(opts: {
  categoryBudgets: number[]; // pressupostos de categoria definits (no nuls)
  incomeCents: number | null; // ingrés mensual habitual (config) si no hi ha ingressos reals
  periodIncomeCents: number; // ingressos reals del període
  savingsGoalCents: number | null;
  savingsGoalPct: number | null;
}): number | null {
  const fromCategories = opts.categoryBudgets.reduce((a, b) => a + b, 0);
  if (fromCategories > 0) return fromCategories;
  const income = opts.periodIncomeCents > 0 ? opts.periodIncomeCents : opts.incomeCents ?? 0;
  if (income <= 0) return null;
  let goal = opts.savingsGoalCents ?? 0;
  if (opts.savingsGoalPct != null && opts.savingsGoalPct > 0) {
    goal = Math.max(goal, Math.round((income * opts.savingsGoalPct) / 100));
  }
  return Math.max(income - goal, 0);
}

// Base automàtica del mes: la nòmina que vas cobrar el període anterior.
// Bizums, reemborsaments i altres ingressos no compten per gastar.
export function incomeForBasis(txs: Array<{ type: string; amountCents: number; categoryId: number }>, payrollCategoryIds: number[]): number {
  return txs
    .filter((t) => t.type === 'ingres' && payrollCategoryIds.includes(t.categoryId))
    .reduce((a, t) => a + t.amountCents, 0);
}

// Despesa diària segura per arribar a final de període dins pressupost.
export function safeToSpendCents(budgetCents: number, spentCents: number, daysLeft: number): number {
  const remaining = budgetCents - spentCents;
  if (daysLeft <= 0) return remaining;
  return Math.floor(remaining / daysLeft);
}

export interface CategoryAlert {
  categoryId: number;
  kind: 'per sobre del ritme habitual' | 'pressupost superat' | 'pressupost gairebé esgotat';
  currentCents: number;
  referenceCents: number; // mitjana històrica o pressupost
  detail: string; // text curt explicatiu per a la UI
}

// Compara la despesa per categoria del període actual amb la mitjana dels
// períodes anteriors. Només genera avisos si hi ha prou historial (>= 2
// períodes amb despesa real). Mai inventa alarmes sense base.
export function buildAlerts(opts: {
  currentByCat: Map<number, number>;
  historyByCat: Array<Map<number, number>>; // un mapa per període anterior
  budgets: Map<number, number>; // categoryId -> pressupost
  daysLeft: number;
  periodTotalDays: number;
}): CategoryAlert[] {
  const alerts: CategoryAlert[] = [];
  const { currentByCat, historyByCat, budgets, daysLeft, periodTotalDays } = opts;
  const progress = periodTotalDays > 0 ? Math.min(1, Math.max(0, 1 - daysLeft / periodTotalDays)) : 1;

  // Avisos de pressupost: sempre disponibles, no cal historial.
  for (const [catId, budget] of budgets) {
    const cur = currentByCat.get(catId) ?? 0;
    if (budget <= 0) continue;
    if (cur > budget) {
      alerts.push({
        categoryId: catId,
        kind: 'pressupost superat',
        currentCents: cur,
        referenceCents: budget,
        detail: `superat per ${Math.round((cur - budget) / 100)} €`,
      });
    } else if (cur >= budget * 0.85 && progress < 1) {
      alerts.push({
        categoryId: catId,
        kind: 'pressupost gairebé esgotat',
        currentCents: cur,
        referenceCents: budget,
        detail: `${Math.round((cur / budget) * 100)}% utilitzat`,
      });
    }
  }

  // Avisos de ritme habitual: només amb >= 2 períodes d'historial.
  if (historyByCat.length >= 2) {
    const avg = new Map<number, number>();
    for (const m of historyByCat) {
      for (const [catId, v] of m) avg.set(catId, (avg.get(catId) ?? 0) + v);
    }
    for (const [catId, v] of avg) avg.set(catId, Math.round(v / historyByCat.length));

    // Escala la mitjana al progrés del període per comparar ritme, no totals.
    for (const [catId, cur] of currentByCat) {
      const a = avg.get(catId) ?? 0;
      if (a <= 0) continue;
      const expected = a * Math.max(progress, 0.15);
      const excess = cur - expected;
      // Llindars: 50% per sobre del ritme i almenys 20 € de diferència.
      if (cur > expected * 1.5 && excess >= 2000) {
        alerts.push({
          categoryId: catId,
          kind: 'per sobre del ritme habitual',
          currentCents: cur,
          referenceCents: a,
          detail: `${Math.round(excess / 100)} € més que el teu ritme habitual`,
        });
      }
    }
  }

  const order = { 'pressupost superat': 0, 'per sobre del ritme habitual': 1, 'pressupost gairebé esgotat': 2 };
  return alerts.sort((x, y) => order[x.kind] - order[y.kind]);
}

// Estat de l'objectiu d'estalvi del mes.
export function savingsStatus(opts: {
  incomeCents: number;
  expenseCents: number;
  goalCents: number | null;
  goalPct: number | null;
}): { targetCents: number; savedCents: number; onTrack: boolean } | null {
  const target =
    opts.goalCents != null && opts.goalCents > 0
      ? opts.goalCents
      : opts.goalPct != null && opts.goalPct > 0 && opts.incomeCents > 0
        ? Math.round((opts.incomeCents * opts.goalPct) / 100)
        : 0;
  if (target <= 0) return null;
  const saved = opts.incomeCents - opts.expenseCents;
  return { targetCents: target, savedCents: saved, onTrack: saved >= target };
}
