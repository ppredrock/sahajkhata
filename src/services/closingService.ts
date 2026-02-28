/**
 * Sahaj Khata - Closing Service
 *
 * Business logic for the daily closing ritual (end-of-day cash reconciliation).
 * Each day has at most one daily_closings record. The opening balance for any
 * day is derived from the previous day's closing (actualBalance if formally
 * closed, expectedBalance otherwise, or 0 if no record exists).
 *
 * All amounts are in INR. Dates are stored as YYYY-MM-DD strings.
 */

import { eq, desc, sql } from 'drizzle-orm';
import { db } from '@/src/db/client';
import { dailyClosings, gallaTransactions } from '@/src/db/schema';
import { getToday } from '@/src/utils/date';
import { getTodaysSummary } from '@/src/services/gallaService';
import { format, subDays, parseISO } from 'date-fns';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface DailyClosingData {
  date: string;
  openingBalance: number;
  totalInflow: number;
  totalOutflow: number;
  expectedBalance: number;
  actualBalance?: number;
  mismatch?: number;
  mismatchNote?: string;
  status: 'open' | 'closed';
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Generate a v4-style UUID without external dependencies.
 * Same pattern used by gallaService.
 */
const generateId = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

/**
 * Get the previous calendar day as a YYYY-MM-DD string.
 */
function getPreviousDay(dateStr: string): string {
  const d = parseISO(dateStr);
  return format(subDays(d, 1), 'yyyy-MM-dd');
}

// ---------------------------------------------------------------------------
// Service functions
// ---------------------------------------------------------------------------

/**
 * Get the opening balance for a specific date.
 * Derived from the previous day's daily_closings record:
 *   - If closed with an actualBalance -> use actualBalance
 *   - If exists but not closed -> use expectedBalance
 *   - If no record -> 0
 */
export async function getOpeningBalanceForDate(date: string): Promise<number> {
  const prevDay = getPreviousDay(date);

  const result = await db
    .select({
      expectedBalance: dailyClosings.expectedBalance,
      actualBalance: dailyClosings.actualBalance,
      status: dailyClosings.status,
    })
    .from(dailyClosings)
    .where(eq(dailyClosings.date, prevDay))
    .limit(1);

  if (result.length === 0) {
    return 0;
  }

  const closing = result[0];

  if (closing.status === 'closed' && closing.actualBalance != null) {
    return closing.actualBalance;
  }

  return closing.expectedBalance;
}

/**
 * Compute today's inflow/outflow totals from the galla_transactions table.
 * This always recalculates from raw entries so it stays in sync even when
 * entries are added, edited, or soft-deleted after the closing record was
 * initially created.
 */
async function computeDayTotals(date: string): Promise<{
  totalInflow: number;
  totalOutflow: number;
}> {
  const result = await db
    .select({
      totalInflow: sql<number>`COALESCE(SUM(CASE WHEN ${gallaTransactions.type} = 'inflow' THEN ${gallaTransactions.amount} ELSE 0 END), 0)`,
      totalOutflow: sql<number>`COALESCE(SUM(CASE WHEN ${gallaTransactions.type} = 'outflow' THEN ${gallaTransactions.amount} ELSE 0 END), 0)`,
    })
    .from(gallaTransactions)
    .where(
      sql`${gallaTransactions.date} = ${date} AND ${gallaTransactions.isDeleted} = 0`,
    );

  const row = result[0] ?? { totalInflow: 0, totalOutflow: 0 };
  return {
    totalInflow: Number(row.totalInflow),
    totalOutflow: Number(row.totalOutflow),
  };
}

/**
 * Get or create today's daily closing record.
 *
 * - If a row already exists, recalculate totals from galla entries (they may
 *   have changed since the record was created) and update the DB.
 * - If no row exists, create one with opening balance from the previous day's
 *   closing and today's computed totals.
 */
export async function getOrCreateTodayClosing(): Promise<DailyClosingData> {
  const today = getToday();

  // Check for an existing record
  const existing = await db
    .select()
    .from(dailyClosings)
    .where(eq(dailyClosings.date, today))
    .limit(1);

  if (existing.length > 0) {
    const row = existing[0];

    // Recalculate totals from galla entries (entries may have changed)
    const { totalInflow, totalOutflow } = await computeDayTotals(today);
    const expectedBalance = row.openingBalance + totalInflow - totalOutflow;

    // Update the record with fresh totals
    await db
      .update(dailyClosings)
      .set({
        totalInflow,
        totalOutflow,
        expectedBalance,
      })
      .where(eq(dailyClosings.id, row.id));

    return {
      date: row.date,
      openingBalance: row.openingBalance,
      totalInflow,
      totalOutflow,
      expectedBalance,
      actualBalance: row.actualBalance ?? undefined,
      mismatch: row.mismatch ?? undefined,
      mismatchNote: row.mismatchNote ?? undefined,
      status: (row.status as 'open' | 'closed') ?? 'open',
    };
  }

  // No record yet -- create one
  const openingBalance = await getOpeningBalanceForDate(today);
  const { totalInflow, totalOutflow } = await computeDayTotals(today);
  const expectedBalance = openingBalance + totalInflow - totalOutflow;
  const now = new Date();

  const id = generateId();
  await db.insert(dailyClosings).values({
    id,
    date: today,
    openingBalance,
    totalInflow,
    totalOutflow,
    expectedBalance,
    status: 'open',
    createdAt: now,
  });

  return {
    date: today,
    openingBalance,
    totalInflow,
    totalOutflow,
    expectedBalance,
    status: 'open',
  };
}

/**
 * Close the galla for today.
 *
 * Sets the actualBalance (cash physically counted), computes the mismatch,
 * records an optional note, and marks the day as 'closed'.
 *
 * The next day's opening balance will automatically use actualBalance.
 */
export async function closeGalla(
  actualBalance: number,
  mismatchNote?: string,
): Promise<void> {
  const today = getToday();

  // Ensure a record exists and has up-to-date totals
  const closing = await getOrCreateTodayClosing();

  if (closing.status === 'closed') {
    throw new Error('Today\'s galla is already closed.');
  }

  const mismatch = actualBalance - closing.expectedBalance;
  const now = new Date();

  await db
    .update(dailyClosings)
    .set({
      actualBalance,
      mismatch,
      mismatchNote: mismatchNote || null,
      status: 'closed',
      closedAt: now,
    })
    .where(eq(dailyClosings.date, today));
}

/**
 * Check whether today's galla is still open (not yet closed).
 */
export async function isTodayOpen(): Promise<boolean> {
  const today = getToday();

  const result = await db
    .select({ status: dailyClosings.status })
    .from(dailyClosings)
    .where(eq(dailyClosings.date, today))
    .limit(1);

  // No record means the day hasn't been closed yet
  if (result.length === 0) {
    return true;
  }

  return result[0].status !== 'closed';
}

/**
 * Get closing history for the last N days (default 30).
 * Returns records ordered by date descending (most recent first).
 */
export async function getClosingHistory(
  days: number = 30,
): Promise<DailyClosingData[]> {
  const result = await db
    .select()
    .from(dailyClosings)
    .orderBy(desc(dailyClosings.date))
    .limit(days);

  return result.map((row) => ({
    date: row.date,
    openingBalance: row.openingBalance,
    totalInflow: row.totalInflow,
    totalOutflow: row.totalOutflow,
    expectedBalance: row.expectedBalance,
    actualBalance: row.actualBalance ?? undefined,
    mismatch: row.mismatch ?? undefined,
    mismatchNote: row.mismatchNote ?? undefined,
    status: (row.status as 'open' | 'closed') ?? 'open',
  }));
}

// ---------------------------------------------------------------------------
// Convenience export as a service object
// ---------------------------------------------------------------------------

export const closingService = {
  getOrCreateTodayClosing,
  closeGalla,
  isTodayOpen,
  getClosingHistory,
  getOpeningBalanceForDate,
};
