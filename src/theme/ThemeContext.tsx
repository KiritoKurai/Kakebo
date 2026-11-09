import React, { createContext, useContext, useMemo } from 'react';
import {
  Palette, PresetDef, GlowSpec, APPEARANCE_PRESETS, fluidDarkPalette,
} from './palette';
import { Settings } from '../data/types';

export interface AppFonts {
  title: string | undefined; // Space Grotesk bold si carregada
  medium: string | undefined;
}

interface ThemeCtx {
  palette: Palette;
  isDark: boolean;
  preset: PresetDef;
  gradient: [string, string, string];
  glow: GlowSpec;
  fonts: AppFonts;
}

const defaultPreset = APPEARANCE_PRESETS[0];

const Ctx = createContext<ThemeCtx>({
  palette: defaultPreset.palette,
  isDark: true,
  preset: defaultPreset,
  gradient: defaultPreset.gradient,
  glow: defaultPreset.glow,
  fonts: { title: undefined, medium: undefined },
});

export function resolvePreset(settings: Pick<Settings, 'appearancePreset' | 'customGlow1' | 'customGlow2' | 'customAccent'>): PresetDef {
  const id = settings.appearancePreset ?? 'nebulosa';
  if (id === 'custom') {
    const accent = settings.customAccent ?? defaultPreset.palette.primary;
    return {
      id: 'custom',
      label: 'Personalitzat',
      dark: true,
      palette: { ...fluidDarkPalette, primary: accent },
      glow: {
        g1: settings.customGlow1 ?? defaultPreset.glow.g1,
        g2: settings.customGlow2 ?? defaultPreset.glow.g2,
        g3: settings.customAccent ?? defaultPreset.glow.g3,
      },
      gradient: [accent, accent, accent],
    };
  }
  return APPEARANCE_PRESETS.find((p) => p.id === id) ?? defaultPreset;
}

export function ThemeProvider({
  settings,
  fonts,
  children,
}: {
  settings: Pick<Settings, 'appearancePreset' | 'customGlow1' | 'customGlow2' | 'customAccent'>;
  fonts?: AppFonts;
  children: React.ReactNode;
}) {
  const value = useMemo<ThemeCtx>(() => {
    const preset = resolvePreset(settings);
    return {
      palette: preset.palette,
      isDark: preset.dark,
      preset,
      gradient: preset.gradient,
      glow: preset.glow,
      fonts: fonts ?? { title: undefined, medium: undefined },
    };
  }, [settings.appearancePreset, settings.customGlow1, settings.customGlow2, settings.customAccent, fonts]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeCtx {
  return useContext(Ctx);
}
