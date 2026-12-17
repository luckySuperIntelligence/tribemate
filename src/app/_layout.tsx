import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useFonts } from 'expo-font';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider } from '../components/ui';
import { AppStoreProvider, useStore } from '../state/AppStore';
import { AppThemeProvider, useAppTheme } from '../theme/ThemeContext';
import { F, FONT_FILES } from '../theme/fonts';

function ThemedApp() {
  const { c, isDark } = useAppTheme();
  const { ready } = useStore();
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => {});
  }, [c.bg]);

  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, primary: c.link, background: c.bg, card: c.surface, text: c.text, border: c.border, notification: c.accent },
  };

  if (!ready || (!fontsLoaded && !fontError))
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={c.link} />
      </View>
    );

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <ToastProvider>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: c.surface },
            headerTintColor: c.text,
            headerTitleStyle: { fontFamily: F.w800, fontSize: 18 },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: c.bg },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          <Stack.Screen name="listing/[id]" options={{ title: '' }} />
          <Stack.Screen name="request/[id]" options={{ title: 'Community request' }} />
          <Stack.Screen name="group/[id]" options={{ title: 'Group' }} />
          <Stack.Screen name="ask" options={{ title: 'Ask the Community', presentation: 'modal' }} />
          <Stack.Screen name="create/[kind]" options={{ title: 'New listing' }} />
          <Stack.Screen name="saved" options={{ title: 'Saved & recent' }} />
          <Stack.Screen name="mine" options={{ title: 'My activity' }} />
        </Stack>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <AppStoreProvider>
          <ThemedApp />
        </AppStoreProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
