// Configuració: tema, base del mes, objectiu d'estalvi, còpies i dades.

import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useKakebo } from '../data/RepoContext';
import { useTheme } from '../theme/ThemeContext';
import { Card, SectionTitle, PillButton } from '../components/ui';
import { Icon } from '../components/Icon';
import { Keypad } from '../components/Keypad';
import { ThemeSetting } from '../data/types';
import { digitsToCents, formatCents, digitsDisplay, centsToDigits } from '../lib/money';

export function ConfigScreen() {
  const { palette } = useTheme();
  const k = useKakebo();
  const [busy, setBusy] = useState<string | null>(null);
  const [goalEdit, setGoalEdit] = useState(false);
  const [goalMode, setGoalMode] = useState<'import' | 'pct'>('import');
  const [goalDigits, setGoalDigits] = useState('');
  const [basisEdit, setBasisEdit] = useState(false);
  const [basisDigits, setBasisDigits] = useState('');

  const themeOpts: Array<{ v: ThemeSetting; label: string; icon: string }> = [
    { v: 'system', label: 'Automàtic', icon: 'settings' },
    { v: 'light', label: 'Clar', icon: 'sun' },
    { v: 'dark', label: 'Fosc', icon: 'moon' },
  ];

  const doExport = async () => {
    setBusy('csv');
    try {
      const text = await k.exportCsvText();
      const { shareText } = await import('../lib/share');
      await shareText(`kakebo-${k.period.key}.csv`, text, 'text/csv');
    } catch {
      Alert.alert('No s’ha pogut exportar', 'Torna-ho a provar.');
    } finally {
      setBusy(null);
    }
  };

  const doBackup = async () => {
    setBusy('backup');
    try {
      const text = await k.exportBackupText();
      const { shareText } = await import('../lib/share');
      await shareText(`kakebo-backup-${k.currentPeriod.key}.json`, text, 'application/json');
    } catch {
      Alert.alert('No s’ha pogut crear la còpia', 'Torna-ho a provar.');
    } finally {
      setBusy(null);
    }
  };

  const doRestore = async () => {
    setBusy('restore');
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (res.canceled || !res.assets?.[0]) return;
      const text = await FileSystem.readAsStringAsync(res.assets[0].uri);
      Alert.alert(
        'Restaura la còpia',
        'Això substituirà TOTES les dades actuals per les de la còpia. Vols continuar?',
        [
          { text: 'Cancel·la', style: 'cancel' },
          {
            text: 'Restaura',
            style: 'destructive',
            onPress: async () => {
              try {
                await k.importBackupText(text);
                Alert.alert('Còpia restaurada', 'Les teves dades ja són al seu lloc.');
              } catch {
                Alert.alert('Fitxer no vàlid', 'Aquest fitxer no és una còpia de Kakebo.');
              }
            },
          },
        ],
      );
    } finally {
      setBusy(null);
    }
  };

  const saveGoal = async () => {
    const cents = digitsToCents(goalDigits);
    if (goalMode === 'import') {
      await k.completeOnboarding({ savingsGoalCents: cents > 0 ? cents : null, savingsGoalPct: null });
    } else {
      const pct = Math.min(90, Math.round(cents / 100));
      await k.completeOnboarding({ savingsGoalPct: pct > 0 ? pct : null, savingsGoalCents: null });
    }
    setGoalEdit(false);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.bg }} contentContainerStyle={styles.container}>
      <Text style={[styles.title, { color: palette.text }]}>Configuració</Text>

      <SectionTitle title="Aparença" />
      <Card style={{ gap: 12 }}>
        <View style={[styles.toggle, { backgroundColor: palette.bgSoft }]}>
          {themeOpts.map((o) => {
            const active = k.settings.theme === o.v;
            return (
              <Pressable key={o.v} onPress={() => k.setTheme(o.v)} style={[styles.toggleItem, active && { backgroundColor: palette.primary }]}>
                <Icon name={o.icon} size={15} color={active ? '#FFF' : palette.textSoft} />
                <Text style={{ color: active ? '#FFF' : palette.textSoft, fontWeight: '700', fontSize: 13 }}>{o.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <SectionTitle title="El mes" />
      <Card style={{ gap: 14 }}>
        <View style={styles.cfgRow}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.text, fontSize: 15, fontWeight: '700' }}>Inici del mes</Text>
            <Text style={{ color: palette.textFaint, fontSize: 12.5 }}>El pressupost va de l’1 a final de mes</Text>
          </View>
          <View style={[styles.stepper, { borderColor: palette.border, backgroundColor: palette.cardSoft }]}>
            <Pressable hitSlop={8} onPress={() => k.completeOnboarding({ monthStartDay: Math.max(1, k.settings.monthStartDay - 1) })}>
              <Icon name="chevron-left" size={16} color={palette.text} />
            </Pressable>
            <Text style={{ color: palette.text, fontWeight: '700', fontSize: 15, minWidth: 26, textAlign: 'center' }}>{k.settings.monthStartDay}</Text>
            <Pressable hitSlop={8} onPress={() => k.completeOnboarding({ monthStartDay: Math.min(28, k.settings.monthStartDay + 1) })}>
              <Icon name="chevron-right" size={16} color={palette.text} />
            </Pressable>
          </View>
        </View>

        <View style={styles.cfgRow}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.text, fontSize: 15, fontWeight: '700' }}>Base d’aquest mes</Text>
            <Text style={{ color: palette.textFaint, fontSize: 12.5 }}>
              {k.currentBasis != null ? formatCents(k.currentBasis) : 'Sense definir'} · {k.currentBasisSource === 'auto' ? `automàtica, ingressos de ${k.previousPeriodLabel}` : 'el que vas cobrar el mes passat'}
            </Text>
          </View>
          <PillButton
            small kind="soft" icon="pencil"
            label={k.currentBasis != null ? 'Canvia' : 'Afegeix'}
            onPress={() => { setBasisEdit((s) => !s); setBasisDigits(k.currentBasis ? centsToDigits(k.currentBasis) : ''); }}
          />
        </View>
        {basisEdit ? (
          <View style={{ gap: 10 }}>
            <Text style={styles.sheetAmount}>
              {digitsDisplay(basisDigits)} €
            </Text>
            <Keypad value={basisDigits} onChange={setBasisDigits} keyHeight={42} />
            <PillButton
              label="Desa la base"
              icon="check"
              onPress={async () => {
                const c = digitsToCents(basisDigits);
                if (c > 0) {
                  await k.setBasisForPeriod(k.currentPeriod.key, c);
                  await k.completeOnboarding({ monthlyIncomeCents: c });
                  setBasisEdit(false);
                }
              }}
            />
          </View>
        ) : null}

        <View style={styles.cfgRow}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.text, fontSize: 15, fontWeight: '700' }}>Objectiu d’estalvi</Text>
            <Text style={{ color: palette.textFaint, fontSize: 12.5 }}>
              {k.settings.savingsGoalCents != null
                ? `${formatCents(k.settings.savingsGoalCents)} al mes`
                : k.settings.savingsGoalPct != null
                  ? `${k.settings.savingsGoalPct}% dels ingressos`
                  : 'Sense objectiu (Kakebo te’n recomanarà un)'}
            </Text>
          </View>
          <PillButton small kind="soft" icon="target" label="Canvia" onPress={() => { setGoalEdit((s) => !s); setGoalDigits(''); }} />
        </View>
        {goalEdit ? (
          <View style={{ gap: 10 }}>
            <View style={[styles.toggle, { backgroundColor: palette.bgSoft }]}>
              {(['import', 'pct'] as const).map((m) => (
                <Pressable key={m} onPress={() => { setGoalMode(m); setGoalDigits(''); }} style={[styles.toggleItem, goalMode === m && { backgroundColor: palette.primary }]}>
                  <Text style={{ color: goalMode === m ? '#FFF' : palette.textSoft, fontWeight: '700', fontSize: 13 }}>
                    {m === 'import' ? 'Import (€)' : 'Percentatge (%)'}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.sheetAmount}>
              {goalMode === 'import'
                ? `${digitsDisplay(goalDigits)} €`
                : `${Math.min(90, Math.round(digitsToCents(goalDigits) / 100))} %`}
            </Text>
            <Keypad value={goalDigits} onChange={setGoalDigits} keyHeight={42} decimal={goalMode === 'import'} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <PillButton kind="ghost" label="Sense objectiu" onPress={async () => { await k.completeOnboarding({ savingsGoalCents: null, savingsGoalPct: null }); setGoalEdit(false); }} />
              </View>
              <View style={{ flex: 1 }}>
                <PillButton label="Desa" icon="check" onPress={saveGoal} />
              </View>
            </View>
          </View>
        ) : null}
      </Card>

      <SectionTitle title="Dades i còpies" />
      <Card style={{ gap: 4 }}>
        <CfgAction icon="download" color={palette.primary} title="Exporta el mes (CSV)" sub="Full de càlcul amb els moviments del període" onPress={doExport} busy={busy === 'csv'} />
        <CfgAction icon="upload" color={palette.amber} title="Còpia de seguretat completa" sub="Fitxer JSON amb tot el que hi ha a l’app" onPress={doBackup} busy={busy === 'backup'} />
        <CfgAction icon="undo" color={palette.good} title="Restaura una còpia" sub="Substitueix les dades actuals per les del fitxer" onPress={doRestore} busy={busy === 'restore'} />
      </Card>

      <SectionTitle title="Zona delicada" />
      <Card>
        <CfgAction
          icon="trash" color={palette.danger} title="Esborra tots els moviments"
          sub="Categories, comptes i configuració es mantenen"
          busy={false}
          onPress={() =>
            Alert.alert('Esborra tots els moviments', 'Aquesta acció no es pot desfer. Fes una còpia abans si cal.', [
              { text: 'Cancel·la', style: 'cancel' },
              { text: 'Esborra-ho tot', style: 'destructive', onPress: () => k.deleteAll() },
            ])
          }
        />
      </Card>

      <Text style={{ color: palette.textFaint, fontSize: 12, textAlign: 'center', marginTop: 12, lineHeight: 17 }}>
        Kakebo 1.1.2{Platform.OS === 'android' ? ' · Android' : ''}{'\n'}Dades locals al dispositiu. Sense compte ni núvol.
      </Text>
      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

function CfgAction({ icon, color, title, sub, onPress, busy }: {
  icon: string; color: string; title: string; sub: string; onPress: () => void; busy: boolean;
}) {
  const { palette } = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, { opacity: pressed || busy ? 0.6 : 1 }]}>
      <View style={[styles.actionIcon, { backgroundColor: color + '22' }]}>
        <Icon name={icon} size={19} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: palette.text, fontSize: 15, fontWeight: '700' }}>{busy ? 'Un moment…' : title}</Text>
        <Text style={{ color: palette.textFaint, fontSize: 12.5, marginTop: 1 }}>{sub}</Text>
      </View>
      <Icon name="chevron-right" size={16} color={palette.textFaint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginTop: 6 },
  toggle: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4 },
  toggleItem: { flex: 1, flexDirection: 'row', gap: 5, paddingVertical: 9, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  cfgRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, borderWidth: StyleSheet.hairlineWidth },
  action: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  actionIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sheetAmount: { fontSize: 26, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] },
});
