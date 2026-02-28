/**
 * Sahaj Khata - App-wide Constants
 */

// ---------------------------------------------------------------------------
// App identity
// ---------------------------------------------------------------------------

export const APP_NAME = 'Sahaj Khata';
export const APP_TAGLINE = 'Simple Khata, Smart Dukaan';
export const APP_VERSION = '1.0.0';

// ---------------------------------------------------------------------------
// Language & locale
// ---------------------------------------------------------------------------

/** Default UI language (Hindi) */
export const DEFAULT_LANGUAGE = 'hi';
/** Supported language codes */
export const SUPPORTED_LANGUAGES = ['hi', 'en'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

// ---------------------------------------------------------------------------
// Sync
// ---------------------------------------------------------------------------

/** Debounce (ms) before pushing local changes to Firestore */
export const SYNC_DEBOUNCE_MS = 5000;
/** Maximum retries for a failed sync attempt */
export const MAX_SYNC_RETRIES = 5;
/** Base delay (ms) for exponential backoff between retries */
export const SYNC_RETRY_BASE_DELAY_MS = 1000;

// ---------------------------------------------------------------------------
// Reminders & notifications
// ---------------------------------------------------------------------------

/** Hour (24h) to prompt shopkeeper for day-closing / daily summary */
export const CLOSING_REMINDER_HOUR = 20;
/** Hour (24h) for morning opening reminder */
export const OPENING_REMINDER_HOUR = 9;

// ---------------------------------------------------------------------------
// Business defaults
// ---------------------------------------------------------------------------

/** Default currency code */
export const CURRENCY_CODE = 'INR';
/** Rupee symbol */
export const RUPEE_SYMBOL = '\u20B9';

// ---------------------------------------------------------------------------
// Storage keys (AsyncStorage)
// ---------------------------------------------------------------------------

export const STORAGE_KEYS = {
  AUTH_TOKEN: '@sahajkhata/auth_token',
  USER_PROFILE: '@sahajkhata/user_profile',
  LANGUAGE: '@sahajkhata/language',
  ONBOARDING_DONE: '@sahajkhata/onboarding_done',
  LAST_SYNC_TIMESTAMP: '@sahajkhata/last_sync',
  PIN_HASH: '@sahajkhata/pin_hash',
  BIOMETRIC_ENABLED: '@sahajkhata/biometric_enabled',
} as const;

// ---------------------------------------------------------------------------
// Limits & validation
// ---------------------------------------------------------------------------

/** Max length for a customer name */
export const MAX_CUSTOMER_NAME_LENGTH = 100;
/** Max length for a transaction note */
export const MAX_NOTE_LENGTH = 500;
/** Max amount for a single transaction (₹99,99,99,999 ~ 100Cr) */
export const MAX_TRANSACTION_AMOUNT = 99_99_99_999;
/** Minimum searchable query length */
export const MIN_SEARCH_LENGTH = 2;

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

/** Default page size for lists */
export const PAGE_SIZE = 20;
