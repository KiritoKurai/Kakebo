// Generació de moviments recurrents (fixes i subscripcions): lògica pura.

import { addDays, addMonths, clampDay, parseDate, toDateStr } from './dates';

// Dates pendents de generar per una regla: des de després de l'última generada
// fins avui (inclòs), mirant com a molt maxBack mesos enrere.
export function pendingOccurrences(
  rule: { dayOfMonth: number; lastGeneratedDate: string | null },
  today: string,
  maxBack = 12,
): string[] {
  const out: string[] = [];
  const after = rule.lastGeneratedDate ?? '0000-00-00';
  const t = parseDate(today);
  for (let i = 0; i < maxBack; i++) {
    // mes objectiu: mes actual - i
    const target = addMonths(toDateStr(t.y, t.m, 1), -i);
    const { y, m } = parseDate(target);
    const date = toDateStr(y, m, clampDay(y, m, rule.dayOfMonth));
    if (date > today) continue;
    if (date <= after) break; // ordenat de nou a vell: ja ho tenim
    out.push(date);
  }
  return out.reverse(); // cronològic
}

// Suma dels fixos de despesa actius amb ocurrència encara pendent dins el
// període (de demà fins al final del període). Cada regla compta una vegada.
export function pendingFixedInPeriod(
  rules: Array<{ amountCents: number; dayOfMonth: number; active: boolean }>,
  period: { start: string; end: string },
  today: string,
): number {
  const from = period.start > today ? period.start : addDays(today, 1);
  if (from > period.end) return 0;
  const { y: y1, m: m1 } = parseDate(from);
  const { y: y2, m: m2 } = parseDate(period.end);
  let sum = 0;
  for (const r of rules) {
    if (!r.active) continue;
    const c1 = toDateStr(y1, m1, clampDay(y1, m1, r.dayOfMonth));
    if (c1 >= from && c1 <= period.end) { sum += r.amountCents; continue; }
    if (y2 !== y1 || m2 !== m1) {
      const c2 = toDateStr(y2, m2, clampDay(y2, m2, r.dayOfMonth));
      if (c2 >= from && c2 <= period.end) sum += r.amountCents;
    }
  }
  return sum;
}
