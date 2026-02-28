/**
 * Sahaj Khata - useClosingRitual hook
 *
 * Provides reactive state for the daily closing ritual flow:
 * - Today's closing data (opening, inflow, outflow, expected, actual)
 * - Whether the day is still open
 * - A method to close the galla with the counted cash amount
 * - A refresh callback for re-fetching after mutations
 *
 * Uses manual refresh (same pattern as useLiveGallaBalance).
 */

import { useState, useEffect, useCallback } from 'react';
import {
  closingService,
  type DailyClosingData,
} from '@/src/services/closingService';

type ClosingRitualState = {
  closingData: DailyClosingData | null;
  isTodayOpen: boolean;
  isLoading: boolean;
  closeGalla: (actualBalance: number, note?: string) => Promise<void>;
  refresh: () => Promise<void>;
};

export function useClosingRitual(): ClosingRitualState {
  const [closingData, setClosingData] = useState<DailyClosingData | null>(null);
  const [isTodayOpenState, setIsTodayOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [data, open] = await Promise.all([
        closingService.getOrCreateTodayClosing(),
        closingService.isTodayOpen(),
      ]);
      setClosingData(data);
      setIsTodayOpen(open);
    } catch (error) {
      console.error('[useClosingRitual] Failed to refresh:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleCloseGalla = useCallback(
    async (actualBalance: number, note?: string) => {
      await closingService.closeGalla(actualBalance, note);
      // Refresh state after closing
      await refresh();
    },
    [refresh],
  );

  return {
    closingData,
    isTodayOpen: isTodayOpenState,
    isLoading,
    closeGalla: handleCloseGalla,
    refresh,
  };
}
