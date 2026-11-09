// Fixos i subscripcions: regles recurrents mensuals.

import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useKakebo } from '../data/RepoContext';
import { useTheme } from '../theme/ThemeContext';
import { useScreenInsets } from '../lib/useScreenInsets';

import { Card, SectionTitle, PillButton, EmptyState } from '../components/ui';
import { Icon } from '../components/Icon';
import { Keypad } from '../components/Keypad';
import { CategoryPicker, ChipRow, FormField, TypeToggle } from '../components/forms';
import { parseAmountInput, centsToAmountInput, amountInputDisplay, formatCents } from '../lib/money';
import { RecurringRule } from '../data/types';

export function FixosScreen() {
  const { palette } = useTheme();
  const screenPad = useScreenInsets();
  const k = useKakebo();
  const [editing, setEditing] = useState<RecurringRule | null>(null);
  const [creating, setCreating] = useState(false);

  const [type, setType] = useState<'despesa' | 'ingres'>('despesa');
  const [digits, setDigits] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [day, setDay] = useState(1);
  const [note, setNote] = useState('');

  const cats = useMemo(() => k.categories.filter((c) => c.kind === type), [k.categories, type]);
  const rules = k.recurring;
  const monthlyFixed = rules.filter((r) => r.active && r.type === 'despesa').reduce((a, r) => a + r.amountCents, 0);

  const openForm = (r?: RecurringRule) => {
    if (r) {
      setEditing(r);
      setType(r.type);
      setDigits(centsToAmountInput(r.amountCents));
      setCategoryId(r.categoryId);
      setAccountId(r.accountId);
      setDay(r.dayOfMonth);
      setNote(r.note);
    } else {
      setEditing(null);
      setType('despesa');
      setDigits('');
      setCategoryId(null);
      setAccountId(k.accounts[0]?.id ?? null);
      setDay(1);
      setNote('');
    }
    setCreating(true);
  };

  const save = async () => {
    const cents = parseAmountInput(digits);
    if (cents <= 0 || categoryId == null || accountId == null) return;
    await k.saveRecurring({
      id: editing?.id,
      type, amountCents: cents, categoryId, accountId,
      dayOfMonth: day, note, active: editing?.active ?? true,
    });
    setCreating(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: screenPad.paddingBottom }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <PillButton small icon={creating ? 'close' : 'plus'} label={creating ? 'Cancel·la' : 'Nou'} onPress={() => (creating ? setCreating(false) : openForm())} />
        </View>

        {monthlyFixed > 0 ? (
          <Card style={{ borderLeftWidth: 4, borderLeftColor: palette.primary }}>
            <Text style={{ color: palette.textSoft, fontSize: 13 }}>
              Cada mes es generen sols <Text style={{ color: palette.text, fontWeight: '700' }}>{formatCents(monthlyFixed)}</Text> de despeses fixes.
              La recomanació d'estalvi en té compte.
            </Text>
          </Card>
        ) : null}

        {creating ? (
          <Card style={{ gap: 12 }}>
            <TypeToggle value={type} onChange={(t) => { setType(t); setCategoryId(null); }} />
            <Text style={[styles.amount, { color: palette.text }]}>
              {amountInputDisplay(digits)} €
            </Text>
            <Keypad value={digits} onChange={setDigits} keyHeight={44} />
            <CategoryPicker categories={cats} selectedId={categoryId} onSelect={setCategoryId} />
            <ChipRow
              options={k.accounts.map((a) => ({ value: a.id, label: a.name, icon: a.icon, color: a.color }))}
              value={accountId}
              onChange={setAccountId}
            />
            <View style={[styles.dayRow, { backgroundColor: palette.cardSoft, borderColor: palette.border }]}>
              <Pressable onPress={() => setDay((d) => Math.max(1, d - 1))} hitSlop={10} style={{ padding: 6 }}>
                <Icon name="chevron-left" size={18} color={palette.text} />
              </Pressable>
              <Text style={{ color: palette.text, fontWeight: '700', fontSize: 15 }}>Dia {day} de cada mes</Text>
              <Pressable onPress={() => setDay((d) => Math.min(28, d + 1))} hitSlop={10} style={{ padding: 6 }}>
                <Icon name="chevron-right" size={18} color={palette.text} />
              </Pressable>
            </View>
            <FormField label="Nom" value={note} onChangeText={setNote} placeholder="P. ex. YouTube Premium, lloguer…" maxLength={60} />
            <PillButton label={editing ? 'Desa els canvis' : 'Crea el fix'} icon="check" onPress={save} />
          </Card>
        ) : null}

        {rules.length === 0 && !creating ? (
          <Card>
            <EmptyState
              icon="repeat"
              title="Cap despesa fixa"
              subtitle="Afegeix el lloguer, les subscripcions o la quota del gimnàs: es generaran soles cada mes i no se t'oblidaran."
              action={<PillButton label="Afegeix el primer fix" icon="plus" onPress={() => openForm()} />}
            />
          </Card>
        ) : null}

        {rules.length > 0 ? <SectionTitle title="Actius aquest mes" /> : null}
        {rules.map((r) => {
          const cat = k.categories.find((c) => c.id === r.categoryId);
          return (
            <Card key={r.id} style={{ opacity: r.active ? 1 : 0.55 }}>
              <View style={styles.ruleRow}>
                <View style={[styles.ruleIcon, { backgroundColor: (cat?.color ?? '#999') + '22' }]}>
                  <Icon name={cat?.icon ?? 'repeat'} size={19} color={cat?.color ?? '#999'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: palette.text, fontSize: 15, fontWeight: '700' }}>
                    {r.note || cat?.name || 'Fix'}
                  </Text>
                  <Text style={{ color: palette.textFaint, fontSize: 12 }}>
                    Dia {r.dayOfMonth} · {cat?.name}{r.active ? '' : ' · en pausa'}
                  </Text>
                </View>
                <Text style={{ color: r.type === 'ingres' ? palette.primary : palette.text, fontWeight: '700', fontSize: 15, fontVariant: ['tabular-nums'] }}>
                  {r.type === 'ingres' ? '+' : '−'}{formatCents(r.amountCents)}
                </Text>
                <Pressable
                  hitSlop={10}
                  onPress={() =>
                    Alert.alert(r.note || cat?.name || 'Fix', 'Què vols fer?', [
                      { text: 'Cancel·la', style: 'cancel' },
                      { text: 'Modifica', onPress: () => openForm(r) },
                      { text: r.active ? 'Pausa' : 'Reprèn', onPress: () => k.saveRecurring({ ...r, active: !r.active }) },
                      { text: 'Elimina', style: 'destructive', onPress: () => k.removeRecurring(r.id) },
                    ])
                  }
                >
                  <Icon name="pencil" size={16} color={palette.textFaint} />
                </Pressable>
              </View>
            </Card>
          );
        })}
        <Text style={{ color: palette.textFaint, fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 6 }}>
          Eliminar un fix no esborra els moviments que ja ha generat.
        </Text>
        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginTop: 6 },
  amount: { fontSize: 30, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] },
  dayRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, borderWidth: StyleSheet.hairlineWidth,
  },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ruleIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
