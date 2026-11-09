// Configuració: tema, base del mes, objectiu d'estalvi, còpies i dades.

import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useKakebo } from '../data/RepoContext';
import { useTheme } from '../theme/ThemeContext';
import { useScreenInsets } from '../lib/useScreenInsets';
import { Card, SectionTitle, PillButton } from '../components/ui';
import { Icon } from '../components/Icon';
import { Keypad } from '../components/Keypad';
import { LinearGradient } from 'expo-linear-gradient';
import { APPEARANCE_PRESETS, GLOW_COLOR_CHOICES, ACCENT_COLOR_CHOICES } from '../theme/palette';
import { parseAmountInput, centsToAmountInput, amountInputDisplay, formatCents } from '../lib/money';

function hexLuminance(hex: string): number {
  const m = hex.replace('#', '');
  const r = parseInt(m.slice(0, 2), 16) / 255;
  const g = parseInt(m.slice(2, 4), 16) / 255;
  const b = parseInt(m.slice(4, 6), 16) / 255;
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrastRatio(a: string, b: string): number {
  const la = hexLuminance(a);
  const lb = hexLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// Entrada lliure de color hex amb protecció de contrast contra el fons fosc.
function HexColorInput({ value, onCommit, minContrast, palette }: {
  value: string | null; onCommit: (hex: string) => void; minContrast: number;
  palette: ReturnType<typeof useTheme>['palette'];
}) {
  const [text, setText] = useState(value ?? '');
  const [error, setError] = useState<string | null>(null);
  const tryCommit = () => {
    const clean = text.trim().replace(/^#?/, '#');
    if (!/^#[0-9a-fA-F]{6}$/.test(clean)) {
      setError('Format: #RRGGBB (p. ex. #9B6CE8)');
      return;
    }
    if (contrastRatio(clean, '#101724') < minContrast) {
      setError('Aquest color quedaria massa apagat sobre el fons fosc. Prova un to una mica més viu.');
      return;
    }
    setError(null);
    onCommit(clean.toUpperCase());
  };
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: /^#[0-9a-fA-F]{6}$/.test(text.trim().replace(/^#?/, '#')) ? text.trim().replace(/^#?/, '#') : palette.cardSoft, borderWidth: 1, borderColor: palette.border }} />
        <TextInput
          value={text}
          onChangeText={setText}
          onBlur={tryCommit}
          onSubmitEditing={tryCommit}
          placeholder="#9B6CE8"
          placeholderTextColor={palette.textFaint}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          accessibilityLabel="Color personalitzat en format hexadecimal"
          style={{ flex: 1, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: palette.cardSoft, color: palette.text, borderWidth: 1, borderColor: palette.border, fontSize: 13, fontWeight: '600' }}
        />
        <PillButton small label="Aplica" onPress={tryCommit} />
      </View>
      {error ? <Text style={{ color: palette.danger, fontSize: 12 }}>{error}</Text> : null}
    </View>
  );
}

export function ConfigScreen() {
  const { palette } = useTheme();
  const screenPad = useScreenInsets();
  const k = useKakebo();
  const [busy, setBusy] = useState<string | null>(null);
  const [goalEdit, setGoalEdit] = useState(false);
  const [goalMode, setGoalMode] = useState<'import' | 'pct'>('import');
  const [goalDigits, setGoalDigits] = useState('');
  const [basisEdit, setBasisEdit] = useState(false);
  const [basisDigits, setBasisDigits] = useState('');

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
    const cents = parseAmountInput(goalDigits);
    if (goalMode === 'import') {
      await k.completeOnboarding({ savingsGoalCents: cents > 0 ? cents : null, savingsGoalPct: null });
    } else {
      const pct = Math.min(90, Math.round(cents / 100));
      await k.completeOnboarding({ savingsGoalPct: pct > 0 ? pct : null, savingsGoalCents: null });
    }
    setGoalEdit(false);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.bg }} contentContainerStyle={[styles.container, { paddingBottom: screenPad.paddingBottom }]}>

      <SectionTitle title="Aparença" />
      <Card style={{ gap: 14 }}>
        <Text style={{ color: palette.textSoft, fontSize: 12.5 }}>
          Tria l'ambient de l'app o posa-hi els teus colors.
        </Text>
        <View style={styles.presetRow}>
          {APPEARANCE_PRESETS.map((p) => {
            const active = k.settings.appearancePreset === p.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => k.setAppearance({ appearancePreset: p.id })}
                accessibilityRole="button"
                accessibilityLabel={`Aparença ${p.label}`}
                style={[styles.presetChip, { backgroundColor: palette.bgSoft }, active && { borderColor: palette.accent }]}
              >
                <LinearGradient colors={[...p.gradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.presetDot} />
                <Text style={{ color: active ? palette.text : palette.textSoft, fontWeight: '700', fontSize: 12.5 }}>{p.label}</Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => k.setAppearance({ appearancePreset: 'custom' })}
            accessibilityRole="button"
            accessibilityLabel="Aparença personalitzada"
            style={[styles.presetChip, { backgroundColor: palette.bgSoft }, k.settings.appearancePreset === 'custom' && { borderColor: palette.accent }]}
          >
            <View style={[styles.presetDot, { backgroundColor: palette.cardSoft, alignItems: 'center', justifyContent: 'center' }]}>
              <Icon name="pencil" size={13} color={palette.textSoft} />
            </View>
            <Text style={{ color: k.settings.appearancePreset === 'custom' ? palette.text : palette.textSoft, fontWeight: '700', fontSize: 12.5 }}>Personalitzat</Text>
          </Pressable>
        </View>
        {k.settings.appearancePreset === 'custom' ? (
          <View style={{ gap: 12 }}>
            {([
              { label: 'Llum principal del fons', key: 'customGlow1' as const, colors: GLOW_COLOR_CHOICES },
              { label: 'Llum secundària del fons', key: 'customGlow2' as const, colors: GLOW_COLOR_CHOICES },
              { label: 'Botons i accents', key: 'customAccent' as const, colors: ACCENT_COLOR_CHOICES },
            ]).map((row) => (
              <View key={row.key} style={{ gap: 7 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ color: palette.text, fontSize: 13.5, fontWeight: '700' }}>{row.label}</Text>
                  <Text style={{ color: palette.textFaint, fontSize: 11.5, fontWeight: '600' }}>
                    {k.settings[row.key] ?? 'per defecte'}
                  </Text>
                </View>
                <View style={styles.colorGrid}>
                  {row.colors.map((c) => {
                    const active = k.settings[row.key] === c;
                    return (
                      <Pressable
                        key={c}
                        onPress={() => k.setAppearance({ [row.key]: c })}
                        accessibilityRole="button"
                        accessibilityLabel={`${row.label}: ${c}`}
                        style={[styles.colorDot, { backgroundColor: c }, active && { borderColor: palette.text, borderWidth: 2.5 }]}
                      />
                    );
                  })}
                </View>
                <HexColorInput
                  value={k.settings[row.key]}
                  onCommit={(hex) => k.setAppearance({ [row.key]: hex })}
                  minContrast={row.key === 'customAccent' ? 2.2 : 1.4}
                  palette={palette}
                />
              </View>
            ))}
          </View>
        ) : null}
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
              {k.currentBasis != null ? formatCents(k.currentBasis) : 'Sense definir'} · el que vas cobrar el mes passat
            </Text>
          </View>
          <PillButton
            small kind="soft" icon="pencil"
            label={k.currentBasis != null ? 'Canvia' : 'Afegeix'}
            onPress={() => { setBasisEdit((s) => !s); setBasisDigits(k.currentBasis ? centsToAmountInput(k.currentBasis) : ''); }}
          />
        </View>
        {basisEdit ? (
          <View style={{ gap: 10 }}>
            <Text style={styles.sheetAmount}>
              {amountInputDisplay(basisDigits)} €
            </Text>
            <Keypad value={basisDigits} onChange={setBasisDigits} keyHeight={42} />
            <PillButton
              label="Desa la base"
              icon="check"
              onPress={async () => {
                const c = parseAmountInput(basisDigits);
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
                ? `${amountInputDisplay(goalDigits)} €`
                : `${Math.min(90, Math.round(parseAmountInput(goalDigits) / 100))} %`}
            </Text>
            <Keypad value={goalDigits} onChange={setGoalDigits} keyHeight={42} allowComma={goalMode === 'import'} />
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
        Kakebo 1.0.0{Platform.OS === 'android' ? ' · Android' : ''}{'\n'}Dades locals al dispositiu. Sense compte ni núvol.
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
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  presetChip: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  presetDot: { width: 18, height: 18, borderRadius: 9 },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorDot: { width: 34, height: 34, borderRadius: 17 },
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
