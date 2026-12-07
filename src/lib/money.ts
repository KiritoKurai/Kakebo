// Diners: sempre cèntims enters, mai floats.

const fmt = new Intl.NumberFormat('ca-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const fmt0 = new Intl.NumberFormat('ca-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatCents(cents: number): string {
  return fmt.format(cents / 100);
}

// Format compacte sense decimals quan són zeros: 12 € / 12,50 €
export function formatCentsCompact(cents: number): string {
  if (cents % 100 === 0) return fmt0.format(cents / 100);
  return fmt.format(cents / 100);
}

// Entrada des del teclat: el text tal com l'escrius, amb coma decimal.
// Primer els euros, després la coma i els cèntims: "1234", "12,5", "0,99".
export const MAX_INT_DIGITS = 7;

export function digitsToCents(text: string): number {
  const m = text.replace(/[^0-9,]/g, '').match(/^(\d*)(?:,(\d{0,2}))?/);
  const ent = m?.[1] || '0';
  const dec = (m?.[2] ?? '').padEnd(2, '0');
  return parseInt(ent, 10) * 100 + parseInt(dec, 10);
}

// Per editar un import existent: 1250 → "12,50", 1200 → "12"
export function centsToDigits(cents: number): string {
  if (cents <= 0) return '';
  const e = Math.floor(cents / 100);
  const r = cents % 100;
  return r ? `${e},${r < 10 ? '0' : ''}${r}` : String(e);
}

// Una tecla del teclat aplicada al text: dígit, coma o esborrar
export function pressAmountKey(text: string, key: string, allowDecimal = true): string {
  if (key === 'back') return text.slice(0, -1);
  if (key === ',') {
    if (!allowDecimal || text.includes(',')) return text;
    return (text === '' ? '0' : text) + ',';
  }
  if (!/^\d$/.test(key)) return text;
  if (text.includes(',')) {
    return text.split(',')[1].length >= 2 ? text : text + key;
  }
  const next = (text === '0' ? '' : text) + key;
  return next.length > MAX_INT_DIGITS ? text : next;
}

// Com es veu mentre s'escriu: "1234,5" → "1.234,5" (sense omplir decimals)
export function digitsDisplay(text: string): string {
  if (text === '') return '0';
  const [e, d] = text.split(',');
  const ent = (e || '0').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return d === undefined ? ent : `${ent},${d}`;
}

// Parseig tolerant d'import textual (CSV/importació): "12,34", "12.34", "1.234,56"
export function parseAmountToCents(raw: string): number | null {
  let s = raw.trim().replace(/[€\s]/g, '');
  if (s === '') return null;
  const hasComma = s.includes(',');
  const hasDot = s.includes('.');
  if (hasComma && hasDot) {
    // format europeu: punts de milers, coma decimal
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (hasComma) {
    s = s.replace(',', '.');
  }
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}
