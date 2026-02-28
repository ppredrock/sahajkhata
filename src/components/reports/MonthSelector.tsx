/**
 * MonthSelector - Navigate between months
 *
 * Displays the current month name in bilingual format (e.g., "February 2026")
 * with left/right arrow navigation. The right arrow is disabled when the
 * current selection equals the present month.
 */

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { format, parseISO, addMonths, subMonths } from 'date-fns';
import { colors } from '@/src/theme/colors';
import { spacing, borderRadius, hitSlop } from '@/src/theme/spacing';
import {
  fontFamily,
  fontWeight,
  fontSize,
  lineHeight,
} from '@/src/theme/typography';

interface MonthSelectorProps {
  /** Currently selected month as YYYY-MM */
  currentMonth: string;
  /** Called when the user navigates to a different month */
  onMonthChange: (month: string) => void;
}

// Bilingual month names: English / Hindi
const MONTH_NAMES_BI: Record<number, { en: string; hi: string }> = {
  0: { en: 'January', hi: 'जनवरी' },
  1: { en: 'February', hi: 'फरवरी' },
  2: { en: 'March', hi: 'मार्च' },
  3: { en: 'April', hi: 'अप्रैल' },
  4: { en: 'May', hi: 'मई' },
  5: { en: 'June', hi: 'जून' },
  6: { en: 'July', hi: 'जुलाई' },
  7: { en: 'August', hi: 'अगस्त' },
  8: { en: 'September', hi: 'सितंबर' },
  9: { en: 'October', hi: 'अक्टूबर' },
  10: { en: 'November', hi: 'नवंबर' },
  11: { en: 'December', hi: 'दिसंबर' },
};

/**
 * Get bilingual month label from a YYYY-MM string.
 * Returns format: "February 2026 / फरवरी 2026"
 */
function getMonthLabel(yearMonth: string): string {
  const date = parseISO(`${yearMonth}-01`);
  const monthIndex = date.getMonth();
  const year = date.getFullYear();
  const names = MONTH_NAMES_BI[monthIndex];

  return `${names.en} ${year}\n${names.hi} ${year}`;
}

/**
 * Get YYYY-MM for the present calendar month.
 */
function getCurrentYearMonth(): string {
  return format(new Date(), 'yyyy-MM');
}

export function MonthSelector({
  currentMonth,
  onMonthChange,
}: MonthSelectorProps) {
  const currentCalendarMonth = getCurrentYearMonth();
  const isAtPresent = currentMonth >= currentCalendarMonth;

  const handlePrevious = () => {
    const date = parseISO(`${currentMonth}-01`);
    const prev = subMonths(date, 1);
    onMonthChange(format(prev, 'yyyy-MM'));
  };

  const handleNext = () => {
    if (isAtPresent) return;
    const date = parseISO(`${currentMonth}-01`);
    const next = addMonths(date, 1);
    onMonthChange(format(next, 'yyyy-MM'));
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={handlePrevious}
        hitSlop={hitSlop.large}
        style={styles.arrowButton}
        accessibilityLabel="Previous month"
        accessibilityRole="button"
      >
        <MaterialCommunityIcons
          name="chevron-left"
          size={28}
          color={colors.textOnPrimary}
        />
      </TouchableOpacity>

      <View style={styles.labelContainer}>
        <Text style={styles.monthLabel}>{getMonthLabel(currentMonth)}</Text>
      </View>

      <TouchableOpacity
        onPress={handleNext}
        hitSlop={hitSlop.large}
        style={[styles.arrowButton, isAtPresent && styles.arrowDisabled]}
        disabled={isAtPresent}
        accessibilityLabel="Next month"
        accessibilityRole="button"
        accessibilityState={{ disabled: isAtPresent }}
      >
        <MaterialCommunityIcons
          name="chevron-right"
          size={28}
          color={
            isAtPresent
              ? 'rgba(255, 255, 255, 0.3)'
              : colors.textOnPrimary
          }
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  arrowButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.full,
  },
  arrowDisabled: {
    opacity: 0.4,
  },
  labelContainer: {
    flex: 1,
    alignItems: 'center',
  },
  monthLabel: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textOnPrimary,
    textAlign: 'center',
  },
});

export default MonthSelector;
