import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme, Theme as NavTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { KakeboProvider, useKakebo } from './src/data/RepoContext';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { FluidTabBar } from './src/components/FluidTabBar';
import { VariantTabBar, TabVariant } from './src/components/TabBarVariants';

// Variant de barra en proves visuals (Gerard tria): 'orbs' | 'notch' | 'halo' | 'base'
const TAB_VARIANT: TabVariant | 'base' = 'base';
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

const Tab = createBottomTabNavigator();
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
    </MesStack.Navigator>
  );
}

function MainTabs() {
  const { palette } = useTheme();
  return (
    <Tab.Navigator
      tabBar={(props) => TAB_VARIANT === 'base' ? <FluidTabBar {...props} /> : <VariantTabBar variant={TAB_VARIANT} {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: palette.bg },
      }}
    >
      <Tab.Screen
        name="Resum"
        component={ResumScreen}
      />
      <Tab.Screen
        name="Moviments"
        component={MovimentsScreen}
      />
      <Tab.Screen
        name="Afegir"
        component={AfegirScreen}
      />
      <Tab.Screen
        name="Estadístiques"
        component={EstadistiquesScreen}
      />
      <Tab.Screen
        name="Més"
        component={MesNavigator}
      />
    </Tab.Navigator>
  );
}

function Root() {
  const k = useKakebo();
  const { palette, isDark, gradient } = useTheme();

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
        <LinearGradient colors={[...gradient]} style={styles.splashLogo}>
          <Icon name="wallet" size={40} color="#FFF" strokeWidth={2} />
        </LinearGradient>
        <Text style={[styles.splashName, { color: palette.text }]}>Kakebo</Text>
        <ActivityIndicator color={palette.primary} style={{ marginTop: 14 }} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      {k.settings.onboarded ? (
        <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }}>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="EditarMoviment" component={AfegirScreen} options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </Stack.Navigator>
      ) : (
        <OnboardingScreen />
      )}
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
    <ThemeProvider settings={k.settings} fonts={fonts}>
      <Root />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  splashLogo: { width: 88, height: 88, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  splashName: { fontSize: 30, fontWeight: '800', marginTop: 14, letterSpacing: -0.5 },
});
