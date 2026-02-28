/**
 * Sahaj Khata - Galla (Cash Book) Service
 *
 * Business logic for daily cash book transactions.
 * All amounts are in INR. Dates are stored as YYYY-MM-DD strings.
 */

import { eq, and, desc, sql, gte, lte } from 'drizzle-orm';
import { db } from '@/src/db/client';
import { gallaTransactions, dailyClosings } from '@/src/db/schema';
import { getToday } from '@/src/utils/date';
import type { InferSelectModel } from 'drizzle-orm';
import { format, subDays, parseISO } from 'date-fns';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type GallaEntry = InferSelectModel<typeof gallaTransactions>;

export type GallaEntryInput = {
  type: 'inflow' | 'outflow';
  amount: number;
  category?: 'sale' | 'purchase' | 'expense' | 'other';
  description?: string;
  contactId?: string;
  paymentMode?: string;
  voiceRaw?: string;
};

export type GallaDaySummary = {
  totalInflow: number;
  totalOutflow: number;
  net: number;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Generate a v4-style UUID without external dependencies.
 * Safe for React Native environments where `crypto.randomUUID` may not exist.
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
 * Add a new galla (cash book) entry for today.
 * @returns The generated UUID of the new entry.
 */
export async function addGallaEntry(data: GallaEntryInput): Promise<string> {
  const id = generateId();
  const now = new Date();

  await db.insert(gallaTransactions).values({
    id,
    date: getToday(),
    type: data.type,
    amount: data.amount,
    category: data.category ?? null,
    description: data.description ?? null,
    contactId: data.contactId ?? null,
    paymentMode: data.paymentMode ?? 'cash',
    voiceRaw: data.voiceRaw ?? null,
    createdAt: now,
    updatedAt: now,
    isDeleted: false,
  });

  return id;
}

/**
 * Update an existing galla entry.
 * Only the supplied fields are changed; `updatedAt` is always refreshed.
 */
export async function updateGallaEntry(
  id: string,
  data: Partial<GallaEntryInput>,
): Promise<void> {
  const now = new Date();

  await db
    .update(gallaTransactions)
    .set({
      ...(data.type !== undefined && { type: data.type }),
      ...(data.amount !== undefined && { amount: data.amount }),
      ...(data.category !== undefined && { category: data.category }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.contactId !== undefined && { contactId: data.contactId }),
      ...(data.paymentMode !== undefined && { paymentMode: data.paymentMode }),
      ...(data.voiceRaw !== undefined && { voiceRaw: data.voiceRaw }),
      updatedAt: now,
    })
    .where(eq(gallaTransactions.id, id));
}

/**
 * Soft-delete a galla entry (set isDeleted = true).
 */
export async function deleteGallaEntry(id: string): Promise<void> {
  const now = new Date();

  await db
    .update(gallaTransactions)
    .set({
      isDeleted: true,
      updatedAt: now,
    })
    .where(eq(gallaTransactions.id, id));
}

/**
 * Fetch all non-deleted galla entries for a specific date.
 * Results are ordered by createdAt descending (newest first).
 */
export async function getGallaEntries(date: string): Promise<GallaEntry[]> {
  return db
    .select()
    .from(gallaTransactions)
    .where(
      and(
        eq(gallaTransactions.date, date),
        eq(gallaTransactions.isDeleted, false),
      ),
    )
    .orderBy(desc(gallaTransactions.createdAt));
}

/**
 * Fetch all non-deleted galla entries within a date range (inclusive).
 * Useful for the history / report view.
 * Results are ordered by date desc, then createdAt desc.
 */
export async function getGallaEntriesByDateRange(
  startDate: string,
  endDate: string,
): Promise<GallaEntry[]> {
  return db
    .select()
    .from(gallaTransactions)
    .where(
      and(
        gte(gallaTransactions.date, startDate),
        lte(gallaTransactions.date, endDate),
        eq(gallaTransactions.isDeleted, false),
      ),
    )
    .orderBy(desc(gallaTransactions.date), desc(gallaTransactions.createdAt));
}

/**
 * Get today's cash book summary: total inflow, total outflow, and net.
 */
export async function getTodaysSummary(): Promise<GallaDaySummary> {
  const today = getToday();

  const result = await db
    .select({
      totalInflow: sql<number>`COALESCE(SUM(CASE WHEN ${gallaTransactions.type} = 'inflow' THEN ${gallaTransactions.amount} ELSE 0 END), 0)`,
      totalOutflow: sql<number>`COALESCE(SUM(CASE WHEN ${gallaTransactions.type} = 'outflow' THEN ${gallaTransactions.amount} ELSE 0 END), 0)`,
    })
    .from(gallaTransactions)
    .where(
      and(
        eq(gallaTransactions.date, today),
        eq(gallaTransactions.isDeleted, false),
      ),
    );

  const row = result[0] ?? { totalInflow: 0, totalOutflow: 0 };
  const totalInflow = Number(row.totalInflow);
  const totalOutflow = Number(row.totalOutflow);

  return {
    totalInflow,
    totalOutflow,
    net: totalInflow - totalOutflow,
  };
}

/**
 * Get the opening balance for a given date.
 * This is derived from the previous day's daily_closings record.
 * If no closing record exists for the previous day, returns 0.
 */
export async function getOpeningBalance(date: string): Promise<number> {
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

  // If the day was formally closed and an actual balance was counted, use that.
  // Otherwise fall back to the expected (computed) balance.
  if (closing.status === 'closed' && closing.actualBalance != null) {
    return closing.actualBalance;
  }

  return closing.expectedBalance;
}

/**
 * Calculate the running balance for a given date.
 * Running balance = opening balance + inflows - outflows for that date.
 */
export async function getRunningBalance(date: string): Promise<number> {
  const opening = await getOpeningBalance(date);

  const result = await db
    .select({
      totalInflow: sql<number>`COALESCE(SUM(CASE WHEN ${gallaTransactions.type} = 'inflow' THEN ${gallaTransactions.amount} ELSE 0 END), 0)`,
      totalOutflow: sql<number>`COALESCE(SUM(CASE WHEN ${gallaTransactions.type} = 'outflow' THEN ${gallaTransactions.amount} ELSE 0 END), 0)`,
    })
    .from(gallaTransactions)
    .where(
      and(
        eq(gallaTransactions.date, date),
        eq(gallaTransactions.isDeleted, false),
      ),
    );

  const row = result[0] ?? { totalInflow: 0, totalOutflow: 0 };
  const totalInflow = Number(row.totalInflow);
  const totalOutflow = Number(row.totalOutflow);

  return opening + totalInflow - totalOutflow;
}

// ---------------------------------------------------------------------------
// Convenience export as a service object
// ---------------------------------------------------------------------------

export const gallaService = {
  addGallaEntry,
  updateGallaEntry,
  deleteGallaEntry,
  getGallaEntries,
  getGallaEntriesByDateRange,
  getTodaysSummary,
  getOpeningBalance,
  getRunningBalance,
};
