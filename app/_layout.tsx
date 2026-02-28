import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import 'react-native-reanimated';

import { AppProviders } from '@/src/providers/AppProviders';
import { colors } from '@/src/theme/colors';

// Prevent the splash screen from auto-hiding until we are ready
SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  useEffect(() => {
    // Hide the splash screen once the layout is mounted and providers are ready.
    // DatabaseProvider handles its own loading state internally,
    // so by the time children render, the DB is ready.
    SplashScreen.hideAsync();
  }, []);

  return (
    <AppProviders>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="galla"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="udhar"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="contacts"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="reports"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="settings"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="auth"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="share"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="onboarding"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="modal"
          options={{ presentation: 'modal', title: 'Modal' }}
        />
      </Stack>
      <StatusBar style="dark" />
    </AppProviders>
  );
}
