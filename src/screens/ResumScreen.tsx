// Resum: el panell principal del mes.

import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useKakebo } from '../data/RepoContext';
import { useTheme } from '../theme/ThemeContext';
import { useScreenInsets } from '../lib/useScreenInsets';
import { AmbientGlow } from '../components/AmbientGlow';


import { Card, SectionTitle, ProgressBar, AmountText, PillButton, EmptyState } from '../components/ui';
import { Icon } from '../components/Icon';
import { Keypad } from '../components/Keypad';
import {
  totals, byCategory, buildAlerts, effectiveBudgetCents, safeToSpendCents,
  daysLeftInPeriod, CategoryAlert,
} from '../lib/finance';
import { previousPeriods, todayStr, daysBetween, formatLong } from '../lib/dates';
import { pendingFixedInPeriod } from '../lib/recurring';
import { formatCents, formatCentsCompact, parseAmountInput, amountInputDisplay } from '../lib/money';
import { recommendSavings } from '../lib/recommend';
import { Transaction } from '../data/types';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 7) return 'Bona nit';
  if (h < 14) return 'Bon dia';
  if (h < 21) return 'Bona tarda';
  return 'Bona nit';
}

export function ResumScreen() {
  const { palette, isDark } = useTheme();
  const screenPad = useScreenInsets();
  const k = useKakebo();
  const nav = useNavigation<any>();

  const [history, setHistory] = useState<Array<Map<number, number>>>([]);
  const [historyVarOnly, setHistoryVarOnly] = useState<Array<Map<number, number>>>([]);
  const [historyVar, setHistoryVar] = useState<number[]>([]);
  const [basisEdit, setBasisEdit] = useState('');
  const [editingBasis, setEditingBasis] = useState(false);

  const period = k.currentPeriod;
  const txs = k.currentPeriodTxs;
  const { incomeCents, expenseCents } = useMemo(() => totals(txs), [txs]);
  const today = todayStr();

  const incomeBasis = k.currentBasis ?? k.settings.monthlyIncomeCents ?? 0;
  const fixedMonthly = useMemo(
    () => k.recurring.filter((r) => r.active && r.type === 'despesa').reduce((a, r) => a + r.amountCents, 0),
    [k.recurring],
  );

  const budgets = useMemo(() => {
    const m = new Map<number, number>();
    for (const c of k.categories) if (c.budgetCents != null && c.budgetCents > 0) m.set(c.id, c.budgetCents);
    return m;
  }, [k.categories]);

  const budget = effectiveBudgetCents({
    categoryBudgets: [...budgets.values()],
    incomeCents: k.settings.monthlyIncomeCents,
    periodIncomeCents: incomeBasis > 0 ? incomeBasis : incomeCents,
    savingsGoalCents: k.settings.savingsGoalCents,
    savingsGoalPct: k.settings.savingsGoalPct,
  });

  const daysLeft = daysLeftInPeriod(period, today);
  const periodDays = daysBetween(period.start, period.end) + 1;
  const safeDaily = budget != null ? safeToSpendCents(budget, expenseCents, daysLeft) : null;

  // Historial dels 3 períodes anteriors per avisos i recomanació
  useEffect(() => {
    let alive = true;
    (async () => {
      const prevs = previousPeriods(period, 3, k.settings.monthStartDay);
      const maps: Array<Map<number, number>> = [];
      const vars: number[] = [];
      const varMaps: Array<Map<number, number>> = [];
      for (const p of prevs) {
        const list = await k.fetchTxs(p.start, p.end);
        const exp = list.filter((t) => t.type === 'despesa');
        if (exp.length > 0) {
          maps.push(byCategory(list, 'despesa'));
          const varOnly = exp.filter((t) => t.recurringId == null);
          varMaps.push(byCategory(varOnly, 'despesa'));
          vars.push(varOnly.reduce((a, t) => a + t.amountCents, 0));
        }
      }
      if (alive) {
        setHistory(maps);
        setHistoryVarOnly(varMaps);
        setHistoryVar(vars);
      }
    })();
    return () => {
      alive = false;
    };
  }, [period.key, k.settings.monthStartDay, k.currentPeriodTxs.length]);

  const currentByCat = useMemo(() => byCategory(txs, 'despesa'), [txs]);
  // Ritme habitual: només despesa variable (els fixos recurrents com el lloguer
  // arriben de cop a principi de mes i no són despesa anòmala).
  const currentVarByCat = useMemo(
    () => byCategory(txs.filter((t) => t.recurringId == null), 'despesa'),
    [txs],
  );
  const alerts = useMemo(
    () =>
      buildAlerts({
        currentByCat,
        historyByCat: history,
        budgets,
        daysLeft,
        periodTotalDays: periodDays,
        currentVarByCat,
        historyVarByCat: historyVarOnly,
      }),
    [currentByCat, currentVarByCat, history, historyVarOnly, budgets, daysLeft, periodDays],
  );

  const recommendation = useMemo(() => {
    if (incomeBasis <= 0) return null;
    return recommendSavings({
      incomeCents: incomeBasis,
      fixedCents: fixedMonthly,
      variableHistoryCents: historyVar,
      format: formatCents,
    });
  }, [incomeBasis, fixedMonthly, historyVar]);

  const goalTarget =
    k.settings.savingsGoalCents != null && k.settings.savingsGoalCents > 0
      ? k.settings.savingsGoalCents
      : k.settings.savingsGoalPct != null && k.settings.savingsGoalPct > 0 && incomeBasis > 0
        ? Math.round((incomeBasis * k.settings.savingsGoalPct) / 100)
        : 0;
  // Marge d'estalvi provisional: base del mes - despeses - fixos que encara
  // queden per venir. No és estalvi efectiu fins que acaba el període.
  const pendingFixed = useMemo(
    () => pendingFixedInPeriod(k.recurring.filter((r) => r.type === 'despesa'), period, today),
    [k.recurring, period.key, today],
  );
  const monthSaved = incomeBasis - expenseCents - pendingFixed;

  const topBudgetCats = useMemo(
    () =>
      [...budgets.entries()]
        .map(([id, b]) => ({ cat: k.categories.find((c) => c.id === id)!, budget: b, spent: currentByCat.get(id) ?? 0 }))
        .filter((x) => x.cat)
        .sort((a, b) => b.spent / b.budget - a.spent / a.budget)
        .slice(0, 4),
    [budgets, k.categories, currentByCat],
  );

  const recent = txs.slice(0, 3);
  const catName = (id: number) => k.categories.find((c) => c.id === id)?.name ?? 'Altres';
  const catOf = (id: number) => k.categories.find((c) => c.id === id);

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <AmbientGlow />
      <ScrollView style={{ flex: 1, backgroundColor: 'transparent' }} contentContainerStyle={[styles.container, screenPad]}>
      <Text style={[styles.hello, { color: palette.textFaint }]}>{formatLong(today)}</Text>
      <Text style={[styles.title, { color: palette.text }]}>{greeting()}</Text>

      {/* Hero: marge d'estalvi provisional, protagonista (composició B) */}
      <Card delay={0} style={[
        styles.heroCard,
        {
          backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.66)',
          borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(90,110,160,0.16)',
        },
      ]}>
        <View style={styles.hero}>
          {incomeBasis > 0 ? (
            <>
              <Text style={[styles.heroLabel, { color: palette.textSoft }]}>Marge d'estalvi · provisional</Text>
              <Text style={[styles.heroAmount, { color: palette.text }]}>{formatCents(monthSaved)}</Text>
              <Text style={[styles.heroSub, { color: palette.textSoft }]}>
                Base {formatCents(incomeBasis)} − {formatCents(expenseCents)} de despeses
                {pendingFixed > 0 ? ` − ${formatCents(pendingFixed)} de fixos pendents` : ''}
              </Text>
              {budget != null ? (
                <View style={styles.heroBarWrap}>
                  <ProgressBar
                    progress={budget > 0 ? expenseCents / budget : 0}
                    color={palette.accent}
                    track={isDark ? 'rgba(255,255,255,0.10)' : 'rgba(90,110,160,0.15)'}
                    height={7}
                  />
                  <View style={styles.heroRow}>
                    <Text style={[styles.heroSub, { color: palette.textSoft }]}>
                      Et queden per gastar {formatCents(Math.max(budget - expenseCents, -99999999))}
                    </Text>
                    {safeDaily != null && daysLeft > 0 ? (
                      <Text style={[styles.heroSub, { color: palette.textSoft }]}>
                        {formatCents(Math.max(safeDaily, 0))}/dia · {daysLeft} dies
                      </Text>
                    ) : null}
                  </View>
                </View>
              ) : null}
              {goalTarget > 0 ? (
                <View style={{ marginTop: 6, gap: 4 }}>
                  <ProgressBar progress={Math.max(0, monthSaved) / goalTarget} color={palette.primary} height={7} />
                  <Text style={[styles.heroSub, { color: palette.textSoft }]}>
                    Objectiu d'estalvi: {formatCents(goalTarget)} · {monthSaved >= goalTarget ? 'marge que el cobreix' : `hi falten ${formatCents(goalTarget - monthSaved)}`}
                  </Text>
                </View>
              ) : null}
            </>
          ) : (
            <>
              <Text style={[styles.heroLabel, { color: palette.textSoft }]}>Aquest mes portes gastats</Text>
              <Text style={[styles.heroAmount, { color: palette.text }]}>{formatCents(expenseCents)}</Text>
              <Text style={[styles.heroSub, { color: palette.textSoft }]}>
                Afegeix la base del mes (el que vas cobrar el mes passat) per activar el marge i el pressupost.
              </Text>
            </>
          )}
        </View>
      </Card>

      {/* Base d'ingressos del mes (el que vas cobrar el mes passat) */}
      {incomeBasis <= 0 ? (
        <Card delay={60}>
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.badgeIcon, { backgroundColor: palette.primarySoft }]}>
                <Icon name="wallet" size={20} color={palette.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: palette.text }]}>Què vas cobrar el mes passat?</Text>
                <Text style={{ color: palette.textSoft, fontSize: 13, lineHeight: 18 }}>
                  És la base del pressupost d'aquest mes. La poso a l'1 de cada mes.
                </Text>
              </View>
            </View>
            {editingBasis ? (
              <View style={{ gap: 10 }}>
                <Text style={[styles.basisAmount, { color: palette.text }]}>
                  {amountInputDisplay(basisEdit)} €
                </Text>
                <Keypad value={basisEdit} onChange={setBasisEdit} keyHeight={48} />
                <PillButton
                  label="Desa la base"
                  icon="check"
                  onPress={async () => {
                    const c = parseAmountInput(basisEdit);
                    if (c > 0) {
                      await k.setBasisForPeriod(period.key, c);
                      await k.completeOnboarding({ monthlyIncomeCents: c });
                      setEditingBasis(false);
                    }
                  }}
                />
              </View>
            ) : (
              <PillButton label="Afegeix la base del mes" icon="plus" onPress={() => setEditingBasis(true)} />
            )}
          </View>
        </Card>
      ) : null}

      {/* Recomanació d'estalvi */}
      {recommendation && recommendation.suggestedCents > 0 && goalTarget <= 0 ? (
        <Card delay={120} style={{ borderLeftWidth: 4, borderLeftColor: palette.amber }}>
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="sparkle" size={18} color={palette.amber} />
              <Text style={[styles.cardTitle, { color: palette.text }]}>Et recomano apartar</Text>
            </View>
            <Text style={{ color: palette.amber, fontSize: 30, fontWeight: '800' }}>
              {formatCents(recommendation.suggestedCents)}
              <Text style={{ fontSize: 15, color: palette.textSoft, fontWeight: '600' }}> aquest mes</Text>
            </Text>
            {recommendation.reasons.map((r, i) => (
              <Text key={i} style={{ color: palette.textSoft, fontSize: 13, lineHeight: 18 }}>{r}</Text>
            ))}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <PillButton
                label="Fes-ho objectiu"
                icon="target"
                small
                onPress={() => k.completeOnboarding({ savingsGoalCents: recommendation.suggestedCents, savingsGoalPct: null })}
              />
              <PillButton
                label="Com a %"
                icon="percent"
                small
                kind="soft"
                onPress={() =>
                  k.completeOnboarding({
                    savingsGoalPct: Math.round((recommendation.suggestedCents / recommendation.incomeCents) * 100),
                    savingsGoalCents: null,
                  })
                }
              />
            </View>
          </View>
        </Card>
      ) : null}


      {/* Avisos */}
      {alerts.length > 0 ? (
        <>
          <SectionTitle title="Per on vigilar" />
          {alerts.slice(0, 3).map((a: CategoryAlert, i: number) => {
            const cat = catOf(a.categoryId);
            const hot = a.kind !== 'pressupost gairebé esgotat';
            return (
              <Card key={`${a.categoryId}-${a.kind}`} delay={160 + i * 40} style={hot ? { borderLeftWidth: 4, borderLeftColor: palette.danger } : { borderLeftWidth: 4, borderLeftColor: palette.amber }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={[styles.badgeIcon, { backgroundColor: (cat?.color ?? palette.danger) + '22' }]}>
                    <Icon name={cat?.icon ?? 'dots'} size={20} color={cat?.color ?? palette.danger} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: palette.text, fontWeight: '700', fontSize: 15 }}>
                      {cat?.name ?? 'Categoria'}
                    </Text>
                    <Text style={{ color: palette.textSoft, fontSize: 13, marginTop: 2 }}>
                      {a.kind === 'pressupost superat'
                        ? `Pressupost ${a.detail}`
                        : a.kind === 'per sobre del ritme habitual'
                          ? `Portes ${a.detail}`
                          : `Del pressupost, ${a.detail}`}
                    </Text>
                  </View>
                  <AmountText cents={a.currentCents} size={15} color={hot ? palette.danger : palette.amber} />
                </View>
              </Card>
            );
          })}
        </>
      ) : null}

      {/* Pressupostos per categoria */}
      {topBudgetCats.length > 0 ? (
        <>
          <SectionTitle title="Pressupostos" right={
            <Pressable onPress={() => nav.navigate('Més', { screen: 'Categories' })}>
              <Text style={{ color: palette.primary, fontSize: 13, fontWeight: '600' }}>Veure'ls tots</Text>
            </Pressable>
          } />
          <Card delay={200} style={{ gap: 14 }}>
            {topBudgetCats.map(({ cat, budget: b, spent }) => (
              <View key={cat.id} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Icon name={cat.icon} size={16} color={cat.color} />
                  <Text style={{ color: palette.text, fontSize: 14, fontWeight: '600', flex: 1 }}>{cat.name}</Text>
                  <Text style={{ color: spent > b ? palette.danger : palette.textSoft, fontSize: 13, fontVariant: ['tabular-nums'] }}>
                    {formatCentsCompact(spent)} / {formatCentsCompact(b)}
                  </Text>
                </View>
                <ProgressBar progress={spent / b} color={spent > b ? palette.danger : cat.color} height={7} />
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {/* Últims moviments */}
      <SectionTitle title="Últims moviments" right={
        <Pressable onPress={() => { k.setPeriodOffset(0); nav.navigate('Moviments'); }}>
          <Text style={{ color: palette.primary, fontSize: 13, fontWeight: '600' }}>Veure'ls tots</Text>
        </Pressable>
      } />
      {recent.length === 0 ? (
        <Card delay={220}>
          <EmptyState
            icon="wallet"
            title="Encara no hi ha cap moviment"
            subtitle="Toca el botó + per apuntar la primera despesa o el primer ingrés del mes."
          />
        </Card>
      ) : (
        <Card delay={220} style={{ paddingVertical: 6 }}>
          {recent.map((t: Transaction, i: number) => {
            const cat = catOf(t.categoryId);
            return (
              <Pressable
                key={t.id}
                onPress={() => nav.navigate('EditarMoviment', { edit: t })}
                style={[styles.txRow, i < recent.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border }]}
              >
                <View style={[styles.txIcon, { backgroundColor: (cat?.color ?? '#999') + '22' }]}>
                  <Icon name={cat?.icon ?? 'dots'} size={18} color={cat?.color ?? '#999'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: palette.text, fontWeight: '600', fontSize: 15 }}>{catName(t.categoryId)}</Text>
                  {t.note ? <Text style={{ color: palette.textFaint, fontSize: 12 }} numberOfLines={1}>{t.note}</Text> : null}
                </View>
                <AmountText
                  cents={t.amountCents}
                  size={15}
                  color={t.type === 'ingres' ? palette.primary : palette.text}
                  prefix={t.type === 'ingres' ? '+' : '−'}
                />
              </Pressable>
            );
          })}
        </Card>
      )}
      <View style={{ height: 24 }} />
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  hello: { fontSize: 13, fontWeight: '500', marginTop: 6 },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5, marginTop: 2 },
  period: { fontSize: 14, fontWeight: '500', marginTop: -6, marginBottom: 4, textTransform: 'capitalize' },
  heroCard: { borderRadius: 28, borderWidth: 1 },
  hero: { padding: 20, gap: 6 },
  heroLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8 },
  heroAmount: { color: '#FFF', fontSize: 42, fontWeight: '800', letterSpacing: -1, fontVariant: ['tabular-nums'] },
  heroBarWrap: { marginTop: 8 },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12.5, fontWeight: '600' },
  badgeIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  basisAmount: { fontSize: 30, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 2 },
  txIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
