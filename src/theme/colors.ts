/**
 * Sahaj Khata - Color Palette
 *
 * Warm, earthy tones inspired by Indian aesthetics.
 * Primary saffron/orange evokes familiarity and trust for shopkeepers.
 */

export const colors = {
  /** Saffron orange - primary brand color */
  primary: '#E8772E',
  /** Darker shade for pressed states */
  primaryDark: '#C65E1A',
  /** Lighter tint for backgrounds */
  primaryLight: '#FFF0E5',

  /** Deep teal - complementary accent */
  secondary: '#2A7B6F',
  secondaryDark: '#1E5C53',
  secondaryLight: '#E0F2EF',

  /** Off-white with warm undertone */
  background: '#FBF7F2',
  /** White card/surface color */
  surface: '#FFFFFF',
  /** Slightly elevated surface */
  surfaceElevated: '#FEFCFA',

  /** Near-black for readability */
  text: '#1C1917',
  /** Secondary text */
  textSecondary: '#78716C',
  /** Disabled / placeholder text */
  textMuted: '#A8A29E',
  /** Text on primary-colored backgrounds */
  textOnPrimary: '#FFFFFF',

  /** Red for errors and validation */
  error: '#DC2626',
  errorLight: '#FEE2E2',

  /** Green for success states */
  success: '#16A34A',
  successLight: '#DCFCE7',

  /** Amber for warnings */
  warning: '#D97706',
  warningLight: '#FEF3C7',

  /** Green for income / jama (credit) */
  income: '#16A34A',
  incomeLight: '#DCFCE7',

  /** Red for expense / naam (debit) */
  expense: '#DC2626',
  expenseLight: '#FEE2E2',

  /** Borders and dividers */
  border: '#E7E5E4',
  borderDark: '#D6D3D1',

  /** Muted/disabled backgrounds */
  muted: '#F5F5F4',
  mutedDark: '#E7E5E4',

  /** Overlay for modals */
  overlay: 'rgba(28, 25, 23, 0.5)',

  /** Pure values */
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
} as const;

export type ColorKey = keyof typeof colors;
export type ColorValue = (typeof colors)[ColorKey];
