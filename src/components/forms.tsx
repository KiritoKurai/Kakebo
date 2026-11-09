// Peces de formulari compartides.

import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Icon } from './Icon';
import { Category } from '../data/types';
import { formatShort, todayStr, addDays, parseDate } from '../lib/dates';

export function FormField({
  label, value, onChangeText, placeholder, autoCapitalize = 'sentences', maxLength, accessibilityLabel,
}: {
  label?: string; value: string; onChangeText: (t: string) => void; placeholder?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words'; maxLength?: number; accessibilityLabel?: string;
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
        accessibilityLabel={accessibilityLabel}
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

// Graella de categories que s'ajusta a l'ample de pantalla (mai talla ni surt).
export function CategoryPicker({
  categories, selectedId, onSelect, collapsible = false,
}: {
  categories: Category[]; selectedId: number | null; onSelect: (id: number) => void; collapsible?: boolean;
}) {
  const { palette } = useTheme();
  const [open, setOpen] = React.useState(false);
  if (collapsible) {
    const selected = categories.find((c) => c.id === selectedId) ?? null;
    return (
      <View>
        <Pressable
          onPress={() => setOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={selected ? `Categoria, ${selected.name}. Toca per canviar` : 'Tria una categoria'}
          accessibilityState={{ expanded: open }}
          style={[styles.catSelector, { backgroundColor: palette.cardSoft, borderColor: palette.border }]}
        >
          {selected ? (
            <>
              <Icon name={selected.icon} size={16} color={selected.color} />
              <Text numberOfLines={1} style={{ color: palette.text, fontSize: 14, fontWeight: '600', flex: 1 }}>
                {selected.name}
              </Text>
            </>
          ) : (
            <Text style={{ color: palette.textFaint, fontSize: 14, flex: 1 }}>Tria una categoria</Text>
          )}
          <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
            <Icon name="chevron-right" size={16} color={palette.textFaint} />
          </View>
        </Pressable>
        {open ? (
          <View style={[styles.catWrapPills, { marginTop: 8 }]}>
            {categories.map((c) => {
              const active = c.id === selectedId;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => { onSelect(c.id); setOpen(false); }}
                  accessibilityRole="button"
                  accessibilityLabel={`Categoria ${c.name}`}
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.catPill,
                    {
                      backgroundColor: active ? c.color : palette.cardSoft,
                      borderColor: active ? c.color : palette.border,
                    },
                  ]}
                >
                  <Icon name={c.icon} size={14} color={active ? '#FFF' : c.color} />
                  <Text
                    numberOfLines={1}
                    style={{ color: active ? '#FFF' : palette.textSoft, fontSize: 12, fontWeight: active ? '700' : '500' }}
                  >
                    {c.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    );
  }
  return (
    <View style={styles.catWrapPills}>
      {categories.map((c) => {
        const active = c.id === selectedId;
        return (
          <Pressable
            key={c.id}
            onPress={() => onSelect(c.id)}
            accessibilityRole="button"
            accessibilityLabel={`Categoria ${c.name}`}
            accessibilityState={{ selected: active }}
            style={[
              styles.catPill,
              {
                backgroundColor: active ? c.color : palette.cardSoft,
                borderColor: active ? c.color : palette.border,
              },
            ]}
          >
            <Icon name={c.icon} size={14} color={active ? '#FFF' : c.color} />
            <Text
              numberOfLines={1}
              style={{ color: active ? '#FFF' : palette.textSoft, fontSize: 12, fontWeight: active ? '700' : '500' }}
            >
              {c.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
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
  catWrapPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catSelector: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11,
  },
  catPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1,
  },
  catWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingVertical: 4 },
  catItem: { alignItems: 'center', gap: 5, flexBasis: '23%', flexGrow: 1 },
  catCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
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
