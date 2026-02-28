/**
 * Sahaj Khata - useLiveGallaEntries hook
 *
 * Provides live-updating galla entries for a given date.
 * Call `refresh` after mutations to keep the list in sync.
 * The hook automatically re-fetches when the `date` parameter changes.
 */

import { useState, useEffect, useCallback } from 'react';
import { getGallaEntries } from '@/src/services/gallaService';
import type { GallaEntry } from '@/src/services/gallaService';

type LiveGallaEntriesState = {
  entries: GallaEntry[];
  isLoading: boolean;
  refresh: () => Promise<void>;
};

export function useLiveGallaEntries(date: string): LiveGallaEntriesState {
  const [entries, setEntries] = useState<GallaEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await getGallaEntries(date);
      setEntries(data);
    } catch (error) {
      console.error('[useLiveGallaEntries] Failed to refresh:', error);
    } finally {
      setIsLoading(false);
    }
  }, [date]);

  useEffect(() => {
    setIsLoading(true);
    refresh();
  }, [refresh]);

  return { entries, isLoading, refresh };
}
