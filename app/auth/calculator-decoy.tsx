/**
 * Calculator Decoy Screen
 *
 * Full-screen wrapper for the CalculatorDecoy component.
 * Hides status bar to make it look like a standalone calculator app.
 * On unlock, navigates to the real app.
 */

import React, { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';

import { useAuthStore } from '@/src/stores/useAuthStore';
import { CalculatorDecoy } from '@/src/components/privacy/CalculatorDecoy';

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function CalculatorDecoyScreen() {
  const router = useRouter();
  const setIsLocked = useAuthStore((s) => s.setIsLocked);
  const setIsCalculatorMode = useAuthStore((s) => s.setIsCalculatorMode);

  const handleUnlock = useCallback(() => {
    setIsLocked(false);
    setIsCalculatorMode(false);

    if (router.canDismiss()) {
      router.dismiss();
    } else {
      router.replace('/(tabs)');
    }
  }, [setIsLocked, setIsCalculatorMode, router]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" hidden />
      <CalculatorDecoy onUnlock={handleUnlock} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1C1C1E',
  },
});
