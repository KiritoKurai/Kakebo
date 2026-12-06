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
  [{ label: '00', value: '00' }, { label: '0', value: '0' }, { label: '⌫', value: 'back' }],
];

export function Keypad({
  value, onChange, keyHeight = 56,
}: {
  value: string; // dígits (cèntims)
  onChange: (digits: string) => void;
  keyHeight?: number;
}) {
  const { palette } = useTheme();
  const press = (v: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (v === 'back') onChange(value.slice(0, -1));
    else {
      const next = (value + v).replace(/^0+(?=\d)/, '');
      if (next.length <= 9) onChange(next);
    }
  };
  return (
    <View style={styles.pad}>
      {KEYS.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((k) => (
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
