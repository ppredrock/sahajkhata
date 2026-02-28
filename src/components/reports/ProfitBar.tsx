/**
 * ProfitBar - Horizontal bar visualisation for financial metrics
 *
 * Shows a label on the left, a formatted rupee amount on the right,
 * and an animated horizontal bar below that fills proportionally
 * relative to a maxValue. No chart library required.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/src/theme/colors';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { formatRupee } from '@/src/utils/currency';

interface ProfitBarProps {
  /** Label shown on the left (e.g., "Total Sales") */
  label: string;
  /** The numeric value this bar represents */
  value: number;
  /** The maximum value for 100% width reference */
  maxValue: number;
  /** Bar fill colour */
  color: string;
}

export function ProfitBar({ label, value, maxValue, color }: ProfitBarProps) {
  const animatedWidth = useRef(new Animated.Value(0)).current;

  const percentage = maxValue > 0 ? Math.min((value / maxValue) * 100, 100) : 0;

  useEffect(() => {
    Animated.timing(animatedWidth, {
      toValue: percentage,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [percentage, animatedWidth]);

  const barWidth = animatedWidth.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, { color }]}>{formatRupee(value)}</Text>
      </View>
      <View style={styles.barTrack}>
        <Animated.View
          style={[
            styles.barFill,
            { width: barWidth, backgroundColor: color },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  label: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
  },
  value: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
  },
  barTrack: {
    height: 8,
    backgroundColor: colors.muted,
    borderRadius: borderRadius.xs,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: borderRadius.xs,
  },
});

export default ProfitBar;
