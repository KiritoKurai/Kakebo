// Moviments: llista del període amb filtres i navegació per mesos.

import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useKakebo } from '../data/RepoContext';
import { useTheme } from '../theme/ThemeContext';
import { useScreenInsets } from '../lib/useScreenInsets';
import { AmbientGlow } from '../components/AmbientGlow';


import { Card, EmptyState, PillButton } from '../components/ui';
import { Icon } from '../components/Icon';
import { totals } from '../lib/finance';
import { formatLong, todayStr } from '../lib/dates';
import { formatCents } from '../lib/money';
import { Transaction } from '../data/types';

type Filter = 'tot' | 'despesa' | 'ingres';

export function MovimentsScreen() {
  const { palette } = useTheme();
  const screenPad = useScreenInsets();
  const k = useKakebo();
  const nav = useNavigation<any>();
  const [filter, setFilter] = useState<Filter>('tot');
  const [catFilter, setCatFilter] = useState<number | null>(null);

  const filtered = useMemo(
    () =>
      k.periodTxs.filter(
        (t) => (filter === 'tot' || t.type === filter) && (catFilter == null || t.categoryId === catFilter),
      ),
    [k.periodTxs, filter, catFilter],
  );

  const { incomeCents, expenseCents } = useMemo(() => totals(filtered), [filtered]);

  // Agrupa per dia, descendent
  const groups = useMemo(() => {
    const m = new Map<string, Transaction[]>();
    for (const t of filtered) {
      const arr = m.get(t.date) ?? [];
      arr.push(t);
      m.set(t.date, arr);
    }
    return [...m.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered]);

  const catOf = (id: number) => k.categories.find((c) => c.id === id);
  const accName = (id: number) => k.accounts.find((a) => a.id === id)?.name ?? '';
  const isCurrent = k.periodOffset === 0;

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AmbientGlow />
      <ScrollView contentContainerStyle={[styles.container, screenPad]}>
        {/* Capçalera de període */}
        <View style={styles.periodBar}>
          <Pressable onPress={() => k.setPeriodOffset(k.periodOffset + 1)} hitSlop={12} style={styles.periodBtn}>
            <Icon name="chevron-left" size={20} color={palette.text} />
          </Pressable>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ color: palette.text, fontSize: 17, fontWeight: '700', textTransform: 'capitalize' }}>
              {k.period.label}
            </Text>
            {!isCurrent ? (
              <Pressable onPress={() => k.setPeriodOffset(0)}>
                <Text style={{ color: palette.primary, fontSize: 12, fontWeight: '600' }}>Torna al mes actual</Text>
              </Pressable>
            ) : null}
          </View>
          <Pressable
            onPress={() => k.setPeriodOffset(Math.max(0, k.periodOffset - 1))}
            hitSlop={12}
            style={[styles.periodBtn, isCurrent && { opacity: 0.3 }]}
          >
            <Icon name="chevron-right" size={20} color={palette.text} />
          </Pressable>
        </View>

        {/* Resum del filtre */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryPill, { backgroundColor: palette.primarySoft }]}>
            <Icon name="trend-up" size={15} color={palette.primary} />
            <Text style={{ color: palette.primary, fontWeight: '700', fontSize: 14 }}>{formatCents(incomeCents)}</Text>
          </View>
          <View style={[styles.summaryPill, { backgroundColor: palette.dangerSoft }]}>
            <Icon name="trend-down" size={15} color={palette.danger} />
            <Text style={{ color: palette.danger, fontWeight: '700', fontSize: 14 }}>{formatCents(expenseCents)}</Text>
          </View>
          <View style={{ flex: 1 }} />
          <PillButton small kind="soft" icon="download" label="CSV" onPress={async () => {
            const text = await k.exportCsvText();
            const { shareText } = await import('../lib/share');
            await shareText(`kakebo-${k.period.key}.csv`, text, 'text/csv');
          }} />
        </View>

        {/* Filtres */}
        <View style={styles.filterRow}>
          {(['tot', 'despesa', 'ingres'] as Filter[]).map((f) => (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[
                styles.filterChip,
                { backgroundColor: filter === f ? palette.primary : palette.cardSoft, borderColor: filter === f ? palette.primary : palette.border },
              ]}
            >
              <Text style={{ color: filter === f ? '#FFF' : palette.textSoft, fontSize: 13, fontWeight: '600' }}>
                {f === 'tot' ? 'Tot' : f === 'despesa' ? 'Despeses' : 'Ingressos'}
              </Text>
            </Pressable>
          ))}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catFilters}>
          {k.categories
            .filter((c) => filter === 'tot' || c.kind === filter)
            .map((c) => {
              const active = catFilter === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setCatFilter(active ? null : c.id)}
                  style={[
                    styles.catFilter,
                    { backgroundColor: active ? c.color : palette.cardSoft, borderColor: active ? c.color : palette.border },
                  ]}
                >
                  <Icon name={c.icon} size={13} color={active ? '#FFF' : c.color} />
                  <Text style={{ color: active ? '#FFF' : palette.textSoft, fontSize: 12, fontWeight: '600' }}>{c.name}</Text>
                </Pressable>
              );
            })}
        </ScrollView>

        {/* Llista */}
        {groups.length === 0 ? (
          <Card>
            <EmptyState
              icon="list"
              title="Cap moviment en aquest període"
              subtitle={isCurrent ? 'Apunta despeses i ingressos amb el botó +.' : 'Prova un altre mes o treu els filtres.'}
            />
          </Card>
        ) : (
          groups.map(([date, txs]) => {
            const dayTotal = txs.reduce((a, t) => a + (t.type === 'ingres' ? t.amountCents : -t.amountCents), 0);
            return (
              <View key={date}>
                <View style={styles.dayHeader}>
                  <Text style={{ color: palette.textSoft, fontSize: 13, fontWeight: '700' }}>
                    {date === todayStr() ? 'Avui' : formatLong(date)}
                  </Text>
                  <Text style={{ color: dayTotal >= 0 ? palette.primary : palette.textSoft, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
                    {dayTotal >= 0 ? '+' : '−'}{formatCents(Math.abs(dayTotal))}
                  </Text>
                </View>
                <Card style={{ paddingVertical: 4 }}>
                  {txs.map((t, i) => {
                    const cat = catOf(t.categoryId);
                    return (
                      <Pressable
                        key={t.id}
                        onPress={() => nav.navigate('EditarMoviment', { edit: t })}
                        style={[styles.txRow, i < txs.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border }]}
                      >
                        <View style={[styles.txIcon, { backgroundColor: (cat?.color ?? '#999') + '22' }]}>
                          <Icon name={cat?.icon ?? 'dots'} size={18} color={cat?.color ?? '#999'} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: palette.text, fontWeight: '600', fontSize: 15 }}>{cat?.name ?? 'Altres'}</Text>
                          <Text style={{ color: palette.textFaint, fontSize: 12 }} numberOfLines={1}>
                            {[t.note, accName(t.accountId), t.recurringId != null ? 'fix' : ''].filter(Boolean).join(' · ')}
                          </Text>
                        </View>
                        {(() => {
                          const signed = t.type === 'ingres' ? t.amountCents : -t.amountCents;
                          return (
                            <Text
                              style={{
                                color: signed > 0 ? palette.primary : palette.text,
                                fontWeight: '700', fontSize: 15, fontVariant: ['tabular-nums'],
                              }}
                            >
                              {signed >= 0 ? '+' : '−'}{formatCents(Math.abs(signed))}
                            </Text>
                          );
                        })()}
                      </Pressable>
                    );
                  })}
                </Card>
              </View>
            );
          })
        )}
        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  periodBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  periodBtn: { padding: 8 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth },
  catFilters: { gap: 8, paddingVertical: 2 },
  catFilter: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6, paddingHorizontal: 11, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 4, marginTop: 8, marginBottom: 6 },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 2 },
  txIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
