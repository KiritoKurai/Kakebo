// Peces de formulari compartides.

import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Icon } from './Icon';
import { Category } from '../data/types';
import { formatShort, todayStr, addDays, parseDate } from '../lib/dates';

export function FormField({
  label, value, onChangeText, placeholder, autoCapitalize = 'sentences', maxLength,
}: {
  label?: string; value: string; onChangeText: (t: string) => void; placeholder?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words'; maxLength?: number;
}) {
  const { palette } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={[styles.label, { color: palette.textSoft }]}>{label}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.textFaint}
        autoCapitalize={autoCapitalize}
        maxLength={maxLength}
        style={[styles.input, { backgroundColor: palette.cardSoft, color: palette.text, borderColor: palette.border }]}
      />
    </View>
  );
}

// Selector de tipus Despesa/Ingrés
export function TypeToggle({
  value, onChange,
}: {
  value: 'despesa' | 'ingres'; onChange: (v: 'despesa' | 'ingres') => void;
}) {
  const { palette } = useTheme();
  const opts = [
    { v: 'despesa' as const, label: 'Despesa', color: palette.accent },
    { v: 'ingres' as const, label: 'Ingrés', color: palette.primary },
  ];
  return (
    <View style={[styles.toggle, { backgroundColor: palette.bgSoft }]}>
      {opts.map((o) => {
        const active = value === o.v;
        return (
          <Pressable
            key={o.v}
            onPress={() => onChange(o.v)}
            style={[styles.toggleItem, active && { backgroundColor: o.color }]}
          >
            <Text style={{ color: active ? '#FFF' : palette.textSoft, fontWeight: '700', fontSize: 15 }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Selector ràpid de data: chevrons + etiqueta. Mai més enrere d'un any.
export function DateStrip({ value, onChange }: { value: string; onChange: (d: string) => void }) {
  const { palette } = useTheme();
  const today = todayStr();
  const canGoForward = value < today;
  const label =
    value === today ? 'Avui' : value === addDays(today, -1) ? 'Ahir' : formatShort(value);
  const { y } = parseDate(value);
  return (
    <View style={[styles.dateStrip, { backgroundColor: palette.cardSoft, borderColor: palette.border }]}>
      <Pressable onPress={() => onChange(addDays(value, -1))} hitSlop={10} style={styles.dateBtn}>
        <Icon name="chevron-left" size={18} color={palette.text} />
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="calendar" size={15} color={palette.textSoft} />
        <Text style={{ color: palette.text, fontWeight: '600', fontSize: 14 }}>
          {label}{y !== parseDate(today).y ? ` ${y}` : ''}
        </Text>
      </View>
      <Pressable
        onPress={() => canGoForward && onChange(addDays(value, 1))}
        hitSlop={10}
        style={[styles.dateBtn, !canGoForward && { opacity: 0.3 }]}
      >
        <Icon name="chevron-right" size={18} color={palette.text} />
      </Pressable>
    </View>
  );
}

// Graella compacta de categories seleccionables (fila horitzontal)
export function CategoryPicker({
  categories, selectedId, onSelect,
}: {
  categories: Category[]; selectedId: number | null; onSelect: (id: number) => void;
}) {
  const { palette } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
      {categories.map((c) => {
        const active = c.id === selectedId;
        return (
          <Pressable key={c.id} onPress={() => onSelect(c.id)} style={styles.catItem}>
            <View
              style={[
                styles.catCircle,
                {
                  backgroundColor: active ? c.color : palette.cardSoft,
                  borderColor: active ? c.color : palette.border,
                },
              ]}
            >
              <Icon name={c.icon} size={24} color={active ? '#FFF' : c.color} />
            </View>
            <Text
              numberOfLines={1}
              style={{ color: active ? palette.text : palette.textSoft, fontSize: 11, fontWeight: active ? '700' : '500', maxWidth: 64 }}
            >
              {c.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

// Chips petites seleccionables (comptes, etc.)
export function ChipRow<T extends string | number>({
  options, value, onChange,
}: {
  options: Array<{ value: T; label: string; icon?: string; color?: string }>;
  value: T | null;
  onChange: (v: T) => void;
}) {
  const { palette } = useTheme();
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const active = value === o.value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? (o.color ?? palette.primary) : palette.cardSoft,
                borderColor: active ? (o.color ?? palette.primary) : palette.border,
              },
            ]}
          >
            {o.icon ? <Icon name={o.icon} size={14} color={active ? '#FFF' : palette.textSoft} /> : null}
            <Text style={{ color: active ? '#FFF' : palette.textSoft, fontSize: 13, fontWeight: '600' }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    borderWidth: StyleSheet.hairlineWidth,
  },
  toggle: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 4 },
  toggleItem: { flex: 1, paddingVertical: 9, borderRadius: 11, alignItems: 'center' },
  dateStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dateBtn: { padding: 4 },
  catRow: { gap: 12, paddingHorizontal: 2, paddingVertical: 4 },
  catItem: { alignItems: 'center', gap: 5, width: 64 },
  catCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
