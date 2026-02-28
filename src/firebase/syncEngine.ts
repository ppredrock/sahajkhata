/**
 * Sahaj Khata - Outbox-Based Sync Engine
 *
 * Implements a reliable offline-first sync pattern:
 *   1. Local writes are queued in the sync_outbox table.
 *   2. processSyncOutbox() pushes pending entries to Firestore.
 *   3. pullFromServer() fetches remote changes and merges them locally.
 *   4. fullSync() orchestrates both directions.
 *
 * If Firebase is not available, all operations return gracefully
 * without modifying any data.
 */

import { eq, and, asc, sql } from 'drizzle-orm';
import { db } from '@/src/db/client';
import {
  syncOutbox,
  gallaTransactions,
  udharTransactions,
  contacts,
  dailyClosings,
  appSettings,
} from '@/src/db/schema';
import { isFirebaseAvailable } from './config';
import { writeDocument, queryDocuments } from './firestore';
import { MAX_SYNC_RETRIES } from '@/src/utils/constants';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SyncResult {
  pushed: number;
  pushFailed: number;
  pulled: number;
  errors: string[];
}

// ---------------------------------------------------------------------------
// Table mapping
// ---------------------------------------------------------------------------

/**
 * Map from sync_outbox.table_name to the corresponding Drizzle table
 * and its primary key column, so we can upsert pulled data.
 */
const TABLE_MAP: Record<string, { table: any; pk: string }> = {
  galla_transactions: { table: gallaTransactions, pk: 'id' },
  udhar_transactions: { table: udharTransactions, pk: 'id' },
  contacts: { table: contacts, pk: 'id' },
  daily_closings: { table: dailyClosings, pk: 'id' },
};

/**
 * The Firestore collection names that correspond to local tables.
 * Used during pull to know which collections to query.
 */
const SYNCABLE_COLLECTIONS = [
  'galla_transactions',
  'udhar_transactions',
  'contacts',
  'daily_closings',
];

// ---------------------------------------------------------------------------
// Sync cursor helpers
// ---------------------------------------------------------------------------

const SYNC_CURSOR_KEY = 'last_sync_cursor';

async function getLastSyncCursor(): Promise<Date | undefined> {
  const result = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, SYNC_CURSOR_KEY))
    .limit(1);

  if (result.length === 0 || !result[0].value) {
    return undefined;
  }

  const date = new Date(result[0].value);
  return isNaN(date.getTime()) ? undefined : date;
}

async function updateSyncCursor(date: Date): Promise<void> {
  const existing = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, SYNC_CURSOR_KEY))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(appSettings)
      .set({ value: date.toISOString() })
      .where(eq(appSettings.key, SYNC_CURSOR_KEY));
  } else {
    await db.insert(appSettings).values({
      key: SYNC_CURSOR_KEY,
      value: date.toISOString(),
    });
  }
}

// ---------------------------------------------------------------------------
// Push: Process Sync Outbox
// ---------------------------------------------------------------------------

/**
 * Process all pending entries in the sync outbox.
 *
 * For each pending entry:
 *   1. Push the payload to Firestore using the outbox ID as idempotency key.
 *   2. On success: mark as 'synced' with current timestamp.
 *   3. On failure: increment retryCount; mark as 'failed' if retries exceeded.
 *
 * @returns Counts of synced and failed entries.
 */
export async function processSyncOutbox(): Promise<{
  synced: number;
  failed: number;
}> {
  const available = await isFirebaseAvailable();
  if (!available) {
    return { synced: 0, failed: 0 };
  }

  // Fetch pending outbox entries, oldest first
  const pendingEntries = await db
    .select()
    .from(syncOutbox)
    .where(eq(syncOutbox.status, 'pending'))
    .orderBy(asc(syncOutbox.createdAt))
    .limit(50); // Process in batches of 50

  let synced = 0;
  let failed = 0;

  for (const entry of pendingEntries) {
    try {
      const payload = JSON.parse(entry.payload);

      // Use the outbox entry ID as part of the document data for idempotency
      const docData = {
        ...payload,
        _outboxId: entry.id,
        _operation: entry.operation,
        _syncedAt: new Date().toISOString(),
      };

      // Push to Firestore
      await writeDocument(entry.tableName, entry.recordId, docData);

      // Mark as synced
      await db
        .update(syncOutbox)
        .set({
          status: 'synced',
          syncedAt: new Date(),
        })
        .where(eq(syncOutbox.id, entry.id));

      synced++;
    } catch (error) {
      const currentRetryCount = (entry.retryCount ?? 0) + 1;
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown sync error';

      if (currentRetryCount >= MAX_SYNC_RETRIES) {
        // Exceeded max retries - mark as failed
        await db
          .update(syncOutbox)
          .set({
            status: 'failed',
            retryCount: currentRetryCount,
            errorMessage,
          })
          .where(eq(syncOutbox.id, entry.id));

        failed++;
      } else {
        // Increment retry count, keep as pending for next attempt
        await db
          .update(syncOutbox)
          .set({
            retryCount: currentRetryCount,
            errorMessage,
          })
          .where(eq(syncOutbox.id, entry.id));
      }

      console.warn(
        `[SahajKhata] Sync failed for outbox entry ${entry.id} ` +
          `(attempt ${currentRetryCount}/${MAX_SYNC_RETRIES}):`,
        errorMessage,
      );
    }
  }

  return { synced, failed };
}

// ---------------------------------------------------------------------------
// Pull: Fetch from Server
// ---------------------------------------------------------------------------

/**
 * Pull changes from Firestore that were modified after the last sync cursor.
 *
 * For each pulled document:
 *   - Compare updatedAt with the local record's updatedAt.
 *   - If the remote version is newer (last-write-wins), upsert into SQLite.
 *   - Update the sync cursor to the latest document's timestamp.
 *
 * @returns Count of pulled (upserted) records.
 */
export async function pullFromServer(): Promise<{ pulled: number }> {
  const available = await isFirebaseAvailable();
  if (!available) {
    return { pulled: 0 };
  }

  const lastCursor = await getLastSyncCursor();
  let totalPulled = 0;
  let latestTimestamp = lastCursor;

  for (const collectionName of SYNCABLE_COLLECTIONS) {
    try {
      const docs = await queryDocuments(collectionName, lastCursor);

      const tableInfo = TABLE_MAP[collectionName];
      if (!tableInfo) continue;

      for (const doc of docs) {
        try {
          // Extract the record data (strip Firestore metadata)
          const {
            _serverTimestamp,
            _lastModified,
            _outboxId,
            _operation,
            _syncedAt,
            ...recordData
          } = doc;

          // Parse the remote updatedAt for comparison
          const remoteUpdatedAt = recordData.updated_at
            ? new Date(recordData.updated_at)
            : new Date(_lastModified || _syncedAt || Date.now());

          // Check if a local record exists
          const localRecords = await db
            .select()
            .from(tableInfo.table)
            .where(eq(tableInfo.table.id, recordData.id))
            .limit(1);

          const localRecord = localRecords[0];

          // Last-write-wins: only upsert if remote is newer
          if (localRecord) {
            const localUpdatedAt = localRecord.updatedAt
              ? new Date(localRecord.updatedAt)
              : new Date(0);

            if (remoteUpdatedAt > localUpdatedAt) {
              await db
                .update(tableInfo.table)
                .set({
                  ...recordData,
                  syncedAt: new Date(),
                })
                .where(eq(tableInfo.table.id, recordData.id));

              totalPulled++;
            }
          } else {
            // New record - insert
            await db.insert(tableInfo.table).values({
              ...recordData,
              syncedAt: new Date(),
            });

            totalPulled++;
          }

          // Track the latest timestamp for cursor update
          const docTimestamp = new Date(_lastModified || _syncedAt || Date.now());
          if (!latestTimestamp || docTimestamp > latestTimestamp) {
            latestTimestamp = docTimestamp;
          }
        } catch (docError) {
          console.warn(
            `[SahajKhata] Failed to process pulled document ${doc.id} ` +
              `from ${collectionName}:`,
            docError,
          );
        }
      }
    } catch (collectionError) {
      console.warn(
        `[SahajKhata] Failed to pull from collection ${collectionName}:`,
        collectionError,
      );
    }
  }

  // Update the sync cursor
  if (latestTimestamp && latestTimestamp !== lastCursor) {
    await updateSyncCursor(latestTimestamp);
  }

  return { pulled: totalPulled };
}

// ---------------------------------------------------------------------------
// Full Sync
// ---------------------------------------------------------------------------

/**
 * Perform a full bidirectional sync:
 *   1. Push local changes to Firestore (outbox).
 *   2. Pull remote changes from Firestore.
 *
 * @returns Combined sync result with push/pull counts and any errors.
 */
export async function fullSync(): Promise<SyncResult> {
  const errors: string[] = [];

  // Step 1: Push local changes
  let pushed = 0;
  let pushFailed = 0;
  try {
    const pushResult = await processSyncOutbox();
    pushed = pushResult.synced;
    pushFailed = pushResult.failed;
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : 'Unknown push error';
    errors.push(`Push failed: ${msg}`);
    console.warn('[SahajKhata] Push phase failed:', msg);
  }

  // Step 2: Pull remote changes
  let pulled = 0;
  try {
    const pullResult = await pullFromServer();
    pulled = pullResult.pulled;
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : 'Unknown pull error';
    errors.push(`Pull failed: ${msg}`);
    console.warn('[SahajKhata] Pull phase failed:', msg);
  }

  return {
    pushed,
    pushFailed,
    pulled,
    errors,
  };
}

// ---------------------------------------------------------------------------
// Utility: Get pending outbox count
// ---------------------------------------------------------------------------

/**
 * Count the number of pending (un-synced) entries in the outbox.
 * Used by the UI to show a badge or status indicator.
 */
export async function getPendingOutboxCount(): Promise<number> {
  const result = await db
    .select({
      count: sql<number>`COUNT(*)`,
    })
    .from(syncOutbox)
    .where(eq(syncOutbox.status, 'pending'));

  return Number(result[0]?.count ?? 0);
}
