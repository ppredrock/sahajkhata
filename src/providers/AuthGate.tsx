/**
 * AuthGate - Provider that handles app locking
 *
 * Listens to AppState changes (background / foreground).
 * When the app goes to background, records the timestamp.
 * When it comes back to foreground, checks if the lock timeout was exceeded.
 * If exceeded and lock is enabled, sets isLocked = true.
 * Shows lock screen when locked, or calculator decoy if calculator mode is enabled.
 */

import React, { useCallback, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useRouter, useSegments } from 'expo-router';

import { useAuthStore } from '@/src/stores/useAuthStore';
import { useSettingsStore } from '@/src/stores/useSettingsStore';
import { shouldLockApp } from '@/src/services/authService';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface AuthGateProps {
  children: React.ReactNode;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function AuthGate({ children }: AuthGateProps) {
  const router = useRouter();
  const segments = useSegments();

  // Auth store
  const isLocked = useAuthStore((s) => s.isLocked);
  const setIsLocked = useAuthStore((s) => s.setIsLocked);
  const lastBackgroundTime = useAuthStore((s) => s.lastBackgroundTime);
  const setLastBackgroundTime = useAuthStore((s) => s.setLastBackgroundTime);
  const lockTimeoutMs = useAuthStore((s) => s.lockTimeoutMs);
  const setIsCalculatorMode = useAuthStore((s) => s.setIsCalculatorMode);

  // Settings store
  const biometricEnabled = useSettingsStore((s) => s.biometricEnabled);
  const pinEnabled = useSettingsStore((s) => s.pinEnabled);
  const calculatorDecoyEnabled = useSettingsStore((s) => s.calculatorDecoyEnabled);

  const appState = useRef(AppState.currentState);

  // Is any lock mechanism enabled?
  const isLockEnabled = biometricEnabled || pinEnabled;

  // --------------------------------------------------
  // Handle app state changes
  // --------------------------------------------------

  const handleAppStateChange = useCallback(
    async (nextAppState: AppStateStatus) => {
      const previousState = appState.current;

      if (
        previousState === 'active' &&
        (nextAppState === 'background' || nextAppState === 'inactive')
      ) {
        // App going to background - record timestamp
        setLastBackgroundTime(Date.now());
      }

      if (
        (previousState === 'background' || previousState === 'inactive') &&
        nextAppState === 'active'
      ) {
        // App coming to foreground - check if we should lock
        if (isLockEnabled) {
          const shouldLock = await shouldLockApp(lastBackgroundTime, lockTimeoutMs);

          if (shouldLock) {
            setIsLocked(true);

            if (calculatorDecoyEnabled) {
              setIsCalculatorMode(true);
            }
          }
        }
      }

      appState.current = nextAppState;
    },
    [
      isLockEnabled,
      lastBackgroundTime,
      lockTimeoutMs,
      setIsLocked,
      setLastBackgroundTime,
      setIsCalculatorMode,
      calculatorDecoyEnabled,
    ],
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      subscription.remove();
    };
  }, [handleAppStateChange]);

  // --------------------------------------------------
  // Navigate to lock/calculator screen when locked
  // --------------------------------------------------

  useEffect(() => {
    if (!isLocked) return;

    // Already on an auth screen - don't navigate again
    const currentSegment = segments[0];
    if (currentSegment === 'auth') return;

    // Determine which lock screen to show
    if (calculatorDecoyEnabled) {
      router.push('/auth/calculator-decoy');
    } else {
      router.push('/auth/lock-screen');
    }
  }, [isLocked, calculatorDecoyEnabled, segments, router]);

  return <>{children}</>;
}

export default AuthGate;
