/**
 * Lock Screen
 *
 * Shown when the app is locked. Supports biometric authentication and PIN entry.
 * Auto-fires biometric prompt on mount if biometric is enabled.
 * PIN input uses a 4-6 digit entry with dot indicators and a numeric keypad.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { useAuthStore } from '@/src/stores/useAuthStore';
import { useSettingsStore } from '@/src/stores/useSettingsStore';
import { useBiometricAuth } from '@/src/hooks/useBiometricAuth';
import { verifyPIN, hasPIN as checkHasPIN } from '@/src/services/authService';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAX_PIN_LENGTH = 6;
const MIN_PIN_LENGTH = 4;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function LockScreen() {
  const router = useRouter();
  const { t } = useTranslation('settings');

  const setIsLocked = useAuthStore((s) => s.setIsLocked);
  const biometricEnabled = useSettingsStore((s) => s.biometricEnabled);
  const pinEnabled = useSettingsStore((s) => s.pinEnabled);

  const { isBiometricAvailable, authenticate } = useBiometricAuth();

  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [hasPinSet, setHasPinSet] = useState(false);
  const hasTriedBiometric = useRef(false);

  // Check if PIN is set
  useEffect(() => {
    checkHasPIN().then(setHasPinSet);
  }, []);

  // Auto-fire biometric on mount
  useEffect(() => {
    if (
      biometricEnabled &&
      isBiometricAvailable &&
      !hasTriedBiometric.current
    ) {
      hasTriedBiometric.current = true;
      handleBiometricAuth();
    }
  }, [biometricEnabled, isBiometricAvailable]);

  const handleUnlock = useCallback(() => {
    setIsLocked(false);
    if (router.canDismiss()) {
      router.dismiss();
    } else {
      router.replace('/(tabs)');
    }
  }, [setIsLocked, router]);

  const handleBiometricAuth = useCallback(async () => {
    const success = await authenticate();
    if (success) {
      handleUnlock();
    }
  }, [authenticate, handleUnlock]);

  const handlePinInput = useCallback(
    async (digit: string) => {
      setError('');
      const newPin = pin + digit;

      if (newPin.length > MAX_PIN_LENGTH) return;

      setPin(newPin);

      // Auto-verify when PIN reaches min length or more
      if (newPin.length >= MIN_PIN_LENGTH && newPin.length <= MAX_PIN_LENGTH) {
        // Small delay for visual feedback
        setTimeout(async () => {
          const isValid = await verifyPIN(newPin);
          if (isValid) {
            Vibration.vibrate(50);
            handleUnlock();
          } else if (newPin.length === MAX_PIN_LENGTH) {
            // Only show error when max length is reached
            Vibration.vibrate([0, 50, 100, 50]);
            setError('Wrong PIN');
            setPin('');
          }
        }, 100);
      }
    },
    [pin, handleUnlock],
  );

  const handleDelete = useCallback(() => {
    setPin((prev) => prev.slice(0, -1));
    setError('');
  }, []);

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header / Logo */}
        <Animated.View entering={FadeIn.duration(400)} style={styles.header}>
          <MaterialCommunityIcons
            name="book-open-page-variant"
            size={48}
            color={colors.primary}
          />
          <Text style={styles.title}>Sahaj Khata</Text>
          <Text style={styles.subtitle}>
            {pinEnabled && hasPinSet ? 'Enter your PIN' : 'Authenticate to continue'}
          </Text>
        </Animated.View>

        {/* PIN Dots */}
        {pinEnabled && hasPinSet && (
          <Animated.View
            entering={FadeInDown.duration(400).delay(100)}
            style={styles.pinDotsContainer}
          >
            <View style={styles.pinDots}>
              {Array.from({ length: MAX_PIN_LENGTH }, (_, i) => (
                <View
                  key={i}
                  style={[
                    styles.pinDot,
                    i < pin.length && styles.pinDotFilled,
                    error ? styles.pinDotError : null,
                  ]}
                />
              ))}
            </View>
            {error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : null}
          </Animated.View>
        )}

        {/* Keypad */}
        {pinEnabled && hasPinSet && (
          <Animated.View
            entering={FadeInDown.duration(400).delay(200)}
            style={styles.keypadContainer}
          >
            {[
              ['1', '2', '3'],
              ['4', '5', '6'],
              ['7', '8', '9'],
              ['', '0', 'del'],
            ].map((row, rowIndex) => (
              <View key={rowIndex} style={styles.keypadRow}>
                {row.map((key) => {
                  if (key === '') {
                    return <View key="empty" style={styles.keypadButton} />;
                  }

                  if (key === 'del') {
                    return (
                      <TouchableOpacity
                        key="del"
                        style={styles.keypadButton}
                        onPress={handleDelete}
                        activeOpacity={0.6}
                        accessibilityLabel="Delete"
                        accessibilityRole="button"
                      >
                        <MaterialCommunityIcons
                          name="backspace-outline"
                          size={24}
                          color={colors.text}
                        />
                      </TouchableOpacity>
                    );
                  }

                  return (
                    <TouchableOpacity
                      key={key}
                      style={styles.keypadButton}
                      onPress={() => handlePinInput(key)}
                      activeOpacity={0.6}
                      accessibilityLabel={key}
                      accessibilityRole="button"
                    >
                      <Text style={styles.keypadText}>{key}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </Animated.View>
        )}

        {/* Biometric retry button */}
        {biometricEnabled && isBiometricAvailable && (
          <Animated.View
            entering={FadeInDown.duration(400).delay(300)}
            style={styles.biometricContainer}
          >
            <TouchableOpacity
              style={styles.biometricButton}
              onPress={handleBiometricAuth}
              activeOpacity={0.7}
              accessibilityLabel="Authenticate with fingerprint"
              accessibilityRole="button"
            >
              <MaterialCommunityIcons
                name="fingerprint"
                size={32}
                color={colors.primary}
              />
              <Text style={styles.biometricText}>{t('biometricLock')}</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h1,
    lineHeight: lineHeight.h1,
    color: colors.text,
    marginTop: spacing.md,
  },
  subtitle: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  pinDotsContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  pinDots: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  pinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.transparent,
  },
  pinDotFilled: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pinDotError: {
    borderColor: colors.error,
    backgroundColor: colors.error,
  },
  errorText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.error,
    marginTop: spacing.sm,
  },
  keypadContainer: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  keypadButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  keypadText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: 28,
    color: colors.text,
  },
  biometricContainer: {
    marginTop: spacing.md,
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryLight,
    gap: spacing.sm,
  },
  biometricText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.primary,
  },
});
