// Tests unitaris de la lògica pura: dates/períodes, diners, finences, csv, recurrents.

import { periodFor, previousPeriods, todayStr, addDays, addMonths, daysInMonth } from '../dates';
import { formatCents, digitsToCents, digitsDisplay, parseAmountToCents, pressAmountKey, centsToDigits } from '../money';
import {
  totals, byCategory, effectiveBudgetCents, safeToSpendCents, buildAlerts, daysLeftInPeriod, savingsStatus,
} from '../finance';
import { recommendSavings } from '../recommend';
import { toCsv, fromCsv } from '../csv';
import { pendingOccurrences } from '../recurring';
import { Transaction } from '../../data/types';

const tx = (id: number, type: 'despesa' | 'ingres', cents: number, catId = 1, date = '2026-11-05'): Transaction => ({
  id, type, amountCents: cents, categoryId: catId, accountId: 1, date, note: '', recurringId: null, createdAt: '',
});

describe('dates', () => {
  test('període de mes natural', () => {
    const p = periodFor('2026-11-08', 1);
    expect(p.key).toBe('2026-11');
    expect(p.start).toBe('2026-11-01');
    expect(p.end).toBe('2026-11-30');
    expect(p.label).toBe('novembre 2026');
  });

  test('període amb dia d’inici 25: meitat de mes', () => {
    const a = periodFor('2026-11-20', 25);
    expect(a.start).toBe('2026-10-25');
    expect(a.end).toBe('2026-11-24');
    const b = periodFor('2026-11-26', 25);
    expect(b.start).toBe('2026-11-25');
    expect(b.end).toBe('2026-12-24');
  });

  test('dia d’inici en mes curt (febrer)', () => {
    const p = periodFor('2026-02-10', 30); // febrer no té 30 → s’usa l’últim dia
    expect(p.start).toBe('2026-01-30');
    expect(p.end).toBe('2026-02-27');
  });

  test('previousPeriods torna enrere correctament', () => {
    const p = periodFor('2026-11-08', 1);
    const prevs = previousPeriods(p, 2, 1);
    expect(prevs[0].key).toBe('2026-10');
    expect(prevs[1].key).toBe('2026-09');
  });

  test('addMonths no desborda dies', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
  });

  test('daysInMonth anys de traspàs', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2026, 2)).toBe(28);
  });
});

describe('money', () => {
  test('format ca-ES', () => {
    expect(formatCents(123456)).toContain('1.234,56');
    expect(formatCents(-500)).toContain('-5,00');
  });
  test('dígits del teclat són cèntims', () => {
    expect(digitsToCents('1234')).toBe(123400);
    expect(digitsToCents('12,5')).toBe(1250);
    expect(digitsToCents('12,')).toBe(1200);
    expect(digitsToCents('0,99')).toBe(99);
    expect(digitsToCents('')).toBe(0);
    expect(digitsDisplay('1234,5')).toBe('1.234,5');
    expect(digitsDisplay('')).toBe('0');
    expect(centsToDigits(1250)).toBe('12,50');
    expect(centsToDigits(1200)).toBe('12');
    // s'escriu d'esquerra a dreta: enters, coma i com a molt 2 decimals
    const type = (keys: string[], dec = true) => keys.reduce((t, k) => pressAmountKey(t, k, dec), '');
    expect(type(['1', '7', '8'])).toBe('178');
    expect(type([',', '5'])).toBe('0,5');
    expect(type(['1', '2', ',', '3', '4', '5'])).toBe('12,34');
    expect(type(['1', ',', ','])).toBe('1,');
    expect(type(['0', '0', '7'])).toBe('7');
    expect(type(['1', '5', ','], false)).toBe('15');
    expect(type(['1', '2', ',', 'back', 'back'])).toBe('1');
    expect(type(['9', '9', '9', '9', '9', '9', '9', '9'])).toBe('9999999');
  });
  test('parseig tolerant d’imports', () => {
    expect(parseAmountToCents('12,34')).toBe(1234);
    expect(parseAmountToCents('1.234,56 €')).toBe(123456);
    expect(parseAmountToCents('12.34')).toBe(1234);
    expect(parseAmountToCents('abc')).toBeNull();
  });
});

describe('finance', () => {
  const txs = [tx(1, 'ingres', 100000), tx(2, 'despesa', 3000, 1), tx(3, 'despesa', 1500, 2)];

  test('totals', () => {
    expect(totals(txs)).toEqual({ incomeCents: 100000, expenseCents: 4500 });
  });

  test('byCategory', () => {
    const m = byCategory(txs, 'despesa');
    expect(m.get(1)).toBe(3000);
    expect(m.get(2)).toBe(1500);
  });

  test('pressupost efectiu: categories > base-estalvi', () => {
    expect(effectiveBudgetCents({ categoryBudgets: [30000, 20000], incomeCents: 180000, periodIncomeCents: 0, savingsGoalCents: null, savingsGoalPct: null })).toBe(50000);
    expect(effectiveBudgetCents({ categoryBudgets: [], incomeCents: 180000, periodIncomeCents: 185000, savingsGoalCents: 30000, savingsGoalPct: null })).toBe(155000);
    expect(effectiveBudgetCents({ categoryBudgets: [], incomeCents: null, periodIncomeCents: 0, savingsGoalCents: 30000, savingsGoalPct: 10 })).toBeNull();
  });

  test('safeToSpend', () => {
    expect(safeToSpendCents(90000, 30000, 20)).toBe(3000);
    expect(safeToSpendCents(30000, 90000, 20)).toBeLessThan(0);
  });

  test('avisos: sense historial no hi ha avisos de ritme', () => {
    const alerts = buildAlerts({
      currentByCat: new Map([[1, 20000]]),
      historyByCat: [],
      budgets: new Map(),
      daysLeft: 10,
      periodTotalDays: 30,
    });
    expect(alerts).toHaveLength(0);
  });

  test('avisos: pressupost superat sempre actiu', () => {
    const alerts = buildAlerts({
      currentByCat: new Map([[1, 35000]]),
      historyByCat: [],
      budgets: new Map([[1, 30000]]),
      daysLeft: 10,
      periodTotalDays: 30,
    });
    expect(alerts.some((a) => a.kind === 'pressupost superat')).toBe(true);
  });

  test('avisos: ritme habitual amb historial suficient', () => {
    const hist = [new Map([[1, 10000]]), new Map([[1, 10000]]), new Map([[1, 11000]])];
    const alerts = buildAlerts({
      currentByCat: new Map([[1, 40000]]), // molt per sobre del ritme (~10300 * progrés)
      historyByCat: hist,
      budgets: new Map(),
      daysLeft: 20,
      periodTotalDays: 30,
    });
    expect(alerts.some((a) => a.kind === 'per sobre del ritme habitual')).toBe(true);
  });

  test('avisos: despesa normal no salta', () => {
    const hist = [new Map([[1, 10000]]), new Map([[1, 10500]])];
    const alerts = buildAlerts({
      currentByCat: new Map([[1, 3400]]), // en ritme
      historyByCat: hist,
      budgets: new Map(),
      daysLeft: 20,
      periodTotalDays: 30,
    });
    expect(alerts).toHaveLength(0);
  });

  test('daysLeftInPeriod', () => {
    const p = periodFor('2026-11-08', 1);
    expect(daysLeftInPeriod(p, '2026-11-08')).toBe(23);
    expect(daysLeftInPeriod(p, '2026-11-30')).toBe(1);
    expect(daysLeftInPeriod(p, '2026-12-05')).toBe(0);
  });

  test('savingsStatus', () => {
    expect(savingsStatus({ incomeCents: 180000, expenseCents: 140000, goalCents: 30000, goalPct: null })).toMatchObject({ targetCents: 30000, savedCents: 40000, onTrack: true });
    expect(savingsStatus({ incomeCents: 180000, expenseCents: 170000, goalCents: 30000, goalPct: null })).toMatchObject({ onTrack: false });
    expect(savingsStatus({ incomeCents: 100000, expenseCents: 50000, goalCents: null, goalPct: 20 })).toMatchObject({ targetCents: 20000 });
    expect(savingsStatus({ incomeCents: 100000, expenseCents: 50000, goalCents: null, goalPct: null })).toBeNull();
  });
});

describe('recommend', () => {
  const format = (c: number) => `${(c / 100).toFixed(2)}€`;

  test('sense ingressos no hi ha recomanació', () => {
    expect(recommendSavings({ incomeCents: 0, fixedCents: 0, variableHistoryCents: [], format })).toBeNull();
  });

  test('amb historial: base - fixes - variable, amb sostre', () => {
    const r = recommendSavings({ incomeCents: 185000, fixedCents: 66000, variableHistoryCents: [70000, 68000, 72000], format })!;
    expect(r.suggestedCents).toBe(185000 - 66000 - 70000);
    expect(r.confidence).toBe('alta');
    expect(r.reasons.join(' ')).toContain('Base del mes');
  });

  test('sense historial: variable provisional i confiança baixa', () => {
    const r = recommendSavings({ incomeCents: 200000, fixedCents: 60000, variableHistoryCents: [], format })!;
    expect(r.variableCents).toBe(90000);
    expect(r.suggestedCents).toBe(50000);
    expect(r.confidence).toBe('baixa');
  });

  test('marge negatiu dona 0, mai negatiu', () => {
    const r = recommendSavings({ incomeCents: 100000, fixedCents: 70000, variableHistoryCents: [60000, 60000, 60000], format })!;
    expect(r.suggestedCents).toBe(0);
  });

  test('sostre del 30%', () => {
    const r = recommendSavings({ incomeCents: 300000, fixedCents: 20000, variableHistoryCents: [10000, 10000, 10000], format })!;
    expect(r.suggestedCents).toBe(90000);
  });
});

describe('csv', () => {
  test('anada i tornada', () => {
    const rows = [{
      date: '2026-11-05', type: 'despesa' as const, category: 'Menjar i casa', account: 'Banc',
      amountCents: 6240, note: 'Mercadona, setmanal',
    }];
    const text = toCsv(rows);
    expect(text).toContain('data;tipus;categoria;compte;import;nota');
    const { rows: parsed, errors } = fromCsv(text);
    expect(errors).toHaveLength(0);
    expect(parsed[0]).toMatchObject({ date: '2026-11-05', type: 'despesa', amountCents: 6240, note: 'Mercadona, setmanal' });
  });

  test('línies dolentes reporten errors sense petar', () => {
    const { rows, errors } = fromCsv('data;tipus;categoria;compte;import;nota\nno-es-data;despesa;X;Banc;10,00;y\n2026-11-05;despesa;X;Banc;abc;y');
    expect(rows).toHaveLength(0);
    expect(errors.length).toBe(2);
  });
});

describe('recurring', () => {
  test('genera els dies pendents fins avui', () => {
    const due = pendingOccurrences({ dayOfMonth: 5, lastGeneratedDate: '2026-09-05' }, '2026-11-08');
    expect(due).toEqual(['2026-10-05', '2026-11-05']);
  });

  test('cap pendent si ja està al dia', () => {
    expect(pendingOccurrences({ dayOfMonth: 5, lastGeneratedDate: '2026-11-05' }, '2026-11-08')).toEqual([]);
  });

  test('dia futur del mes actual encara no toca', () => {
    expect(pendingOccurrences({ dayOfMonth: 12, lastGeneratedDate: '2026-10-12' }, '2026-11-08')).toEqual([]);
  });

  test('dia 31 en mes curt fa servir l’últim dia', () => {
    const due = pendingOccurrences({ dayOfMonth: 31, lastGeneratedDate: '2026-01-31' }, '2026-03-02');
    expect(due).toEqual(['2026-02-28']);
  });

  test('sense historial genera fins a maxBack mesos', () => {
    const due = pendingOccurrences({ dayOfMonth: 1, lastGeneratedDate: null }, '2026-11-08', 3);
    expect(due).toEqual(['2026-09-01', '2026-10-01', '2026-11-01']);
  });
});

import { incomeForBasis } from '../finance';
test('base automàtica: ingressos del mes anterior sense reemborsaments', () => {
  const txs = [
    { type: 'ingres', amountCents: 179550, categoryId: 20 }, // nòmina
    { type: 'ingres', amountCents: 3300, categoryId: 22 }, // bizum rebut
    { type: 'ingres', amountCents: 5000, categoryId: 21 }, // reemborsament
    { type: 'despesa', amountCents: 9000, categoryId: 1 },
  ];
  expect(incomeForBasis(txs, [21])).toBe(182850);
  expect(incomeForBasis([], [21])).toBe(0);
});
