// Importació d'extractes bancaris (CSV de CaixaBankNow).
// Lògica pura: lectura del fitxer, suggeriment de categoria, duplicats i
// parelles càrrec/devolució que es compensen.
//
// Format CaixaBankNow (exportació CSV del compte):
//   Titular;IBAN;Període;Saldo disponible
//   Nom;ES29...;01/11/2026-30/11/2026;3265.91
//   Concepte;Data;Import;Saldo
//   MERCADONA C/AGER;12/11/2026;-59.63;3.031,39EUR
//   ;;;

import { Category, Transaction, TxType } from '../data/types';
import { addDays, daysBetween } from './dates';

export interface BankRow {
  date: string; // YYYY-MM-DD
  type: TxType;
  amountCents: number; // sempre positiu
  concept: string; // tal com ve del banc
  key: string; // concepte normalitzat (per a regles i agrupar)
}

export interface BankFile {
  rows: BankRow[];
  iban: string | null;
  holder: string | null;
  periodLabel: string | null;
  errors: string[];
}

// ---------- lectura ----------

export function normalizeConcept(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

// "-10.0", "1795.5", "-1.234,56", "3.031,39EUR" → cèntims amb signe
export function parseSignedAmount(raw: string): number | null {
  let s = raw.trim().replace(/EUR|€|\s/gi, '');
  if (s === '') return null;
  let sign = 1;
  if (s.startsWith('-')) {
    sign = -1;
    s = s.slice(1);
  } else if (s.startsWith('+')) s = s.slice(1);
  const hasComma = s.includes(',');
  const hasDot = s.includes('.');
  if (hasComma && hasDot) s = s.replace(/\./g, '').replace(',', '.');
  else if (hasComma) s = s.replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  return sign * Math.round(Number(s) * 100);
}

// dd/mm/aaaa → aaaa-mm-dd
export function parseBankDate(raw: string): string | null {
  const m = raw.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (!m) return null;
  const d = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return `${m[3]}-${mo < 10 ? '0' : ''}${mo}-${d < 10 ? '0' : ''}${d}`;
}

function splitCsv(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQ) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQ = false;
      else cur += c;
    } else if (c === '"') inQ = true;
    else if (c === sep) { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim());
}

const H_CONCEPT = /^(concepte|concepto|descripci[oó]n?|concept)$/i;
const H_DATE = /^(data|fecha|date|data valor|fecha valor|f\.? ?valor|data operaci[oó]|fecha operaci[oó]n)$/i;
const H_AMOUNT = /^(import|importe|amount|quantitat|cantidad)$/i;

export function parseBankCsv(text: string): BankFile {
  const res: BankFile = { rows: [], iban: null, holder: null, periodLabel: null, errors: [] };
  const lines = text.replace(/^﻿/, '').replace(/\r/g, '').split('\n');
  const sep = lines.some((l) => l.includes(';')) ? ';' : ',';

  // Capçalera de dades: la primera línia que té concepte, data i import
  let hIdx = -1;
  let ci = -1, di = -1, ai = -1;
  for (let i = 0; i < lines.length; i++) {
    const cols = splitCsv(lines[i], sep);
    const c = cols.findIndex((x) => H_CONCEPT.test(x));
    const d = cols.findIndex((x) => H_DATE.test(x));
    const a = cols.findIndex((x) => H_AMOUNT.test(x));
    if (c >= 0 && d >= 0 && a >= 0) { hIdx = i; ci = c; di = d; ai = a; break; }
  }
  if (hIdx < 0) {
    res.errors.push('No trobo les columnes Concepte, Data i Import. Exporta els moviments en CSV des de CaixaBankNow.');
    return res;
  }

  // Metadades (titular, IBAN, període) de les línies anteriors
  for (let i = 0; i + 1 < hIdx; i++) {
    const head = splitCsv(lines[i], sep);
    const vals = splitCsv(lines[i + 1], sep);
    head.forEach((h, j) => {
      const v = vals[j] ?? '';
      if (/iban/i.test(h) && v) res.iban = v.replace(/\s/g, '');
      else if (/titular/i.test(h) && v) res.holder = v;
      else if (/per[ií]od/i.test(h) && v) res.periodLabel = v;
    });
  }

  for (let i = hIdx + 1; i < lines.length; i++) {
    const cols = splitCsv(lines[i], sep);
    if (cols.every((x) => x === '')) continue;
    const concept = (cols[ci] ?? '').trim();
    const date = parseBankDate(cols[di] ?? '');
    const amount = parseSignedAmount(cols[ai] ?? '');
    if (!date || amount == null) {
      res.errors.push(`Línia ${i + 1}: no s'ha pogut llegir`);
      continue;
    }
    if (amount === 0) continue;
    res.rows.push({
      date,
      type: amount < 0 ? 'despesa' : 'ingres',
      amountCents: Math.abs(amount),
      concept: concept || 'Moviment',
      key: normalizeConcept(concept || 'Moviment'),
    });
  }
  return res;
}

// ---------- categories ----------

// Conceptes genèrics: no diuen on has gastat, així que no se n'aprèn regla.
const GENERIC = [
  /^BIZUM/, /^COMPRA AMB TARGETA/, /^COMPRA CON TARJETA/, /^PAGAMENT TRANSFER/, /^PAGO TRANSFER/,
  /^TRANSFERENCIA/, /^TRANSF /, /^TRASPAS/, /^PAGAMENT TRASPASSOS/, /^PAYPAL/, /^DEVOLUCIO/,
  /^DEVOLUCION/, /^REINTEGRAMENT/, /^REINTEGRO/, /^RECIBO$/, /^REBUT$/, /^MOVIMENT$/,
];

export function isGenericConcept(key: string): boolean {
  return GENERIC.some((r) => r.test(key));
}

// Paraules clau → nom de categoria per defecte de Kakebo
const KEYWORDS: Array<{ cat: string; kind: TxType; words: RegExp }> = [
  { cat: 'Nòmina', kind: 'ingres', words: /NOMINA|NÓMINA|SALARI|SUELDO/ },
  { cat: 'Reemborsament', kind: 'ingres', words: /DEVOLUCI|REEMBOLS|ABONAMENT|ABONO|DEVOL\./ },
  { cat: 'Menjar i casa', kind: 'despesa', words: /MERCADONA|CONDIS|CARREFOUR|ALDI|LIDL|BONPREU|BON PREU|CAPRABO|ESCLAT|CONSUM|SORLI|AHORRAMAS|EROSKI|\bDIA\b|PA NATURAL|\bFORN|FLECA|PANADER|CARNISS|FRUITER|SUPERMERCAT|SUPERMERCADO/ },
  { cat: 'Restaurants', kind: 'despesa', words: /RESTAUR|TELEMAKI|COFFEE|CAFE|CAFETER|\bBAR\b|GLOVO|JUST ?EAT|UBER ?EATS|BURGER|MCDONALD|KFC|TELEPIZZA|DOMINO|GOIKO|FOSTER|MONTADITOS|VIVARI|PIZZ|SUSHI|RAMEN|TAPAS|CERVESER/ },
  { cat: 'Transport', kind: 'despesa', words: /REPSOL|WAYLET|CEPSA|GALP|SHELL|PETRONOR|PLENOIL|BALLENOIL|\bBP\b|GASOLIN|PARKING|APARCAMENT|APARCAMIENTO|MOVILIDAD|RENFE|\bTMB\b|\bFGC\b|AUTOPISTA|PEATGE|PEAJE|\bVIA-?T\b|\bTAXI|CABIFY|\bUBER\b|\bBOLT\b|\bITV\b|\bTALLER/ },
  { cat: 'Subscripcions', kind: 'despesa', words: /ANTHROPIC|CLAUDE|OPENAI|CHATGPT|CHARACTER\.?AI|HUGGINGFACE|GITHUB|NETFLIX|SPOTIFY|HBO|MAX\.COM|DISNEY|PRIME VIDEO|YOUTUBE|CRUNCHYROLL|ICLOUD|APPLE\.COM|GOOGLE ?ONE|DROPBOX|AUDIBLE|PATREON/ },
  { cat: 'Oci', kind: 'despesa', words: /SUPERCELL|STEAM|PLAYSTATION|NINTENDO|XBOX|EPIC ?GAMES|RIOT|\bCINE|YELMO|KINEPOLIS|TEATRE|TEATRO|TICKETMASTER|ENTRADES/ },
  { cat: 'Salut', kind: 'despesa', words: /FARMACIA|FARMÀCIA|CLINICA|DENTAL|DENTIST|OPTICA|FISIO|HOSPITAL/ },
  { cat: 'Roba', kind: 'despesa', words: /PRIMARK|CELIO|ZARA|PULL ?& ?BEAR|BERSHKA|STRADIVARIUS|MASSIMO|\bH ?& ?M\b|DECATHLON|SPRINGFIELD|JACK ?& ?JONES|LEFTIES|UNIQLO|KIABI|SHEIN|VINTED/ },
  { cat: 'Mascota', kind: 'despesa', words: /KIWOKO|TIENDANIMAL|ZOOPLUS|VETERIN|\bMASCOT/ },
  { cat: 'Habitatge', kind: 'despesa', words: /IKEA|LEROY|BRICO|ENDESA|NATURGY|IBERDROLA|HOLALUZ|AIGUES|SOREA|MOVISTAR|VODAFONE|ORANGE|\bDIGI\b|FINETWORK|LOWI|SIMYO|HIPOTECA|LLOGUER|ALQUILER|COMUNITAT/ },
  { cat: 'Viatges', kind: 'despesa', words: /BOOKING|AIRBNB|VUELING|RYANAIR|IBERIA|HOTEL|EXPEDIA/ },
  { cat: 'Educació', kind: 'despesa', words: /LLIBRERI|LIBRERI|CASA DEL LLIBRE|FNAC|ACADEM|UDEMY|COURSERA/ },
];

const FALLBACK: Record<TxType, string> = { despesa: 'Altres', ingres: 'Altres ingressos' };

export type CategorySource = 'apresa' | 'paraula' | 'defecte';

export function suggestCategory(
  row: BankRow,
  rules: Record<string, number>,
  categories: Category[],
): { categoryId: number; source: CategorySource } {
  const ofKind = categories.filter((c) => c.kind === row.type && !c.archived);
  const learned = rules[row.key];
  if (learned != null && ofKind.some((c) => c.id === learned)) return { categoryId: learned, source: 'apresa' };
  for (const k of KEYWORDS) {
    if (k.kind !== row.type || !k.words.test(row.key)) continue;
    const c = ofKind.find((x) => x.name === k.cat);
    if (c) return { categoryId: c.id, source: 'paraula' };
  }
  const fb = ofKind.find((c) => c.name === FALLBACK[row.type]) ?? ofKind[ofKind.length - 1];
  return { categoryId: fb?.id ?? 0, source: 'defecte' };
}

// ---------- previsualització ----------

export type RowStatus = 'nou' | 'duplicat' | 'compensat';

export interface PreviewRow extends BankRow {
  id: number;
  categoryId: number;
  source: CategorySource;
  status: RowStatus;
  selected: boolean;
}

// Un moviment del banc ja és a Kakebo si hi ha un moviment amb el mateix
// tipus i import el mateix dia (o fins a 3 dies de diferència si és un fix
// generat automàticament, que sovint no cau exactament el dia del càrrec).
export function markDuplicates(rows: PreviewRow[], existing: Transaction[]): void {
  const used = new Set<number>();
  const byDate = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  for (const r of byDate) {
    const exact = existing.find((t) => !used.has(t.id) && t.type === r.type && t.amountCents === r.amountCents && t.date === r.date);
    const near = exact ?? existing.find(
      (t) => !used.has(t.id) && t.recurringId != null && t.type === r.type && t.amountCents === r.amountCents
        && Math.abs(daysBetween(t.date, r.date)) <= 3,
    );
    if (near) {
      used.add(near.id);
      r.status = 'duplicat';
      r.selected = false;
    }
  }
}

// Càrrec i devolució del mateix import en ±3 dies (p. ex. la preautorització
// de 50 € de Waylet): es compensen i per defecte no s'importen.
export function markRefundPairs(rows: PreviewRow[]): void {
  for (const inc of rows) {
    if (inc.type !== 'ingres' || inc.status !== 'nou' || !/DEVOLUCI|REEMBOLS|ANUL/.test(inc.key)) continue;
    // el càrrec més proper en dates (normalment el mateix dia)
    const exp = rows
      .filter((r) => r.status === 'nou' && r.type === 'despesa' && r.amountCents === inc.amountCents
        && Math.abs(daysBetween(r.date, inc.date)) <= 3)
      .sort((a, b) => Math.abs(daysBetween(a.date, inc.date)) - Math.abs(daysBetween(b.date, inc.date)))[0];
    if (exp) {
      inc.status = exp.status = 'compensat';
      inc.selected = exp.selected = false;
    }
  }
}

export function buildPreview(
  file: BankFile,
  rules: Record<string, number>,
  categories: Category[],
  existing: Transaction[],
): PreviewRow[] {
  const rows: PreviewRow[] = file.rows.map((r, i) => {
    const s = suggestCategory(r, rules, categories);
    return { ...r, id: i, categoryId: s.categoryId, source: s.source, status: 'nou', selected: true };
  });
  markDuplicates(rows, existing);
  markRefundPairs(rows);
  return rows;
}

export function dateRange(rows: BankRow[]): { start: string; end: string } | null {
  if (rows.length === 0) return null;
  let start = rows[0].date;
  let end = rows[0].date;
  for (const r of rows) {
    if (r.date < start) start = r.date;
    if (r.date > end) end = r.date;
  }
  // marge per als fixos generats uns dies abans o després
  return { start: addDays(start, -3), end: addDays(end, 3) };
}

// Text de la nota: el concepte del banc, una mica més llegible
export function prettyConcept(s: string): string {
  const t = s.replace(/\s+/g, ' ').trim();
  if (t !== t.toUpperCase()) return t;
  return t.toLowerCase().replace(/(^|[\s/.\-(])([a-zà-ú])/g, (_m, p, c) => p + c.toUpperCase());
}
