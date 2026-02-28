/**
 * Daily Closing Screen - Galla (Cash Book)
 *
 * The end-of-day ritual screen where the shopkeeper:
 *   1. Reviews today's summary (opening, inflow, outflow, expected)
 *   2. Counts cash and enters the actual balance
 *   3. Notes any mismatch and closes the galla
 *
 * If already closed for the day, shows a read-only summary with the
 * verified actual balance.
 *
 * Warm amber/orange header to signal "closing time".
 */

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { useClosingRitual } from '@/src/hooks/useClosingRitual';
import { ClosingSummary } from '@/src/components/closing/ClosingSummary';
import { CashVerificationInput } from '@/src/components/closing/CashVerificationInput';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius, hitSlop } from '@/src/theme/spacing';
import { formatRupee } from '@/src/utils/currency';

export default function DailyClosingScreen() {
  const { t } = useTranslation('galla');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();
  const {
    closingData,
    isTodayOpen,
    isLoading,
    closeGalla,
  } = useClosingRitual();
  const [isClosing, setIsClosing] = useState(false);

  const handleClose = useCallback(
    async (actualBalance: number, note?: string) => {
      if (isClosing) return;
      setIsClosing(true);

      try {
        await closeGalla(actualBalance, note);

        Alert.alert(
          tCommon('done'),
          t('closingSuccess'),
          [
            {
              text: 'OK',
              onPress: () => router.back(),
            },
          ],
        );
      } catch (error) {
        console.error('[DailyClosing] Failed to close galla:', error);
        Alert.alert(
          tCommon('dbError'),
          String(error),
          [{ text: 'OK' }],
        );
      } finally {
        setIsClosing(false);
      }
    },
    [isClosing, closeGalla, t, tCommon, router],
  );

  const handleCancel = useCallback(() => {
    router.back();
  }, [router]);

  // -- Loading state --
  if (isLoading || !closingData) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleCancel}
            hitSlop={hitSlop.large}
            style={styles.backButton}
            accessibilityLabel={tCommon('back')}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons
              name="arrow-left"
              size={24}
              color={colors.white}
            />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>{t('closeGallaTitle')}</Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.warning} />
          <Text style={styles.loadingText}>{tCommon('loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleCancel}
          hitSlop={hitSlop.large}
          style={styles.backButton}
          accessibilityLabel={tCommon('back')}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={colors.white}
          />
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>{t('closeGallaTitle')}</Text>
        </View>

        {/* Spacer to balance the back button */}
        <View style={styles.headerSpacer} />
      </View>

      {/* Closing overlay */}
      {isClosing && (
        <View style={styles.closingOverlay}>
          <ActivityIndicator size="large" color={colors.warning} />
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Day summary card */}
        <ClosingSummary
          openingBalance={closingData.openingBalance}
          totalInflow={closingData.totalInflow}
          totalOutflow={closingData.totalOutflow}
          expectedBalance={closingData.expectedBalance}
          status={closingData.status}
        />

        {/* Conditional content based on open/closed state */}
        {isTodayOpen ? (
          // Not yet closed: show cash verification input
          <CashVerificationInput
            expectedBalance={closingData.expectedBalance}
            onSubmit={handleClose}
            onCancel={handleCancel}
          />
        ) : (
          // Already closed: show verified data
          <View style={styles.closedContainer}>
            <View style={styles.closedIconContainer}>
              <MaterialCommunityIcons
                name="check-circle"
                size={48}
                color={colors.success}
              />
            </View>
            <Text style={styles.closedTitle}>{t('alreadyClosed')}</Text>

            {/* Verified actual balance */}
            {closingData.actualBalance != null && (
              <View style={styles.closedDetailCard}>
                <View style={styles.closedDetailRow}>
                  <Text style={styles.closedDetailLabel}>
                    {t('actualBalance')}
                  </Text>
                  <Text style={styles.closedDetailValue}>
                    {formatRupee(closingData.actualBalance)}
                  </Text>
                </View>

                {/* Mismatch info */}
                {closingData.mismatch != null && closingData.mismatch !== 0 && (
                  <View style={styles.closedDetailRow}>
                    <Text style={styles.closedDetailLabel}>
                      {t('mismatch')}
                    </Text>
                    <Text
                      style={[
                        styles.closedDetailValue,
                        closingData.mismatch > 0
                          ? styles.textGreen
                          : styles.textRed,
                      ]}
                    >
                      {closingData.mismatch > 0 ? '+' : ''}
                      {formatRupee(closingData.mismatch)}
                    </Text>
                  </View>
                )}

                {/* Mismatch note */}
                {closingData.mismatchNote ? (
                  <View style={styles.closedNoteContainer}>
                    <Text style={styles.closedNoteText}>
                      {closingData.mismatchNote}
                    </Text>
                  </View>
                ) : null}
              </View>
            )}

            {/* Back button */}
            <TouchableOpacity
              style={styles.closedBackButton}
              onPress={handleCancel}
              activeOpacity={0.7}
            >
              <Text style={styles.closedBackButtonText}>{tCommon('back')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.warning,
  },
  header: {
    backgroundColor: colors.warning,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.white,
  },
  headerSpacer: {
    width: 36,
  },

  // Loading
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },

  // Scroll
  scrollView: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
    paddingTop: spacing.sm,
  },

  // Closing overlay
  closingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },

  // Already closed state
  closedContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  closedIconContainer: {
    marginBottom: spacing.md,
  },
  closedTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.success,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  closedDetailCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  closedDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  closedDetailLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
  },
  closedDetailValue: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
  },
  closedNoteContainer: {
    backgroundColor: colors.muted,
    borderRadius: borderRadius.sm,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  closedNoteText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  closedBackButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  closedBackButtonText: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.primary,
  },
  textGreen: {
    color: colors.success,
  },
  textRed: {
    color: colors.error,
  },
});
