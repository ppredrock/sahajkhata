/**
 * GallaDailySummary - Today's summary card for the Galla tab
 *
 * Displays three columns:
 * - Total In (green) - total cash inflow for today
 * - Total Out (red) - total cash outflow for today
 * - Net (blue/default) - net cash position
 *
 * Each column shows the ₹ formatted amount and a label below.
 * Card style with a subtle border.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { formatRupee } from '@/src/utils/currency';

interface GallaDailySummaryProps {
  totalInflow: number;
  totalOutflow: number;
  net: number;
}

export function GallaDailySummary({
  totalInflow,
  totalOutflow,
  net,
}: GallaDailySummaryProps) {
  const { t } = useTranslation('galla');

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{t('todaysSummary')}</Text>

      <View style={styles.columns}>
        {/* Total In */}
        <View style={styles.column}>
          <Text style={[styles.amount, styles.inflowAmount]} numberOfLines={1}>
            {formatRupee(totalInflow)}
          </Text>
          <Text style={styles.label}>{t('totalIn')}</Text>
        </View>

        <View style={styles.divider} />

        {/* Total Out */}
        <View style={styles.column}>
          <Text style={[styles.amount, styles.outflowAmount]} numberOfLines={1}>
            {formatRupee(totalOutflow)}
          </Text>
          <Text style={styles.label}>{t('totalOut')}</Text>
        </View>

        <View style={styles.divider} />

        {/* Net */}
        <View style={styles.column}>
          <Text style={[styles.amount, styles.netAmount]} numberOfLines={1}>
            {formatRupee(net)}
          </Text>
          <Text style={styles.label}>{t('net')}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
  },
  title: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.sm + 4, // 12px
    textAlign: 'center',
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  column: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    width: 1,
    height: 36,
    backgroundColor: colors.border,
  },
  amount: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    marginBottom: spacing.xs,
  },
  inflowAmount: {
    color: colors.income,
  },
  outflowAmount: {
    color: colors.expense,
  },
  netAmount: {
    color: colors.secondary,
  },
  label: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
  },
});

export default GallaDailySummary;
