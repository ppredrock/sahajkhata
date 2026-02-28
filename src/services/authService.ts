/**
 * Sahaj Khata - Auth Service
 *
 * Handles biometric authentication, PIN management, and app locking logic.
 * Uses expo-local-authentication for biometrics, expo-secure-store for PIN storage,
 * and expo-crypto for SHA-256 hashing.
 */

import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PIN_KEY = 'sahajkhata_pin_hash';
const PIN_SALT_KEY = 'sahajkhata_pin_salt';

// ---------------------------------------------------------------------------
// Biometric helpers
// ---------------------------------------------------------------------------

/**
 * Check if biometric hardware (fingerprint / face) is available on the device.
 */
export async function isBiometricAvailable(): Promise<boolean> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) return false;

    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    return isEnrolled;
  } catch {
    return false;
  }
}

/**
 * Prompt the user for biometric authentication.
 * Returns `true` if authentication succeeds, `false` otherwise.
 */
export async function authenticateWithBiometric(): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock Sahaj Khata',
      fallbackLabel: 'Use PIN',
      cancelLabel: 'Cancel',
      disableDeviceFallback: true,
    });

    return result.success;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// PIN helpers
// ---------------------------------------------------------------------------

/**
 * Generate a random salt string for PIN hashing.
 */
async function generateSalt(): Promise<string> {
  try {
    const randomBytes = await Crypto.getRandomBytesAsync(16);
    return Array.from(randomBytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    // Fallback: generate a simple random string
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }
}

/**
 * Hash a PIN with the given salt using SHA-256.
 */
async function hashPIN(pin: string, salt: string): Promise<string> {
  try {
    const digest = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `${salt}:${pin}`,
    );
    return digest;
  } catch {
    // Fallback: simple hash function (not cryptographically secure, but functional)
    let hash = 0;
    const str = `${salt}:${pin}`;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash + char) | 0;
    }
    return `fallback_${Math.abs(hash).toString(16)}`;
  }
}

/**
 * Set (create or update) a PIN. The PIN is hashed with a random salt
 * before being stored in SecureStore.
 */
export async function setPIN(pin: string): Promise<void> {
  const salt = await generateSalt();
  const hash = await hashPIN(pin, salt);

  await SecureStore.setItemAsync(PIN_SALT_KEY, salt);
  await SecureStore.setItemAsync(PIN_KEY, hash);
}

/**
 * Verify a given PIN against the stored hash.
 * Returns `true` if the PIN matches, `false` otherwise.
 */
export async function verifyPIN(pin: string): Promise<boolean> {
  try {
    const storedHash = await SecureStore.getItemAsync(PIN_KEY);
    const storedSalt = await SecureStore.getItemAsync(PIN_SALT_KEY);

    if (!storedHash || !storedSalt) return false;

    const inputHash = await hashPIN(pin, storedSalt);
    return inputHash === storedHash;
  } catch {
    return false;
  }
}

/**
 * Check if a PIN has been set (i.e., a hash exists in SecureStore).
 */
export async function hasPIN(): Promise<boolean> {
  try {
    const storedHash = await SecureStore.getItemAsync(PIN_KEY);
    return storedHash !== null && storedHash.length > 0;
  } catch {
    return false;
  }
}

/**
 * Remove the stored PIN (for resetting).
 */
export async function removePIN(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(PIN_KEY);
    await SecureStore.deleteItemAsync(PIN_SALT_KEY);
  } catch {
    // Silently fail - PIN might not exist
  }
}

// ---------------------------------------------------------------------------
// Lock / unlock helpers
// ---------------------------------------------------------------------------

/**
 * Determine if the app should be locked based on the time it was last backgrounded.
 *
 * @param lastBackgroundTime - Timestamp (ms) when the app went to background, or null.
 * @param timeoutMs - Lock timeout in milliseconds. Pass 0 or negative to mean "never lock".
 * @returns `true` if the app should be locked.
 */
export async function shouldLockApp(
  lastBackgroundTime: number | null,
  timeoutMs: number,
): Promise<boolean> {
  // Never lock if timeout is 0 or negative (user chose "never")
  if (timeoutMs <= 0) return false;

  // No background time recorded - don't lock
  if (lastBackgroundTime === null) return false;

  const elapsed = Date.now() - lastBackgroundTime;
  return elapsed >= timeoutMs;
}

// ---------------------------------------------------------------------------
// Convenience export as a service object
// ---------------------------------------------------------------------------

export const authService = {
  isBiometricAvailable,
  authenticateWithBiometric,
  setPIN,
  verifyPIN,
  hasPIN,
  removePIN,
  shouldLockApp,
};
