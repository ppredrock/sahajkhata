/**
 * MismatchAlert - Cash mismatch warning banner
 *
 * Shown when the actual cash count differs from the expected balance
 * during daily closing. Displays a yellow/warning colored banner with:
 *   "Expected Rs XX,XXX but counted Rs YY,YYY (Difference: Rs ZZZ)"
 *
 * Only renders when mismatch is non-null and non-zero.
 * Dismissible via an X button.
 * All text is bilingual via useTranslation.
 */

import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius, hitSlop } from '@/src/theme/spacing';
import { formatRupee } from '@/src/utils/currency';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface MismatchAlertProps {
  /** The balance the system expects based on opening + inflows - outflows */
  expectedBalance: number;
  /** The actual cash counted by the user (optional) */
  actualBalance?: number;
  /** Pre-calculated mismatch value (optional; computed from expected - actual if not provided) */
  mismatch?: number;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function MismatchAlert({
  expectedBalance,
  actualBalance,
  mismatch: mismatchProp,
}: MismatchAlertProps) {
  const { t } = useTranslation('galla');
  const [isDismissed, setIsDismissed] = useState(false);

  const handleDismiss = useCallback(() => {
    setIsDismissed(true);
  }, []);

  // Calculate mismatch: use the prop if provided, otherwise compute
  const computedMismatch =
    mismatchProp !== undefined && mismatchProp !== null
      ? mismatchProp
      : actualBalance !== undefined && actualBalance !== null
        ? expectedBalance - actualBalance
        : null;

  // Do not render if dismissed, or if there is no mismatch, or mismatch is zero
  if (isDismissed || computedMismatch === null || computedMismatch === 0) {
    return null;
  }

  return (
    <View style={styles.banner}>
      {/* Warning icon */}
      <MaterialCommunityIcons
        name="alert-outline"
        size={22}
        color={colors.warning}
        style={styles.icon}
      />

      {/* Text content */}
      <View style={styles.textContainer}>
        <Text style={styles.messageText}>
          {t('mismatchAlert', {
            expected: formatRupee(expectedBalance),
            actual: formatRupee(actualBalance ?? expectedBalance - computedMismatch),
          })}
        </Text>
        <Text style={styles.differenceText}>
          {t('mismatchDifference', {
            difference: formatRupee(Math.abs(computedMismatch)),
          })}
        </Text>
      </View>

      {/* Dismiss button */}
      <TouchableOpacity
        onPress={handleDismiss}
        hitSlop={hitSlop.large}
        accessibilityLabel="Dismiss"
        accessibilityRole="button"
        style={styles.dismissButton}
      >
        <MaterialCommunityIcons
          name="close"
          size={18}
          color={colors.warning}
        />
      </TouchableOpacity>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.warningLight,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.warning,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  icon: {
    marginRight: spacing.sm + 2,
    marginTop: 1,
  },
  textContainer: {
    flex: 1,
  },
  messageText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.text,
  },
  differenceText: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.warning,
    marginTop: spacing.xs,
  },
  dismissButton: {
    marginLeft: spacing.sm,
    padding: spacing.xs,
  },
});

export default MismatchAlert;
