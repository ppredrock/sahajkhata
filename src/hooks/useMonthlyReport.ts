/**
 * Sahaj Khata - useMonthlyReport hook
 *
 * Provides reactive state for a monthly profit snapshot.
 * Automatically re-fetches when the yearMonth parameter changes.
 * Exposes a manual `refresh` callback for pull-to-refresh.
 */

import { useState, useEffect, useCallback } from 'react';
import {
  getMonthlyReport,
  type MonthlyReport,
} from '@/src/services/reportService';

type MonthlyReportState = {
  /** The computed monthly report, or null while loading / no data */
  report: MonthlyReport | null;
  /** Whether a fetch is in progress */
  isLoading: boolean;
  /** Re-fetch the report for the current month */
  refresh: () => Promise<void>;
};

export function useMonthlyReport(yearMonth: string): MonthlyReportState {
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await getMonthlyReport(yearMonth);
      setReport(data);
    } catch (error) {
      console.error('[useMonthlyReport] Failed to fetch report:', error);
      setReport(null);
    } finally {
      setIsLoading(false);
    }
  }, [yearMonth]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { report, isLoading, refresh };
}
