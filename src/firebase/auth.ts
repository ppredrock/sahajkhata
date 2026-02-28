/**
 * Sahaj Khata - Firebase Auth Helpers
 *
 * Provides authentication functions that gracefully degrade when
 * @react-native-firebase/auth is not installed.
 *
 * In offline-only mode, a locally-generated anonymous user ID is persisted
 * via AsyncStorage so that data can still be partitioned by "user".
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { isFirebaseAvailable } from './config';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const LOCAL_USER_ID_KEY = '@sahajkhata/local_user_id';

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Generate a v4-style UUID for local anonymous user identification.
 */
function generateLocalUserId(): string {
  return 'local-xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(
    /[xy]/g,
    (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    },
  );
}

/**
 * Attempt to dynamically import the Firebase auth module.
 */
async function getAuthModule(): Promise<any | null> {
  try {
    const authModule = await import('@react-native-firebase/auth');
    return authModule.default;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Sign in anonymously.
 *
 * If Firebase auth is available, uses Firebase anonymous sign-in.
 * Otherwise, generates and persists a local user ID.
 *
 * @returns The user ID string, or null on failure.
 */
export async function signInAnonymously(): Promise<string | null> {
  const available = await isFirebaseAvailable();

  if (available) {
    try {
      const auth = await getAuthModule();
      if (auth) {
        const credential = await auth().signInAnonymously();
        return credential.user?.uid ?? null;
      }
    } catch (error) {
      console.warn('[SahajKhata] Firebase anonymous sign-in failed:', error);
    }
  }

  // Fallback: generate or retrieve a local user ID
  try {
    let localId = await AsyncStorage.getItem(LOCAL_USER_ID_KEY);
    if (!localId) {
      localId = generateLocalUserId();
      await AsyncStorage.setItem(LOCAL_USER_ID_KEY, localId);
    }
    return localId;
  } catch (error) {
    console.warn('[SahajKhata] Failed to generate local user ID:', error);
    return null;
  }
}

/**
 * Link the current anonymous account with a phone number.
 *
 * Only works when Firebase auth is available. Returns false otherwise.
 * In a real implementation, this would trigger OTP verification.
 *
 * @param phoneNumber - The phone number in E.164 format (e.g. "+919876543210").
 * @returns true if linking succeeded, false otherwise.
 */
export async function linkWithPhoneNumber(
  phoneNumber: string,
): Promise<boolean> {
  const available = await isFirebaseAvailable();

  if (!available) {
    console.warn(
      '[SahajKhata] Firebase auth not available. Phone linking skipped.',
    );
    return false;
  }

  try {
    const auth = await getAuthModule();
    if (!auth) return false;

    const currentUser = auth().currentUser;
    if (!currentUser) {
      console.warn('[SahajKhata] No current user to link phone number to.');
      return false;
    }

    // In production, this would use verifyPhoneNumber + PhoneAuthProvider
    // For now, log and return false since OTP flow needs UI integration
    console.warn(
      `[SahajKhata] Phone linking requested for ${phoneNumber}. ` +
        'Full OTP flow requires UI integration.',
    );
    return false;
  } catch (error) {
    console.warn('[SahajKhata] Phone linking failed:', error);
    return false;
  }
}

/**
 * Get the current user's ID.
 *
 * Checks Firebase first, then falls back to the local user ID.
 *
 * @returns The user ID string, or null if not authenticated.
 */
export async function getCurrentUserId(): Promise<string | null> {
  const available = await isFirebaseAvailable();

  if (available) {
    try {
      const auth = await getAuthModule();
      if (auth) {
        const currentUser = auth().currentUser;
        if (currentUser) {
          return currentUser.uid;
        }
      }
    } catch {
      // Fall through to local ID
    }
  }

  try {
    return await AsyncStorage.getItem(LOCAL_USER_ID_KEY);
  } catch {
    return null;
  }
}

/**
 * Sign out the current user.
 *
 * If Firebase is available, signs out from Firebase.
 * The local user ID is preserved so data is not lost.
 */
export async function signOut(): Promise<void> {
  const available = await isFirebaseAvailable();

  if (available) {
    try {
      const auth = await getAuthModule();
      if (auth) {
        await auth().signOut();
      }
    } catch (error) {
      console.warn('[SahajKhata] Firebase sign-out failed:', error);
    }
  }

  // Note: We do NOT remove the local user ID.
  // The data remains accessible if the user signs in again or stays offline.
}
