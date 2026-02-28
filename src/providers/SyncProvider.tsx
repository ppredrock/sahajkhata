/**
 * Sahaj Khata - Sync Provider
 *
 * Background sync manager that:
 *   - Runs sync on app foreground (AppState change).
 *   - Debounces sync after local writes (5-second delay).
 *   - Updates useSyncStore with sync status.
 *   - Only syncs if firebaseSyncEnabled is true in settings.
 *   - Triggers auto-backup if enabled.
 *
 * Wrap your app with <SyncProvider> to enable background sync.
 */

import React, { useCallback, useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useSyncStore } from '@/src/stores/useSyncStore';
import { useSettingsStore } from '@/src/stores/useSettingsStore';
import { fullSync, getPendingOutboxCount } from '@/src/firebase/syncEngine';
import { isFirebaseAvailable } from '@/src/firebase/config';
import { autoBackupIfNeeded } from '@/src/services/backupService';
import { SYNC_DEBOUNCE_MS } from '@/src/utils/constants';

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const setIsSyncing = useSyncStore((s) => s.setIsSyncing);
  const setLastSyncTime = useSyncStore((s) => s.setLastSyncTime);
  const setPendingCount = useSyncStore((s) => s.setPendingCount);
  const setSyncError = useSyncStore((s) => s.setSyncError);

  const firebaseSyncEnabled = useSettingsStore((s) => s.firebaseSyncEnabled);
  const autoBackupEnabled = useSettingsStore((s) => s.autoBackupEnabled);

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSyncingRef = useRef(false);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  // -----------------------------------------------------------------
  // Core sync function
  // -----------------------------------------------------------------

  const performSync = useCallback(async () => {
    // Guard: don't overlap syncs
    if (isSyncingRef.current) return;

    // Guard: only sync if Firebase sync is enabled
    if (!firebaseSyncEnabled) {
      // Still update pending count for UI display
      try {
        const count = await getPendingOutboxCount();
        setPendingCount(count);
      } catch {
        // Ignore
      }
      return;
    }

    // Guard: check if Firebase is actually available
    const available = await isFirebaseAvailable();
    if (!available) {
      // Update pending count even when Firebase is unavailable
      try {
        const count = await getPendingOutboxCount();
        setPendingCount(count);
      } catch {
        // Ignore
      }
      return;
    }

    isSyncingRef.current = true;
    setIsSyncing(true);
    setSyncError(null);

    try {
      const result = await fullSync();

      setLastSyncTime(Date.now());

      if (result.errors.length > 0) {
        setSyncError(result.errors[0]);
      }

      // Refresh pending count
      const count = await getPendingOutboxCount();
      setPendingCount(count);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Sync failed';
      setSyncError(msg);
      console.warn('[SahajKhata] Background sync failed:', msg);
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
    }
  }, [
    firebaseSyncEnabled,
    setIsSyncing,
    setLastSyncTime,
    setPendingCount,
    setSyncError,
  ]);

  // -----------------------------------------------------------------
  // Debounced sync (called after local writes)
  // -----------------------------------------------------------------

  const debouncedSync = useCallback(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      performSync();
    }, SYNC_DEBOUNCE_MS);
  }, [performSync]);

  // -----------------------------------------------------------------
  // AppState listener: sync on foreground
  // -----------------------------------------------------------------

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      async (nextAppState: AppStateStatus) => {
        // App came to foreground
        if (
          appState.current.match(/inactive|background/) &&
          nextAppState === 'active'
        ) {
          // Trigger sync
          performSync();

          // Trigger auto-backup if enabled
          if (autoBackupEnabled) {
            try {
              await autoBackupIfNeeded();
            } catch (error) {
              console.warn('[SahajKhata] Auto-backup on foreground failed:', error);
            }
          }
        }

        appState.current = nextAppState;
      },
    );

    return () => {
      subscription.remove();
    };
  }, [performSync, autoBackupEnabled]);

  // -----------------------------------------------------------------
  // Initial sync on mount
  // -----------------------------------------------------------------

  useEffect(() => {
    // Slight delay to let the app settle before initial sync
    const timer = setTimeout(() => {
      performSync();

      // Initial auto-backup check
      if (autoBackupEnabled) {
        autoBackupIfNeeded().catch((error) => {
          console.warn('[SahajKhata] Initial auto-backup check failed:', error);
        });
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, []); // Run only on mount

  // -----------------------------------------------------------------
  // Update pending count periodically
  // -----------------------------------------------------------------

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const count = await getPendingOutboxCount();
        setPendingCount(count);
      } catch {
        // Ignore
      }
    }, 30_000); // Every 30 seconds

    return () => clearInterval(interval);
  }, [setPendingCount]);

  // -----------------------------------------------------------------
  // Cleanup debounce timer
  // -----------------------------------------------------------------

  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  return <>{children}</>;
}
