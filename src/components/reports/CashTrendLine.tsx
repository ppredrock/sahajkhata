/**
 * CashTrendLine - Minimal cash-in-hand trend visualisation
 *
 * Renders a series of vertical bars (one per day) to depict
 * the daily closing balance trend. Each bar's height is proportional
 * to the balance relative to the monthly min/max range.
 *
 * Shows min and max balance labels. Uses teal theme colours
 * for a positive, trustworthy feel. No chart library required.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/src/theme/colors';
import { spacing, borderRadius } from '@/src/theme/spacing';
import {
  fontFamily,
  fontWeight,
  fontSize,
  lineHeight,
} from '@/src/theme/typography';
import { formatRupeeCompact } from '@/src/utils/currency';

interface CashTrendLineProps {
  data: { date: string; balance: number }[];
}

export function CashTrendLine({ data }: CashTrendLineProps) {
  if (!data || data.length === 0) {
    return null;
  }

  const balances = data.map((d) => d.balance);
  const maxBalance = Math.max(...balances);
  const minBalance = Math.min(...balances);
  const range = maxBalance - minBalance;

  // Chart height in logical pixels
  const CHART_HEIGHT = 120;
  // Minimum bar height so zero-range data still shows something
  const MIN_BAR_HEIGHT = 4;

  /**
   * Calculate bar height for a given balance.
   * When all values are equal (range === 0), bars fill 60% height.
   */
  const getBarHeight = (balance: number): number => {
    if (range === 0) {
      return CHART_HEIGHT * 0.6;
    }
    const normalised = (balance - minBalance) / range;
    return Math.max(normalised * (CHART_HEIGHT - MIN_BAR_HEIGHT) + MIN_BAR_HEIGHT, MIN_BAR_HEIGHT);
  };

  // Determine colour based on trend direction
  const lastBalance = balances[balances.length - 1];
  const firstBalance = balances[0];
  const isPositiveTrend = lastBalance >= firstBalance;
  const barColor = isPositiveTrend ? colors.secondary : colors.warning;
  const barLightColor = isPositiveTrend ? colors.secondaryLight : colors.warningLight;

  return (
    <View style={styles.container}>
      {/* Min/Max labels */}
      <View style={styles.labelsRow}>
        <Text style={styles.rangeLabel}>
          Max: {formatRupeeCompact(maxBalance)}
        </Text>
        <Text style={styles.rangeLabel}>
          Min: {formatRupeeCompact(minBalance)}
        </Text>
      </View>

      {/* Bar chart */}
      <View style={[styles.chartArea, { height: CHART_HEIGHT }]}>
        {data.map((item, index) => {
          const barHeight = getBarHeight(item.balance);
          // Highlight last bar with full colour, others lighter
          const isLast = index === data.length - 1;
          const bgColor = isLast ? barColor : barLightColor;
          const borderTopColor = isLast ? barColor : barColor;

          return (
            <View key={item.date} style={styles.barColumn}>
              <View
                style={[
                  styles.bar,
                  {
                    height: barHeight,
                    backgroundColor: bgColor,
                    borderTopWidth: 2,
                    borderTopColor: borderTopColor,
                  },
                ]}
              />
            </View>
          );
        })}
      </View>

      {/* Date range label */}
      <View style={styles.dateRow}>
        <Text style={styles.dateLabel}>
          {formatDayLabel(data[0].date)}
        </Text>
        <Text style={styles.dateLabel}>
          {formatDayLabel(data[data.length - 1].date)}
        </Text>
      </View>
    </View>
  );
}

/**
 * Extract just the day number from YYYY-MM-DD for compact labelling.
 */
function formatDayLabel(dateStr: string): string {
  const day = parseInt(dateStr.split('-')[2], 10);
  return `${day}`;
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.sm,
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  rangeLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
  },
  chartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 1,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
  },
  bar: {
    width: '100%',
    borderRadius: borderRadius.xs,
    minWidth: 2,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  dateLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
  },
});

export default CashTrendLine;
