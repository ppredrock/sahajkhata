/**
 * VoiceWaveform - Animated audio visualization bars
 *
 * Displays 5 animated bars that pulse at staggered intervals when recording.
 * Uses React Native's Animated API for smooth 60fps animation.
 * Primary color when active, muted when idle.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors } from '@/src/theme/colors';
import { spacing } from '@/src/theme/spacing';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const BAR_COUNT = 5;
const BAR_WIDTH = 4;
const BAR_MIN_HEIGHT = 8;
const BAR_MAX_HEIGHT = 36;
const BAR_GAP = 6;
const CONTAINER_HEIGHT = 48;

/** Stagger offset per bar (ms) -- creates a wave effect */
const STAGGER_DELAY = 120;

/** Duration of one pulse cycle (ms) */
const PULSE_DURATION = 600;

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface VoiceWaveformProps {
  /** Whether the microphone is actively recording */
  isRecording: boolean;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function VoiceWaveform({ isRecording }: VoiceWaveformProps) {
  // Create animated values for each bar's height
  const barAnims = useRef<Animated.Value[]>(
    Array.from({ length: BAR_COUNT }, () => new Animated.Value(BAR_MIN_HEIGHT)),
  ).current;

  // Track animation references for cleanup
  const animationsRef = useRef<Animated.CompositeAnimation[]>([]);

  useEffect(() => {
    if (isRecording) {
      // Start staggered pulse animations for each bar
      const animations = barAnims.map((anim, index) => {
        // Each bar has a different random-ish max height for visual variety
        const maxHeight = BAR_MAX_HEIGHT - (index % 2 === 0 ? 0 : 8);

        const loop = Animated.loop(
          Animated.sequence([
            // Delay for stagger effect
            Animated.delay(index * STAGGER_DELAY),
            // Grow
            Animated.timing(anim, {
              toValue: maxHeight,
              duration: PULSE_DURATION,
              useNativeDriver: false,
            }),
            // Shrink
            Animated.timing(anim, {
              toValue: BAR_MIN_HEIGHT + 4,
              duration: PULSE_DURATION,
              useNativeDriver: false,
            }),
            // Grow again (different height for organic feel)
            Animated.timing(anim, {
              toValue: maxHeight - 6,
              duration: PULSE_DURATION * 0.8,
              useNativeDriver: false,
            }),
            // Shrink back
            Animated.timing(anim, {
              toValue: BAR_MIN_HEIGHT,
              duration: PULSE_DURATION * 0.8,
              useNativeDriver: false,
            }),
          ]),
        );

        loop.start();
        return loop;
      });

      animationsRef.current = animations;

      return () => {
        animations.forEach((a) => a.stop());
      };
    } else {
      // Stop all animations and reset to minimum height
      animationsRef.current.forEach((a) => a.stop());
      animationsRef.current = [];

      barAnims.forEach((anim) => {
        Animated.timing(anim, {
          toValue: BAR_MIN_HEIGHT,
          duration: 300,
          useNativeDriver: false,
        }).start();
      });
    }
  }, [isRecording, barAnims]);

  return (
    <View style={styles.container}>
      {barAnims.map((anim, index) => (
        <Animated.View
          key={index}
          style={[
            styles.bar,
            {
              height: anim,
              backgroundColor: isRecording
                ? colors.primary
                : colors.mutedDark,
            },
          ]}
        />
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: CONTAINER_HEIGHT,
    gap: BAR_GAP,
    paddingVertical: spacing.sm,
  },
  bar: {
    width: BAR_WIDTH,
    borderRadius: BAR_WIDTH / 2,
    minHeight: BAR_MIN_HEIGHT,
  },
});

export default VoiceWaveform;
