/**
 * Sahaj Khata - Currency Utilities
 *
 * Indian numbering system: 1,00,000 (one lakh) not 100,000.
 * Format: ₹1,23,456.78
 */

const RUPEE_SYMBOL = '\u20B9'; // ₹

/**
 * Format a number as Indian Rupees with proper lakh/crore grouping.
 *
 * Examples:
 *   formatRupee(1234)       -> "₹1,234"
 *   formatRupee(123456)     -> "₹1,23,456"
 *   formatRupee(1234567.5)  -> "₹12,34,567.50"
 *   formatRupee(0)          -> "₹0"
 *   formatRupee(-500)       -> "-₹500"
 */
export function formatRupee(amount: number): string {
  if (!Number.isFinite(amount)) {
    return `${RUPEE_SYMBOL}0`;
  }

  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);

  // Split into integer and decimal parts
  const [intPart, decPart] = absAmount.toFixed(2).split('.');

  // Apply Indian grouping: last 3 digits, then groups of 2
  const formatted = applyIndianGrouping(intPart);

  // Only show decimals if they are non-zero
  const hasDecimals = decPart !== '00';
  const result = hasDecimals
    ? `${RUPEE_SYMBOL}${formatted}.${decPart}`
    : `${RUPEE_SYMBOL}${formatted}`;

  return isNegative ? `-${result}` : result;
}

/**
 * Format with forced 2 decimal places (useful for detailed views).
 */
export function formatRupeeExact(amount: number): string {
  if (!Number.isFinite(amount)) {
    return `${RUPEE_SYMBOL}0.00`;
  }

  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);
  const [intPart, decPart] = absAmount.toFixed(2).split('.');
  const formatted = applyIndianGrouping(intPart);
  const result = `${RUPEE_SYMBOL}${formatted}.${decPart}`;

  return isNegative ? `-${result}` : result;
}

/**
 * Apply Indian numbering grouping to an integer string.
 * "1234567" -> "12,34,567"
 */
function applyIndianGrouping(intStr: string): string {
  if (intStr.length <= 3) {
    return intStr;
  }

  // Last 3 digits stay together
  const lastThree = intStr.slice(-3);
  const remaining = intStr.slice(0, -3);

  // Group remaining digits in pairs from the right
  const pairs: string[] = [];
  for (let i = remaining.length; i > 0; i -= 2) {
    const start = Math.max(0, i - 2);
    pairs.unshift(remaining.slice(start, i));
  }

  return `${pairs.join(',')},${lastThree}`;
}

/**
 * Parse a user-entered rupee string back to a number.
 * Strips ₹ symbol, commas, and whitespace.
 *
 * Examples:
 *   parseRupeeInput("₹1,23,456")   -> 123456
 *   parseRupeeInput("1234.50")      -> 1234.5
 *   parseRupeeInput("  ₹ 50 ")     -> 50
 *   parseRupeeInput("")             -> 0
 *   parseRupeeInput("abc")          -> 0
 */
export function parseRupeeInput(text: string): number {
  if (!text || typeof text !== 'string') {
    return 0;
  }

  // Remove ₹ symbol, commas, and whitespace
  const cleaned = text
    .replace(/₹/g, '')
    .replace(/,/g, '')
    .replace(/\s/g, '');

  if (cleaned === '' || cleaned === '-') {
    return 0;
  }

  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Compact format for large amounts.
 *   formatRupeeCompact(1500)      -> "₹1.5K"
 *   formatRupeeCompact(150000)    -> "₹1.5L"
 *   formatRupeeCompact(15000000)  -> "₹1.5Cr"
 */
export function formatRupeeCompact(amount: number): string {
  if (!Number.isFinite(amount)) {
    return `${RUPEE_SYMBOL}0`;
  }

  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (abs >= 1_00_00_000) {
    // Crores (10 million)
    const val = abs / 1_00_00_000;
    return `${sign}${RUPEE_SYMBOL}${trimTrailingZero(val.toFixed(1))}Cr`;
  }

  if (abs >= 1_00_000) {
    // Lakhs (100 thousand)
    const val = abs / 1_00_000;
    return `${sign}${RUPEE_SYMBOL}${trimTrailingZero(val.toFixed(1))}L`;
  }

  if (abs >= 1_000) {
    // Thousands
    const val = abs / 1_000;
    return `${sign}${RUPEE_SYMBOL}${trimTrailingZero(val.toFixed(1))}K`;
  }

  return `${sign}${RUPEE_SYMBOL}${Math.round(abs)}`;
}

function trimTrailingZero(str: string): string {
  return str.replace(/\.0$/, '');
}
