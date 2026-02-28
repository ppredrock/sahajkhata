/**
 * Sahaj Khata - Date Utilities
 *
 * Wrappers around date-fns for consistent date formatting.
 * Relative dates use Hindi terms (aaj, kal) for the target audience.
 */

import {
  format,
  isToday as dfIsToday,
  isYesterday,
  isTomorrow,
  startOfDay,
  differenceInDays,
  parseISO,
} from 'date-fns';

// ---------------------------------------------------------------------------
// Core formatters
// ---------------------------------------------------------------------------

/**
 * Format a date as a readable string.
 * Example: "28 Feb 2026"
 */
export function formatDate(date: Date | string): string {
  const d = ensureDate(date);
  return format(d, 'dd MMM yyyy');
}

/**
 * Format a short date without year.
 * Example: "28 Feb"
 */
export function formatDateShort(date: Date | string): string {
  const d = ensureDate(date);
  return format(d, 'dd MMM');
}

/**
 * Format time in 12-hour format.
 * Example: "3:45 PM"
 */
export function formatTime(date: Date | string): string {
  const d = ensureDate(date);
  return format(d, 'h:mm a');
}

/**
 * Format date with time.
 * Example: "28 Feb 2026, 3:45 PM"
 */
export function formatDateTime(date: Date | string): string {
  const d = ensureDate(date);
  return format(d, 'dd MMM yyyy, h:mm a');
}

// ---------------------------------------------------------------------------
// Relative dates
// ---------------------------------------------------------------------------

/**
 * Format a relative date using Hindi terms familiar to shopkeepers.
 *   Today      -> "Aaj"
 *   Yesterday  -> "Kal" (past context)
 *   Tomorrow   -> "Kal" (future context - rare in khata)
 *   This week  -> "3 din pehle"
 *   Older      -> "28 Feb"  or  "28 Feb 2025"
 */
export function formatRelativeDate(date: Date | string): string {
  const d = ensureDate(date);
  const now = new Date();

  if (dfIsToday(d)) {
    return 'Aaj';
  }

  if (isYesterday(d)) {
    return 'Kal';
  }

  if (isTomorrow(d)) {
    return 'Kal';
  }

  const daysDiff = differenceInDays(startOfDay(now), startOfDay(d));

  if (daysDiff > 0 && daysDiff <= 7) {
    return `${daysDiff} din pehle`;
  }

  // Same year -> skip year; different year -> show year
  if (d.getFullYear() === now.getFullYear()) {
    return format(d, 'dd MMM');
  }

  return format(d, 'dd MMM yyyy');
}

// ---------------------------------------------------------------------------
// Day-level helpers
// ---------------------------------------------------------------------------

/**
 * Get today's date as an ISO date string (YYYY-MM-DD).
 * Useful as a key for daily summaries.
 */
export function getToday(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

/**
 * Check if a date is today.
 */
export function isToday(date: Date | string): boolean {
  return dfIsToday(ensureDate(date));
}

/**
 * Get a "Month Year" string. Example: "February 2026"
 */
export function getMonthYear(date: Date | string): string {
  const d = ensureDate(date);
  return format(d, 'MMMM yyyy');
}

/**
 * Get short month-year. Example: "Feb 2026"
 */
export function getMonthYearShort(date: Date | string): string {
  const d = ensureDate(date);
  return format(d, 'MMM yyyy');
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Ensure a value is a Date object.
 * Accepts Date instances and ISO date strings.
 */
function ensureDate(value: Date | string): Date {
  if (value instanceof Date) {
    return value;
  }
  return parseISO(value);
}
