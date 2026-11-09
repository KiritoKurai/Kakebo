// Onboarding de primer arranc: benvinguda, base del mes i objectiu d'estalvi.

import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { useKakebo } from '../data/RepoContext';
import { useTheme } from '../theme/ThemeContext';
import { useScreenInsets } from '../lib/useScreenInsets';
import { Icon } from '../components/Icon';
import { Keypad } from '../components/Keypad';
import { PillButton } from '../components/ui';
import { parseAmountInput, amountInputDisplay } from '../lib/money';


export function OnboardingScreen() {
  const { palette, gradient } = useTheme();
  const screenPad = useScreenInsets();
  const k = useKakebo();
  const [step, setStep] = useState(0);
  const [incomeDigits, setIncomeDigits] = useState('');
  const [goalMode, setGoalMode] = useState<'import' | 'pct'>('import');
  const [goalDigits, setGoalDigits] = useState('');
  const [busy, setBusy] = useState(false);

  const finish = async (withData: boolean) => {
    setBusy(true);
    try {
      const patch: Parameters<typeof k.completeOnboarding>[0] = {};
      if (withData) {
        const income = parseAmountInput(incomeDigits);
        if (income > 0) {
          patch.monthlyIncomeCents = income;
          await k.setBasisForPeriod(k.currentPeriod.key, income);
        }
        const goal = parseAmountInput(goalDigits);
        if (goal > 0) {
          if (goalMode === 'import') patch.savingsGoalCents = goal;
          else patch.savingsGoalPct = Math.min(90, Math.round(goal / 100));
        }
      }
      patch.monthStartDay = 1;
      await k.completeOnboarding(patch);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <LinearGradient colors={[...gradient]} start={{ x: 0, y: 0 }} end={{ x: 1.1, y: 1 }} style={[styles.heroBand, { paddingTop: screenPad.paddingTop + 48 }]}>
        <Animated.View entering={FadeIn.duration(700)} style={{ alignItems: 'center', gap: 12 }}>
          <View style={styles.logoCircle}>
            <Icon name="wallet" size={42} color="#FFF" strokeWidth={2} />
          </View>
          <Text style={styles.appName}>Kakebo</Text>
          <Text style={styles.tagline}>El teu quadern de despeses, amb mètode</Text>
        </Animated.View>
      </LinearGradient>

      <View style={styles.body}>
        {step === 0 ? (
          <Animated.View entering={FadeInDown.duration(400)} style={{ gap: 18, flex: 1 }}>
            <Text style={[styles.h1, { color: palette.text }]}>Sap on van els teus diners</Text>
            <View style={{ gap: 14 }}>
              <Feature icon="chart" color="#7C3AED" title="Pressupost del mes clar" text="Què et queda i quant pots gastar cada dia, d'un cop d'ull." />
              <Feature icon="sparkle" color="#F59E0B" title="Estalvi amb criteri" text="Et recomano quant apartar segons els teus ingressos i fixos, i t'explico d'on surt la xifra." />
              <Feature icon="info" color="#FB7185" title="Avisos sense alarmisme" text="Et dic quan una categoria se'n va del teu ritme habitual, només quan hi ha dades per saber-ho." />
            </View>
            <Text style={{ color: palette.textFaint, fontSize: 12.5, lineHeight: 18 }}>
              Tot queda guardat al teu mòbil. Sense comptes, sense núvol, sense banc connectat.
            </Text>
            <View style={{ flex: 1 }} />
            <PillButton label="Comencem" icon="chevron-right" onPress={() => setStep(1)} />
          </Animated.View>
        ) : null}

        {step === 1 ? (
          <Animated.View entering={FadeInDown.duration(400)} style={{ gap: 14, flex: 1 }}>
            <Text style={[styles.h1, { color: palette.text }]}>Què vas cobrar el mes passat?</Text>
            <Text style={{ color: palette.textSoft, fontSize: 14, lineHeight: 20 }}>
              Kakebo pressuposta cada mes amb els ingressos del mes anterior: així sempre gastes diners que ja tens. Ho podràs corregir l'1 de cada mes.
            </Text>
            <Text style={[styles.bigAmount, { color: parseAmountInput(incomeDigits) > 0 ? palette.text : palette.textFaint }]}>
              {amountInputDisplay(incomeDigits)} €
            </Text>
            <Keypad value={incomeDigits} onChange={setIncomeDigits} keyHeight={48} />
            <View style={{ flex: 1 }} />
            <PillButton label="Següent" icon="chevron-right" onPress={() => setStep(2)} />
            <PillButton kind="ghost" label="Ho faré després" onPress={() => setStep(2)} />
          </Animated.View>
        ) : null}

        {step === 2 ? (
          <Animated.View entering={FadeInDown.duration(400)} style={{ gap: 14, flex: 1 }}>
            <Text style={[styles.h1, { color: palette.text }]}>Vols un objectiu d'estalvi?</Text>
            <Text style={{ color: palette.textSoft, fontSize: 14, lineHeight: 20 }}>
              Tria un import mensual o un percentatge dels ingressos. Si no ho tens clar, deixa-ho en blanc: quan tingui dades te'n recomanaré un.
            </Text>
            <View style={[styles.goalToggle, { backgroundColor: palette.bgSoft }]}>
              {(['import', 'pct'] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => { setGoalMode(m); setGoalDigits(''); }}
                  style={[styles.goalToggleItem, goalMode === m && { backgroundColor: palette.primary }]}
                >
                  <Text style={{ color: goalMode === m ? '#FFF' : palette.textSoft, fontWeight: '700', fontSize: 14 }}>
                    {m === 'import' ? 'Import (€)' : 'Percentatge (%)'}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={[styles.bigAmount, { color: parseAmountInput(goalDigits) > 0 ? palette.text : palette.textFaint }]}>
              {goalMode === 'import'
                ? `${amountInputDisplay(goalDigits)} €`
                : `${Math.min(90, Math.round(parseAmountInput(goalDigits) / 100))} %`}
            </Text>
            <Keypad value={goalDigits} onChange={setGoalDigits} keyHeight={48} allowComma={goalMode === 'import'} />
            <View style={{ flex: 1 }} />
            <PillButton label={busy ? 'Preparant…' : 'Obre la meva Kakebo'} icon="check" onPress={() => finish(true)} />
            <PillButton kind="ghost" label="Comença sense objectiu" onPress={() => finish(true)} />
          </Animated.View>
        ) : null}

        <View style={styles.dotsRow}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, { backgroundColor: i === step ? palette.primary : palette.border, width: i === step ? 22 : 8 }]} />
          ))}
        </View>
      </View>
    </View>
  );
}

function Feature({ icon, color, title, text }: { icon: string; color: string; title: string; text: string }) {
  const { palette } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: color + '22', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={21} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: palette.text, fontSize: 15, fontWeight: '700' }}>{title}</Text>
        <Text style={{ color: palette.textSoft, fontSize: 13, lineHeight: 18, marginTop: 2 }}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heroBand: { paddingTop: 72, paddingBottom: 40, alignItems: 'center', borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  logoCircle: {
    width: 84, height: 84, borderRadius: 42,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center', justifyContent: 'center',
  },
  appName: { color: '#FFF', fontSize: 34, fontWeight: '800', letterSpacing: -0.5 },
  tagline: { color: 'rgba(255,255,255,0.9)', fontSize: 14.5, fontWeight: '500' },
  body: { flex: 1, padding: 22, gap: 8 },
  h1: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  bigAmount: { fontSize: 34, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] },
  goalToggle: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4 },
  goalToggleItem: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingTop: 10 },
  dot: { height: 8, borderRadius: 4 },
});
