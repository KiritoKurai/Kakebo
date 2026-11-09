// Més: menú d'accés a la gestió de l'app.

import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import { useScreenInsets } from '../lib/useScreenInsets';
import { AmbientGlow } from '../components/AmbientGlow';


import { Icon } from '../components/Icon';
import { useKakebo } from '../data/RepoContext';

const ITEMS = [
  { screen: 'Objectius', icon: 'target', color: '#F59E0B', title: 'Objectius d’estalvi', sub: 'Metes amb progrés i celebració' },
  { screen: 'Fixos', icon: 'repeat', color: '#D946EF', title: 'Fixos i subscripcions', sub: 'Es generen sols cada mes' },
  { screen: 'Categories', icon: 'list', color: '#FB7185', title: 'Categories i pressupostos', sub: 'Personalitza i posa límits' },
  { screen: 'Comptes', icon: 'bank', color: '#7C3AED', title: 'Comptes i bosses', sub: 'Banc, efectiu, estalvis…' },
  { screen: 'Config', icon: 'settings', color: '#0EA5E9', title: 'Configuració', sub: 'Tema, base del mes, còpies' },
];

export function MesScreen() {
  const { palette, isDark } = useTheme();
  const screenPad = useScreenInsets();
  const nav = useNavigation<any>();
  const k = useKakebo();

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AmbientGlow />
      <ScrollView style={{ flex: 1, backgroundColor: 'transparent' }} contentContainerStyle={[styles.container, screenPad]}>
      <Text style={[styles.title, { color: palette.text }]}>Més</Text>
      {ITEMS.map((it) => (
        <Pressable
          key={it.screen}
          onPress={() => nav.navigate(it.screen)}
          accessibilityRole="button"
          accessibilityLabel={it.title}
          style={({ pressed }) => [
            styles.row,
            {
              opacity: pressed ? 0.75 : 1,
              backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.7)',
              borderColor: isDark ? 'rgba(255,255,255,0.09)' : 'rgba(90,110,160,0.14)',
            },
          ]}
        >
          <View style={[styles.rowIcon, { backgroundColor: it.color + '26', shadowColor: it.color }]}>
            <Icon name={it.icon} size={21} color={it.color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.text, fontSize: 15.5, fontWeight: '700' }}>{it.title}</Text>
            <Text style={{ color: palette.textFaint, fontSize: 12.5, marginTop: 1 }}>{it.sub}</Text>
          </View>
          <Icon name="chevron-right" size={17} color={palette.textFaint} />
        </Pressable>
      ))}
      <Text style={{ color: palette.textFaint, fontSize: 12, textAlign: 'center', marginTop: 14 }}>
        Kakebo 1.0.0 · Les dades només viuen al teu mòbil
      </Text>
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginTop: 6, marginBottom: 4 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 14, paddingHorizontal: 14,
    borderRadius: 22, borderWidth: 1,
  },
  rowIcon: {
    width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
    shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 4,
  },
});
