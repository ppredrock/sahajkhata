/**
 * ClosingSummary - Day's closing summary card
 *
 * Displays the breakdown of the day's cash position:
 *   Opening Balance (gray)
 *   + Total Inflow (green)
 *   - Total Outflow (red)
 *   = Expected Balance (bold, large)
 *
 * Shows a "CLOSED" badge when the galla has been formally closed.
 * All labels are bilingual (via i18n galla namespace).
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { formatRupee } from '@/src/utils/currency';

interface ClosingSummaryProps {
  openingBalance: number;
  totalInflow: number;
  totalOutflow: number;
  expectedBalance: number;
  status: 'open' | 'closed';
}

export function ClosingSummary({
  openingBalance,
  totalInflow,
  totalOutflow,
  expectedBalance,
  status,
}: ClosingSummaryProps) {
  const { t } = useTranslation('galla');

  return (
    <View style={styles.card}>
      {/* Header with optional CLOSED badge */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('todaysSummary')}</Text>
        {status === 'closed' && (
          <View style={styles.closedBadge}>
            <Text style={styles.closedBadgeText}>{t('closedBadge')}</Text>
          </View>
        )}
      </View>

      {/* Separator */}
      <View style={styles.separator} />

      {/* Opening Balance */}
      <View style={styles.row}>
        <Text style={styles.label}>{t('openingBalance')}</Text>
        <Text style={styles.valueGray}>{formatRupee(openingBalance)}</Text>
      </View>

      {/* Total Inflow */}
      <View style={styles.row}>
        <View style={styles.labelWithSign}>
          <Text style={styles.signGreen}>+</Text>
          <Text style={styles.label}>{t('totalIn')}</Text>
        </View>
        <Text style={styles.valueGreen}>{formatRupee(totalInflow)}</Text>
      </View>

      {/* Total Outflow */}
      <View style={styles.row}>
        <View style={styles.labelWithSign}>
          <Text style={styles.signRed}>-</Text>
          <Text style={styles.label}>{t('totalOut')}</Text>
        </View>
        <Text style={styles.valueRed}>{formatRupee(totalOutflow)}</Text>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Expected Balance */}
      <View style={styles.row}>
        <Text style={styles.expectedLabel}>{t('expectedBalance')}</Text>
        <Text style={styles.expectedValue}>{formatRupee(expectedBalance)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
    // Subtle shadow
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
  },
  closedBadge: {
    backgroundColor: colors.successLight,
    borderRadius: borderRadius.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  closedBadgeText: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.success,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  labelWithSign: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
  },
  signGreen: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.income,
    marginRight: spacing.xs,
    width: 16,
  },
  signRed: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.expense,
    marginRight: spacing.xs,
    width: 16,
  },
  valueGray: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
  },
  valueGreen: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.income,
  },
  valueRed: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.expense,
  },
  divider: {
    height: 1.5,
    backgroundColor: colors.borderDark,
    marginVertical: spacing.sm,
  },
  expectedLabel: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
  },
  expectedValue: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h2,
    lineHeight: lineHeight.h2,
    color: colors.text,
  },
});

export default ClosingSummary;
