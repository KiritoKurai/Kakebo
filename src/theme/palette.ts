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
  bg: '#171C28',
  bgSoft: '#1F2634',
  card: '#252E40',
  cardSoft: '#2D3748',
  text: '#F1F4FB',
  textSoft: '#A6AEC4',
  textFaint: '#707B96',
  primary: '#8B7CFF',
  primarySoft: '#2E2860',
  accent: '#22D3EE',
  amber: '#FFB020',
  danger: '#FF5C7A',
  dangerSoft: '#46223A',
  good: '#22D3EE',
  border: '#36405A',
  tabBar: '#1C2330',
  shadow: '#000000',
};

export const GRADIENT_PRIMARY = ['#6A5CFF', '#7C5CFF', '#22D3EE'] as const;
export const GRADIENT_EXPENSE = ['#FF7A59', '#FF5C7A'] as const;
export const GRADIENT_WARM = ['#FFB020', '#FF5C7A'] as const;

// ---- Estil "Fluid" (triat pel Gerard): petroli fosc, vidre translúcid,
// llums d'ambient mòbils i degradat blau → lila → rosa. Res verd, res decoratiu.

export interface GlowSpec {
  g1: string; // llum principal (dalt)
  g2: string; // llum secundària (baix)
  g3: string; // toc d'ambient
}

export type AppearancePresetId = 'nebulosa' | 'nit' | 'aurora' | 'custom';

export interface PresetDef {
  id: AppearancePresetId;
  label: string;
  dark: boolean;
  palette: Palette;
  glow: GlowSpec;
  gradient: [string, string, string];
}

export const fluidDarkPalette: Palette = {
  bg: '#101724',
  bgSoft: '#172033',
  card: '#1D2739',
  cardSoft: '#253047',
  text: '#F2F5FB',
  textSoft: '#9AA8C8',
  textFaint: '#77839F',
  primary: '#9B6CE8',
  primarySoft: '#2B2748',
  accent: '#4FD8EE',
  amber: '#FFB469',
  danger: '#FF5C7A',
  dangerSoft: '#3A2438',
  good: '#4FD8EE',
  border: '#2C3852',
  tabBar: '#182134',
  shadow: '#000000',
};

export const fluidLightPalette: Palette = {
  bg: '#EDF1F8',
  bgSoft: '#E3E9F4',
  card: '#FFFFFF',
  cardSoft: '#F2F5FB',
  text: '#232A3D',
  textSoft: '#66708C',
  textFaint: '#8A94AC',
  primary: '#7B5CD6',
  primarySoft: '#EAE4FA',
  accent: '#0FA8C9',
  amber: '#E8930C',
  danger: '#E0475B',
  dangerSoft: '#FBE7EA',
  good: '#0FA8C9',
  border: '#D9E0EE',
  tabBar: '#FFFFFF',
  shadow: '#5A6EA0',
};

export const APPEARANCE_PRESETS: PresetDef[] = [
  {
    id: 'nebulosa',
    label: 'Nebulosa',
    dark: true,
    palette: fluidDarkPalette,
    glow: { g1: '#4A5BB0', g2: '#9B6CE8', g3: '#E87BA8' },
    gradient: ['#5B8DEF', '#9B6CE8', '#E87BA8'],
  },
  {
    id: 'nit',
    label: 'Nit cian',
    dark: true,
    palette: { ...fluidDarkPalette, primary: '#35C4DE', primarySoft: '#17374A' },
    glow: { g1: '#123B52', g2: '#1E4E79', g3: '#35C4DE' },
    gradient: ['#2FCBDF', '#5B9DEF', '#7BE9F7'],
  },
  {
    id: 'aurora',
    label: 'Aurora clara',
    dark: false,
    palette: fluidLightPalette,
    glow: { g1: '#9FE3F5', g2: '#CBB8F5', g3: '#F0B8D8' },
    gradient: ['#5B8DEF', '#9B6CE8', '#E87BA8'],
  },
];

// Colors triables per personalitzar (sense verds, dins la família del disseny).
export const GLOW_COLOR_CHOICES = ['#4A5BB0', '#1E4E79', '#9B6CE8', '#E87BA8', '#35C4DE', '#8A4FB8', '#E8607A', '#5B8DEF'];
export const ACCENT_COLOR_CHOICES = ['#9B6CE8', '#5B8DEF', '#35C4DE', '#E87BA8', '#E8607A', '#7BE9F7', '#B05CE8', '#4A6BD8'];

export const GRADIENT_FLUID = APPEARANCE_PRESETS[0].gradient;
