// Categories i pressupostos mensuals per categoria.

import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useKakebo } from '../data/RepoContext';
import { useTheme } from '../theme/ThemeContext';
import { useScreenInsets } from '../lib/useScreenInsets';

import { Card, SectionTitle, PillButton, EmptyState } from '../components/ui';
import { Icon } from '../components/Icon';
import { Keypad } from '../components/Keypad';
import { FormField } from '../components/forms';
import { parseAmountInput, centsToAmountInput, amountInputDisplay, formatCentsCompact, formatCents } from '../lib/money';
import { ICON_GROUPS } from '../components/Icon';
import { Category } from '../data/types';

const CAT_COLORS = ['#FFB020', '#FF5C7A', '#FF7A59', '#6A5CFF', '#A78BFA', '#22D3EE', '#38BDF8', '#C084FC', '#8B5CF6', '#FF4D67', '#94A3B8'];

export function CategoriesScreen() {
  const { palette } = useTheme();
  const screenPad = useScreenInsets();
  const k = useKakebo();
  const [budgetFor, setBudgetFor] = useState<Category | null>(null);
  const [budgetDigits, setBudgetDigits] = useState('');
  const [creating, setCreating] = useState<null | 'despesa' | 'ingres'>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState(CAT_COLORS[0]);
  const [icon, setIcon] = useState('dots');
  const [showIcons, setShowIcons] = useState(false);

  const despesa = k.categories.filter((c) => c.kind === 'despesa');
  const ingres = k.categories.filter((c) => c.kind === 'ingres');

  const saveBudget = async () => {
    if (!budgetFor) return;
    const cents = parseAmountInput(budgetDigits);
    await k.saveCategory({ ...budgetFor, budgetCents: cents > 0 ? cents : null });
    setBudgetFor(null);
  };

  const startEdit = (c: Category) => {
    setEditing(c);
    setCreating(c.kind);
    setName(c.name);
    setColor(c.color);
    setIcon(c.icon);
  };

  const closeForm = () => {
    setCreating(null);
    setEditing(null);
    setName('');
  };

  const create = async () => {
    if (!name.trim() || !creating) return;
    if (editing) {
      await k.saveCategory({ ...editing, name: name.trim(), icon, color });
    } else {
      await k.saveCategory({ name: name.trim(), icon, color, kind: creating, budgetCents: null });
    }
    closeForm();
  };

  const section = (title: string, cats: Category[]) => (
    <>
      <SectionTitle title={title} />
      <Card style={{ paddingVertical: 4 }}>
        {cats.map((c, i) => (
          <View key={c.id} style={[styles.row, i < cats.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: palette.border }]}>
            <View style={[styles.rowIcon, { backgroundColor: c.color + '22' }]}>
              <Icon name={c.icon} size={19} color={c.color} />
            </View>
            <View style={{ flex: 1, gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text style={{ flex: 1, color: palette.text, fontSize: 15, fontWeight: '600' }} numberOfLines={2}>{c.name}</Text>
                <Pressable hitSlop={10} onPress={() => startEdit(c)} style={{ padding: 6 }} accessibilityLabel={`Edita ${c.name}`}>
                  <Icon name="pencil" size={16} color={palette.textSoft} />
                </Pressable>
                <Pressable
                  hitSlop={10}
                  style={{ padding: 6 }}
                  accessibilityLabel={`Arxiva ${c.name}`}
                  onPress={() =>
                    Alert.alert(c.name, 'Què vols fer?', [
                      { text: 'Cancel·la', style: 'cancel' },
                      {
                        text: 'Arxiva',
                        style: 'destructive',
                        onPress: () => k.saveCategory({ ...c, archived: true }),
                      },
                    ])
                  }
                >
                  <Icon name="close" size={16} color={palette.textFaint} />
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Text style={{ color: palette.textFaint, fontSize: 12 }}>
                  {c.budgetCents != null ? `Pressupost: ${formatCentsCompact(c.budgetCents)}/mes` : 'Sense pressupost'}
                </Text>
                {c.kind === 'despesa' ? (
                  <PillButton
                    small
                    kind="soft"
                    icon="euro"
                    label={c.budgetCents != null ? formatCentsCompact(c.budgetCents) : 'Posa límit'}
                    onPress={() => { setBudgetFor(c); setBudgetDigits(c.budgetCents ? String(c.budgetCents) : ''); }}
                  />
                ) : null}
              </View>
            </View>
          </View>
        ))}
      </Card>
    </>
  );

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: screenPad.paddingBottom }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <PillButton small icon={creating ? 'close' : 'plus'} label={creating ? 'Cancel·la' : 'Nova'} onPress={() => (creating ? closeForm() : setCreating('despesa'))} />
        </View>

        {creating ? (
          <Card style={{ gap: 12 }}>
            <View style={[styles.toggle, { backgroundColor: palette.bgSoft }, editing && { opacity: 0.55 }]}>
              {(['despesa', 'ingres'] as const).map((t) => (
                <Pressable key={t} disabled={!!editing} onPress={() => setCreating(t)} style={[styles.toggleItem, creating === t && { backgroundColor: palette.primary }]}>
                  <Text style={{ color: creating === t ? '#FFF' : palette.textSoft, fontWeight: '700' }}>
                    {t === 'despesa' ? 'Despesa' : 'Ingrés'}
                  </Text>
                </Pressable>
              ))}
            </View>
            <FormField label="Nom" value={name} onChangeText={setName} placeholder="P. ex. Gimnàs" maxLength={28} />
            <Text style={{ color: palette.textSoft, fontSize: 13, fontWeight: '600' }}>Color</Text>
            <View style={styles.colorRow}>
              {CAT_COLORS.map((c) => (
                <Pressable key={c} onPress={() => setColor(c)} style={[styles.colorDot, { backgroundColor: c }, color === c && styles.colorDotActive]} />
              ))}
            </View>
            <Pressable onPress={() => setShowIcons((s) => !s)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={[styles.rowIcon, { backgroundColor: color + '22' }]}>
                <Icon name={icon} size={19} color={color} />
              </View>
              <Text style={{ color: palette.primary, fontSize: 13, fontWeight: '600' }}>{showIcons ? 'Amaga les icones' : 'Tria una altra icona'}</Text>
            </Pressable>
            {showIcons ? (
              <View style={{ gap: 10 }}>
                {ICON_GROUPS.map((g) => (
                  <View key={g.label} style={{ gap: 6 }}>
                    <Text style={{ color: palette.textFaint, fontSize: 11, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' }}>{g.label}</Text>
                    <View style={styles.iconGrid}>
                      {g.icons.map((ic) => (
                        <Pressable
                          key={ic}
                          onPress={() => setIcon(ic)}
                          accessibilityRole="button"
                          accessibilityLabel={`Icona ${ic}`}
                          style={[styles.iconPick, { backgroundColor: icon === ic ? color : palette.cardSoft, borderColor: palette.border }]}
                        >
                          <Icon name={ic} size={19} color={icon === ic ? '#FFF' : palette.textSoft} />
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
            <PillButton label={editing ? 'Desa els canvis' : 'Crea la categoria'} icon="check" onPress={create} />
          </Card>
        ) : null}

        {k.categories.length === 0 ? (
          <Card><EmptyState icon="list" title="Sense categories" subtitle="Crea la primera per començar a classificar." /></Card>
        ) : (
          <>
            {section('Despeses', despesa)}
            {section('Ingressos', ingres)}
          </>
        )}
        <Text style={{ color: palette.textFaint, fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 8 }}>
          Arxivar una categoria no esborra els moviments que ja té; simplement deixa de sortir al selector.
        </Text>
        <View style={{ height: 24 }} />
      </ScrollView>

      {budgetFor ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }]}>
          <View style={[styles.sheet, { backgroundColor: palette.card }]}>
            <Text style={{ color: palette.text, fontSize: 17, fontWeight: '700', textAlign: 'center' }}>
              Pressupost mensual · {budgetFor.name}
            </Text>
            <Text style={styles.sheetAmount}>
              {amountInputDisplay(budgetDigits)} €
            </Text>
            <Keypad value={budgetDigits} onChange={setBudgetDigits} keyHeight={44} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <PillButton kind="ghost" label="Treu el límit" onPress={async () => { await k.saveCategory({ ...budgetFor, budgetCents: null }); setBudgetFor(null); }} />
              </View>
              <View style={{ flex: 1 }}>
                <PillButton label="Desa" icon="check" onPress={saveBudget} />
              </View>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 4 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  toggle: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4 },
  toggleItem: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorDot: { width: 30, height: 30, borderRadius: 15 },
  colorDotActive: { borderWidth: 3, borderColor: '#FFF', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconPick: { width: 40, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  sheetAmount: { fontSize: 28, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] },
});
