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

// Entrada des del teclat numèric: string de dígits → cèntims
export function digitsToCents(digits: string): number {
  const clean = digits.replace(/[^0-9]/g, '');
  if (clean === '') return 0;
  return parseInt(clean, 10);
}

export function centsToDigits(cents: number): string {
  return cents > 0 ? String(cents) : '';
}

// Format de l'import mentre s'escriu al teclat: dígits → "12,34"
export function digitsDisplay(digits: string): string {
  const cents = digitsToCents(digits);
  const euros = Math.floor(cents / 100);
  const rest = cents % 100;
  return `${euros},${rest < 10 ? '0' : ''}${rest}`;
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
