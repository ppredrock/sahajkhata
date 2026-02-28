/**
 * ContactAvatar - Displays the first letter of a contact's name in a colored circle
 *
 * Color is determined by contact type:
 * - supplier: secondary (teal)
 * - customer: primary (saffron)
 * - both: purple
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight } from '@/src/theme/typography';

interface ContactAvatarProps {
  name: string;
  size?: number;
  type?: 'supplier' | 'customer' | 'both';
}

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  supplier: { bg: colors.secondary, text: colors.white },
  customer: { bg: colors.primary, text: colors.white },
  both: { bg: '#7C3AED', text: colors.white }, // purple
};

export function ContactAvatar({
  name,
  size = 40,
  type = 'customer',
}: ContactAvatarProps) {
  const letter = name && name.length > 0 ? name.charAt(0).toUpperCase() : '?';
  const colorSet = TYPE_COLORS[type] || TYPE_COLORS.customer;
  const fontSize = size * 0.44;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colorSet.bg,
        },
      ]}
      accessibilityLabel={`Avatar for ${name}`}
    >
      <Text
        style={[
          styles.letter,
          {
            fontSize,
            lineHeight: fontSize * 1.2,
            color: colorSet.text,
          },
        ]}
      >
        {letter}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
  },
});

export default ContactAvatar;
