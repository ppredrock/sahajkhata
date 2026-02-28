/**
 * App Entry Point
 *
 * Checks onboarding status and redirects accordingly:
 * - If onboarding is not complete -> /onboarding
 * - If onboarding is complete -> /(tabs)
 */

import { Redirect } from 'expo-router';
import { useSettingsStore } from '@/src/stores/useSettingsStore';

export default function AppIndex() {
  const onboardingComplete = useSettingsStore((s) => s.onboardingComplete);

  if (!onboardingComplete) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/(tabs)" />;
}
