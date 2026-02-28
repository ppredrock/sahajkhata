/**
 * Sahaj Khata - Firestore Helpers
 *
 * Provides Firestore CRUD operations that gracefully degrade when
 * @react-native-firebase/firestore is not installed.
 *
 * All functions are designed to be called from the sync engine.
 * They throw on failure so the caller can handle retries.
 */

import { isFirebaseAvailable } from './config';
import { getCurrentUserId } from './auth';

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Attempt to dynamically import the Firestore module.
 */
async function getFirestoreModule(): Promise<any | null> {
  try {
    const firestoreModule = await import('@react-native-firebase/firestore');
    return firestoreModule.default;
  } catch {
    return null;
  }
}

/**
 * Get the Firestore instance, or null if unavailable.
 */
async function getFirestore(): Promise<any | null> {
  const module = await getFirestoreModule();
  if (!module) return null;

  try {
    return module();
  } catch {
    return null;
  }
}

/**
 * Build the user-scoped document path.
 * All user data lives under: users/{userId}/{collection}/{docId}
 */
async function getUserDocRef(
  collection: string,
  docId: string,
): Promise<{ firestore: any; ref: any } | null> {
  const firestore = await getFirestore();
  if (!firestore) return null;

  const userId = await getCurrentUserId();
  if (!userId) {
    console.warn('[SahajKhata] No user ID available for Firestore operation.');
    return null;
  }

  const ref = firestore
    .collection('users')
    .doc(userId)
    .collection(collection)
    .doc(docId);

  return { firestore, ref };
}

/**
 * Build the user-scoped collection reference.
 */
async function getUserCollectionRef(
  collection: string,
): Promise<{ firestore: any; ref: any } | null> {
  const firestore = await getFirestore();
  if (!firestore) return null;

  const userId = await getCurrentUserId();
  if (!userId) {
    console.warn('[SahajKhata] No user ID available for Firestore operation.');
    return null;
  }

  const ref = firestore
    .collection('users')
    .doc(userId)
    .collection(collection);

  return { firestore, ref };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Write a document to Firestore.
 *
 * Uses set with merge to act as an upsert. The document is stored under
 * the user's namespace: users/{userId}/{collection}/{docId}.
 *
 * @param collection - The Firestore sub-collection name (e.g. 'galla_transactions').
 * @param docId      - The document ID (usually the SQLite record's UUID).
 * @param data       - The data to write (will be JSON-serializable).
 * @throws If Firebase is unavailable or the write fails.
 */
export async function writeDocument(
  collection: string,
  docId: string,
  data: any,
): Promise<void> {
  const available = await isFirebaseAvailable();
  if (!available) {
    throw new Error(
      'Firebase is not available. Cannot write to Firestore.',
    );
  }

  const result = await getUserDocRef(collection, docId);
  if (!result) {
    throw new Error('Cannot get Firestore document reference.');
  }

  const { ref } = result;

  await ref.set(
    {
      ...data,
      _serverTimestamp:
        (await getFirestoreModule())?.FieldValue?.serverTimestamp() ?? new Date().toISOString(),
      _lastModified: new Date().toISOString(),
    },
    { merge: true },
  );
}

/**
 * Read a single document from Firestore.
 *
 * @param collection - The Firestore sub-collection name.
 * @param docId      - The document ID.
 * @returns The document data, or null if not found.
 * @throws If Firebase is unavailable or the read fails.
 */
export async function readDocument(
  collection: string,
  docId: string,
): Promise<any | null> {
  const available = await isFirebaseAvailable();
  if (!available) {
    throw new Error(
      'Firebase is not available. Cannot read from Firestore.',
    );
  }

  const result = await getUserDocRef(collection, docId);
  if (!result) {
    throw new Error('Cannot get Firestore document reference.');
  }

  const { ref } = result;
  const snapshot = await ref.get();

  if (!snapshot.exists) {
    return null;
  }

  return { id: snapshot.id, ...snapshot.data() };
}

/**
 * Query documents from a Firestore collection that were modified after
 * a given timestamp.
 *
 * Used by the pull-from-server mechanism to fetch only recent changes.
 *
 * @param collection    - The Firestore sub-collection name.
 * @param modifiedAfter - Optional cutoff date; only documents modified after this are returned.
 * @returns Array of document data objects.
 * @throws If Firebase is unavailable or the query fails.
 */
export async function queryDocuments(
  collection: string,
  modifiedAfter?: Date,
): Promise<any[]> {
  const available = await isFirebaseAvailable();
  if (!available) {
    throw new Error(
      'Firebase is not available. Cannot query Firestore.',
    );
  }

  const result = await getUserCollectionRef(collection);
  if (!result) {
    throw new Error('Cannot get Firestore collection reference.');
  }

  let query = result.ref;

  if (modifiedAfter) {
    query = query
      .where('_lastModified', '>', modifiedAfter.toISOString())
      .orderBy('_lastModified', 'asc');
  } else {
    query = query.orderBy('_lastModified', 'asc');
  }

  // Limit to 500 documents per pull to avoid memory issues
  query = query.limit(500);

  const snapshot = await query.get();
  const docs: any[] = [];

  snapshot.forEach((doc: any) => {
    docs.push({ id: doc.id, ...doc.data() });
  });

  return docs;
}
