/**
 * Sahaj Khata - Typography
 *
 * System fonts as default; NotoSans-Devanagari will be loaded via expo-font.
 * The fontFamily values here serve as fallback until custom fonts are ready.
 */

import { Platform } from 'react-native';

const systemFont = Platform.select({
  ios: 'System',
  android: 'Roboto',
  default: 'System',
});

export const fontFamily = {
  /** Regular weight - body text */
  regular: systemFont,
  /** Medium weight - subheadings, labels */
  medium: systemFont,
  /** Semi-bold weight - headings */
  semiBold: systemFont,
  /** Bold weight - large headings, amounts */
  bold: systemFont,
} as const;

export const fontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semiBold: '600' as const,
  bold: '700' as const,
};

export const fontSize = {
  /** Page titles */
  h1: 28,
  /** Section headings */
  h2: 24,
  /** Card titles, sub-sections */
  h3: 20,
  /** Default body text */
  body: 16,
  /** Secondary body text */
  bodySmall: 14,
  /** Labels, timestamps, hints */
  caption: 12,
  /** Large rupee amount display */
  amount: 32,
} as const;

export const lineHeight = {
  h1: 36,
  h2: 32,
  h3: 28,
  body: 24,
  bodySmall: 20,
  caption: 16,
  amount: 40,
} as const;

/** Pre-composed text style presets */
export const textStyles = {
  h1: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h1,
    lineHeight: lineHeight.h1,
  },
  h2: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h2,
    lineHeight: lineHeight.h2,
  },
  h3: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
  },
  body: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
  },
  bodySmall: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
  },
  caption: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
  },
  amount: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.amount,
    lineHeight: lineHeight.amount,
  },
} as const;

export type FontSizeKey = keyof typeof fontSize;
export type TextStyleKey = keyof typeof textStyles;
