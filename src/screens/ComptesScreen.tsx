// Comptes i bosses de diners (manuals, sense banc connectat).

import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useKakebo } from '../data/RepoContext';
import { useTheme } from '../theme/ThemeContext';
import { useScreenInsets } from '../lib/useScreenInsets';

import { Card, PillButton, EmptyState } from '../components/ui';
import { Icon } from '../components/Icon';
import { FormField, ChipRow } from '../components/forms';
import { Account, AccountKind } from '../data/types';

const KIND_META: Record<AccountKind, { label: string; icon: string }> = {
  banc: { label: 'Banc', icon: 'bank' },
  efectiu: { label: 'Efectiu', icon: 'cash' },
  estalvi: { label: 'Estalvi', icon: 'wallet' },
};
const COLORS = ['#6A5CFF', '#06B6D4', '#FFB020', '#FF5C7A', '#8B5CF6', '#94A3B8'];

export function ComptesScreen() {
  const { palette } = useTheme();
  const screenPad = useScreenInsets();
  const k = useKakebo();
  const [editing, setEditing] = useState<Account | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<AccountKind>('banc');
  const [color, setColor] = useState(COLORS[0]);

  const openForm = (a?: Account) => {
    if (a) {
      setEditing(a);
      setName(a.name);
      setKind(a.kind);
      setColor(a.color);
    } else {
      setEditing(null);
      setName('');
      setKind('banc');
      setColor(COLORS[0]);
    }
    setCreating(true);
  };

  const save = async () => {
    if (!name.trim()) return;
    await k.saveAccount({ id: editing?.id, name: name.trim(), kind, color, icon: KIND_META[kind].icon });
    setCreating(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: screenPad.paddingBottom }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <PillButton small icon={creating ? 'close' : 'plus'} label={creating ? 'Cancel·la' : 'Nou'} onPress={() => (creating ? setCreating(false) : openForm())} />
        </View>
        <Text style={{ color: palette.textSoft, fontSize: 13, lineHeight: 18 }}>
          Bosses manuals per saber d'on surt cada despesa. No es connecten a cap banc; els salds els portes tu.
        </Text>

        {creating ? (
          <Card style={{ gap: 12 }}>
            <FormField label="Nom" value={name} onChangeText={setName} placeholder="P. ex. Caixa, Butxaca, Fons viatge" maxLength={30} />
            <ChipRow
              options={(Object.keys(KIND_META) as AccountKind[]).map((kk) => ({ value: kk, label: KIND_META[kk].label, icon: KIND_META[kk].icon }))}
              value={kind}
              onChange={(v) => setKind(v)}
            />
            <View style={styles.colorRow}>
              {COLORS.map((c) => (
                <Pressable key={c} onPress={() => setColor(c)} style={[styles.colorDot, { backgroundColor: c }, color === c && styles.colorDotActive]} />
              ))}
            </View>
            <PillButton label={editing ? 'Desa els canvis' : 'Crea el compte'} icon="check" onPress={save} />
          </Card>
        ) : null}

        {k.accounts.map((a, i) => (
          <Card key={a.id} delay={i * 50}>
            <View style={styles.row}>
              <View style={[styles.rowIcon, { backgroundColor: a.color + '22' }]}>
                <Icon name={a.icon} size={20} color={a.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: palette.text, fontSize: 15.5, fontWeight: '700' }}>{a.name}</Text>
                <Text style={{ color: palette.textFaint, fontSize: 12.5 }}>{KIND_META[a.kind]?.label ?? a.kind}</Text>
              </View>
              <Pressable
                hitSlop={10}
                onPress={() =>
                  Alert.alert(a.name, 'Què vols fer?', [
                    { text: 'Cancel·la', style: 'cancel' },
                    { text: 'Modifica', onPress: () => openForm(a) },
                    ...(k.accounts.length > 1
                      ? [{ text: 'Elimina (passa els moviments a un altre compte)', style: 'destructive' as const, onPress: () => k.removeAccount(a.id) }]
                      : []),
                  ])
                }
              >
                <Icon name="pencil" size={16} color={palette.textFaint} />
              </Pressable>
            </View>
          </Card>
        ))}
        {k.accounts.length === 0 ? (
          <Card><EmptyState icon="bank" title="Cap compte" subtitle="Crea el primer compte per poder apuntar moviments." /></Card>
        ) : null}
        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  colorRow: { flexDirection: 'row', gap: 10 },
  colorDot: { width: 30, height: 30, borderRadius: 15 },
  colorDotActive: { borderWidth: 3, borderColor: '#FFF', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
});
