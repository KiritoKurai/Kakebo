// Exportació/importació CSV de moviments. Columnes:
// data,tipus,categoria,compte,import,nota

import { parseAmountToCents } from './money';

export interface CsvRow {
  date: string;
  type: 'despesa' | 'ingres';
  category: string;
  account: string;
  amountCents: number;
  note: string;
}

function esc(s: string): string {
  if (/[",;\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(rows: CsvRow[]): string {
  const head = 'data;tipus;categoria;compte;import;nota';
  const lines = rows.map((r) =>
    [
      r.date,
      r.type,
      esc(r.category),
      esc(r.account),
      (r.amountCents / 100).toFixed(2).replace('.', ','),
      esc(r.note),
    ].join(';'),
  );
  return [head, ...lines].join('\n') + '\n';
}

// Accepta separador ; o , (detectat per la capçalera)
export function fromCsv(text: string): { rows: CsvRow[]; errors: string[] } {
  const errors: string[] = [];
  const rows: CsvRow[] = [];
  const lines = text.replace(/\r/g, '').split('\n').filter((l) => l.trim() !== '');
  if (lines.length === 0) return { rows, errors: ['Fitxer buit'] };
  const sep = lines[0].includes(';') ? ';' : ',';
  const start = /data/i.test(lines[0]) ? 1 : 0;
  for (let i = start; i < lines.length; i++) {
    const parts = splitLine(lines[i], sep);
    if (parts.length < 5) {
      errors.push(`Línia ${i + 1}: poques columnes`);
      continue;
    }
    const [date, typeRaw, category, account, amountRaw, ...noteParts] = parts;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      errors.push(`Línia ${i + 1}: data invàlida (${date})`);
      continue;
    }
    const type = /ingr/i.test(typeRaw) ? 'ingres' : 'despesa';
    const amountCents = parseAmountToCents(amountRaw);
    if (amountCents == null || amountCents <= 0) {
      errors.push(`Línia ${i + 1}: import invàlid (${amountRaw})`);
      continue;
    }
    rows.push({
      date: date.trim(),
      type,
      category: category.trim() || 'Altres',
      account: account.trim() || 'Banc',
      amountCents,
      note: noteParts.join(sep).trim(),
    });
  }
  return { rows, errors };
}

function splitLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQ) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') inQ = false;
      else cur += c;
    } else if (c === '"') inQ = true;
    else if (c === sep) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}
