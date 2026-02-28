/**
 * AmountInput - Custom amount input optimized for Indian Rupees
 *
 * Features:
 * - Prominent ₹ symbol on the left
 * - Large 32px font for the amount
 * - Numeric keyboard
 * - Indian number formatting as the user types
 * - Clear button (X) to reset
 * - Border highlight when focused (primary color)
 */

import React, { useState, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius, hitSlop } from '@/src/theme/spacing';

interface AmountInputProps {
  value: number;
  onChangeValue: (amount: number) => void;
  label?: string;
  autoFocus?: boolean;
}

/**
 * Format an integer string with Indian grouping for display.
 * "1234567" -> "12,34,567"
 */
function formatIndianGrouping(intStr: string): string {
  if (intStr.length <= 3) {
    return intStr;
  }
  const lastThree = intStr.slice(-3);
  const remaining = intStr.slice(0, -3);
  const pairs: string[] = [];
  for (let i = remaining.length; i > 0; i -= 2) {
    const start = Math.max(0, i - 2);
    pairs.unshift(remaining.slice(start, i));
  }
  return `${pairs.join(',')},${lastThree}`;
}

/**
 * Format a raw numeric string (digits and optional decimal) for display.
 */
function formatDisplayValue(raw: string): string {
  if (!raw || raw === '0') return '';

  const dotIndex = raw.indexOf('.');
  if (dotIndex === -1) {
    return formatIndianGrouping(raw);
  }

  const intPart = raw.slice(0, dotIndex) || '0';
  const decPart = raw.slice(dotIndex + 1);
  return `${formatIndianGrouping(intPart)}.${decPart}`;
}

export function AmountInput({
  value,
  onChangeValue,
  label,
  autoFocus = false,
}: AmountInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  // rawText holds the user's typed digits (no commas, no ₹)
  const [rawText, setRawText] = useState(value > 0 ? String(value) : '');
  const inputRef = useRef<TextInput>(null);

  const handleChangeText = useCallback(
    (text: string) => {
      // Strip everything except digits and a single decimal point
      let cleaned = text.replace(/[^0-9.]/g, '');

      // Allow only one decimal point
      const parts = cleaned.split('.');
      if (parts.length > 2) {
        cleaned = parts[0] + '.' + parts.slice(1).join('');
      }

      // Limit to 2 decimal places
      if (parts.length === 2 && parts[1].length > 2) {
        cleaned = parts[0] + '.' + parts[1].slice(0, 2);
      }

      // Remove leading zeros (but keep "0." for decimal entry)
      if (cleaned.length > 1 && cleaned[0] === '0' && cleaned[1] !== '.') {
        cleaned = cleaned.replace(/^0+/, '') || '0';
      }

      setRawText(cleaned);

      const parsed = parseFloat(cleaned);
      onChangeValue(Number.isFinite(parsed) ? parsed : 0);
    },
    [onChangeValue],
  );

  const handleClear = useCallback(() => {
    setRawText('');
    onChangeValue(0);
    inputRef.current?.focus();
  }, [onChangeValue]);

  const displayValue = formatDisplayValue(rawText);

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.container,
          isFocused && styles.containerFocused,
        ]}
      >
        <Text style={styles.rupeeSymbol}>{'\u20B9'}</Text>
        <TextInput
          ref={inputRef}
          style={styles.input}
          value={displayValue}
          onChangeText={handleChangeText}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor={colors.textMuted}
          autoFocus={autoFocus}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          selectionColor={colors.primary}
          accessibilityLabel={label || 'Amount'}
          accessibilityHint="Enter amount in rupees"
        />
        {rawText.length > 0 ? (
          <TouchableOpacity
            onPress={handleClear}
            hitSlop={hitSlop.large}
            style={styles.clearButton}
            accessibilityLabel="Clear amount"
            accessibilityRole="button"
          >
            <MaterialCommunityIcons
              name="close-circle"
              size={22}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 64,
  },
  containerFocused: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  rupeeSymbol: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.amount,
    lineHeight: lineHeight.amount,
    color: colors.text,
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.amount,
    lineHeight: lineHeight.amount,
    color: colors.text,
    padding: 0,
    margin: 0,
  },
  clearButton: {
    marginLeft: spacing.sm,
    padding: spacing.xs,
  },
});

export default AmountInput;
