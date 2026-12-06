// Paleta Kakebo: minimalisme futurista. Base fosca/clara neta, accent
// violeta elèctric → cian. Sense verds.

export interface Palette {
  bg: string;
  bgSoft: string;
  card: string;
  cardSoft: string;
  text: string;
  textSoft: string;
  textFaint: string;
  primary: string;
  primarySoft: string;
  accent: string; // cian elèctric
  amber: string;
  danger: string;
  dangerSoft: string;
  good: string;
  border: string;
  tabBar: string;
  shadow: string;
}

export const lightPalette: Palette = {
  bg: '#F5F6FA',
  bgSoft: '#ECEEF6',
  card: '#FFFFFF',
  cardSoft: '#F3F4F9',
  text: '#0E1018',
  textSoft: '#565D70',
  textFaint: '#9AA1B5',
  primary: '#6A5CFF',
  primarySoft: '#EDEBFF',
  accent: '#06B6D4',
  amber: '#FFB020',
  danger: '#FF4D67',
  dangerSoft: '#FFE9ED',
  good: '#06B6D4',
  border: '#E5E7F0',
  tabBar: '#FFFFFF',
  shadow: '#1A1D2E',
};

export const darkPalette: Palette = {
  bg: '#090C13',
  bgSoft: '#10141E',
  card: '#131824',
  cardSoft: '#181D2B',
  text: '#F1F4FB',
  textSoft: '#9AA3BA',
  textFaint: '#5F6A85',
  primary: '#8B7CFF',
  primarySoft: '#221D4D',
  accent: '#22D3EE',
  amber: '#FFB020',
  danger: '#FF5C7A',
  dangerSoft: '#3A1826',
  good: '#22D3EE',
  border: '#212737',
  tabBar: '#0E121B',
  shadow: '#000000',
};

export const GRADIENT_PRIMARY = ['#6A5CFF', '#7C5CFF', '#22D3EE'] as const;
export const GRADIENT_EXPENSE = ['#FF7A59', '#FF5C7A'] as const;
export const GRADIENT_WARM = ['#FFB020', '#FF5C7A'] as const;
