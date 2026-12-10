// Importació d'extractes de CaixaBankNow amb un CSV inventat amb el format real.

import * as fs from 'fs';
import * as path from 'path';
import {
  parseBankCsv, parseSignedAmount, parseBankDate, buildPreview, suggestCategory, isGenericConcept,
  prettyConcept, normalizeConcept,
} from '../bankImport';
import { DEFAULT_CATEGORIES } from '../seed';
import { Category, Transaction } from '../../data/types';
import { incomeForBasis } from '../finance';

const csv = fs.readFileSync(path.join(__dirname, 'fixtures', 'caixabank-nov.csv'), 'utf8');
const cats: Category[] = DEFAULT_CATEGORIES.map((c, i) => ({
  id: i + 1, name: c.name, icon: c.icon, color: c.color, kind: c.kind, budgetCents: null, sortOrder: i, archived: false,
}));
const catName = (id: number) => cats.find((c) => c.id === id)!.name;

describe('lectura CSV CaixaBankNow', () => {
  const f = parseBankCsv(csv);

  test('llegeix metadades i tots els moviments, saltant les línies buides', () => {
    expect(f.errors).toEqual([]);
    expect(f.rows).toHaveLength(17);
    expect(f.iban).toBe('ES0000000000000000000000');
    expect(f.periodLabel).toBe('01/11/2026-30/11/2026');
  });

  test('signe, cèntims i data', () => {
    const nomina = f.rows.find((r) => r.key === 'NOMINA (TRF)')!;
    expect(nomina).toMatchObject({ type: 'ingres', amountCents: 150000, date: '2026-11-27' });
    const merca = f.rows.find((r) => r.key.startsWith('MERCADONA'))!;
    expect(merca).toMatchObject({ type: 'despesa', amountCents: 4510, date: '2026-11-12' });
  });

  test('imports en diversos formats', () => {
    expect(parseSignedAmount('-10.0')).toBe(-1000);
    expect(parseSignedAmount('1795.5')).toBe(179550);
    expect(parseSignedAmount('3.031,39EUR')).toBe(303139);
    expect(parseSignedAmount('-1.234,56')).toBe(-123456);
    expect(parseSignedAmount('-1,234.56')).toBe(-123456);
    expect(parseSignedAmount('-575.10')).toBe(-57510);
    expect(parseSignedAmount('abc')).toBeNull();
    expect(parseBankDate('05/11/2026')).toBe('2026-11-05');
    expect(parseBankDate('2026-11-05')).toBeNull();
  });

  test('fitxer que no és de banc', () => {
    expect(parseBankCsv('hola;adeu\n1;2').errors.length).toBe(1);
  });
});

describe('categories', () => {
  const f = parseBankCsv(csv);
  const cat = (key: string, rules: Record<string, number> = {}) =>
    catName(suggestCategory(f.rows.find((r) => r.key === key)!, rules, cats).categoryId);

  test('paraules clau', () => {
    expect(cat('NOMINA (TRF)')).toBe('Nòmina');
    expect(cat('MERCADONA C/MAJOR')).toBe('Menjar i casa');
    expect(cat('REPSOL WAYLET')).toBe('Transport');
    expect(cat('ANTHROPIC* CLAUDE')).toBe('Subscripcions');
    expect(cat('FARMACIA CENTRE')).toBe('Salut');
    expect(cat('PRIMARK CENTRE')).toBe('Roba');
    expect(cat('SUPERCELL')).toBe('Oci');
    expect(cat('PAYPAL EUROPE')).toBe('Altres');
    expect(cat('BIZUM ENVIAT')).toBe('Altres');
    expect(cat('BIZUM REBUT')).toBe('Altres ingressos');
  });

  test('una regla apresa guanya a les paraules clau', () => {
    const oci = cats.find((c) => c.name === 'Oci')!.id;
    expect(cat('MERCADONA C/MAJOR', { 'MERCADONA C/MAJOR': oci })).toBe('Oci');
  });

  test('els conceptes genèrics no s’aprenen', () => {
    expect(isGenericConcept('BIZUM ENVIAT')).toBe(true);
    expect(isGenericConcept('COMPRA AMB TARGETA')).toBe(true);
    expect(isGenericConcept('VIVARI')).toBe(false);
  });
});

describe('previsualització', () => {
  const f = parseBankCsv(csv);

  test('preautorització de Waylet: càrrec i devolució es compensen', () => {
    const rows = buildPreview(f, {}, cats, []);
    const day = rows.filter((r) => r.date === '2026-11-28');
    expect(day.find((r) => r.key === 'REPSOL WAYLET')!.status).toBe('compensat');
    expect(day.find((r) => r.key === 'DEVOLUCIO COMPRA')!.status).toBe('compensat');
    expect(day.find((r) => r.key === 'COMPRA AMB TARGETA')!.selected).toBe(true);
    expect(rows.filter((r) => r.status === 'compensat')).toHaveLength(4); // 28/11 i 10/11
  });

  test('el que ja és a Kakebo surt com a duplicat (dos bizums iguals: només un)', () => {
    const existing: Transaction[] = [
      { id: 1, type: 'despesa', amountCents: 4510, categoryId: 1, accountId: 1, date: '2026-11-12', note: '', recurringId: null, createdAt: '' },
      // fix generat el dia 3 però cobrat el 5
      { id: 2, type: 'despesa', amountCents: 1800, categoryId: 5, accountId: 1, date: '2026-11-03', note: 'Claude', recurringId: 7, createdAt: '' },
      // un sol bizum de 20 € el 30/11 (al banc n'hi ha un de 20 i un de 50)
      { id: 3, type: 'despesa', amountCents: 2000, categoryId: 12, accountId: 1, date: '2026-11-30', note: '', recurringId: null, createdAt: '' },
    ];
    const rows = buildPreview(f, {}, cats, existing);
    const dups = rows.filter((r) => r.status === 'duplicat');
    expect(dups.map((r) => r.key).sort()).toEqual(['ANTHROPIC* CLAUDE', 'BIZUM ENVIAT', 'MERCADONA C/MAJOR']);
    expect(dups.every((r) => !r.selected)).toBe(true);
    expect(rows.filter((r) => r.date === '2026-11-30' && r.amountCents === 5000)[0].status).toBe('nou');
  });

  test('un apunt fet a mà l\'endemà també compta com a repetit', () => {
    const manual: Transaction[] = [
      { id: 9, type: 'despesa', amountCents: 2500, categoryId: 12, accountId: 1, date: '2026-11-30', note: 'Primark', recurringId: null, createdAt: '' },
    ];
    const rows = buildPreview(f, {}, cats, manual);
    expect(rows.find((r) => r.key === 'PRIMARK CENTRE')!.status).toBe('duplicat');
  });

  test('tornar a importar el mateix fitxer no duplica res', () => {
    const first = buildPreview(f, {}, cats, []).filter((r) => r.selected);
    const existing: Transaction[] = first.map((r, i) => ({
      id: i + 1, type: r.type, amountCents: r.amountCents, categoryId: r.categoryId, accountId: 1,
      date: r.date, note: r.concept, recurringId: null, createdAt: '',
    }));
    const again = buildPreview(f, {}, cats, existing);
    expect(again.filter((r) => r.selected)).toHaveLength(0);
  });
});

test('nota llegible', () => {
  expect(prettyConcept('MERCADONA C/MAJOR')).toBe('Mercadona C/Major');
  expect(prettyConcept('comewel.com')).toBe('comewel.com');
  expect(normalizeConcept('  Àrea  café ')).toBe('AREA CAFE');
});

describe('CSV d\'ING', () => {
  const ing = parseBankCsv(fs.readFileSync(path.join(__dirname, 'fixtures', 'ing-nov.csv'), 'utf8'));
  const row = (start: string) => ing.rows.find((r) => r.concept.startsWith(start))!;
  const cat = (start: string) => catName(suggestCategory(row(start), {}, cats).categoryId);

  test('llegeix capçalera, metadades i imports amb coma de separador', () => {
    expect(ing.errors).toEqual([]);
    expect(ing.rows).toHaveLength(8);
    expect(ing.iban).toBe('00000000000000001234');
    expect(ing.holder).toBe('TITULAR PROVA');
    expect(row('Cargo cuota')).toMatchObject({ type: 'despesa', amountCents: 50000, date: '2026-12-01', bankCategory: 'HOGAR / HIPOTECA' });
    expect(row('Compra en SUPER')).toMatchObject({ amountCents: 123456 });
  });

  test('categories: concepte i, si no n\'hi ha prou, la categoria d\'ING', () => {
    expect(cat('Cargo cuota')).toBe('Habitatge');
    expect(cat('Recibo OPERADORA')).toBe('Habitatge');
    expect(cat('Recibo ELECTRICA')).toBe('Habitatge');
    expect(cat('Cargo prima seguro')).toBe('Salut');
    expect(cat('Compra en SUPER')).toBe('Menjar i casa');
    expect(cat('Traspaso interno')).toBe('Altres ingressos');
    expect(cat('Transferencia emitida')).toBe('Altres');
  });

  test('la nòmina d\'ING (transferència de l\'empresa) va a Nòmina i compta per a la base', () => {
    expect(cat('Transferencia recibida de EMPRESA')).toBe('Nòmina');
    const nomina = cats.find((c) => c.name === 'Nòmina')!.id;
    const txs = ing.rows.map((r) => ({ type: r.type, amountCents: r.amountCents, categoryId: suggestCategory(r, {}, cats).categoryId }));
    expect(incomeForBasis(txs, [nomina])).toBe(145025);
  });
});
