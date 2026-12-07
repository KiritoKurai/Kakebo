// Afegir/editar moviment: el cor de l'app. Teclat sempre visible.

import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useKakebo } from '../data/RepoContext';
import { useTheme } from '../theme/ThemeContext';
import { Keypad } from '../components/Keypad';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';
import { CategoryPicker, ChipRow, DateStrip, FormField, TypeToggle } from '../components/forms';
import { digitsDisplay, digitsToCents, centsToDigits } from '../lib/money';
import { todayStr } from '../lib/dates';
import { Transaction } from '../data/types';
import { GRADIENT_PRIMARY, GRADIENT_EXPENSE } from '../theme/palette';

export type AfegirParams = { edit?: Transaction };

export function AfegirScreen() {
  const { palette } = useTheme();
  const k = useKakebo();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<{ Afegir: AfegirParams }, 'Afegir'>>();
  const edit = route.params?.edit ?? null;
  const insets = useSafeAreaInsets();

  const [type, setType] = useState<'despesa' | 'ingres'>(edit?.type ?? 'despesa');
  const [isRefund, setIsRefund] = useState<boolean>(edit != null && edit.amountCents < 0);
  const [digits, setDigits] = useState(edit ? centsToDigits(Math.abs(edit.amountCents)) : '');
  const [categoryId, setCategoryId] = useState<number | null>(edit?.categoryId ?? null);
  const [accountId, setAccountId] = useState<number | null>(edit?.accountId ?? k.accounts[0]?.id ?? null);
  const [date, setDate] = useState(edit?.date ?? todayStr());
  const [note, setNote] = useState(edit?.note ?? '');
  const [showNote, setShowNote] = useState(!!edit?.note);
  const [error, setError] = useState<string | null>(null);

  const cats = useMemo(
    () => k.categories.filter((c) => c.kind === type),
    [k.categories, type],
  );
  const amountCents = digitsToCents(digits);
  const canSave = amountCents > 0 && categoryId != null && accountId != null;

  const save = async () => {
    if (!canSave) {
      setError(amountCents <= 0 ? 'Posa un import' : 'Tria una categoria');
      return;
    }
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    // Un reemborsament és una despesa negativa: redueix la despesa neta de la categoria.
    const finalCents = type === 'despesa' && isRefund ? -amountCents : amountCents;
    if (edit) {
      await k.updateTx({ ...edit, type, amountCents: finalCents, categoryId: categoryId!, accountId: accountId!, date, note });
    } else {
      await k.addTx({ type, amountCents: finalCents, categoryId: categoryId!, accountId: accountId!, date, note });
    }
    if (edit) navigation.goBack();
    else {
      setDigits('');
      setNote('');
      setShowNote(false);
      setError(null);
      setType('despesa');
      setCategoryId(null);
    }
  };

  const remove = async () => {
    if (!edit) return;
    await k.deleteTx(edit.id);
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1, backgroundColor: palette.bg }}
        contentContainerStyle={[styles.container, { paddingTop: insets.top + 12 }, edit && { paddingBottom: 32 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
      >
        <TypeToggle
          value={type}
          onChange={(t) => {
            setType(t);
            setCategoryId(null);
            if (t !== 'despesa') setIsRefund(false);
          }}
        />
        {type === 'despesa' ? (
          <Pressable
            onPress={() => setIsRefund((r) => !r)}
            accessibilityRole="button"
            accessibilityLabel="Marcar com a reemborsament"
            style={[styles.refundToggle, { borderColor: isRefund ? palette.primary : palette.border, backgroundColor: isRefund ? palette.primarySoft : 'transparent' }]}
          >
            <Icon name={isRefund ? 'check' : 'undo'} size={14} color={isRefund ? palette.primary : palette.textSoft} />
            <Text style={{ color: isRefund ? palette.primary : palette.textSoft, fontSize: 13, fontWeight: '600' }}>
              Reemborsament (et tornen diners)
            </Text>
          </Pressable>
        ) : null}

        <View style={styles.amountBox}>
          <Text style={[styles.amount, { color: amountCents > 0 ? palette.text : palette.textFaint }]}>
            {digitsDisplay(digits)}
          </Text>
          <Text style={[styles.currency, { color: palette.textFaint }]}>€</Text>
        </View>
        {error ? <Text style={{ color: palette.danger, textAlign: 'center', fontSize: 13 }}>{error}</Text> : null}

        <CategoryPicker categories={cats} selectedId={categoryId} onSelect={setCategoryId} />

        <View style={{ gap: 10 }}>
          <ChipRow
            options={k.accounts.map((a) => ({ value: a.id, label: a.name, icon: a.icon, color: a.color }))}
            value={accountId}
            onChange={setAccountId}
          />
          <View style={styles.metaRow}>
            <View style={{ flex: 1 }}>
              <DateStrip value={date} onChange={setDate} />
            </View>
            <Pressable
              onPress={() => setShowNote((s) => !s)}
              style={[styles.noteBtn, { backgroundColor: showNote || note ? palette.primarySoft : palette.cardSoft, borderColor: palette.border }]}
            >
              <Icon name="pencil" size={15} color={showNote || note ? palette.primary : palette.textSoft} />
              <Text style={{ color: showNote || note ? palette.primary : palette.textSoft, fontSize: 13, fontWeight: '600' }}>
                Nota
              </Text>
            </Pressable>
          </View>
          {showNote ? (
            <FormField value={note} onChangeText={setNote} placeholder="P. ex. sopar amb l'Anna" maxLength={80} />
          ) : null}
        </View>

        <Keypad value={digits} onChange={setDigits} />

        <Pressable onPress={save} disabled={!canSave} style={{ opacity: canSave ? 1 : 0.55 }}>
          <LinearGradient
            colors={[...(type === 'despesa' ? GRADIENT_EXPENSE : GRADIENT_PRIMARY)]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.saveBtn}
          >
            <Icon name="check" size={20} color="#FFF" strokeWidth={2.4} />
            <Text style={styles.saveText}>{edit ? 'Desa els canvis' : type === 'despesa' ? (isRefund ? 'Afegeix el reemborsament' : 'Afegeix la despesa') : 'Afegeix l’ingrés'}</Text>
          </LinearGradient>
        </Pressable>

        {edit ? (
          <Pressable onPress={remove} style={styles.deleteBtn}>
            <Icon name="trash" size={16} color={palette.danger} />
            <Text style={{ color: palette.danger, fontWeight: '600' }}>Elimina aquest moviment</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  refundToggle: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    borderWidth: 1, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12, alignSelf: 'center',
  },
  amountBox: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', paddingVertical: 4 },
  amount: { fontSize: 48, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  currency: { fontSize: 26, fontWeight: '700', marginLeft: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  noteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
  },
  saveText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10 },
});
