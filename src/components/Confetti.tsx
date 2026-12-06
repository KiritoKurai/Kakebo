// Confeti celebratori (reanimated): peces que cauen i giren.

import React, { useEffect, useMemo } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, {
  Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming,
} from 'react-native-reanimated';

const COLORS = ['#6A5CFF', '#8B7CFF', '#22D3EE', '#FFB020', '#FF5C7A', '#FFFFFF'];
const { width: W, height: H } = Dimensions.get('window');

function Piece({ index, onDone, last }: { index: number; onDone: () => void; last: boolean }) {
  const seed = useMemo(() => ({
    x: Math.random() * W,
    delay: Math.random() * 350,
    dur: 1900 + Math.random() * 1300,
    size: 7 + Math.random() * 7,
    color: COLORS[index % COLORS.length],
    drift: (Math.random() - 0.5) * 130,
    rot: (Math.random() - 0.5) * 900,
    round: Math.random() > 0.6,
  }), [index]);
  const y = useSharedValue(-30);
  const x = useSharedValue(seed.x);
  const rotate = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    y.value = withDelay(seed.delay, withTiming(H + 40, { duration: seed.dur, easing: Easing.out(Easing.quad) }));
    x.value = withDelay(seed.delay, withTiming(seed.x + seed.drift, { duration: seed.dur }));
    rotate.value = withDelay(seed.delay, withTiming(seed.rot, { duration: seed.dur }));
    opacity.value = withDelay(seed.delay + seed.dur - 380, withTiming(0, { duration: 380 }, (finished) => {
      if (finished && last) runOnJS(onDone)();
    }));
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { rotate: `${rotate.value}deg` },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.piece,
        style,
        {
          width: seed.size,
          height: seed.round ? seed.size : seed.size * 0.55,
          borderRadius: seed.round ? seed.size / 2 : 2,
          backgroundColor: seed.color,
        },
      ]}
    />
  );
}

export function Confetti({ count = 46, onDone }: { count?: number; onDone?: () => void }) {
  const reduced = useReducedMotion();
  const pieces = useMemo(() => Array.from({ length: count }, (_, i) => i), [count]);
  useEffect(() => {
    if (reduced) onDone?.();
  }, [reduced]);
  if (reduced) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((i) => (
        <Piece key={i} index={i} last={i === count - 1} onDone={() => onDone?.()} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute', top: 0, left: 0 },
});
