import React, { useCallback, useEffect } from 'react';
import { ActivityIndicator, Alert, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme, Theme as NavTheme, createNavigationContainerRef } from '@react-navigation/native';
import KakeboShare from './modules/kakebo-share';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { KakeboProvider, useKakebo } from './src/data/RepoContext';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { GRADIENT_PRIMARY } from './src/theme/palette';
import { Icon } from './src/components/Icon';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ResumScreen } from './src/screens/ResumScreen';
import { MovimentsScreen } from './src/screens/MovimentsScreen';
import { AfegirScreen } from './src/screens/AfegirScreen';
import { EstadistiquesScreen } from './src/screens/EstadistiquesScreen';
import { MesScreen } from './src/screens/MesScreen';
import { ObjectiusScreen } from './src/screens/ObjectiusScreen';
import { CategoriesScreen } from './src/screens/CategoriesScreen';
import { FixosScreen } from './src/screens/FixosScreen';
import { ComptesScreen } from './src/screens/ComptesScreen';
import { ConfigScreen } from './src/screens/ConfigScreen';
import { ImportarScreen } from './src/screens/ImportarScreen';

const Tab = createBottomTabNavigator();
const navRef = createNavigationContainerRef<any>();

// Fitxer compartit amb Kakebo → obre «Importa extracte» amb el contingut
function useSharedFiles(enabled: boolean) {
  const check = useCallback(() => {
    if (!enabled || !KakeboShare || !navRef.isReady()) return;
    const f = KakeboShare.takeSharedFile();
    if (!f) return;
    if (!f.text) {
      Alert.alert('No s’ha pogut obrir', 'Kakebo no ha pogut llegir el fitxer compartit.');
      return;
    }
    navRef.navigate('Main', {
      screen: 'Més',
      params: { screen: 'Importar', params: { shared: { text: f.text, at: Date.now() } }, initial: false },
    });
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !KakeboShare) return;
    const t = setTimeout(check, 400);
    const sub = KakeboShare.addListener('onSharedFile', () => setTimeout(check, 200));
    const app = AppState.addEventListener('change', (st) => { if (st === 'active') setTimeout(check, 300); });
    return () => { clearTimeout(t); sub.remove(); app.remove(); };
  }, [enabled, check]);

  return check;
}
const Stack = createNativeStackNavigator();
const MesStack = createNativeStackNavigator();

function MesNavigator() {
  const { palette } = useTheme();
  return (
    <MesStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: palette.bg },
        headerTintColor: palette.text,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: palette.bg },
      }}
    >
      <MesStack.Screen name="MesMenu" component={MesScreen} options={{ headerShown: false }} />
      <MesStack.Screen name="Objectius" component={ObjectiusScreen} options={{ title: 'Objectius' }} />
      <MesStack.Screen name="Fixos" component={FixosScreen} options={{ title: 'Fixos i subscripcions' }} />
      <MesStack.Screen name="Categories" component={CategoriesScreen} options={{ title: 'Categories' }} />
      <MesStack.Screen name="Comptes" component={ComptesScreen} options={{ title: 'Comptes' }} />
      <MesStack.Screen name="Config" component={ConfigScreen} options={{ title: 'Configuració' }} />
      <MesStack.Screen name="Importar" component={ImportarScreen} options={{ title: 'Importa extracte' }} />
    </MesStack.Navigator>
  );
}

function AddButton({ onPress, accessibilityLabel }: { onPress?: (e?: any) => void; accessibilityLabel?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={accessibilityLabel} accessibilityRole="button" style={({ pressed }) => [styles.addWrap, { transform: [{ scale: pressed ? 0.92 : 1 }] }]}>
      <LinearGradient colors={[...GRADIENT_PRIMARY]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.addBtn}>
        <Icon name="plus" size={26} color="#FFF" strokeWidth={2.6} />
      </LinearGradient>
    </Pressable>
  );
}

function MainTabs() {
  const { palette, isDark } = useTheme();
  // Botons de navegació (3 botons) o gestos: la barra de pestanyes queda per sobre
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 8);
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.textFaint,
        tabBarStyle: {
          backgroundColor: palette.tabBar,
          borderTopColor: palette.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 56 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 6,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        sceneStyle: { backgroundColor: palette.bg },
      }}
    >
      <Tab.Screen
        name="Resum"
        component={ResumScreen}
        options={{ tabBarIcon: ({ color, focused }) => <Icon name="home" size={23} color={color} strokeWidth={focused ? 2.2 : 1.8} /> }}
      />
      <Tab.Screen
        name="Moviments"
        component={MovimentsScreen}
        options={{ tabBarIcon: ({ color, focused }) => <Icon name="list" size={23} color={color} strokeWidth={focused ? 2.2 : 1.8} /> }}
      />
      <Tab.Screen
        name="Afegir"
        component={AfegirScreen}
        options={{
          tabBarShowLabel: false,
          tabBarButton: (props) => <AddButton onPress={props.onPress} accessibilityLabel="Afegir moviment" />,
        }}
      />
      <Tab.Screen
        name="Estadístiques"
        component={EstadistiquesScreen}
        options={{ tabBarLabel: 'Dades', tabBarIcon: ({ color, focused }) => <Icon name="chart" size={23} color={color} strokeWidth={focused ? 2.2 : 1.8} /> }}
      />
      <Tab.Screen
        name="Més"
        component={MesNavigator}
        options={{ tabBarIcon: ({ color, focused }) => <Icon name="dots" size={23} color={color} strokeWidth={focused ? 2.2 : 1.8} /> }}
      />
    </Tab.Navigator>
  );
}

function Root() {
  const k = useKakebo();
  const { palette, isDark } = useTheme();
  const checkShared = useSharedFiles(k.ready && k.settings.onboarded);
  const insets = useSafeAreaInsets();

  const navTheme: NavTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: palette.bg,
      card: palette.card,
      text: palette.text,
      primary: palette.primary,
      border: palette.border,
      notification: palette.accent,
    },
  };

  if (!k.ready) {
    return (
      <View style={[styles.splash, { backgroundColor: palette.bg }]}>
        <LinearGradient colors={[...GRADIENT_PRIMARY]} style={styles.splashLogo}>
          <Icon name="wallet" size={40} color="#FFF" strokeWidth={2} />
        </LinearGradient>
        <Text style={[styles.splashName, { color: palette.text }]}>Kakebo</Text>
        <ActivityIndicator color={palette.primary} style={{ marginTop: 14 }} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navRef} theme={navTheme} onReady={checkShared}>
      {k.settings.onboarded ? (
        <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }}>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="EditarMoviment" component={AfegirScreen} options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </Stack.Navigator>
      ) : (
        <OnboardingScreen />
      )}
      {k.settings.onboarded && insets.top > 0 ? (
        // Fons sota la barra d'estat: el contingut que es desplaça no queda sota el rellotge
        <View pointerEvents="none" style={[styles.statusScrim, { height: insets.top, backgroundColor: palette.bg }]} />
      ) : null}
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ SpaceGrotesk_500Medium, SpaceGrotesk_700Bold });
  const fonts = {
    title: fontsLoaded ? 'SpaceGrotesk_700Bold' : undefined,
    medium: fontsLoaded ? 'SpaceGrotesk_500Medium' : undefined,
  };
  return (
    <SafeAreaProvider>
      <KakeboProvider>
        <Shell fonts={fonts} />
      </KakeboProvider>
    </SafeAreaProvider>
  );
}

function Shell({ fonts }: { fonts: { title: string | undefined; medium: string | undefined } }) {
  const k = useKakebo();
  return (
    <ThemeProvider setting={k.settings.theme} fonts={fonts}>
      <Root />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  splashLogo: { width: 88, height: 88, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  splashName: { fontSize: 30, fontWeight: '800', marginTop: 14, letterSpacing: -0.5 },
  statusScrim: { position: 'absolute', top: 0, left: 0, right: 0 },
  addWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  addBtn: {
    width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center',
    marginBottom: 22,
    shadowColor: '#6A5CFF', shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
});
