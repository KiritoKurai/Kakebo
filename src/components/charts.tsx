// Gràfics SVG propis: anell per categories i barres per mesos.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, G, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { formatCentsCompact } from '../lib/money';

export interface DonutSlice {
  label: string;
  valueCents: number;
  color: string;
}

export function Donut({
  slices, size = 190, thickness = 26, centerTop, centerBottom,
}: {
  slices: DonutSlice[];
  size?: number;
  thickness?: number;
  centerTop: string;
  centerBottom: string;
}) {
  const { palette, fonts } = useTheme();
  const total = slices.reduce((a, s) => a + s.valueCents, 0);
  const r = (size - thickness) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={size} height={size}>
        <Circle cx={cx} cy={cy} r={r} stroke={palette.bgSoft} strokeWidth={thickness} fill="none" />
        {total > 0 &&
          slices.map((s, i) => {
            const frac = s.valueCents / total;
            const dash = Math.max(0, frac * circumference - 2);
            const thisOffset = -offset * circumference;
            offset += frac;
            if (frac <= 0) return null;
            return (
              <Circle
                key={i}
                cx={cx} cy={cy} r={r}
                stroke={s.color}
                strokeWidth={thickness}
                fill="none"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={thisOffset}
                strokeLinecap="butt"
                rotation={-90}
                origin={`${cx}, ${cy}`}
              />
            );
          })}
        <SvgText x={cx} y={cy - 4} textAnchor="middle" fill={palette.text} fontSize={20} fontWeight="700" fontFamily={fonts.title ?? undefined}>
          {centerTop}
        </SvgText>
        <SvgText x={cx} y={cy + 16} textAnchor="middle" fill={palette.textSoft} fontSize={11} fontFamily={fonts.medium ?? undefined}>
          {centerBottom}
        </SvgText>
      </Svg>
    </View>
  );
}

export interface MonthBar {
  label: string; // "nov"
  incomeCents: number;
  expenseCents: number;
  current?: boolean;
}

export function MonthBars({ data, height = 150 }: { data: MonthBar[]; height?: number }) {
  const { palette } = useTheme();
  const max = Math.max(1, ...data.map((d) => Math.max(d.incomeCents, d.expenseCents)));
  const barW = 14;
  const gap = 6;
  const groupW = barW * 2 + gap + 22;
  const width = data.length * groupW + 10;
  return (
    <View>
      <Svg width="100%" height={height + 34} viewBox={`0 0 ${width} ${height + 34}`} preserveAspectRatio="xMidYMid meet">
        {data.map((d, i) => {
          const x = 8 + i * groupW;
          const ih = (d.incomeCents / max) * (height - 16);
          const eh = (d.expenseCents / max) * (height - 16);
          const y0 = height;
          return (
            <G key={i}>
              <Rect x={x} y={y0 - ih} width={barW} height={Math.max(2, ih)} rx={5} fill={palette.primary} opacity={d.current ? 1 : 0.45} />
              <Rect x={x + barW + gap} y={y0 - eh} width={barW} height={Math.max(2, eh)} rx={5} fill={palette.accent} opacity={d.current ? 1 : 0.45} />
              <SvgText x={x + barW + gap / 2} y={y0 + 16} textAnchor="middle" fill={palette.textSoft} fontSize={11} fontWeight={d.current ? '700' : '400'}>
                {d.label}
              </SvgText>
              {(d.incomeCents > 0 || d.expenseCents > 0) && (
                <SvgText x={x + barW + gap / 2} y={y0 - Math.max(ih, eh) - 5} textAnchor="middle" fill={palette.textFaint} fontSize={9}>
                  {formatCentsCompact(Math.max(d.incomeCents, d.expenseCents))}
                </SvgText>
              )}
            </G>
          );
        })}
      </Svg>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: palette.primary }]} />
          <Text style={{ color: palette.textSoft, fontSize: 12 }}>Ingressos</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: palette.accent }]} />
          <Text style={{ color: palette.textSoft, fontSize: 12 }}>Despeses</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 18, marginTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 9, height: 9, borderRadius: 5 },
});
