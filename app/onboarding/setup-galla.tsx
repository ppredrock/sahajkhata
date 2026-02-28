/**
 * Onboarding - Opening Balance Setup Screen
 *
 * Step 3 of onboarding: Sets the opening cash balance.
 * Uses the AmountInput component for familiar rupee input.
 * Creates a daily_closings entry to record the opening balance.
 */

import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing } from '@/src/theme/spacing';
import { BigButton } from '@/src/components/ui/BigButton';
import { AmountInput } from '@/src/components/ui/AmountInput';
import { db } from '@/src/db/client';
import { dailyClosings } from '@/src/db/schema';
import { getToday } from '@/src/utils/date';

export default function SetupGallaScreen() {
  const router = useRouter();
  const { t } = useTranslation('common');

  const [openingBalance, setOpeningBalance] = useState(0);
  const [saving, setSaving] = useState(false);

  const handleNext = async () => {
    setSaving(true);
    try {
      const today = getToday();
      const now = new Date();
      const id = 'onboarding-' + today + '-' + Date.now();

      // Create a daily_closings entry for today with the opening balance.
      // This establishes the starting point for the cash book.
      await db.insert(dailyClosings).values({
        id,
        date: today,
        openingBalance: openingBalance,
        totalInflow: 0,
        totalOutflow: 0,
        expectedBalance: openingBalance,
        actualBalance: openingBalance,
        mismatch: 0,
        mismatchNote: null,
        closedAt: null,
        status: 'open',
        createdAt: now,
        syncedAt: null,
      });

      router.push('/onboarding/setup-auth');
    } catch (error) {
      // If a record already exists for today (e.g., user went back and re-ran),
      // just continue to the next step.
      console.warn('Could not create opening balance record:', error);
      router.push('/onboarding/setup-auth');
    } finally {
      setSaving(false);
    }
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
              {t('step', { current: 3, total: 4 })}
            </Text>
            <View style={styles.stepDots}>
              <View style={styles.stepDotCompleted} />
              <View style={styles.stepDotCompleted} />
              <View style={styles.stepDotActive} />
              <View style={styles.stepDotInactive} />
            </View>
          </View>

          {/* Header */}
          <View style={styles.headerSection}>
            <MaterialCommunityIcons
              name="cash-register"
              size={48}
              color={colors.primary}
            />
            <Text style={styles.headerTitle}>{t('howMuchCash')}</Text>
          </View>

          {/* Amount Input */}
          <View style={styles.amountSection}>
            <AmountInput
              value={openingBalance}
              onChangeValue={setOpeningBalance}
              autoFocus
            />
          </View>

          {/* Explanation */}
          <View style={styles.hintSection}>
            <MaterialCommunityIcons
              name="information-outline"
              size={20}
              color={colors.textSecondary}
            />
            <Text style={styles.hintText}>{t('openingBalanceHint')}</Text>
          </View>
        </ScrollView>

        {/* Bottom Button */}
        <View style={styles.bottomBar}>
          <BigButton
            title={t('next')}
            onPress={handleNext}
            icon="arrow-right"
            loading={saving}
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
  amountSection: {
    marginBottom: spacing.lg,
  },
  hintSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: 12,
    gap: spacing.sm,
  },
  hintText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
    flex: 1,
  },
  bottomBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingBottom: spacing.sm,
  },
});
