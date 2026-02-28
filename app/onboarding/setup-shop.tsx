/**
 * Onboarding - Shop Setup Screen
 *
 * Step 2 of onboarding: Collects shop name and owner name.
 * Big, clear inputs with large text for easy readability.
 * Next button is disabled until shop name is filled.
 */

import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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

export default function SetupShopScreen() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const language = useSettingsStore((s) => s.language);
  const setShopName = useSettingsStore((s) => s.setShopName);
  const setOwnerName = useSettingsStore((s) => s.setOwnerName);

  const [shopNameInput, setShopNameInput] = useState('');
  const [ownerNameInput, setOwnerNameInput] = useState('');

  const canProceed = shopNameInput.trim().length > 0;

  const handleNext = () => {
    setShopName(shopNameInput.trim());
    setOwnerName(ownerNameInput.trim());
    router.push('/onboarding/setup-galla');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Step Indicator */}
          <View style={styles.stepContainer}>
            <Text style={styles.stepText}>
              {t('step', { current: 2, total: 4 })}
            </Text>
            <View style={styles.stepDots}>
              <View style={styles.stepDotCompleted} />
              <View style={styles.stepDotActive} />
              <View style={styles.stepDotInactive} />
              <View style={styles.stepDotInactive} />
            </View>
          </View>

          {/* Header */}
          <View style={styles.headerSection}>
            <MaterialCommunityIcons
              name="store"
              size={48}
              color={colors.primary}
            />
            <Text style={styles.headerTitle}>{t('whatsYourShop')}</Text>
          </View>

          {/* Shop Name Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t('shopName')}</Text>
            <TextInput
              style={styles.textInput}
              value={shopNameInput}
              onChangeText={setShopNameInput}
              placeholder={
                language === 'hi'
                  ? 'जैसे: शर्मा जनरल स्टोर'
                  : 'e.g. Sharma General Store'
              }
              placeholderTextColor={colors.textMuted}
              autoFocus
              returnKeyType="next"
              accessibilityLabel={t('shopName')}
            />
          </View>

          {/* Owner Name Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t('ownerName')}</Text>
            <TextInput
              style={styles.textInput}
              value={ownerNameInput}
              onChangeText={setOwnerNameInput}
              placeholder={
                language === 'hi'
                  ? 'जैसे: राजेश शर्मा'
                  : 'e.g. Rajesh Sharma'
              }
              placeholderTextColor={colors.textMuted}
              returnKeyType="done"
              accessibilityLabel={t('ownerName')}
            />
          </View>
        </ScrollView>

        {/* Bottom Button */}
        <View style={styles.bottomBar}>
          <BigButton
            title={t('next')}
            onPress={handleNext}
            disabled={!canProceed}
            icon="arrow-right"
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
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
  headerTitle: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h1,
    lineHeight: lineHeight.h1,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  inputGroup: {
    marginBottom: spacing.lg,
  },
  inputLabel: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  textInput: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: 22,
    lineHeight: 30,
    color: colors.text,
    minHeight: 60,
  },
  bottomBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingBottom: spacing.sm,
  },
});
