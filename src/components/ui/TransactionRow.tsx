/**
 * TransactionRow - A single transaction list item
 *
 * Displays a cash inflow or outflow entry with:
 * - Colored bar on the left (green for inflow, red for outflow)
 * - Category icon
 * - Description/contact name and category label
 * - Amount in green (+) or red (-) with ₹ sign
 * - Pressable with opacity feedback
 * - Subtle divider at the bottom
 */

import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { formatRupee } from '@/src/utils/currency';

interface TransactionRowProps {
  type: 'inflow' | 'outflow';
  amount: number;
  description?: string;
  category?: string;
  contactName?: string;
  time: string;
  onPress?: () => void;
}

/** Map category names to MaterialCommunityIcons */
const CATEGORY_ICONS: Record<string, string> = {
  sale: 'cart-outline',
  purchase: 'package-variant-closed',
  expense: 'cash-minus',
  other: 'dots-horizontal-circle-outline',
};

export function TransactionRow({
  type,
  amount,
  description,
  category,
  contactName,
  time,
  onPress,
}: TransactionRowProps) {
  const isInflow = type === 'inflow';
  const barColor = isInflow ? colors.income : colors.expense;
  const amountColor = isInflow ? colors.income : colors.expense;
  const iconBg = isInflow ? colors.incomeLight : colors.expenseLight;
  const iconName = (category && CATEGORY_ICONS[category.toLowerCase()]) || CATEGORY_ICONS.other;
  const prefix = isInflow ? '+' : '-';
  const primaryLabel = contactName || description || category || '';
  const secondaryLabel = category || '';

  const content = (
    <View style={styles.container}>
      {/* Left colored bar */}
      <View style={[styles.colorBar, { backgroundColor: barColor }]} />

      {/* Category icon */}
      <View style={[styles.iconContainer, { backgroundColor: iconBg }]}>
        <MaterialCommunityIcons
          name={iconName as any}
          size={20}
          color={barColor}
        />
      </View>

      {/* Center: description + category */}
      <View style={styles.center}>
        <Text style={styles.primaryText} numberOfLines={1}>
          {primaryLabel}
        </Text>
        {secondaryLabel && primaryLabel !== secondaryLabel ? (
          <Text style={styles.secondaryText} numberOfLines={1}>
            {secondaryLabel}
          </Text>
        ) : null}
      </View>

      {/* Right: amount + time */}
      <View style={styles.right}>
        <Text style={[styles.amount, { color: amountColor }]} numberOfLines={1}>
          {prefix}{formatRupee(amount)}
        </Text>
        <Text style={styles.time}>{time}</Text>
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.6}
        accessibilityRole="button"
        accessibilityLabel={`${type} of ${formatRupee(amount)} for ${primaryLabel}`}
      >
        {content}
        <View style={styles.divider} />
      </TouchableOpacity>
    );
  }

  return (
    <View>
      {content}
      <View style={styles.divider} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 4, // 12px
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  colorBar: {
    width: 3,
    height: 40,
    borderRadius: borderRadius.full,
    marginRight: spacing.sm + 4, // 12px
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 4, // 12px
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  primaryText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  secondaryText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  amount: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
  },
  time: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: spacing.md + 3 + 12 + 36 + 12, // align with text start
  },
});

export default TransactionRow;
