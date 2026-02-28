/**
 * Onboarding - Auth Setup Screen (Optional)
 *
 * Step 4 of onboarding: Optional fingerprint or PIN lock setup.
 * Users can skip this step entirely. On completion or skip,
 * onboardingComplete is set to true and the user is sent to the main app.
 */

import React, { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { useSettingsStore } from '@/src/stores/useSettingsStore';
import { BigButton } from '@/src/components/ui/BigButton';

export default function SetupAuthScreen() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const language = useSettingsStore((s) => s.language);
  const setBiometricEnabled = useSettingsStore((s) => s.setBiometricEnabled);
  const setPinEnabled = useSettingsStore((s) => s.setPinEnabled);
  const setOnboardingComplete = useSettingsStore((s) => s.setOnboardingComplete);

  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinStep, setPinStep] = useState<'enter' | 'confirm'>('enter');

  const finishOnboarding = useCallback(() => {
    setOnboardingComplete(true);
    router.replace('/(tabs)');
  }, [setOnboardingComplete, router]);

  const handleSetupFingerprint = useCallback(async () => {
    try {
      // Check if biometric is available via expo-local-authentication
      const LocalAuth = await import('expo-local-authentication');
      const hasHardware = await LocalAuth.hasHardwareAsync();
      const isEnrolled = await LocalAuth.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        Alert.alert(
          language === 'hi' ? 'बायोमेट्रिक उपलब्ध नहीं' : 'Biometric Not Available',
          language === 'hi'
            ? 'आपका डिवाइस बायोमेट्रिक को सपोर्ट नहीं करता'
            : 'Your device does not support biometric authentication or it is not set up.',
        );
        return;
      }

      const result = await LocalAuth.authenticateAsync({
        promptMessage: language === 'hi' ? 'फिंगरप्रिंट सेट करें' : 'Set up Fingerprint',
        disableDeviceFallback: false,
      });

      if (result.success) {
        setBiometricEnabled(true);
        finishOnboarding();
      }
    } catch {
      Alert.alert(
        language === 'hi' ? 'गड़बड़ी' : 'Error',
        language === 'hi'
          ? 'फिंगरप्रिंट सेट नहीं हो सका'
          : 'Could not set up fingerprint.',
      );
    }
  }, [language, setBiometricEnabled, finishOnboarding]);

  const handlePinKeyPress = useCallback(
    (key: string) => {
      if (key === 'C') {
        if (pinStep === 'enter') {
          setPinInput('');
        } else {
          setPinConfirm('');
        }
      } else if (key === 'OK') {
        if (pinStep === 'enter') {
          if (pinInput.length < 4) {
            Alert.alert(
              language === 'hi' ? 'पिन बहुत छोटा' : 'PIN Too Short',
              language === 'hi' ? 'कम से कम 4 अंक दर्ज करें' : 'Enter at least 4 digits.',
            );
            return;
          }
          setPinStep('confirm');
          setPinConfirm('');
        } else {
          if (pinConfirm !== pinInput) {
            Alert.alert(
              language === 'hi' ? 'पिन मेल नहीं खाता' : 'PIN Mismatch',
              language === 'hi'
                ? 'दोनों पिन एक जैसे नहीं हैं। दोबारा कोशिश करें।'
                : 'The PINs do not match. Please try again.',
            );
            setPinStep('enter');
            setPinInput('');
            setPinConfirm('');
            return;
          }
          // PIN setup successful
          setPinEnabled(true);
          finishOnboarding();
        }
      } else {
        if (pinStep === 'enter') {
          if (pinInput.length < 6) {
            setPinInput((prev) => prev + key);
          }
        } else {
          if (pinConfirm.length < 6) {
            setPinConfirm((prev) => prev + key);
          }
        }
      }
    },
    [pinStep, pinInput, pinConfirm, language, setPinEnabled, finishOnboarding],
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Step Indicator */}
        <View style={styles.stepContainer}>
          <Text style={styles.stepText}>
            {t('step', { current: 4, total: 4 })}
          </Text>
          <View style={styles.stepDots}>
            <View style={styles.stepDotCompleted} />
            <View style={styles.stepDotCompleted} />
            <View style={styles.stepDotCompleted} />
            <View style={styles.stepDotActive} />
          </View>
        </View>

        {/* Header */}
        <View style={styles.headerSection}>
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons
              name="shield-lock-outline"
              size={56}
              color={colors.primary}
            />
          </View>
          <Text style={styles.headerTitle}>{t('protectKhata')}</Text>
        </View>

        {!showPinSetup ? (
          <>
            {/* Fingerprint Option */}
            <TouchableOpacity
              style={styles.authOptionCard}
              onPress={handleSetupFingerprint}
              activeOpacity={0.7}
            >
              <View style={styles.authOptionIconContainer}>
                <MaterialCommunityIcons
                  name="fingerprint"
                  size={36}
                  color={colors.primary}
                />
              </View>
              <View style={styles.authOptionTextContainer}>
                <Text style={styles.authOptionTitle}>{t('setupFingerprint')}</Text>
                <Text style={styles.authOptionDescription}>
                  {language === 'hi'
                    ? 'सबसे आसान और सुरक्षित'
                    : 'Easiest and most secure'}
                </Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={24}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {/* PIN Option */}
            <TouchableOpacity
              style={styles.authOptionCard}
              onPress={() => {
                setShowPinSetup(true);
                setPinStep('enter');
                setPinInput('');
                setPinConfirm('');
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.authOptionIconContainer, { backgroundColor: colors.secondaryLight }]}>
                <MaterialCommunityIcons
                  name="lock-outline"
                  size={36}
                  color={colors.secondary}
                />
              </View>
              <View style={styles.authOptionTextContainer}>
                <Text style={styles.authOptionTitle}>{t('setupPIN')}</Text>
                <Text style={styles.authOptionDescription}>
                  {language === 'hi'
                    ? '4-6 अंकों का पिन'
                    : '4-6 digit PIN'}
                </Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={24}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {/* Skip */}
            <View style={styles.skipSection}>
              <BigButton
                title={t('skipForNow')}
                onPress={finishOnboarding}
                variant="secondary"
              />
            </View>
          </>
        ) : (
          /* Inline PIN Setup */
          <View style={styles.pinSetupSection}>
            <Text style={styles.pinSetupTitle}>
              {pinStep === 'enter'
                ? language === 'hi'
                  ? 'नया पिन दर्ज करें'
                  : 'Enter New PIN'
                : language === 'hi'
                  ? 'पिन की पुष्टि करें'
                  : 'Confirm PIN'}
            </Text>
            <Text style={styles.pinSetupHint}>
              {language === 'hi' ? '4-6 अंकों का पिन' : '4-6 digit PIN'}
            </Text>

            {/* PIN dots */}
            <View style={styles.pinDotsRow}>
              {Array.from({ length: 6 }, (_, i) => {
                const value = pinStep === 'enter' ? pinInput : pinConfirm;
                return (
                  <View
                    key={i}
                    style={[
                      styles.pinDot,
                      i < value.length && styles.pinDotFilled,
                    ]}
                  />
                );
              })}
            </View>

            {/* Keypad */}
            <View style={styles.pinKeypad}>
              {[
                ['1', '2', '3'],
                ['4', '5', '6'],
                ['7', '8', '9'],
                ['C', '0', 'OK'],
              ].map((row, rowIdx) => (
                <View key={rowIdx} style={styles.pinKeypadRow}>
                  {row.map((key) => (
                    <TouchableOpacity
                      key={key}
                      style={[
                        styles.pinKeypadButton,
                        key === 'OK' && styles.pinKeypadButtonOk,
                        key === 'C' && styles.pinKeypadButtonClear,
                      ]}
                      onPress={() => handlePinKeyPress(key)}
                      activeOpacity={0.6}
                    >
                      <Text
                        style={[
                          styles.pinKeypadText,
                          key === 'OK' && styles.pinKeypadTextOk,
                          key === 'C' && styles.pinKeypadTextClear,
                        ]}
                      >
                        {key}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ))}
            </View>

            {/* Cancel PIN setup */}
            <TouchableOpacity
              onPress={() => {
                setShowPinSetup(false);
                setPinInput('');
                setPinConfirm('');
              }}
              style={styles.pinCancelButton}
              activeOpacity={0.6}
            >
              <Text style={styles.pinCancelText}>
                {language === 'hi' ? 'रद्द करें' : 'Cancel'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    flexGrow: 1,
  },
  stepContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  stepText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  stepDots: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  stepDotCompleted: {
    width: 32,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  stepDotActive: {
    width: 32,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  stepDotInactive: {
    width: 32,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  headerTitle: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h1,
    lineHeight: lineHeight.h1,
    color: colors.text,
    textAlign: 'center',
  },
  authOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  authOptionIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  authOptionTextContainer: {
    flex: 1,
  },
  authOptionTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
  },
  authOptionDescription: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  skipSection: {
    marginTop: spacing.xl,
  },
  // PIN setup styles
  pinSetupSection: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
  },
  pinSetupTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  pinSetupHint: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  pinDotsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.border,
  },
  pinDotFilled: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pinKeypad: {
    gap: spacing.sm,
    width: '100%',
    maxWidth: 260,
  },
  pinKeypadRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  pinKeypadButton: {
    width: 72,
    height: 52,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.muted,
  },
  pinKeypadButtonOk: {
    backgroundColor: colors.primary,
  },
  pinKeypadButtonClear: {
    backgroundColor: colors.errorLight,
  },
  pinKeypadText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.h3,
    color: colors.text,
  },
  pinKeypadTextOk: {
    color: colors.textOnPrimary,
  },
  pinKeypadTextClear: {
    color: colors.error,
  },
  pinCancelButton: {
    marginTop: spacing.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  pinCancelText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    color: colors.textSecondary,
  },
});
