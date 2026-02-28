/**
 * EmptyState - Empty list placeholder
 *
 * Centered layout with a large muted icon and a message below.
 * Used when a list or section has no data to display.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing } from '@/src/theme/spacing';

interface EmptyStateProps {
  message: string;
  icon?: string;
}

export function EmptyState({
  message,
  icon = 'inbox-outline',
}: EmptyStateProps) {
  return (
    <View style={styles.container} accessibilityLabel={message}>
      <MaterialCommunityIcons
        name={icon as any}
        size={64}
        color={colors.mutedDark}
        style={styles.icon}
      />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  icon: {
    marginBottom: spacing.md,
    opacity: 0.6,
  },
  message: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
});

export default EmptyState;
