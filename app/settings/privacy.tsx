/**
 * Privacy & Security Settings Screen
 *
 * Allows users to configure:
 * - Fingerprint Lock (biometric)
 * - PIN Lock (with PIN setup flow)
 * - Calculator Mode (decoy)
 * - Hide Balances / Show Totals Only
 * - Lock timeout selector
 * - Change PIN option
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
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
import { useAuthStore } from '@/src/stores/useAuthStore';
import { useBiometricAuth } from '@/src/hooks/useBiometricAuth';
import {
  setPIN as setStoredPIN,
  hasPIN as checkHasPIN,
  removePIN,
  isBiometricAvailable as checkBiometricAvailable,
} from '@/src/services/authService';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const TIMEOUT_OPTIONS = [
  { label: '15 seconds', labelHi: '15 सेकंड', value: 15_000 },
  { label: '30 seconds', labelHi: '30 सेकंड', value: 30_000 },
  { label: '1 minute', labelHi: '1 मिनट', value: 60_000 },
  { label: '5 minutes', labelHi: '5 मिनट', value: 300_000 },
  { label: 'Never', labelHi: 'कभी नहीं', value: 0 },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function PrivacySettingsScreen() {
  const router = useRouter();
  const { t } = useTranslation('settings');
  const { t: tc } = useTranslation('common');

  const language = useSettingsStore((s) => s.language);
  const biometricEnabled = useSettingsStore((s) => s.biometricEnabled);
  const pinEnabled = useSettingsStore((s) => s.pinEnabled);
  const calculatorDecoyEnabled = useSettingsStore((s) => s.calculatorDecoyEnabled);
  const privacyMode = useSettingsStore((s) => s.privacyMode);

  const setBiometricEnabled = useSettingsStore((s) => s.setBiometricEnabled);
  const setPinEnabled = useSettingsStore((s) => s.setPinEnabled);
  const setCalculatorDecoyEnabled = useSettingsStore((s) => s.setCalculatorDecoyEnabled);
  const setPrivacyMode = useSettingsStore((s) => s.setPrivacyMode);

  const lockTimeoutMs = useAuthStore((s) => s.lockTimeoutMs);
  const setLockTimeoutMs = useAuthStore((s) => s.setLockTimeoutMs);

  const { isBiometricAvailable } = useBiometricAuth();

  const [hasPinSet, setHasPinSet] = useState(false);
  const [showTimeoutPicker, setShowTimeoutPicker] = useState(false);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinStep, setPinStep] = useState<'enter' | 'confirm'>('enter');

  useEffect(() => {
    checkHasPIN().then(setHasPinSet);
  }, []);

  // --------------------------------------------------
  // Biometric toggle
  // --------------------------------------------------

  const handleBiometricToggle = useCallback(
    async (value: boolean) => {
      if (value && !isBiometricAvailable) {
        Alert.alert(
          'Biometric Not Available',
          'Your device does not support biometric authentication or it is not set up.',
        );
        return;
      }
      setBiometricEnabled(value);
    },
    [isBiometricAvailable, setBiometricEnabled],
  );

  // --------------------------------------------------
  // PIN toggle & setup
  // --------------------------------------------------

  const handlePinToggle = useCallback(
    async (value: boolean) => {
      if (value) {
        // Enable - need to set up PIN
        setShowPinSetup(true);
        setPinStep('enter');
        setPinInput('');
        setPinConfirm('');
      } else {
        // Disable - remove PIN
        Alert.alert(
          'Disable PIN Lock',
          'Are you sure you want to remove your PIN?',
          [
            { text: tc('cancel'), style: 'cancel' },
            {
              text: tc('confirm'),
              style: 'destructive',
              onPress: async () => {
                await removePIN();
                setPinEnabled(false);
                setHasPinSet(false);
                // Also disable calculator mode if PIN is removed
                setCalculatorDecoyEnabled(false);
              },
            },
          ],
        );
      }
    },
    [setPinEnabled, setCalculatorDecoyEnabled, tc],
  );

  const handlePinSetupSubmit = useCallback(async () => {
    if (pinStep === 'enter') {
      if (pinInput.length < 4 || pinInput.length > 6) {
        Alert.alert('Invalid PIN', 'PIN must be 4-6 digits.');
        return;
      }
      setPinStep('confirm');
      setPinConfirm('');
    } else {
      if (pinConfirm !== pinInput) {
        Alert.alert('PIN Mismatch', 'The PINs do not match. Please try again.');
        setPinStep('enter');
        setPinInput('');
        setPinConfirm('');
        return;
      }
      await setStoredPIN(pinInput);
      setPinEnabled(true);
      setHasPinSet(true);
      setShowPinSetup(false);
      setPinInput('');
      setPinConfirm('');
    }
  }, [pinStep, pinInput, pinConfirm, setPinEnabled]);

  const handleChangePIN = useCallback(() => {
    setShowPinSetup(true);
    setPinStep('enter');
    setPinInput('');
    setPinConfirm('');
  }, []);

  // --------------------------------------------------
  // Calculator mode toggle
  // --------------------------------------------------

  const handleCalculatorToggle = useCallback(
    (value: boolean) => {
      if (value && !hasPinSet) {
        Alert.alert(
          'PIN Required',
          'Please set up a PIN first before enabling Calculator Mode.',
        );
        return;
      }
      setCalculatorDecoyEnabled(value);
    },
    [hasPinSet, setCalculatorDecoyEnabled],
  );

  // --------------------------------------------------
  // Privacy mode toggles
  // --------------------------------------------------

  const handleHideBalancesToggle = useCallback(
    (value: boolean) => {
      if (value) {
        setPrivacyMode('hide_balances');
      } else {
        setPrivacyMode('normal');
      }
    },
    [setPrivacyMode],
  );

  const handleTotalsOnlyToggle = useCallback(
    (value: boolean) => {
      if (value) {
        setPrivacyMode('totals_only');
      } else {
        setPrivacyMode('normal');
      }
    },
    [setPrivacyMode],
  );

  // --------------------------------------------------
  // Timeout
  // --------------------------------------------------

  const currentTimeout = TIMEOUT_OPTIONS.find((o) => o.value === lockTimeoutMs) ?? TIMEOUT_OPTIONS[1];

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityLabel={tc('back')}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={colors.text}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('privacy')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Security Section */}
        <Text style={styles.sectionTitle}>
          {language === 'hi' ? 'सुरक्षा' : 'Security'}
        </Text>
        <View style={styles.card}>
          {/* Fingerprint Lock */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <MaterialCommunityIcons
                name="fingerprint"
                size={22}
                color={colors.primary}
                style={styles.settingIcon}
              />
              <View>
                <Text style={styles.settingLabel}>{t('biometricLock')}</Text>
                <Text style={styles.settingDescription}>
                  {language === 'hi'
                    ? 'ऐप खोलने के लिए फिंगरप्रिंट'
                    : 'Use fingerprint to unlock app'}
                </Text>
              </View>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={handleBiometricToggle}
              trackColor={{ false: colors.mutedDark, true: colors.primaryLight }}
              thumbColor={biometricEnabled ? colors.primary : colors.muted}
            />
          </View>

          <View style={styles.divider} />

          {/* PIN Lock */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <MaterialCommunityIcons
                name="lock-outline"
                size={22}
                color={colors.primary}
                style={styles.settingIcon}
              />
              <View>
                <Text style={styles.settingLabel}>{t('pinLock')}</Text>
                <Text style={styles.settingDescription}>
                  {language === 'hi'
                    ? '4-6 अंकों का पिन सेट करें'
                    : 'Set a 4-6 digit PIN'}
                </Text>
              </View>
            </View>
            <Switch
              value={pinEnabled}
              onValueChange={handlePinToggle}
              trackColor={{ false: colors.mutedDark, true: colors.primaryLight }}
              thumbColor={pinEnabled ? colors.primary : colors.muted}
            />
          </View>

          {/* Change PIN (only shown if PIN is set) */}
          {pinEnabled && hasPinSet && (
            <>
              <View style={styles.divider} />
              <TouchableOpacity
                style={styles.settingRow}
                onPress={handleChangePIN}
                activeOpacity={0.6}
              >
                <View style={styles.settingInfo}>
                  <MaterialCommunityIcons
                    name="lock-reset"
                    size={22}
                    color={colors.secondary}
                    style={styles.settingIcon}
                  />
                  <Text style={styles.settingLabel}>
                    {language === 'hi' ? 'पिन बदलें' : 'Change PIN'}
                  </Text>
                </View>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={22}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            </>
          )}

          <View style={styles.divider} />

          {/* Calculator Mode */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <MaterialCommunityIcons
                name="calculator-variant"
                size={22}
                color={colors.primary}
                style={styles.settingIcon}
              />
              <View>
                <Text style={styles.settingLabel}>{t('calculatorMode')}</Text>
                <Text style={styles.settingDescription}>
                  {language === 'hi'
                    ? 'कैलकुलेटर के पीछे ऐप छुपाएं'
                    : 'Hide app behind a calculator'}
                </Text>
              </View>
            </View>
            <Switch
              value={calculatorDecoyEnabled}
              onValueChange={handleCalculatorToggle}
              trackColor={{ false: colors.mutedDark, true: colors.primaryLight }}
              thumbColor={calculatorDecoyEnabled ? colors.primary : colors.muted}
            />
          </View>

          <View style={styles.divider} />

          {/* Lock Timeout */}
          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => setShowTimeoutPicker(!showTimeoutPicker)}
            activeOpacity={0.6}
          >
            <View style={styles.settingInfo}>
              <MaterialCommunityIcons
                name="timer-outline"
                size={22}
                color={colors.primary}
                style={styles.settingIcon}
              />
              <View>
                <Text style={styles.settingLabel}>
                  {language === 'hi' ? 'लॉक टाइमआउट' : 'Lock Timeout'}
                </Text>
                <Text style={styles.settingDescription}>
                  {language === 'hi' ? currentTimeout.labelHi : currentTimeout.label}
                </Text>
              </View>
            </View>
            <MaterialCommunityIcons
              name={showTimeoutPicker ? 'chevron-up' : 'chevron-down'}
              size={22}
              color={colors.textMuted}
            />
          </TouchableOpacity>

          {/* Timeout Options (expandable) */}
          {showTimeoutPicker && (
            <View style={styles.timeoutOptions}>
              {TIMEOUT_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.timeoutOption,
                    option.value === lockTimeoutMs && styles.timeoutOptionActive,
                  ]}
                  onPress={() => {
                    setLockTimeoutMs(option.value);
                    setShowTimeoutPicker(false);
                  }}
                  activeOpacity={0.6}
                >
                  <Text
                    style={[
                      styles.timeoutOptionText,
                      option.value === lockTimeoutMs && styles.timeoutOptionTextActive,
                    ]}
                  >
                    {language === 'hi' ? option.labelHi : option.label}
                  </Text>
                  {option.value === lockTimeoutMs && (
                    <MaterialCommunityIcons
                      name="check"
                      size={18}
                      color={colors.primary}
                    />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Privacy Section */}
        <Text style={styles.sectionTitle}>
          {language === 'hi' ? 'प्राइवेसी' : 'Privacy'}
        </Text>
        <View style={styles.card}>
          {/* Hide Balances */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <MaterialCommunityIcons
                name="eye-off-outline"
                size={22}
                color={colors.primary}
                style={styles.settingIcon}
              />
              <View>
                <Text style={styles.settingLabel}>{t('hideBalances')}</Text>
                <Text style={styles.settingDescription}>
                  {language === 'hi'
                    ? 'सभी रकम छुपाएं'
                    : 'Hide all amounts'}
                </Text>
              </View>
            </View>
            <Switch
              value={privacyMode === 'hide_balances'}
              onValueChange={handleHideBalancesToggle}
              trackColor={{ false: colors.mutedDark, true: colors.primaryLight }}
              thumbColor={privacyMode === 'hide_balances' ? colors.primary : colors.muted}
            />
          </View>

          <View style={styles.divider} />

          {/* Totals Only */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <MaterialCommunityIcons
                name="sigma"
                size={22}
                color={colors.primary}
                style={styles.settingIcon}
              />
              <View>
                <Text style={styles.settingLabel}>{t('totalsOnly')}</Text>
                <Text style={styles.settingDescription}>
                  {language === 'hi'
                    ? 'सिर्फ कुल रकम दिखाएं'
                    : 'Only show total amounts'}
                </Text>
              </View>
            </View>
            <Switch
              value={privacyMode === 'totals_only'}
              onValueChange={handleTotalsOnlyToggle}
              trackColor={{ false: colors.mutedDark, true: colors.primaryLight }}
              thumbColor={privacyMode === 'totals_only' ? colors.primary : colors.muted}
            />
          </View>
        </View>

        {/* PIN Setup Modal-like inline section */}
        {showPinSetup && (
          <View style={styles.pinSetupCard}>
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

            {/* PIN dots display */}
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

            {/* Inline keypad for PIN setup */}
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
                      onPress={() => {
                        if (key === 'C') {
                          if (pinStep === 'enter') {
                            setPinInput('');
                          } else {
                            setPinConfirm('');
                          }
                        } else if (key === 'OK') {
                          handlePinSetupSubmit();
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
                      }}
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

            <TouchableOpacity
              onPress={() => {
                setShowPinSetup(false);
                setPinInput('');
                setPinConfirm('');
              }}
              style={styles.pinCancelButton}
              activeOpacity={0.6}
            >
              <Text style={styles.pinCancelText}>{tc('cancel')}</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
  },
  headerSpacer: {
    width: 40,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
  },
  sectionTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.md,
  },
  settingIcon: {
    marginRight: spacing.md,
  },
  settingLabel: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  settingDescription: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: 38,
  },
  timeoutOptions: {
    paddingLeft: 38,
    paddingBottom: spacing.sm,
  },
  timeoutOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    marginBottom: 2,
  },
  timeoutOptionActive: {
    backgroundColor: colors.primaryLight,
  },
  timeoutOptionText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
  },
  timeoutOptionTextActive: {
    color: colors.primary,
    fontWeight: fontWeight.medium,
  },
  pinSetupCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginTop: spacing.lg,
    alignItems: 'center',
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
    width: 14,
    height: 14,
    borderRadius: 7,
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
    maxWidth: 240,
  },
  pinKeypadRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  pinKeypadButton: {
    width: 64,
    height: 48,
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
    fontSize: fontSize.body,
    color: colors.text,
  },
  pinKeypadTextOk: {
    color: colors.textOnPrimary,
  },
  pinKeypadTextClear: {
    color: colors.error,
  },
  pinCancelButton: {
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  pinCancelText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    color: colors.textSecondary,
  },
  bottomSpacer: {
    height: spacing.xxl,
  },
});
