// Importa extracte: llegeix el CSV de CaixaBank o ING, proposa categories,
// marca duplicats i càrrecs compensats, i ho importa tot d'un cop.

import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useKakebo, NewTx } from '../data/RepoContext';
import { useTheme } from '../theme/ThemeContext';
import { Card, PillButton, SectionTitle } from '../components/ui';
import { CategoryPicker, ChipRow } from '../components/forms';
import { Icon } from '../components/Icon';
import { formatCents } from '../lib/money';
import { formatShort } from '../lib/dates';
import {
  BankFile, PreviewRow, buildPreview, dateRange, isGenericConcept, parseBankCsv, prettyConcept,
} from '../lib/bankImport';

export function ImportarScreen() {
  const { palette } = useTheme();
  const nav = useNavigation<any>();
  const k = useKakebo();
  const [file, setFile] = useState<BankFile | null>(null);
  const [rows, setRows] = useState<PreviewRow[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const bankAccounts = k.accounts;
  const [accountId, setAccountId] = useState<number | null>(
    (k.accounts.find((a) => a.kind === 'banc') ?? k.accounts[0])?.id ?? null,
  );

  const catById = useMemo(() => new Map(k.allCategories.map((c) => [c.id, c])), [k.allCategories]);
  const selected = rows.filter((r) => r.selected);
  const outCents = selected.filter((r) => r.type === 'despesa').reduce((s, r) => s + r.amountCents, 0);
  const inCents = selected.filter((r) => r.type === 'ingres').reduce((s, r) => s + r.amountCents, 0);
  const dupCount = rows.filter((r) => r.status === 'duplicat').length;
  const pairCount = rows.filter((r) => r.status === 'compensat').length;

  // Text d'un CSV (triat aquí o compartit des d'una altra app) → previsualització
  const loadText = async (text: string) => {
    const parsed = parseBankCsv(text);
    if (parsed.rows.length === 0) {
      Alert.alert('No hi ha moviments', parsed.errors[0] ?? 'El fitxer no té cap moviment per importar.');
      return;
    }
    const range = dateRange(parsed.rows)!;
    const [existing, rules] = await Promise.all([k.fetchTxs(range.start, range.end), k.getImportRules()]);
    setFile(parsed);
    setRows(buildPreview(parsed, rules, k.allCategories, existing));
    setOpenId(null);
  };

  // Fitxer compartit amb Kakebo (Compartir → Kakebo)
  const route = useRoute<any>();
  const shared: { text: string; at: number } | undefined = route.params?.shared;
  useEffect(() => {
    if (!shared?.text) return;
    loadText(shared.text).catch(() =>
      Alert.alert('No s’ha pogut llegir', 'Comprova que és el CSV de moviments del banc (CaixaBank o ING).'),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shared?.at]);

  const pick = async () => {
    setBusy(true);
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'text/plain', 'application/vnd.ms-excel', '*/*'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      if (/\.(xls|xlsx|pdf)$/i.test(asset.name ?? '')) {
        Alert.alert('Format no compatible', 'Exporta els moviments en CSV des de l’app del banc.');
        return;
      }
      const text = Platform.OS === 'web'
        ? await (await fetch(asset.uri)).text()
        : await FileSystem.readAsStringAsync(asset.uri);
      await loadText(text);
    } catch {
      Alert.alert('No s’ha pogut llegir', 'Comprova que és el CSV de moviments del banc (CaixaBank o ING).');
    } finally {
      setBusy(false);
    }
  };

  const toggle = (id: number) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r)));

  // Canviar la categoria d'un concepte l'aplica a tots els moviments iguals
  const setCategory = (row: PreviewRow, categoryId: number) => {
    const generic = isGenericConcept(row.key);
    setRows((rs) =>
      rs.map((r) =>
        r.id === row.id || (!generic && r.key === row.key && r.type === row.type)
          ? { ...r, categoryId, source: 'apresa' }
          : r,
      ),
    );
    setOpenId(null);
  };

  const doImport = async () => {
    if (accountId == null || selected.length === 0) return;
    setBusy(true);
    try {
      const txs: NewTx[] = selected.map((r) => ({
        type: r.type, amountCents: r.amountCents, categoryId: r.categoryId,
        accountId, date: r.date, note: prettyConcept(r.concept),
      }));
      const learn: Record<string, number> = {};
      for (const r of selected) {
        if (r.source !== 'defecte' && !isGenericConcept(r.key)) learn[r.key] = r.categoryId;
      }
      const n = await k.importBankTxs(txs, learn);
      const skipped = rows.filter((r) => r.status === 'duplicat').length;
      Alert.alert(
        'Fet!',
        `S’han importat ${n} moviments.${skipped ? ` ${skipped} ja hi eren i no s’han tornat a afegir.` : ''}`,
        [{ text: 'D’acord', onPress: () => nav.goBack() }],
      );
      setFile(null);
      setRows([]);
    } catch {
      Alert.alert('No s’ha pogut importar', 'No s’ha desat res. Torna-ho a provar.');
    } finally {
      setBusy(false);
    }
  };

  if (!file) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: palette.bg }} contentContainerStyle={styles.container}>
        <Card style={{ gap: 14, alignItems: 'center', paddingVertical: 26 }}>
          <View style={[styles.bigIcon, { backgroundColor: palette.primarySoft }]}>
            <Icon name="bank" size={30} color={palette.primary} />
          </View>
          <Text style={[styles.h1, { color: palette.text }]}>Importa l’extracte del banc</Text>
          <Text style={[styles.p, { color: palette.textSoft }]}>
            Kakebo posa la categoria sola, salta el que ja tens i aprèn de cada canvi que facis.
          </Text>
          <PillButton icon="download" label={busy ? 'Un moment…' : 'Tria el fitxer CSV'} onPress={pick} />
          <Text style={[styles.p, { color: palette.textFaint, fontSize: 12.5 }]}>
            També pots compartir el fitxer directament des de l’app del banc i triar Kakebo.
          </Text>
        </Card>

        {[
          { bank: 'CaixaBankNow', steps: [
            'Obre el compte a l’app de CaixaBankNow.',
            'Toca la icona de dalt a la dreta i tria «Extraer movimientos».',
            'Tria les dates i el format CSV.',
            'Toca compartir i tria Kakebo (o desa’l i obre’l des d’aquí).',
          ] },
          { bank: 'ING', steps: [
            'Obre el compte a la web o l’app d’ING.',
            'Busca els moviments i toca la icona de descarregar.',
            'Tria les dates i el format CSV.',
            'Comparteix-lo amb Kakebo o obre’l des d’aquí.',
          ] },
        ].map(({ bank, steps }) => (
        <React.Fragment key={bank}>
        <SectionTitle title={`Com treure’l de ${bank}`} />
        <Card style={{ gap: 10 }}>
          {steps.map((t, i) => (
            <View key={i} style={styles.step}>
              <View style={[styles.stepN, { backgroundColor: palette.primarySoft }]}>
                <Text style={{ color: palette.primary, fontWeight: '800', fontSize: 12 }}>{i + 1}</Text>
              </View>
              <Text style={{ color: palette.text, fontSize: 14, flex: 1 }}>{t}</Text>
            </View>
          ))}
        </Card>
        </React.Fragment>
        ))}
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: 110 }]}>
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: palette.text, fontSize: 16, fontWeight: '800' }}>
                {rows.length} moviments{file.periodLabel ? ` · ${file.periodLabel.replace('-', ' – ')}` : ''}
              </Text>
              <Text style={{ color: palette.textFaint, fontSize: 12.5, marginTop: 2 }}>
                {file.iban ? `${file.iban.slice(0, 4)} ···· ${file.iban.slice(-4)}` : 'Compte del banc'}
                {dupCount ? ` · ${dupCount} ja hi són` : ''}
                {pairCount ? ` · ${pairCount} es compensen` : ''}
              </Text>
            </View>
            <PillButton small kind="ghost" icon="close" label="Un altre" onPress={() => { setFile(null); setRows([]); }} />
          </View>
          {bankAccounts.length > 1 ? (
            <View style={{ gap: 6 }}>
              <Text style={{ color: palette.textSoft, fontSize: 12.5, fontWeight: '600' }}>Al compte</Text>
              <ChipRow
                options={bankAccounts.map((a) => ({ value: a.id, label: a.name, icon: a.icon, color: a.color }))}
                value={accountId}
                onChange={setAccountId}
              />
            </View>
          ) : null}
        </Card>

        <Card style={{ paddingVertical: 2, paddingHorizontal: 0 }}>
          {rows.map((r, i) => {
            const cat = catById.get(r.categoryId);
            const isIn = r.type === 'ingres';
            const open = openId === r.id;
            return (
              <View
                key={r.id}
                style={[
                  i < rows.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border },
                  { opacity: r.selected ? 1 : 0.55 },
                ]}
              >
                <View style={styles.row}>
                  <Pressable hitSlop={10} onPress={() => toggle(r.id)} accessibilityRole="checkbox" accessibilityState={{ checked: r.selected }}>
                    <View style={[styles.check, r.selected
                      ? { backgroundColor: palette.primary, borderColor: palette.primary }
                      : { borderColor: palette.textFaint }]}
                    >
                      {r.selected ? <Icon name="check" size={13} color="#FFF" strokeWidth={3} /> : null}
                    </View>
                  </Pressable>
                  <Pressable style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }} onPress={() => setOpenId(open ? null : r.id)}>
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ color: palette.text, fontSize: 14.5, fontWeight: '700' }}>
                        {prettyConcept(r.concept)}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3, flexWrap: 'wrap' }}>
                        <Text style={{ color: palette.textFaint, fontSize: 12 }}>{formatShort(r.date)}</Text>
                        <View style={[styles.catTag, { backgroundColor: (cat?.color ?? palette.textFaint) + '22' }]}>
                          <Icon name={cat?.icon ?? 'dots'} size={11} color={cat?.color ?? palette.textFaint} />
                          <Text style={{ color: cat?.color ?? palette.textFaint, fontSize: 11.5, fontWeight: '700' }}>
                            {cat?.name ?? 'Sense categoria'}
                          </Text>
                        </View>
                        {r.status === 'duplicat' ? <Badge text="Ja hi és" color={palette.textSoft} /> : null}
                        {r.status === 'compensat' ? <Badge text="Es compensa" color={palette.amber} /> : null}
                        {r.source === 'apresa' && r.status === 'nou' ? <Badge text="Après" color={palette.accent} /> : null}
                      </View>
                    </View>
                    <Text style={{ color: isIn ? palette.good : palette.text, fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
                      {isIn ? '+' : '−'}{formatCents(r.amountCents)}
                    </Text>
                  </Pressable>
                </View>
                {open ? (
                  <View style={{ paddingBottom: 10 }}>
                    <CategoryPicker
                      categories={k.categories.filter((c) => c.kind === r.type)}
                      selectedId={r.categoryId}
                      onSelect={(id) => setCategory(r, id)}
                    />
                    {!isGenericConcept(r.key) ? (
                      <Text style={{ color: palette.textFaint, fontSize: 11.5, paddingHorizontal: 16 }}>
                        Kakebo ho recordarà per a «{prettyConcept(r.concept)}»
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })}
        </Card>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: palette.card, borderTopColor: palette.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: palette.text, fontWeight: '800', fontSize: 15 }}>{selected.length} seleccionats</Text>
          <Text style={{ color: palette.textFaint, fontSize: 12 }}>
            −{formatCents(outCents)}{inCents ? `  ·  +${formatCents(inCents)}` : ''}
          </Text>
        </View>
        <PillButton icon="check" label={busy ? 'Important…' : 'Importa'} onPress={doImport} />
      </View>
    </View>
  );
}

function Badge({ text, color }: { text: string; color: string }) {
  return (
    <View style={[styles.badge, { borderColor: color + '66' }]}>
      <Text style={{ color, fontSize: 10.5, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  bigIcon: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  h1: { fontSize: 19, fontWeight: '800', textAlign: 'center' },
  p: { fontSize: 14, textAlign: 'center', lineHeight: 20, paddingHorizontal: 8 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepN: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 14 },
  check: { width: 22, height: 22, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  catTag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
  badge: { borderWidth: 1, borderRadius: 7, paddingHorizontal: 6, paddingVertical: 1 },
  footer: {
    position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth,
  },
});
