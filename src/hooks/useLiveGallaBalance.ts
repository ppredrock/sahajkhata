/**
 * Sahaj Khata - useLiveGallaBalance hook
 *
 * Provides live-updating opening balance, today's summary, and running balance.
 * Uses a manual refresh callback instead of Drizzle useLiveQuery (which is not
 * available for expo-sqlite). Components or event emitters should call `refresh`
 * after any mutation to keep the UI in sync.
 */

import { useState, useEffect, useCallback } from 'react';
import { gallaService } from '@/src/services/gallaService';
import type { GallaDaySummary } from '@/src/services/gallaService';
import { getToday } from '@/src/utils/date';

type LiveGallaBalanceState = {
  openingBalance: number;
  todaySummary: GallaDaySummary;
  runningBalance: number;
  isLoading: boolean;
  refresh: () => Promise<void>;
};

export function useLiveGallaBalance(): LiveGallaBalanceState {
  const [openingBalance, setOpeningBalance] = useState(0);
  const [todaySummary, setTodaySummary] = useState<GallaDaySummary>({
    totalInflow: 0,
    totalOutflow: 0,
    net: 0,
  });
  const [runningBalance, setRunningBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const today = getToday();
      const [opening, summary] = await Promise.all([
        gallaService.getOpeningBalance(today),
        gallaService.getTodaysSummary(),
      ]);
      setOpeningBalance(opening);
      setTodaySummary(summary);
      setRunningBalance(opening + summary.totalInflow - summary.totalOutflow);
    } catch (error) {
      console.error('[useLiveGallaBalance] Failed to refresh:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { openingBalance, todaySummary, runningBalance, isLoading, refresh };
}
