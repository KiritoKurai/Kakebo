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

// Entrada des del teclat: euros amb coma decimal manual.
// "12" = 12 €, "12,50" = 12,50 €. Mai s'arrodoneix en silenci: el teclat
// no deixa escriure més de 2 decimals.
export function parseAmountInput(input: string): number {
  const s = input.trim();
  if (!/^\d{1,7}(,\d{1,2})?$/.test(s)) return 0;
  const [e, d = ''] = s.split(',');
  return parseInt(e, 10) * 100 + parseInt((d + '0').slice(0, 2), 10);
}

// Prefill d'edició: cèntims → text d'entrada (1250 → "12,50", 1200 → "12")
export function centsToAmountInput(cents: number): string {
  if (cents <= 0) return '';
  const euros = Math.floor(cents / 100);
  const rest = cents % 100;
  if (rest === 0) return String(euros);
  return `${euros},${rest < 10 ? '0' : ''}${rest}`;
}

// Import mentre s'escriu: es mostra el text tal qual el tecleja l'usuari.
export function amountInputDisplay(input: string): string {
  return input === '' ? '0,00' : input;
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
