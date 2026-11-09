// Recomanació d'estalvi: pura, explicable i conservadora.
// Mai no garanteix res; sempre mostra d'on surt la xifra.

export interface SavingsRecommendation {
  suggestedCents: number;
  incomeCents: number;
  fixedCents: number; // fixes recurrents mensuals
  variableCents: number; // despesa variable estimada
  confidence: 'alta' | 'mitjana' | 'baixa';
  reasons: string[]; // línies explicatives per a la UI
}

const PCT_PROVISIONAL = 0.45; // despesa variable provisional sense historial
const PCT_MIN_SAVE = 0.1; // mai recomanar menys d'un 10% si hi ha marge
const PCT_MAX_SAVE = 0.3; // sostre prudent: 30% dels ingressos

export function recommendSavings(opts: {
  incomeCents: number; // base del mes (cobrat el mes passat)
  fixedCents: number; // suma mensual de fixos/subscripcions actius (despesa)
  variableHistoryCents: number[]; // despesa variable (no fixa) per període passat
  format: (cents: number) => string;
}): SavingsRecommendation | null {
  const { incomeCents, fixedCents, variableHistoryCents, format } = opts;
  if (incomeCents <= 0) return null;

  let variableCents: number;
  let confidence: SavingsRecommendation['confidence'];
  if (variableHistoryCents.length >= 3) {
    // mediana per robustesa
    const sorted = [...variableHistoryCents].sort((a, b) => a - b);
    variableCents = sorted[Math.floor(sorted.length / 2)];
    confidence = 'alta';
  } else if (variableHistoryCents.length >= 1) {
    variableCents = Math.round(variableHistoryCents.reduce((a, b) => a + b, 0) / variableHistoryCents.length);
    confidence = 'mitjana';
  } else {
    variableCents = Math.round(incomeCents * PCT_PROVISIONAL);
    confidence = 'baixa';
  }

  let suggested = incomeCents - fixedCents - variableCents;
  const minSave = Math.round(incomeCents * PCT_MIN_SAVE);
  const maxSave = Math.round(incomeCents * PCT_MAX_SAVE);
  if (suggested > maxSave) suggested = maxSave;
  if (suggested < 0) suggested = 0;

  const reasons: string[] = [
    `Base del mes: ${format(incomeCents)}`,
    `Despeses fixes: −${format(fixedCents)}`,
    confidence === 'baixa'
      ? `Despesa variable estimada (sense historial encara): −${format(variableCents)}`
      : `Despesa variable habitual: −${format(variableCents)}`,
  ];
  if (suggested === 0) {
    reasons.push('Amb aquests números no hi ha marge: prova de retallar algun fix o vigilar la variable.');
  } else if (suggested === maxSave && incomeCents - fixedCents - variableCents > maxSave) {
    reasons.push(`Tindries marge per a més, però comencem amb un ${Math.round(PCT_MAX_SAVE * 100)}%: millor un objectiu que compleixis.`);
  } else if (suggested < minSave && suggested > 0) {
    reasons.push('El marge és petit: un objectiu petit però constant ja és un bon hàbit.');
  }
  if (confidence === 'baixa') {
    reasons.push('Quan tingui 2-3 mesos de dades, afinaré la recomanació amb el que gastis de veritat.');
  }

  return { suggestedCents: suggested, incomeCents, fixedCents, variableCents, confidence, reasons };
}
