// Llums d'ambient del fons: cercles de llum suau que deriven lentament.
// Són ambient (demanat explícitament), no un gràfic de dades.
// Només transform/opacity per rendiment; aturat si l'usuari té reducció de moviment.

import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Stop, Circle } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

function GlowOrb({ color, size, x, y, dx, dy, duration, opacity }: {
  color: string; size: number; x: number; y: number;
  dx: number; dy: number; duration: number; opacity: number;
}) {
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((r) => { if (mounted) setStill(r); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (r) => setStill(r));
    return () => { mounted = false; sub.remove(); };
  }, []);

  useEffect(() => {
    if (still) { tx.value = 0; ty.value = 0; return; }
    tx.value = withRepeat(withTiming(dx, { duration, easing: Easing.inOut(Easing.quad) }), -1, true);
    ty.value = withRepeat(withTiming(dy, { duration: duration * 1.3, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [still, dx, dy, duration, tx, ty]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }] }));

  return (
    <Animated.View style={[{ position: 'absolute', left: x, top: y, width: size, height: size, opacity }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id="g" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={color} stopOpacity={0.55} />
            <Stop offset="55%" stopColor={color} stopOpacity={0.22} />
            <Stop offset="100%" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#g)" />
      </Svg>
    </Animated.View>
  );
}

export function AmbientGlow() {
  const { glow, isDark } = useTheme();
  const base = isDark ? 1 : 0.75;
  return (
    <Animated.View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <GlowOrb color={glow.g1} size={340} x={-90} y={-110} dx={60} dy={44} duration={11000} opacity={0.9 * base} />
      <GlowOrb color={glow.g2} size={300} x={180} y={240} dx={-70} dy={-50} duration={14000} opacity={0.55 * base} />
      <GlowOrb color={glow.g3} size={260} x={-70} y={560} dx={50} dy={-60} duration={17000} opacity={0.45 * base} />
    </Animated.View>
  );
}
