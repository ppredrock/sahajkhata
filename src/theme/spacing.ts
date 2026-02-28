/**
 * Sahaj Khata - Spacing & Layout
 *
 * Consistent spacing scale and border radius values
 * used throughout the app for padding, margin, and gaps.
 */

export const spacing = {
  /** 4px - tight inner padding, icon gaps */
  xs: 4,
  /** 8px - compact spacing, small gaps */
  sm: 8,
  /** 16px - standard padding and margin */
  md: 16,
  /** 24px - section spacing */
  lg: 24,
  /** 32px - large section gaps */
  xl: 32,
  /** 48px - major layout spacing */
  xxl: 48,
} as const;

export const borderRadius = {
  /** 4px - subtle rounding (tags, chips) */
  xs: 4,
  /** 8px - buttons, input fields */
  sm: 8,
  /** 12px - cards */
  md: 12,
  /** 16px - modals, bottom sheets */
  lg: 16,
  /** 24px - large rounded containers */
  xl: 24,
  /** Fully round (pills, avatar circles) */
  full: 9999,
} as const;

export const hitSlop = {
  /** Standard touchable hit area expansion */
  default: { top: 8, right: 8, bottom: 8, left: 8 },
  /** Larger hit area for small icons */
  large: { top: 12, right: 12, bottom: 12, left: 12 },
} as const;

export type SpacingKey = keyof typeof spacing;
export type BorderRadiusKey = keyof typeof borderRadius;
