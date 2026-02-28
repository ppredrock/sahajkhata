/**
 * Sahaj Khata - useContactStats hook
 *
 * Provides computed statistics for a specific contact by querying both
 * galla (cash book) and udhar (credit book) transactions.
 *
 * Useful for the contact detail screen to show at-a-glance activity.
 * Call `refresh` after mutations to keep the UI in sync.
 */

import { useState, useEffect, useCallback } from 'react';
import { eq, and, desc, gte, lte, sql } from 'drizzle-orm';
import { db } from '@/src/db/client';
import { gallaTransactions, udharTransactions } from '@/src/db/schema';
import { udharService } from '@/src/services/udharService';
import { format, startOfMonth } from 'date-fns';

type ContactStats = {
  /** Total amount paid (galla outflows) to this contact in the current month */
  totalPaidThisMonth: number;
  /** Net outstanding dues (positive = they owe me, negative = I owe them) */
  pendingDues: number;
  /** Date of the most recent transaction (galla or udhar) as YYYY-MM-DD */
  lastTransactionDate: string | null;
  /** Amount of the most recent transaction */
  lastTransactionAmount: number | null;
  /** Average purchase amount from galla outflows to this contact */
  avgPurchaseAmount: number;
  /** Total count of transactions (galla + udhar) for this contact */
  transactionCount: number;
  /** Whether the initial data load is in progress */
  isLoading: boolean;
  /** Manually re-fetch all stats */
  refresh: () => Promise<void>;
};

export function useContactStats(contactId: string): ContactStats {
  const [totalPaidThisMonth, setTotalPaidThisMonth] = useState(0);
  const [pendingDues, setPendingDues] = useState(0);
  const [lastTransactionDate, setLastTransactionDate] = useState<string | null>(null);
  const [lastTransactionAmount, setLastTransactionAmount] = useState<number | null>(null);
  const [avgPurchaseAmount, setAvgPurchaseAmount] = useState(0);
  const [transactionCount, setTransactionCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!contactId) return;

    try {
      // Calculate current month boundaries
      const now = new Date();
      const monthStart = format(startOfMonth(now), 'yyyy-MM-dd');
      const today = format(now, 'yyyy-MM-dd');

      // Run all queries in parallel for performance
      const [
        gallaMonthResult,
        gallaStatsResult,
        gallaCountResult,
        udharCountResult,
        lastGallaResult,
        lastUdharResult,
        dueSummary,
      ] = await Promise.all([
        // 1. Total paid this month (galla outflows to this contact)
        db
          .select({
            total: sql<number>`COALESCE(SUM(${gallaTransactions.amount}), 0)`,
          })
          .from(gallaTransactions)
          .where(
            and(
              eq(gallaTransactions.contactId, contactId),
              eq(gallaTransactions.type, 'outflow'),
              gte(gallaTransactions.date, monthStart),
              lte(gallaTransactions.date, today),
              eq(gallaTransactions.isDeleted, false),
            ),
          ),

        // 2. Avg purchase amount (galla outflows, all-time)
        db
          .select({
            avg: sql<number>`COALESCE(AVG(${gallaTransactions.amount}), 0)`,
          })
          .from(gallaTransactions)
          .where(
            and(
              eq(gallaTransactions.contactId, contactId),
              eq(gallaTransactions.type, 'outflow'),
              eq(gallaTransactions.isDeleted, false),
            ),
          ),

        // 3. Galla transaction count
        db
          .select({
            count: sql<number>`COUNT(*)`,
          })
          .from(gallaTransactions)
          .where(
            and(
              eq(gallaTransactions.contactId, contactId),
              eq(gallaTransactions.isDeleted, false),
            ),
          ),

        // 4. Udhar transaction count
        db
          .select({
            count: sql<number>`COUNT(*)`,
          })
          .from(udharTransactions)
          .where(
            and(
              eq(udharTransactions.contactId, contactId),
              eq(udharTransactions.isDeleted, false),
            ),
          ),

        // 5. Most recent galla transaction
        db
          .select({
            date: gallaTransactions.date,
            amount: gallaTransactions.amount,
          })
          .from(gallaTransactions)
          .where(
            and(
              eq(gallaTransactions.contactId, contactId),
              eq(gallaTransactions.isDeleted, false),
            ),
          )
          .orderBy(desc(gallaTransactions.date), desc(gallaTransactions.createdAt))
          .limit(1),

        // 6. Most recent udhar transaction
        db
          .select({
            date: udharTransactions.date,
            amount: udharTransactions.amount,
          })
          .from(udharTransactions)
          .where(
            and(
              eq(udharTransactions.contactId, contactId),
              eq(udharTransactions.isDeleted, false),
            ),
          )
          .orderBy(desc(udharTransactions.date), desc(udharTransactions.createdAt))
          .limit(1),

        // 7. Pending dues from udhar service
        udharService.getContactDueSummary(contactId),
      ]);

      // Total paid this month
      setTotalPaidThisMonth(Number(gallaMonthResult[0]?.total ?? 0));

      // Pending dues
      setPendingDues(dueSummary.netDue);

      // Avg purchase amount
      setAvgPurchaseAmount(Number(gallaStatsResult[0]?.avg ?? 0));

      // Transaction count (galla + udhar)
      const gCount = Number(gallaCountResult[0]?.count ?? 0);
      const uCount = Number(udharCountResult[0]?.count ?? 0);
      setTransactionCount(gCount + uCount);

      // Determine the most recent transaction across both books
      const lastGalla = lastGallaResult[0];
      const lastUdhar = lastUdharResult[0];

      if (lastGalla && lastUdhar) {
        // Compare dates; if equal, galla wins (more common)
        if (lastGalla.date >= lastUdhar.date) {
          setLastTransactionDate(lastGalla.date);
          setLastTransactionAmount(lastGalla.amount);
        } else {
          setLastTransactionDate(lastUdhar.date);
          setLastTransactionAmount(lastUdhar.amount);
        }
      } else if (lastGalla) {
        setLastTransactionDate(lastGalla.date);
        setLastTransactionAmount(lastGalla.amount);
      } else if (lastUdhar) {
        setLastTransactionDate(lastUdhar.date);
        setLastTransactionAmount(lastUdhar.amount);
      } else {
        setLastTransactionDate(null);
        setLastTransactionAmount(null);
      }
    } catch (error) {
      console.error('[useContactStats] Failed to refresh:', error);
    } finally {
      setIsLoading(false);
    }
  }, [contactId]);

  useEffect(() => {
    setIsLoading(true);
    refresh();
  }, [refresh]);

  return {
    totalPaidThisMonth,
    pendingDues,
    lastTransactionDate,
    lastTransactionAmount,
    avgPurchaseAmount,
    transactionCount,
    isLoading,
    refresh,
  };
}
