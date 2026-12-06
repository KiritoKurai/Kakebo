// Objectius d'estalvi: crear, aportar i celebrar.

import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useKakebo } from '../data/RepoContext';
import { useTheme } from '../theme/ThemeContext';
import { Card, SectionTitle, ProgressBar, EmptyState, PillButton } from '../components/ui';
import { Icon } from '../components/Icon';
import { Keypad } from '../components/Keypad';
import { FormField } from '../components/forms';
import { Confetti } from '../components/Confetti';
import { formatCents, digitsToCents } from '../lib/money';
import { Goal } from '../data/types';
import { GRADIENT_WARM } from '../theme/palette';

const GOAL_COLORS = ['#6A5CFF', '#22D3EE', '#FFB020', '#FF5C7A', '#A78BFA', '#38BDF8'];
const GOAL_ICONS = ['target', 'plane', 'car', 'home', 'gamepad', 'gift', 'book', 'star'];

export function ObjectiusScreen() {
  const { palette } = useTheme();
  const k = useKakebo();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [targetDigits, setTargetDigits] = useState('');
  const [color, setColor] = useState(GOAL_COLORS[0]);
  const [icon, setIcon] = useState(GOAL_ICONS[0]);
  const [contributeFor, setContributeFor] = useState<Goal | null>(null);
  const [contribDigits, setContribDigits] = useState('');
  const [celebrating, setCelebrating] = useState<string | null>(null);

  const active = k.goals.filter((g) => g.completedAt == null);
  const done = k.goals.filter((g) => g.completedAt != null);

  const create = async () => {
    const target = digitsToCents(targetDigits);
    if (!name.trim() || target <= 0) return;
    await k.addGoal({ name: name.trim(), targetCents: target, deadline: null, color, icon });
    setCreating(false);
    setName('');
    setTargetDigits('');
  };

  const contribute = async (sign: 1 | -1) => {
    if (!contributeFor) return;
    const cents = digitsToCents(contribDigits) * sign;
    if (cents === 0) return;
    const completed = await k.contributeGoal(contributeFor.id, cents);
    setContributeFor(null);
    setContribDigits('');
    if (completed) setCelebrating(contributeFor.name);
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[styles.title, { color: palette.text }]}>Objectius</Text>
          <PillButton small icon={creating ? 'close' : 'plus'} label={creating ? 'Cancel·la' : 'Nou objectiu'} onPress={() => setCreating((c) => !c)} />
        </View>

        {creating ? (
          <Card style={{ gap: 12 }}>
            <FormField label="Nom de l'objectiu" value={name} onChangeText={setName} placeholder="P. ex. Viatge al Japó" maxLength={40} />
            <Text style={{ color: palette.textSoft, fontSize: 13, fontWeight: '600' }}>Import objectiu</Text>
            <Text style={styles.targetAmount}>
              {(digitsToCents(targetDigits) / 100).toLocaleString('ca-ES', { minimumFractionDigits: 2 })} €
            </Text>
            <Keypad value={targetDigits} onChange={setTargetDigits} keyHeight={44} />
            <Text style={{ color: palette.textSoft, fontSize: 13, fontWeight: '600' }}>Color i icona</Text>
            <View style={styles.colorRow}>
              {GOAL_COLORS.map((c) => (
                <Pressable key={c} onPress={() => setColor(c)} style={[styles.colorDot, { backgroundColor: c }, color === c && styles.colorDotActive]} />
              ))}
            </View>
            <View style={styles.iconRow}>
              {GOAL_ICONS.map((ic) => (
                <Pressable
                  key={ic}
                  onPress={() => setIcon(ic)}
                  style={[styles.iconPick, { backgroundColor: icon === ic ? color : palette.cardSoft, borderColor: palette.border }]}
                >
                  <Icon name={ic} size={20} color={icon === ic ? '#FFF' : palette.textSoft} />
                </Pressable>
              ))}
            </View>
            <PillButton label="Crea l'objectiu" icon="check" onPress={create} />
          </Card>
        ) : null}

        {k.goals.length === 0 && !creating ? (
          <Card>
            <EmptyState
              icon="target"
              title="Cap objectiu encara"
              subtitle="Posa't una meta d'estalvi: un viatge, un caprici o un matalàs de seguretat. Veure el progrés ajuda a no tocar-lo."
              action={<PillButton label="Crea el primer objectiu" icon="plus" onPress={() => setCreating(true)} />}
            />
          </Card>
        ) : null}

        {active.map((g, i) => {
          const p = g.targetCents > 0 ? g.savedCents / g.targetCents : 0;
          return (
            <Card key={g.id} delay={i * 60} style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={[styles.goalIcon, { backgroundColor: g.color + '22' }]}>
                  <Icon name={g.icon} size={22} color={g.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: palette.text, fontSize: 16, fontWeight: '700' }}>{g.name}</Text>
                  <Text style={{ color: palette.textSoft, fontSize: 13 }}>
                    {formatCents(g.savedCents)} de {formatCents(g.targetCents)} · {Math.round(p * 100)}%
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    Alert.alert(g.name, 'Què vols fer?', [
                      { text: 'Cancel·la', style: 'cancel' },
                      { text: 'Elimina', style: 'destructive', onPress: () => k.removeGoal(g.id) },
                    ])
                  }
                  hitSlop={10}
                >
                  <Icon name="trash" size={17} color={palette.textFaint} />
                </Pressable>
              </View>
              <ProgressBar progress={p} color={g.color} height={12} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <PillButton small icon="plus" label="Aporta-hi" onPress={() => { setContributeFor(g); setContribDigits(''); }} />
                {g.savedCents > 0 ? (
                  <PillButton small kind="ghost" icon="undo" label="Treu" onPress={() => { setContributeFor({ ...g }); setContribDigits('-'); }} />
                ) : null}
              </View>
            </Card>
          );
        })}

        {done.length > 0 ? (
          <>
            <SectionTitle title="Assolits" />
            {done.map((g) => (
              <Card key={g.id} style={{ opacity: 0.85 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <LinearGradient colors={[...GRADIENT_WARM]} style={styles.goalIcon}>
                    <Icon name="check" size={22} color="#FFF" strokeWidth={2.6} />
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: palette.text, fontSize: 16, fontWeight: '700' }}>{g.name}</Text>
                    <Text style={{ color: palette.textSoft, fontSize: 13 }}>{formatCents(g.targetCents)} assolits</Text>
                  </View>
                  <Icon name="sparkle" size={20} color={palette.amber} />
                </View>
              </Card>
            ))}
          </>
        ) : null}
        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Aportació: full inferior simple */}
      {contributeFor ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }]}>
          <View style={[styles.sheet, { backgroundColor: palette.card }]}>
            <Text style={{ color: palette.text, fontSize: 17, fontWeight: '700', textAlign: 'center' }}>
              {contribDigits.startsWith('-') ? 'Treu de' : 'Aporta a'} «{contributeFor.name}»
            </Text>
            <Text style={[styles.targetAmount, { color: palette.text }]}>
              {(digitsToCents(contribDigits.replace('-', '')) / 100).toLocaleString('ca-ES', { minimumFractionDigits: 2 })} €
            </Text>
            <Keypad value={contribDigits.replace('-', '')} onChange={(d) => setContribDigits(contribDigits.startsWith('-') ? `-${d}` : d)} keyHeight={44} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <PillButton kind="ghost" label="Cancel·la" onPress={() => setContributeFor(null)} />
              </View>
              <View style={{ flex: 1 }}>
                <PillButton
                  label={contribDigits.startsWith('-') ? 'Treu' : 'Aporta'}
                  icon="check"
                  onPress={() => contribute(contribDigits.startsWith('-') ? -1 : 1)}
                />
              </View>
            </View>
          </View>
        </View>
      ) : null}

      {celebrating ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' }]}>
          <Confetti onDone={() => {}} />
          <View style={[styles.celebration, { backgroundColor: palette.card }]}>
            <LinearGradient colors={[...GRADIENT_WARM]} style={styles.celebrationIcon}>
              <Icon name="sparkle" size={34} color="#FFF" strokeWidth={2.2} />
            </LinearGradient>
            <Text style={{ color: palette.text, fontSize: 24, fontWeight: '800', textAlign: 'center' }}>Objectiu assolit!</Text>
            <Text style={{ color: palette.textSoft, fontSize: 15, textAlign: 'center', lineHeight: 22 }}>
              Has arribat a «{celebrating}». Gaudeix-te'ho, t'ho has guanyat.
            </Text>
            <PillButton label="Genial" icon="check" onPress={() => setCelebrating(null)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginTop: 6 },
  targetAmount: { fontSize: 28, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] },
  colorRow: { flexDirection: 'row', gap: 10 },
  colorDot: { width: 30, height: 30, borderRadius: 15 },
  colorDotActive: { borderWidth: 3, borderColor: '#FFF', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  iconRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconPick: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  goalIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  celebration: { margin: 32, borderRadius: 24, padding: 28, alignItems: 'center', gap: 14 },
  celebrationIcon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
});
