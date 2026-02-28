/**
 * Sahaj Khata - Firebase Configuration
 *
 * Placeholder configuration for Firebase services.
 * In production, replace with actual @react-native-firebase initialization.
 * For now, provides the interface so the app works fully offline.
 *
 * Firebase native modules (e.g. @react-native-firebase/app) require
 * platform-specific setup. This file abstracts that away so the rest
 * of the codebase can import from here without caring whether Firebase
 * is actually installed.
 */

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Check if Firebase has been configured with a valid project ID.
 * When this returns false, all sync operations gracefully degrade to offline-only.
 */
export const isFirebaseConfigured = (): boolean => {
  return !!firebaseConfig.projectId;
};

/**
 * Attempt to dynamically import @react-native-firebase/app.
 * Returns null if the module is not installed.
 */
export async function getFirebaseApp(): Promise<any | null> {
  try {
    const firebase = await import('@react-native-firebase/app');
    return firebase.default;
  } catch {
    console.warn(
      '[SahajKhata] @react-native-firebase/app not available. Running in offline-only mode.',
    );
    return null;
  }
}

/**
 * Check whether the Firebase native SDK is available at runtime.
 * Useful for guarding sync operations.
 */
let _firebaseAvailable: boolean | null = null;

export async function isFirebaseAvailable(): Promise<boolean> {
  if (_firebaseAvailable !== null) return _firebaseAvailable;

  try {
    const app = await getFirebaseApp();
    _firebaseAvailable = app !== null && isFirebaseConfigured();
  } catch {
    _firebaseAvailable = false;
  }

  return _firebaseAvailable;
}
