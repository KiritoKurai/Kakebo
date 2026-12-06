// Categories per defecte (sense pressupost inicial: el tria l'usuari).
// Paleta refinada futurista: violeta, cian, ambre, coral. Sense verds.

export interface SeedCategory {
  name: string;
  icon: string;
  color: string;
  kind: 'despesa' | 'ingres';
}

export const DEFAULT_CATEGORIES: SeedCategory[] = [
  { name: 'Menjar i casa', icon: 'cart', color: '#FFB020', kind: 'despesa' },
  { name: 'Restaurants', icon: 'cutlery', color: '#FF5C7A', kind: 'despesa' },
  { name: 'Transport', icon: 'car', color: '#FF7A59', kind: 'despesa' },
  { name: 'Habitatge', icon: 'home', color: '#6A5CFF', kind: 'despesa' },
  { name: 'Subscripcions', icon: 'repeat', color: '#A78BFA', kind: 'despesa' },
  { name: 'Oci', icon: 'gamepad', color: '#22D3EE', kind: 'despesa' },
  { name: 'Salut', icon: 'heart', color: '#FF4D67', kind: 'despesa' },
  { name: 'Roba', icon: 'shirt', color: '#C084FC', kind: 'despesa' },
  { name: 'Mascota', icon: 'paw', color: '#FFB86B', kind: 'despesa' },
  { name: 'Viatges', icon: 'plane', color: '#38BDF8', kind: 'despesa' },
  { name: 'Educació', icon: 'book', color: '#818CF8', kind: 'despesa' },
  { name: 'Altres', icon: 'dots', color: '#94A3B8', kind: 'despesa' },
  { name: 'Nòmina', icon: 'wallet', color: '#6A5CFF', kind: 'ingres' },
  { name: 'Extra', icon: 'star', color: '#FFB020', kind: 'ingres' },
  { name: 'Reemborsament', icon: 'undo', color: '#22D3EE', kind: 'ingres' },
  { name: 'Altres ingressos', icon: 'dots', color: '#94A3B8', kind: 'ingres' },
];

export const ACCOUNT_COLORS = ['#6A5CFF', '#22D3EE', '#FFB020', '#FF5C7A', '#A78BFA', '#38BDF8'];

export interface SeedAccount {
  name: string;
  kind: 'banc' | 'efectiu' | 'estalvi';
  color: string;
  icon: string;
}

export const DEFAULT_ACCOUNTS: SeedAccount[] = [
  { name: 'Banc', kind: 'banc', color: '#6A5CFF', icon: 'bank' },
  { name: 'Efectiu', kind: 'efectiu', color: '#FFB020', icon: 'cash' },
];
