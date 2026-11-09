// Barra de navegació flotant estil Fluid: vidre translúcid, icones dibuixades,
// pestanya activa amb resplandor suau i botó central + amb el degradat triat.

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeContext';
import { Icon } from './Icon';
import { NavIcon, NavIconStyle } from './NavIcon';

// Estil d'icones de navegació en proves visuals: 'base' | 'duo' | 'grad' | 'mix'
export const NAV_ICON_STYLE: NavIconStyle | 'base' = 'duo';

const ITEM_META: Record<string, { icon: string; label: string }> = {
  Resum: { icon: 'home', label: 'Resum' },
  Moviments: { icon: 'list', label: 'Mov.' },
  Afegir: { icon: 'plus', label: '' },
  'Estadístiques': { icon: 'chart', label: 'Dades' },
  Més: { icon: 'dots', label: 'Més' },
};

function TabItem({ icon, label, active, activeColor, faintColor, onPress, accessibilityLabel, gradient, bg }: {
  icon: string; label: string; active: boolean; activeColor: string; faintColor: string;
  onPress: () => void; accessibilityLabel: string; gradient: readonly string[]; bg: string;
}) {
  const scale = useSharedValue(1);
  const aStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const color = active ? activeColor : faintColor;
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => { scale.value = withSpring(0.88, { damping: 12, stiffness: 300 }); }}
      onPressOut={() => { scale.value = withSpring(1, { damping: 12, stiffness: 300 }); }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
      style={styles.itemWrap}
    >
      <Animated.View style={[styles.item, aStyle, active && { backgroundColor: activeColor + '22' }]}>
        {NAV_ICON_STYLE === 'base'
          ? <Icon name={icon} size={22} color={color} strokeWidth={active ? 2.2 : 1.8} />
          : <NavIcon name={icon as any} style={NAV_ICON_STYLE} size={22} color={color} active={active} gradient={gradient} bg={bg} />}
        <Text style={[styles.label, { color }]} numberOfLines={1}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

export function FluidTabBar({ state, navigation }: BottomTabBarProps) {
  const { palette, gradient, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const addScale = useSharedValue(1);
  const addStyle = useAnimatedStyle(() => ({ transform: [{ scale: addScale.value }] }));

  return (
    <View
      style={[
        styles.bar,
        {
          bottom: insets.bottom + 10,
          backgroundColor: isDark ? 'rgba(24,33,52,0.97)' : 'rgba(255,255,255,0.97)',
          borderColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(90,110,160,0.18)',
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const meta = ITEM_META[route.name];
        if (!meta) return null;
        const active = state.index === index;
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!active && !event.defaultPrevented) navigation.navigate(route.name);
        };
        if (route.name === 'Afegir') {
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onPressIn={() => { addScale.value = withSpring(0.88, { damping: 12, stiffness: 300 }); }}
              onPressOut={() => { addScale.value = withSpring(1, { damping: 12, stiffness: 300 }); }}
              accessibilityRole="button"
              accessibilityLabel="Afegir moviment"
              style={styles.addWrap}
            >
              <Animated.View style={addStyle}>
                <LinearGradient
                  colors={[...gradient]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.addBtn, { shadowColor: gradient[1] }]}
                >
                  <Icon name="plus" size={26} color="#FFFFFF" strokeWidth={2.4} />
                </LinearGradient>
              </Animated.View>
            </Pressable>
          );
        }
        return (
          <TabItem
            key={route.key}
            icon={meta.icon}
            label={meta.label}
            active={active}
            activeColor={palette.accent}
            faintColor={palette.textFaint}
            onPress={onPress}
            accessibilityLabel={route.name === 'Estadístiques' ? 'Estadístiques' : route.name}
            gradient={gradient}
            bg={isDark ? '#182134' : '#FFFFFF'}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 26,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  itemWrap: { flex: 1 },
  item: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    marginHorizontal: 2,
    borderRadius: 16,
    gap: 2,
  },
  label: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
  addWrap: { flex: 1, alignItems: 'center' },
  addBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.55,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
});
