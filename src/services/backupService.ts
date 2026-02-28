/**
 * Sahaj Khata - Backup Service
 *
 * Provides local database backup and restore functionality using expo-file-system.
 * Backups are stored as copies of the SQLite database file.
 *
 * Auto-backup can be triggered daily if enabled in settings.
 */

import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { format } from 'date-fns';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DB_NAME = 'sahajkhata.db';
const BACKUP_DIR = `${FileSystem.documentDirectory}backups/`;
const BACKUP_PREFIX = 'sahajkhata_backup_';
const BACKUP_EXT = '.db';

/** AsyncStorage key for tracking the last backup timestamp */
const LAST_BACKUP_KEY = '@sahajkhata/last_backup_date';
/** AsyncStorage key for tracking the last backup file path */
const LAST_BACKUP_PATH_KEY = '@sahajkhata/last_backup_path';

/** Minimum interval between auto-backups: 24 hours in ms */
const AUTO_BACKUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

/** Maximum number of backup files to keep (oldest are pruned) */
const MAX_BACKUPS = 5;

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Get the path to the active SQLite database.
 */
function getDatabasePath(): string {
  return `${FileSystem.documentDirectory}SQLite/${DB_NAME}`;
}

/**
 * Ensure the backup directory exists.
 */
async function ensureBackupDir(): Promise<void> {
  const dirInfo = await FileSystem.getInfoAsync(BACKUP_DIR);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(BACKUP_DIR, { intermediates: true });
  }
}

/**
 * Generate a backup filename with timestamp.
 */
function generateBackupFilename(): string {
  const timestamp = format(new Date(), 'yyyy-MM-dd_HH-mm-ss');
  return `${BACKUP_PREFIX}${timestamp}${BACKUP_EXT}`;
}

/**
 * List all backup files sorted by name (newest first due to timestamp format).
 */
async function listBackups(): Promise<string[]> {
  try {
    await ensureBackupDir();
    const files = await FileSystem.readDirectoryAsync(BACKUP_DIR);
    return files
      .filter(
        (f) => f.startsWith(BACKUP_PREFIX) && f.endsWith(BACKUP_EXT),
      )
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

/**
 * Prune old backups, keeping only the most recent MAX_BACKUPS.
 */
async function pruneOldBackups(): Promise<void> {
  try {
    const backups = await listBackups();
    if (backups.length <= MAX_BACKUPS) return;

    const toDelete = backups.slice(MAX_BACKUPS);
    for (const file of toDelete) {
      await FileSystem.deleteAsync(`${BACKUP_DIR}${file}`, {
        idempotent: true,
      });
    }
  } catch (error) {
    console.warn('[SahajKhata] Failed to prune old backups:', error);
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Create a backup of the current SQLite database.
 *
 * Copies the database file to the backup directory with a timestamped name.
 * Prunes old backups to stay within MAX_BACKUPS limit.
 *
 * @returns The full file path of the created backup.
 */
export async function createBackup(): Promise<string> {
  await ensureBackupDir();

  const sourcePath = getDatabasePath();
  const sourceInfo = await FileSystem.getInfoAsync(sourcePath);

  if (!sourceInfo.exists) {
    throw new Error(
      `Database file not found at ${sourcePath}. Cannot create backup.`,
    );
  }

  const backupFilename = generateBackupFilename();
  const backupPath = `${BACKUP_DIR}${backupFilename}`;

  // Copy the database file
  await FileSystem.copyAsync({
    from: sourcePath,
    to: backupPath,
  });

  // Verify the copy succeeded
  const backupInfo = await FileSystem.getInfoAsync(backupPath);
  if (!backupInfo.exists) {
    throw new Error('Backup file was not created successfully.');
  }

  // Record the backup metadata
  const now = new Date().toISOString();
  await AsyncStorage.setItem(LAST_BACKUP_KEY, now);
  await AsyncStorage.setItem(LAST_BACKUP_PATH_KEY, backupPath);

  // Prune old backups
  await pruneOldBackups();

  console.log(`[SahajKhata] Backup created: ${backupPath}`);
  return backupPath;
}

/**
 * Restore the database from a backup file.
 *
 * WARNING: This replaces the current database with the backup.
 * The app should be restarted after calling this function.
 *
 * @param filePath - The full path to the backup file.
 */
export async function restoreFromBackup(filePath: string): Promise<void> {
  const backupInfo = await FileSystem.getInfoAsync(filePath);
  if (!backupInfo.exists) {
    throw new Error(`Backup file not found: ${filePath}`);
  }

  const dbPath = getDatabasePath();

  // Create a safety backup of the current database before overwriting
  try {
    const safetyBackupPath = `${BACKUP_DIR}pre_restore_safety${BACKUP_EXT}`;
    const currentDbInfo = await FileSystem.getInfoAsync(dbPath);
    if (currentDbInfo.exists) {
      await FileSystem.copyAsync({
        from: dbPath,
        to: safetyBackupPath,
      });
    }
  } catch (safetyError) {
    console.warn(
      '[SahajKhata] Could not create safety backup before restore:',
      safetyError,
    );
  }

  // Overwrite the database with the backup
  await FileSystem.copyAsync({
    from: filePath,
    to: dbPath,
  });

  console.log(`[SahajKhata] Database restored from: ${filePath}`);
}

/**
 * Get information about the last backup.
 *
 * @returns Object with the last backup date and file path, or undefined values
 *          if no backup has been made.
 */
export async function getBackupInfo(): Promise<{
  lastBackupDate?: Date;
  backupPath?: string;
}> {
  try {
    const dateStr = await AsyncStorage.getItem(LAST_BACKUP_KEY);
    const path = await AsyncStorage.getItem(LAST_BACKUP_PATH_KEY);

    return {
      lastBackupDate: dateStr ? new Date(dateStr) : undefined,
      backupPath: path ?? undefined,
    };
  } catch {
    return {};
  }
}

/**
 * Check if an auto-backup is due and create one if needed.
 *
 * An auto-backup is due if:
 *   - No backup has ever been made, OR
 *   - The last backup was more than 24 hours ago.
 *
 * This function is designed to be called on app foreground or startup.
 * It does nothing if auto-backup is not enabled (the caller should check).
 */
export async function autoBackupIfNeeded(): Promise<void> {
  try {
    const { lastBackupDate } = await getBackupInfo();

    if (lastBackupDate) {
      const elapsed = Date.now() - lastBackupDate.getTime();
      if (elapsed < AUTO_BACKUP_INTERVAL_MS) {
        // Not due yet
        return;
      }
    }

    // Create the backup
    await createBackup();
    console.log('[SahajKhata] Auto-backup completed.');
  } catch (error) {
    console.warn('[SahajKhata] Auto-backup failed:', error);
  }
}

/**
 * Get a list of all available backup files with metadata.
 *
 * @returns Array of backup file info, newest first.
 */
export async function listAvailableBackups(): Promise<
  Array<{
    filename: string;
    path: string;
    date: string;
  }>
> {
  const backups = await listBackups();

  return backups.map((filename) => {
    // Extract date from filename: sahajkhata_backup_2026-02-28_14-30-00.db
    const datePart = filename
      .replace(BACKUP_PREFIX, '')
      .replace(BACKUP_EXT, '')
      .replace(/_/g, ' ')
      .replace(/-/g, ':')
      .replace(/ (\d{2}):(\d{2}):(\d{2})$/, 'T$1:$2:$3');

    return {
      filename,
      path: `${BACKUP_DIR}${filename}`,
      date: datePart,
    };
  });
}

// ---------------------------------------------------------------------------
// Convenience export as a service object
// ---------------------------------------------------------------------------

export const backupService = {
  createBackup,
  restoreFromBackup,
  getBackupInfo,
  autoBackupIfNeeded,
  listAvailableBackups,
};
