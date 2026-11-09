// Variants de barra inferior per triar (Gerard: "més maca i amb personalitat").
// Tres estils sobre la mateixa funció: 5 destinacions, + central, àrea segura.

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeContext';
import { Icon } from './Icon';

export type TabVariant = 'orbs' | 'notch' | 'halo';

const META: Record<string, { icon: string; label: string; a11y: string }> = {
  Resum: { icon: 'home', label: 'Resum', a11y: 'Resum' },
  Moviments: { icon: 'list', label: 'Mov.', a11y: 'Moviments' },
  Afegir: { icon: 'plus', label: '', a11y: 'Afegir moviment' },
  'Estadístiques': { icon: 'chart', label: 'Dades', a11y: 'Estadístiques' },
  Més: { icon: 'dots', label: 'Més', a11y: 'Més' },
};

function usePressScale() {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return {
    style,
    onPressIn: () => { scale.value = withSpring(0.88, { damping: 12, stiffness: 300 }); },
    onPressOut: () => { scale.value = withSpring(1, { damping: 12, stiffness: 300 }); },
  };
}

function useTabNav(state: BottomTabBarProps['state'], navigation: BottomTabBarProps['navigation'], routeName: string, index: number) {
  const route = state.routes.find((r) => r.name === routeName)!;
  const i = state.routes.indexOf(route);
  return {
    active: state.index === i,
    onPress: () => {
      const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (state.index !== i && !event.defaultPrevented) navigation.navigate(route.name);
    },
  };
}

// ---------- A: Orbes — icona activa dins bombolla de degradat, etiqueta només activa ----------
function OrbsBar({ state, navigation }: BottomTabBarProps) {
  const { palette, gradient, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.base, styles.pillBar, {
      bottom: insets.bottom + 12,
      backgroundColor: isDark ? 'rgba(24,33,52,0.85)' : 'rgba(255,255,255,0.92)',
      borderColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(90,110,160,0.18)',
    }]}>
      {state.routes.map((route, i) => {
        const meta = META[route.name];
        if (!meta) return null;
        return <OrbItem key={route.key} name={route.name} meta={meta} state={state} navigation={navigation} gradient={gradient} palette={palette} />;
      })}
    </View>
  );
}

function OrbItem({ name, meta, state, navigation, gradient, palette }: any) {
  const { active, onPress } = useTabNav(state, navigation, name, 0);
  const p = usePressScale();
  if (name === 'Afegir') {
    return (
      <Pressable onPress={onPress} onPressIn={p.onPressIn} onPressOut={p.onPressOut}
        accessibilityRole="button" accessibilityLabel={meta.a11y} style={styles.orbAddWrap}>
        <Animated.View style={p.style}>
          <LinearGradient colors={gradient as unknown as readonly [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.orbAdd, { shadowColor: gradient[1] }]}>
            <Icon name="plus" size={27} color="#FFF" strokeWidth={2.5} />
          </LinearGradient>
        </Animated.View>
      </Pressable>
    );
  }
  return (
    <Pressable onPress={onPress} onPressIn={p.onPressIn} onPressOut={p.onPressOut}
      accessibilityRole="button" accessibilityLabel={meta.a11y} accessibilityState={{ selected: active }}
      style={styles.orbItemWrap}>
      <Animated.View style={[styles.orbItem, p.style]}>
        {active ? (
          <LinearGradient colors={gradient as unknown as readonly [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.orbBubble}>
            <Icon name={meta.icon} size={21} color="#FFF" strokeWidth={2.1} />
          </LinearGradient>
        ) : (
          <View style={styles.orbBubblePlain}>
            <Icon name={meta.icon} size={21} color={palette.textFaint} strokeWidth={1.8} />
          </View>
        )}
        {active ? <Text style={[styles.orbLabel, { color: palette.text }]}>{meta.label}</Text> : null}
      </Animated.View>
    </Pressable>
  );
}

// ---------- B: Notch — + sobresurt de la barra, punt lluminós sota l'activa ----------
function NotchBar({ state, navigation }: BottomTabBarProps) {
  const { palette, gradient, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.base, styles.notchBar, {
      bottom: insets.bottom + 10,
      backgroundColor: isDark ? 'rgba(24,33,52,0.9)' : 'rgba(255,255,255,0.94)',
      borderColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(90,110,160,0.18)',
    }]}>
      {state.routes.map((route) => {
        const meta = META[route.name];
        if (!meta) return null;
        return <NotchItem key={route.key} name={route.name} meta={meta} state={state} navigation={navigation} gradient={gradient} palette={palette} />;
      })}
    </View>
  );
}

function NotchItem({ name, meta, state, navigation, gradient, palette }: any) {
  const { active, onPress } = useTabNav(state, navigation, name, 0);
  const p = usePressScale();
  if (name === 'Afegir') {
    return (
      <Pressable onPress={onPress} onPressIn={p.onPressIn} onPressOut={p.onPressOut}
        accessibilityRole="button" accessibilityLabel={meta.a11y} style={styles.notchAddWrap}>
        <Animated.View style={[styles.notchAddOuter, p.style, { backgroundColor: palette.bg }]}>
          <LinearGradient colors={gradient as unknown as readonly [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.notchAdd, { shadowColor: gradient[1] }]}>
            <Icon name="plus" size={26} color="#FFF" strokeWidth={2.5} />
          </LinearGradient>
        </Animated.View>
      </Pressable>
    );
  }
  const color = active ? palette.accent : palette.textFaint;
  return (
    <Pressable onPress={onPress} onPressIn={p.onPressIn} onPressOut={p.onPressOut}
      accessibilityRole="button" accessibilityLabel={meta.a11y} accessibilityState={{ selected: active }}
      style={styles.notchItemWrap}>
      <Animated.View style={[styles.notchItem, p.style]}>
        <Icon name={meta.icon} size={22} color={color} strokeWidth={active ? 2.2 : 1.8} />
        <Text style={[styles.notchLabel, { color }]}>{meta.label}</Text>
        {active ? (
          <LinearGradient colors={gradient as unknown as readonly [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.notchDot} />
        ) : <View style={styles.notchDotOff} />}
      </Animated.View>
    </Pressable>
  );
}

// ---------- C: Halo — activa amb resplandor suau, barra fina, + amb anell ----------
function HaloBar({ state, navigation }: BottomTabBarProps) {
  const { palette, gradient, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.base, styles.haloBar, {
      bottom: insets.bottom + 12,
      backgroundColor: isDark ? 'rgba(20,28,46,0.75)' : 'rgba(255,255,255,0.85)',
      borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(90,110,160,0.15)',
    }]}>
      {state.routes.map((route) => {
        const meta = META[route.name];
        if (!meta) return null;
        return <HaloItem key={route.key} name={route.name} meta={meta} state={state} navigation={navigation} gradient={gradient} palette={palette} />;
      })}
    </View>
  );
}

function HaloItem({ name, meta, state, navigation, gradient, palette }: any) {
  const { active, onPress } = useTabNav(state, navigation, name, 0);
  const p = usePressScale();
  if (name === 'Afegir') {
    return (
      <Pressable onPress={onPress} onPressIn={p.onPressIn} onPressOut={p.onPressOut}
        accessibilityRole="button" accessibilityLabel={meta.a11y} style={styles.haloAddWrap}>
        <Animated.View style={[styles.haloAddRing, p.style, { borderColor: gradient[1] }]}>
          <LinearGradient colors={gradient as unknown as readonly [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.haloAdd}>
            <Icon name="plus" size={24} color="#FFF" strokeWidth={2.5} />
          </LinearGradient>
        </Animated.View>
      </Pressable>
    );
  }
  const color = active ? palette.accent : palette.textFaint;
  return (
    <Pressable onPress={onPress} onPressIn={p.onPressIn} onPressOut={p.onPressOut}
      accessibilityRole="button" accessibilityLabel={meta.a11y} accessibilityState={{ selected: active }}
      style={styles.haloItemWrap}>
      <Animated.View style={[styles.haloItem, p.style, active && { shadowColor: palette.accent, shadowOpacity: 0.9, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } }]}>
        <Icon name={meta.icon} size={22} color={color} strokeWidth={active ? 2.2 : 1.8} />
        <Text style={[styles.haloLabel, { color }]}>{meta.label}</Text>
      </Animated.View>
    </Pressable>
  );
}

export function VariantTabBar({ variant, ...props }: BottomTabBarProps & { variant: TabVariant }) {
  if (variant === 'orbs') return <OrbsBar {...props} />;
  if (variant === 'notch') return <NotchBar {...props} />;
  return <HaloBar {...props} />;
}

const styles = StyleSheet.create({
  base: {
    position: 'absolute', left: 16, right: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
    borderWidth: 1,
  },
  pillBar: { borderRadius: 30, paddingVertical: 10, paddingHorizontal: 8 },
  // Orbs
  orbItemWrap: { flex: 1 },
  orbItem: { alignItems: 'center', gap: 3 },
  orbBubble: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  orbBubblePlain: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  orbLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  orbAddWrap: { flex: 1, alignItems: 'center' },
  orbAdd: {
    width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center',
    shadowOpacity: 0.55, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 8,
  },
  // Notch
  notchBar: { borderRadius: 24, paddingVertical: 7, paddingHorizontal: 4, overflow: 'visible' },
  notchItemWrap: { flex: 1 },
  notchItem: { alignItems: 'center', gap: 2, paddingVertical: 3 },
  notchLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  notchDot: { width: 18, height: 3.5, borderRadius: 2, marginTop: 2 },
  notchDotOff: { width: 18, height: 3.5, marginTop: 2 },
  notchAddWrap: { flex: 1, alignItems: 'center' },
  notchAddOuter: { marginTop: -34, borderRadius: 32, padding: 5 },
  notchAdd: {
    width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center',
    shadowOpacity: 0.55, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 8,
  },
  // Halo
  haloBar: { borderRadius: 999, paddingVertical: 9, paddingHorizontal: 10 },
  haloItemWrap: { flex: 1 },
  haloItem: { alignItems: 'center', gap: 2 },
  haloLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  haloAddWrap: { flex: 1, alignItems: 'center' },
  haloAddRing: {
    width: 56, height: 56, borderRadius: 28, borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },
  haloAdd: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
