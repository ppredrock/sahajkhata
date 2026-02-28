/**
 * GallaBalanceHeader - Balance display card for the Galla screen
 *
 * Shows at the top of the Cash Book:
 * - Opening balance (smaller text)
 * - Running/current balance (large, bold, white)
 * - Today's inflow (green arrow up) and outflow (red arrow down)
 * - Eye icon to toggle balance visibility for privacy
 * - All labels use i18n for bilingual support (English/Hindi)
 *
 * Uses a solid primary color background since expo-linear-gradient
 * is not installed. Can be upgraded to gradient later.
 */

import React, { useState, useCallback } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius, hitSlop } from '@/src/theme/spacing';
import { formatRupee } from '@/src/utils/currency';

interface GallaBalanceHeaderProps {
  openingBalance: number;
  runningBalance: number;
  todayInflow: number;
  todayOutflow: number;
  isLoading: boolean;
  onHideBalance?: () => void;
}

const HIDDEN_AMOUNT = '\u2022\u2022\u2022\u2022\u2022'; // "•••••"

export function GallaBalanceHeader({
  openingBalance,
  runningBalance,
  todayInflow,
  todayOutflow,
  isLoading,
  onHideBalance,
}: GallaBalanceHeaderProps) {
  const { t } = useTranslation('galla');
  const [isBalanceVisible, setIsBalanceVisible] = useState(true);

  const toggleVisibility = useCallback(() => {
    setIsBalanceVisible((prev) => !prev);
    onHideBalance?.();
  }, [onHideBalance]);

  const displayAmount = (amount: number) =>
    isBalanceVisible ? formatRupee(amount) : HIDDEN_AMOUNT;

  if (isLoading) {
    return (
      <View style={[styles.card, styles.loadingCard]}>
        <ActivityIndicator size="large" color={colors.textOnPrimary} />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      {/* Top row: Opening balance + Eye toggle */}
      <View style={styles.topRow}>
        <Text style={styles.openingLabel}>
          {t('openingBalance')}: {displayAmount(openingBalance)}
        </Text>
        <TouchableOpacity
          onPress={toggleVisibility}
          hitSlop={hitSlop.large}
          accessibilityLabel={isBalanceVisible ? 'Hide balance' : 'Show balance'}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons
            name={isBalanceVisible ? 'eye-outline' : 'eye-off-outline'}
            size={22}
            color={colors.textOnPrimary}
          />
        </TouchableOpacity>
      </View>

      {/* Running balance - big display */}
      <Text style={styles.runningBalanceLabel}>{t('runningBalance')}</Text>
      <Text style={styles.runningBalance}>{displayAmount(runningBalance)}</Text>

      {/* Inflow / Outflow row */}
      <View style={styles.flowRow}>
        <View style={styles.flowItem}>
          <View style={styles.flowIconContainer}>
            <MaterialCommunityIcons
              name="arrow-up-bold"
              size={16}
              color={colors.income}
            />
          </View>
          <Text style={styles.flowAmount}>
            {displayAmount(todayInflow)}
          </Text>
        </View>

        <View style={styles.flowDivider} />

        <View style={styles.flowItem}>
          <View style={styles.flowIconContainer}>
            <MaterialCommunityIcons
              name="arrow-down-bold"
              size={16}
              color={colors.expense}
            />
          </View>
          <Text style={styles.flowAmount}>
            {displayAmount(todayOutflow)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  loadingCard: {
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  openingLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  runningBalanceLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: spacing.xs,
  },
  runningBalance: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.amount,
    lineHeight: lineHeight.amount,
    color: colors.textOnPrimary,
    marginBottom: spacing.md,
  },
  flowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.sm + 2, // 10px
    paddingHorizontal: spacing.md,
  },
  flowItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flowIconContainer: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  flowAmount: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textOnPrimary,
  },
  flowDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginHorizontal: spacing.sm,
  },
});

export default GallaBalanceHeader;
