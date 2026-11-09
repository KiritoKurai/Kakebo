// Utilitats de dates pures. Tota l'app treballa amb cadenes locals YYYY-MM-DD
// per evitar problemes de zona horària.

export const MONTHS_CA = [
  'gener', 'febrer', 'març', 'abril', 'maig', 'juny',
  'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre',
];

export const WEEKDAYS_CA = ['dg.', 'dl.', 'dt.', 'dc.', 'dj.', 'dv.', 'ds.'];

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toDateStr(y: number, m: number, d: number): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

export function todayStr(now: Date = new Date()): string {
  return toDateStr(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function parseDate(s: string): { y: number; m: number; d: number } {
  const [y, m, d] = s.split('-').map((x) => parseInt(x, 10));
  return { y, m, d };
}

export function daysInMonth(y: number, m: number): number {
  return new Date(y, m, 0).getDate(); // m és 1-based aquí
}

export function addDays(s: string, n: number): string {
  const { y, m, d } = parseDate(s);
  const dt = new Date(y, m - 1, d + n);
  return toDateStr(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

export function addMonths(s: string, n: number): string {
  const { y, m, d } = parseDate(s);
  const dt = new Date(y, m - 1 + n, 1);
  const dim = daysInMonth(dt.getFullYear(), dt.getMonth() + 1);
  return toDateStr(dt.getFullYear(), dt.getMonth() + 1, Math.min(d, dim));
}

export function weekdayOf(s: string): number {
  const { y, m, d } = parseDate(s);
  return new Date(y, m - 1, d).getDay(); // 0 = diumenge
}

export function clampDay(y: number, m: number, day: number): number {
  return Math.min(day, daysInMonth(y, m));
}

export interface Period {
  key: string; // YYYY-MM del mes d'inici del període
  start: string; // YYYY-MM-DD inclusiu
  end: string; // YYYY-MM-DD inclusiu
  label: string; // "novembre 2026" o "25 oct – 24 nov"
}

// Període pressupostari que conté la data, segons el dia d'inici triat.
export function periodFor(dateStr: string, startDay: number): Period {
  const { y, m, d } = parseDate(dateStr);
  let startY = y;
  let startM = m;
  if (startDay > 1 && d < startDay) {
    const prev = new Date(y, m - 2, 1);
    startY = prev.getFullYear();
    startM = prev.getMonth() + 1;
  }
  const start = toDateStr(startY, startM, clampDay(startY, startM, startDay));
  const next = addMonths(start, 1);
  const end = addDays(next, -1);
  const key = `${startY}-${pad2(startM)}`;
  const sp = parseDate(start);
  const ep = parseDate(end);
  const label =
    startDay === 1
      ? `${MONTHS_CA[sp.m - 1]} ${sp.y}`
      : `${sp.d} ${MONTHS_CA[sp.m - 1].slice(0, 3)} – ${ep.d} ${MONTHS_CA[ep.m - 1].slice(0, 3)}`;
  return { key, start, end, label };
}

// N períodes anteriors al donat (sense incloure'l), del més recent al més antic.
export function previousPeriods(period: Period, n: number, startDay: number): Period[] {
  const out: Period[] = [];
  let cursor = period;
  for (let i = 0; i < n; i++) {
    const prevStart = addMonths(cursor.start, -1);
    cursor = periodFor(prevStart, startDay);
    out.push(cursor);
  }
  return out;
}

export function daysBetween(a: string, b: string): number {
  const pa = parseDate(a);
  const pb = parseDate(b);
  const ta = Date.UTC(pa.y, pa.m - 1, pa.d);
  const tb = Date.UTC(pb.y, pb.m - 1, pb.d);
  return Math.round((tb - ta) / 86400000);
}

export function formatLong(s: string): string {
  const { y, m, d } = parseDate(s);
  return `${d} de ${MONTHS_CA[m - 1]} de ${y}`;
}

export function formatShort(s: string): string {
  const { m, d } = parseDate(s);
  return `${d} ${MONTHS_CA[m - 1].slice(0, 3)}`;
}
