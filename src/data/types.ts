// Tipus de dades del model Kakebo

export type TxType = 'despesa' | 'ingres';
export type AccountKind = 'banc' | 'efectiu' | 'estalvi';

export interface Account {
  id: number;
  name: string;
  kind: AccountKind;
  color: string;
  icon: string;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  icon: string;
  color: string;
  kind: TxType;
  budgetCents: number | null; // pressupost mensual; null = sense pressupost
  sortOrder: number;
  archived: boolean;
}

export interface Transaction {
  id: number;
  type: TxType;
  amountCents: number;
  categoryId: number;
  accountId: number;
  date: string; // YYYY-MM-DD (local)
  note: string;
  recurringId: number | null;
  createdAt: string;
}

export interface RecurringRule {
  id: number;
  type: TxType;
  amountCents: number;
  categoryId: number;
  accountId: number;
  dayOfMonth: number; // 1..31; si el mes no té aquest dia, s'usa l'últim dia del mes
  note: string;
  active: boolean;
  lastGeneratedDate: string | null; // última data (YYYY-MM-DD) generada
}

export interface Goal {
  id: number;
  name: string;
  targetCents: number;
  savedCents: number;
  deadline: string | null; // YYYY-MM-DD
  color: string;
  icon: string;
  createdAt: string;
  completedAt: string | null;
}

export type ThemeSetting = 'system' | 'light' | 'dark';
export type AppearancePresetSetting = 'nebulosa' | 'nit' | 'aurora' | 'custom';

export interface Settings {
  monthStartDay: number; // 1..28
  monthlyIncomeCents: number | null;
  savingsGoalCents: number | null; // objectiu mensual en import
  savingsGoalPct: number | null; // objectiu mensual en % dels ingressos (0-100)
  theme: ThemeSetting;
  appearancePreset: AppearancePresetSetting;
  customGlow1: string | null; // llum principal del fons (hex)
  customGlow2: string | null; // llum secundària del fons (hex)
  customAccent: string | null; // color de botons i accents (hex)
  onboarded: boolean;
}
