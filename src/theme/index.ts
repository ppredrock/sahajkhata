/**
 * Sahaj Khata - Theme
 *
 * Central export for all design tokens.
 * Usage: import { theme } from '@/theme';
 */

export { colors } from './colors';
export type { ColorKey, ColorValue } from './colors';

export { fontFamily, fontWeight, fontSize, lineHeight, textStyles } from './typography';
export type { FontSizeKey, TextStyleKey } from './typography';

export { spacing, borderRadius, hitSlop } from './spacing';
export type { SpacingKey, BorderRadiusKey } from './spacing';

// ---- Combined theme object for convenience ----

import { colors } from './colors';
import { fontFamily, fontWeight, fontSize, lineHeight, textStyles } from './typography';
import { spacing, borderRadius, hitSlop } from './spacing';

export const theme = {
  colors,
  fontFamily,
  fontWeight,
  fontSize,
  lineHeight,
  textStyles,
  spacing,
  borderRadius,
  hitSlop,
} as const;

export type Theme = typeof theme;
export default theme;
