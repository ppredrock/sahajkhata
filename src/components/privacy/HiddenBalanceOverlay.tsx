/**
 * HiddenBalanceOverlay - Wraps amount displays for privacy mode
 *
 * When hidden, shows "•••••" with a subtle "Tap to reveal" hint.
 * When visible, renders children normally.
 * Uses animated transitions between states.
 */

import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface HiddenBalanceOverlayProps {
  /** The actual amount display to render when visible */
  children: React.ReactNode;
  /** Whether the balance should be hidden */
  isHidden: boolean;
  /** Optional: allow temporary reveal on tap (defaults to true) */
  allowTapReveal?: boolean;
  /** Optional: duration in ms for temporary reveal (defaults to 3000) */
  revealDuration?: number;
  /** Optional: custom placeholder text */
  placeholder?: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function HiddenBalanceOverlay({
  children,
  isHidden,
  allowTapReveal = true,
  revealDuration = 3000,
  placeholder = '₹•••••',
}: HiddenBalanceOverlayProps) {
  const [isTemporarilyRevealed, setIsTemporarilyRevealed] = useState(false);
  const opacity = useSharedValue(1);

  const handleTapReveal = useCallback(() => {
    if (!allowTapReveal || !isHidden) return;

    setIsTemporarilyRevealed(true);
    opacity.value = withTiming(1, { duration: 200 });

    // Auto-hide after revealDuration
    setTimeout(() => {
      setIsTemporarilyRevealed(false);
      opacity.value = withTiming(1, { duration: 200 });
    }, revealDuration);
  }, [allowTapReveal, isHidden, revealDuration, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  // Show children if not hidden or temporarily revealed
  if (!isHidden || isTemporarilyRevealed) {
    return (
      <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)}>
        <Animated.View style={animatedStyle}>{children}</Animated.View>
      </Animated.View>
    );
  }

  // Hidden state
  return (
    <TouchableOpacity
      onPress={handleTapReveal}
      activeOpacity={0.7}
      disabled={!allowTapReveal}
      accessibilityLabel="Balance hidden. Tap to reveal."
      accessibilityRole="button"
    >
      <Animated.View
        entering={FadeIn.duration(200)}
        exiting={FadeOut.duration(200)}
        style={styles.hiddenContainer}
      >
        <Text style={styles.hiddenText}>{placeholder}</Text>
        {allowTapReveal && (
          <Text style={styles.hintText}>Tap to reveal</Text>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  hiddenContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
  },
  hiddenText: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.textMuted,
    letterSpacing: 2,
  },
  hintText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
});

export default HiddenBalanceOverlay;
