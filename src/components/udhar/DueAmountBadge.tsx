/**
 * DueAmountBadge - Pill-shaped badge showing due amount
 *
 * Green background if positive (they owe me).
 * Red background if negative (I owe them).
 * Shows formatted amount with + or - sign.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { formatRupee } from '@/src/utils/currency';

interface DueAmountBadgeProps {
  amount: number;
  size?: 'small' | 'large';
}

export function DueAmountBadge({
  amount,
  size = 'small',
}: DueAmountBadgeProps) {
  const isPositive = amount >= 0;
  const bgColor = isPositive ? colors.successLight : colors.errorLight;
  const textColor = isPositive ? colors.income : colors.expense;
  const prefix = isPositive ? '+' : '';
  const isLarge = size === 'large';

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: bgColor },
        isLarge && styles.badgeLarge,
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: textColor },
          isLarge && styles.textLarge,
        ]}
        numberOfLines={1}
      >
        {prefix}{formatRupee(amount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm + 4, // 12px
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  badgeLarge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  text: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
  },
  textLarge: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
  },
});

export default DueAmountBadge;
