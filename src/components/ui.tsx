// Components base de la UI.

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeContext';
import { Icon } from './Icon';

export function Card({
  children, style, delay = 0, onPress,
}: {
  children: React.ReactNode;
  style?: object;
  delay?: number;
  onPress?: () => void;
}) {
  const { palette } = useTheme();
  const inner = (
    <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }, style]}>
      {children}
    </View>
  );
  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(350).springify()} layout={LinearTransition.duration(220)}>
      {onPress ? (
        <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
          {inner}
        </Pressable>
      ) : (
        inner
      )}
    </Animated.View>
  );
}

export function SectionTitle({ title, right }: { title: string; right?: React.ReactNode }) {
  const { palette } = useTheme();
  return (
    <View style={styles.sectionRow}>
      <Text style={[styles.section, { color: palette.textSoft }]}>{title}</Text>
      {right}
    </View>
  );
}

export function ProgressBar({
  progress, color, height = 10, track,
}: {
  progress: number; color: string; height?: number; track?: string;
}) {
  const { palette } = useTheme();
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track ?? palette.bgSoft, overflow: 'hidden' }}>
      <View style={{ width: `${p * 100}%`, height, borderRadius: height / 2, backgroundColor: color }} />
    </View>
  );
}

export function EmptyState({
  icon, title, subtitle, action,
}: {
  icon: string; title: string; subtitle?: string; action?: React.ReactNode;
}) {
  const { palette } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: palette.primarySoft }]}>
        <Icon name={icon} size={30} color={palette.primary} />
      </View>
      <Text style={[styles.emptyTitle, { color: palette.text }]}>{title}</Text>
      {subtitle ? <Text style={[styles.emptySub, { color: palette.textSoft }]}>{subtitle}</Text> : null}
      {action}
    </View>
  );
}

export function PillButton({
  label, onPress, kind = 'primary', icon, small,
}: {
  label: string; onPress: () => void; kind?: 'primary' | 'soft' | 'danger' | 'ghost'; icon?: string; small?: boolean;
}) {
  const { palette } = useTheme();
  const bg =
    kind === 'primary' ? palette.primary
    : kind === 'soft' ? palette.primarySoft
    : kind === 'danger' ? palette.dangerSoft
    : 'transparent';
  const fg =
    kind === 'primary' ? '#FFFFFF'
    : kind === 'soft' ? palette.primary
    : kind === 'danger' ? palette.danger
    : palette.textSoft;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        { backgroundColor: bg, opacity: pressed ? 0.8 : 1 },
        small && { paddingVertical: 8, paddingHorizontal: 12 },
      ]}
    >
      {icon ? <Icon name={icon} size={small ? 15 : 17} color={fg} /> : null}
      <Text style={{ color: fg, fontWeight: '600', fontSize: small ? 13 : 15 }}>{label}</Text>
    </Pressable>
  );
}

export function AmountText({
  cents, size = 20, color, prefix,
}: {
  cents: number; size?: number; color: string; prefix?: string;
}) {
  const euros = Math.floor(Math.abs(cents) / 100);
  const rest = Math.abs(cents) % 100;
  const str = `${euros.toLocaleString('ca-ES')},${rest < 10 ? '0' : ''}${rest} €`;
  return (
    <Text style={{ color, fontSize: size, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
      {prefix}{str}
    </Text>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    marginTop: 18,
    paddingHorizontal: 4,
  },
  section: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
});
