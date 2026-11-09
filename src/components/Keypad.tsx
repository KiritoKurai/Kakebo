// Teclat numèric propi: sempre visible, sense teclat del sistema.

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { Icon } from './Icon';

const KEYS: Array<Array<{ label: string; value: string }>> = [
  [{ label: '1', value: '1' }, { label: '2', value: '2' }, { label: '3', value: '3' }],
  [{ label: '4', value: '4' }, { label: '5', value: '5' }, { label: '6', value: '6' }],
  [{ label: '7', value: '7' }, { label: '8', value: '8' }, { label: '9', value: '9' }],
  [{ label: ',', value: ',' }, { label: '0', value: '0' }, { label: '⌫', value: 'back' }],
];

export function Keypad({
  value, onChange, keyHeight = 56, allowComma = true,
}: {
  value: string; // import en euros amb coma manual: "12" o "12,50"
  onChange: (amount: string) => void;
  keyHeight?: number;
  allowComma?: boolean;
}) {
  const { palette } = useTheme();
  const press = (v: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (v === 'back') {
      onChange(value.slice(0, -1));
      return;
    }
    if (v === ',') {
      if (!allowComma || value.includes(',')) return;
      onChange(value === '' ? '0,' : value + ',');
      return;
    }
    // Dígit: màxim 2 decimals i màxim 7 dígits a la part entera.
    const commaAt = value.indexOf(',');
    if (commaAt >= 0 && value.length - commaAt - 1 >= 2) return;
    if (commaAt < 0 && value.replace(/^0+/, '').length >= 7) return;
    let next = value + v;
    if (commaAt < 0) next = next.replace(/^0+(?=\d)/, '');
    onChange(next);
  };
  return (
    <View style={styles.pad}>
      {KEYS.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((k) => (
            <Pressable
              key={k.value}
              accessibilityRole="button"
              accessibilityLabel={k.value === 'back' ? 'Tecla esborra' : `Tecla ${k.value}`}
              onPress={() => press(k.value)}
              style={({ pressed }) => [
                styles.key,
                {
                  height: keyHeight,
                  backgroundColor: pressed ? palette.primarySoft : palette.cardSoft,
                  borderColor: palette.border,
                },
              ]}
            >
              {k.value === 'back' ? (
                <Icon name="undo" size={22} color={palette.text} />
              ) : (
                <Text style={[styles.keyText, { color: palette.text }]}>{k.label}</Text>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { gap: 8 },
  row: { flexDirection: 'row', gap: 8 },
  key: {
    flex: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  keyText: { fontSize: 22, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
