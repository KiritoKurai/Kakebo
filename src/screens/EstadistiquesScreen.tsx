// Estadístiques: distribució per categoria i evolució mensual.

import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKakebo } from '../data/RepoContext';
import { useTheme } from '../theme/ThemeContext';
import { Card, SectionTitle, EmptyState, ProgressBar } from '../components/ui';
import { Icon } from '../components/Icon';
import { Donut, MonthBars, MonthBar } from '../components/charts';
import { totals, byCategory, daysLeftInPeriod } from '../lib/finance';
import { previousPeriods, todayStr, daysBetween, MONTHS_CA, parseDate } from '../lib/dates';
import { formatCents, formatCentsCompact } from '../lib/money';

export function EstadistiquesScreen() {
  const insets = useSafeAreaInsets();
  const { palette } = useTheme();
  const k = useKakebo();
  const [months, setMonths] = useState<MonthBar[]>([]);
  // Ingressos del mes = la nòmina del mes anterior (o la base que hagis posat)
  const [periodIncome, setPeriodIncome] = useState(0);

  const txs = k.periodTxs;
  const { expenseCents } = useMemo(() => totals(txs), [txs]);
  const incomeCents = periodIncome;
  const byCat = useMemo(() => byCategory(txs, 'despesa'), [txs]);
  const today = todayStr();
  const isCurrent = k.periodOffset === 0;

  const slices = useMemo(
    () =>
      [...byCat.entries()]
        .map(([id, v]) => {
          const cat = k.categories.find((c) => c.id === id);
          return { label: cat?.name ?? 'Altres', valueCents: v, color: cat?.color ?? '#94A3B8', id };
        })
        .sort((a, b) => b.valueCents - a.valueCents),
    [byCat, k.categories],
  );

  const daysElapsed = Math.min(
    Math.max(daysBetween(k.period.start, today) + 1, 0),
    daysBetween(k.period.start, k.period.end) + 1,
  );
  const dailyAvg = isCurrent && daysElapsed > 0 ? Math.round(expenseCents / daysElapsed) : null;
  const biggest = useMemo(
    () => txs.filter((t) => t.type === 'despesa').sort((a, b) => b.amountCents - a.amountCents)[0] ?? null,
    [txs],
  );

  // Barres dels últims 6 períodes
  useEffect(() => {
    let alive = true;
    (async () => {
      const periods = [k.period, ...previousPeriods(k.period, 5, k.settings.monthStartDay)];
      const bars: MonthBar[] = [];
      for (let i = periods.length - 1; i >= 0; i--) {
        const p = periods[i];
        const list = i === 0 ? txs : await k.fetchTxs(p.start, p.end);
        const t = totals(list);
        const income = await k.basisFor(p);
        if (i === 0 && alive) setPeriodIncome(income);
        const { m } = parseDate(p.start);
        bars.push({
          label: MONTHS_CA[m - 1].slice(0, 3),
          incomeCents: income,
          expenseCents: t.expenseCents,
          current: i === 0,
        });
      }
      if (alive) setMonths(bars);
    })();
    return () => {
      alive = false;
    };
  }, [k.period.key, k.settings.monthStartDay, txs.length, k.currentBasis]);

  const hasAnyData = months.some((m) => m.incomeCents > 0 || m.expenseCents > 0);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.bg }} contentContainerStyle={[styles.container, { paddingTop: insets.top + 12, paddingBottom: 28 }]}>
      {/* Capçalera de període */}
      <View style={styles.periodBar}>
        <Pressable onPress={() => k.setPeriodOffset(k.periodOffset + 1)} hitSlop={12} style={{ padding: 8 }}>
          <Icon name="chevron-left" size={20} color={palette.text} />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ color: palette.text, fontSize: 17, fontWeight: '700', textTransform: 'capitalize' }}>{k.period.label}</Text>
          {!isCurrent ? (
            <Pressable onPress={() => k.setPeriodOffset(0)}>
              <Text style={{ color: palette.primary, fontSize: 12, fontWeight: '600' }}>Torna al mes actual</Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable
          onPress={() => k.setPeriodOffset(Math.max(0, k.periodOffset - 1))}
          hitSlop={12}
          style={[{ padding: 8 }, isCurrent && { opacity: 0.3 }]}
        >
          <Icon name="chevron-right" size={20} color={palette.text} />
        </Pressable>
      </View>

      {/* Targetes resum */}
      <View style={styles.statRow}>
        <Card style={styles.statCard}>
          <Icon name="trend-up" size={18} color={palette.primary} />
          <Text style={{ color: palette.textFaint, fontSize: 12, fontWeight: '600' }}>Nòmina (mes anterior)</Text>
          <AmountLine cents={incomeCents} color={palette.primary} />
        </Card>
        <Card style={styles.statCard}>
          <Icon name="trend-down" size={18} color={palette.accent} />
          <Text style={{ color: palette.textFaint, fontSize: 12, fontWeight: '600' }}>Despeses</Text>
          <AmountLine cents={expenseCents} color={palette.accent} />
        </Card>
      </View>
      <View style={styles.statRow}>
        <Card style={styles.statCard}>
          <Icon name="calendar" size={18} color={palette.amber} />
          <Text style={{ color: palette.textFaint, fontSize: 12, fontWeight: '600' }}>
            {dailyAvg != null ? 'Mitjana diària' : 'Balanç del mes'}
          </Text>
          <AmountLine
            cents={dailyAvg != null ? dailyAvg : incomeCents - expenseCents}
            color={palette.text}
          />
        </Card>
        <Card style={styles.statCard}>
          <Icon name="sparkle" size={18} color={palette.good} />
          <Text style={{ color: palette.textFaint, fontSize: 12, fontWeight: '600' }}>Despesa més gran</Text>
          {biggest ? (
            <>
              <AmountLine cents={biggest.amountCents} color={palette.text} />
              <Text style={{ color: palette.textFaint, fontSize: 11 }} numberOfLines={1}>
                {k.categories.find((c) => c.id === biggest.categoryId)?.name ?? 'Altres'}
                {biggest.note ? ` · ${biggest.note}` : ''}
              </Text>
            </>
          ) : (
            <Text style={{ color: palette.textFaint, fontSize: 13 }}>—</Text>
          )}
        </Card>
      </View>

      {/* Anell per categories */}
      <SectionTitle title="On se'n van els diners" />
      <Card>
        {slices.length === 0 ? (
          <EmptyState icon="chart" title="Sense despeses en aquest període" subtitle="Quan apuntis despeses, veuràs aquí com es reparteixen." />
        ) : (
          <View style={{ gap: 16 }}>
            <Donut slices={slices} centerTop={formatCentsCompact(expenseCents)} centerBottom="despeses del mes" />
            <View style={{ gap: 10 }}>
              {slices.slice(0, 8).map((s) => (
                <View key={s.id} style={{ gap: 5 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s.color }} />
                    <Text style={{ color: palette.text, fontSize: 14, fontWeight: '600', flex: 1 }}>{s.label}</Text>
                    <Text style={{ color: palette.textFaint, fontSize: 12, fontVariant: ['tabular-nums'] }}>
                      {Math.round((s.valueCents / expenseCents) * 100)}%
                    </Text>
                    <Text style={{ color: palette.text, fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'], minWidth: 64, textAlign: 'right' }}>
                      {formatCentsCompact(s.valueCents)}
                    </Text>
                  </View>
                  <ProgressBar progress={s.valueCents / slices[0].valueCents} color={s.color} height={5} />
                </View>
              ))}
            </View>
          </View>
        )}
      </Card>

      {/* Evolució */}
      <SectionTitle title="Evolució dels últims mesos" />
      <Card>
        {hasAnyData ? (
          <MonthBars data={months} />
        ) : (
          <EmptyState icon="chart" title="Encara no hi ha historial" subtitle="Amb un parell de mesos apuntats veuràs la teva evolució aquí." />
        )}
      </Card>
      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

function AmountLine({ cents, color }: { cents: number; color: string }) {
  return (
    <Text style={{ color, fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -0.5 }}>
      {formatCents(cents)}
    </Text>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  periodBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  statRow: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, gap: 5 },
});
