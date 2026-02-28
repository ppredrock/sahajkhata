/**
 * ClosingPrompt - Evening banner prompting the user to close their galla
 *
 * Displays an attention-grabbing amber/orange banner on the Galla screen.
 * Uses a subtle pulse animation to draw the user's eye without being
 * overly intrusive. Only renders when isOpen is true.
 *
 * Bilingual text: "Time to close your Galla!" / "galla band karne ka samay!"
 */

import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';

interface ClosingPromptProps {
  isOpen: boolean;
  onPress: () => void;
}

export function ClosingPrompt({ isOpen, onPress }: ClosingPromptProps) {
  const { t } = useTranslation('galla');
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isOpen) return;

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.02,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
      ]),
    );

    pulse.start();

    return () => {
      pulse.stop();
    };
  }, [isOpen, pulseAnim]);

  if (!isOpen) {
    return null;
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={t('closingReminder')}
    >
      <Animated.View
        style={[
          styles.container,
          { transform: [{ scale: pulseAnim }] },
        ]}
      >
        <View style={styles.iconContainer}>
          <MaterialCommunityIcons
            name="cash-register"
            size={28}
            color={colors.warning}
          />
        </View>
        <View style={styles.textContainer}>
          <Text style={styles.title}>{t('closingReminder')}</Text>
          <Text style={styles.subtitle}>{t('countCash')}</Text>
        </View>
        <MaterialCommunityIcons
          name="chevron-right"
          size={24}
          color={colors.warning}
        />
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warningLight,
    borderWidth: 1.5,
    borderColor: colors.warning,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.warning,
  },
  subtitle: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
});

export default ClosingPrompt;
