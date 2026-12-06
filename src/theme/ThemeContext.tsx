import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { Palette, lightPalette, darkPalette } from './palette';
import { ThemeSetting } from '../data/types';

export interface AppFonts {
  title: string | undefined; // Space Grotesk bold si carregada
  medium: string | undefined;
}

interface ThemeCtx {
  palette: Palette;
  isDark: boolean;
  setting: ThemeSetting;
  fonts: AppFonts;
}

const Ctx = createContext<ThemeCtx>({
  palette: lightPalette,
  isDark: false,
  setting: 'system',
  fonts: { title: undefined, medium: undefined },
});

export function ThemeProvider({
  setting,
  fonts,
  children,
}: {
  setting: ThemeSetting;
  fonts?: AppFonts;
  children: React.ReactNode;
}) {
  const sys = useColorScheme();
  const isDark = setting === 'dark' || (setting === 'system' && sys === 'dark');
  const value = useMemo(
    () => ({
      palette: isDark ? darkPalette : lightPalette,
      isDark,
      setting,
      fonts: fonts ?? { title: undefined, medium: undefined },
    }),
    [isDark, setting, fonts],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeCtx {
  return useContext(Ctx);
}
