// Més: menú d'accés a la gestió de l'app.

import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/ui';
import { Icon } from '../components/Icon';
import { useKakebo } from '../data/RepoContext';

const ITEMS = [
  { screen: 'Importar', icon: 'bank', color: '#06B6D4', title: 'Importa extracte del banc', sub: 'CSV de CaixaBank o ING, amb categories soles' },
  { screen: 'Objectius', icon: 'target', color: '#F59E0B', title: 'Objectius d’estalvi', sub: 'Metes amb progrés i celebració' },
  { screen: 'Fixos', icon: 'repeat', color: '#D946EF', title: 'Fixos i subscripcions', sub: 'Es generen sols cada mes' },
  { screen: 'Categories', icon: 'list', color: '#FB7185', title: 'Categories i pressupostos', sub: 'Personalitza i posa límits' },
  { screen: 'Comptes', icon: 'bank', color: '#7C3AED', title: 'Comptes i bosses', sub: 'Banc, efectiu, estalvis…' },
  { screen: 'Config', icon: 'settings', color: '#0EA5E9', title: 'Configuració', sub: 'Tema, base del mes, còpies' },
];

export function MesScreen() {
  const insets = useSafeAreaInsets();
  const { palette } = useTheme();
  const nav = useNavigation<any>();
  const k = useKakebo();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.bg }} contentContainerStyle={[styles.container, { paddingTop: insets.top + 12, paddingBottom: 28 }]}>
      <Text style={[styles.title, { color: palette.text }]}>Més</Text>
      <Card style={{ paddingVertical: 4, paddingHorizontal: 4 }}>
        {ITEMS.map((it, i) => (
          <Pressable
            key={it.screen}
            onPress={() => nav.navigate(it.screen)}
            style={({ pressed }) => [
              styles.row,
              { opacity: pressed ? 0.7 : 1 },
              i < ITEMS.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border },
            ]}
          >
            <View style={[styles.rowIcon, { backgroundColor: it.color + '22' }]}>
              <Icon name={it.icon} size={20} color={it.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: palette.text, fontSize: 15.5, fontWeight: '700' }}>{it.title}</Text>
              <Text style={{ color: palette.textFaint, fontSize: 12.5, marginTop: 1 }}>{it.sub}</Text>
            </View>
            <Icon name="chevron-right" size={17} color={palette.textFaint} />
          </Pressable>
        ))}
      </Card>
      <Text style={{ color: palette.textFaint, fontSize: 12, textAlign: 'center', marginTop: 14 }}>
        Kakebo 1.2.1 · Les dades només viuen al teu mòbil
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginTop: 6, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 10 },
  rowIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
