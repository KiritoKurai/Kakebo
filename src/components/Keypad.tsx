// Teclat numèric propi: sempre visible, sense teclat del sistema.

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { Icon } from './Icon';
import { pressAmountKey } from '../lib/money';

const KEYS: Array<Array<{ label: string; value: string }>> = [
  [{ label: '1', value: '1' }, { label: '2', value: '2' }, { label: '3', value: '3' }],
  [{ label: '4', value: '4' }, { label: '5', value: '5' }, { label: '6', value: '6' }],
  [{ label: '7', value: '7' }, { label: '8', value: '8' }, { label: '9', value: '9' }],
  [{ label: ',', value: ',' }, { label: '0', value: '0' }, { label: '⌫', value: 'back' }],
];

export function Keypad({
  value, onChange, keyHeight = 56, decimal = true,
}: {
  value: string; // text de l'import amb coma decimal ("12,5")
  onChange: (text: string) => void;
  keyHeight?: number;
  decimal?: boolean; // false per a percentatges: sense coma
}) {
  const { palette } = useTheme();
  const press = (v: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const next = pressAmountKey(value, v, decimal);
    if (next !== value) onChange(next);
  };
  return (
    <View style={styles.pad}>
      {KEYS.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((k) => k.value === ',' && !decimal ? (
            <View key={k.value} style={[styles.key, { height: keyHeight, borderWidth: 0 }]} />
          ) : (
            <Pressable
              key={k.value}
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
                <Text style={[styles.keyText, { color: palette.text }, k.value === ',' && { fontSize: 28, marginTop: -8 }]}>{k.label}</Text>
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
