/**
 * Sahaj Khata - useLiveUdharSummary hook
 *
 * Provides live-updating udhar (credit book) summary data.
 * Returns a list of contacts with outstanding dues, along with aggregate
 * totals for "dena hai" (I need to give back) and "lena hai" (I need to receive).
 *
 * Call `refresh` after mutations to keep the UI in sync.
 */

import { useState, useEffect, useCallback } from 'react';
import { udharService } from '@/src/services/udharService';
import type { ContactDueSummaryRow } from '@/src/services/udharService';

type LiveUdharSummaryState = {
  /** List of contacts with net outstanding dues */
  dueSummaries: ContactDueSummaryRow[];
  /** Total amount I need to give back (sum of negative netDue = I owe them) */
  totalDena: number;
  /** Total amount I need to receive (sum of positive netDue = they owe me) */
  totalLena: number;
  /** Whether the initial data load is in progress */
  isLoading: boolean;
  /** Manually re-fetch all summaries */
  refresh: () => Promise<void>;
};

export function useLiveUdharSummary(): LiveUdharSummaryState {
  const [dueSummaries, setDueSummaries] = useState<ContactDueSummaryRow[]>([]);
  const [totalDena, setTotalDena] = useState(0);
  const [totalLena, setTotalLena] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const summaries = await udharService.getAllDueSummaries();
      setDueSummaries(summaries);

      // totalLena = sum of positive netDue (they owe me, I need to receive)
      // totalDena = absolute sum of negative netDue (I owe them, I need to give)
      let lena = 0;
      let dena = 0;

      for (const s of summaries) {
        if (s.netDue > 0) {
          lena += s.netDue;
        } else if (s.netDue < 0) {
          dena += Math.abs(s.netDue);
        }
      }

      setTotalLena(lena);
      setTotalDena(dena);
    } catch (error) {
      console.error('[useLiveUdharSummary] Failed to refresh:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { dueSummaries, totalDena, totalLena, isLoading, refresh };
}
