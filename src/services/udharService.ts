/**
 * Sahaj Khata - Udhar (Credit Book) Service
 *
 * Business logic for managing credit (udhar) transactions.
 * "Given" = I gave credit to someone (dena hai - they owe me).
 * "Received" = I received credit from someone (lena hai - I owe them).
 *
 * Settling an entry creates a corresponding galla (cash book) entry to
 * maintain cross-book consistency.
 */

import { eq, and, desc, sql, gte, lte } from 'drizzle-orm';
import { db } from '@/src/db/client';
import { udharTransactions, contacts } from '@/src/db/schema';
import { addGallaEntry } from '@/src/services/gallaService';
import { getToday } from '@/src/utils/date';
import type { InferSelectModel } from 'drizzle-orm';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type UdharEntry = InferSelectModel<typeof udharTransactions>;

export type UdharType = 'given' | 'received';

export type UdharEntryInput = {
  type: UdharType;
  amount: number;
  contactId: string;
  description?: string;
  dueDate?: string;
  voiceRaw?: string;
};

export type ContactDueSummary = {
  totalGiven: number;
  totalReceived: number;
  netDue: number;
};

export type ContactDueSummaryRow = {
  contactId: string;
  contactName: string;
  netDue: number;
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

// ---------------------------------------------------------------------------
// Service functions
// ---------------------------------------------------------------------------

/**
 * Add a new udhar (credit book) entry.
 * @returns The generated UUID of the new entry.
 */
export async function addUdharEntry(data: UdharEntryInput): Promise<string> {
  const id = generateId();
  const now = new Date();

  await db.insert(udharTransactions).values({
    id,
    date: getToday(),
    type: data.type,
    amount: data.amount,
    contactId: data.contactId,
    description: data.description ?? null,
    dueDate: data.dueDate ?? null,
    voiceRaw: data.voiceRaw ?? null,
    settled: false,
    createdAt: now,
    updatedAt: now,
    isDeleted: false,
  });

  return id;
}

/**
 * Update an existing udhar entry.
 * Only the supplied fields are changed; `updatedAt` is always refreshed.
 */
export async function updateUdharEntry(
  id: string,
  data: Partial<UdharEntryInput>,
): Promise<void> {
  const now = new Date();

  await db
    .update(udharTransactions)
    .set({
      ...(data.type !== undefined && { type: data.type }),
      ...(data.amount !== undefined && { amount: data.amount }),
      ...(data.contactId !== undefined && { contactId: data.contactId }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.dueDate !== undefined && { dueDate: data.dueDate }),
      ...(data.voiceRaw !== undefined && { voiceRaw: data.voiceRaw }),
      updatedAt: now,
    })
    .where(eq(udharTransactions.id, id));
}

/**
 * Soft-delete an udhar entry (set isDeleted = true).
 */
export async function deleteUdharEntry(id: string): Promise<void> {
  const now = new Date();

  await db
    .update(udharTransactions)
    .set({
      isDeleted: true,
      updatedAt: now,
    })
    .where(eq(udharTransactions.id, id));
}

/**
 * Fetch all non-deleted udhar entries for a specific contact.
 * Results are ordered by date desc, then createdAt desc (newest first).
 */
export async function getUdharEntries(contactId: string): Promise<UdharEntry[]> {
  return db
    .select()
    .from(udharTransactions)
    .where(
      and(
        eq(udharTransactions.contactId, contactId),
        eq(udharTransactions.isDeleted, false),
      ),
    )
    .orderBy(desc(udharTransactions.date), desc(udharTransactions.createdAt));
}

/**
 * Fetch all non-deleted udhar entries filtered by type.
 * Use 'given' for the "Dena Hai" tab and 'received' for the "Lena Hai" tab.
 * Results are ordered by date desc, then createdAt desc.
 */
export async function getUdharEntriesByType(
  type: UdharType,
): Promise<UdharEntry[]> {
  return db
    .select()
    .from(udharTransactions)
    .where(
      and(
        eq(udharTransactions.type, type),
        eq(udharTransactions.isDeleted, false),
      ),
    )
    .orderBy(desc(udharTransactions.date), desc(udharTransactions.createdAt));
}

/**
 * Settle an udhar entry.
 *
 * Marks the entry as settled with today's date and creates a corresponding
 * galla (cash book) entry for cross-book linking:
 *   - If the udhar type was 'given' (I gave credit, they owe me):
 *     Creates a galla **inflow** (money coming back).
 *   - If the udhar type was 'received' (I received credit, I owe them):
 *     Creates a galla **outflow** (paying back).
 *
 * The galla entry and udhar entry are linked via their respective
 * `linkedUdharId` / `linkedGallaId` fields.
 */
export async function settleUdharEntry(id: string): Promise<void> {
  const now = new Date();
  const today = getToday();

  // Fetch the entry to determine type and amount
  const entries = await db
    .select()
    .from(udharTransactions)
    .where(eq(udharTransactions.id, id))
    .limit(1);

  const entry = entries[0];
  if (!entry) {
    throw new Error(`Udhar entry not found: ${id}`);
  }

  if (entry.settled) {
    throw new Error(`Udhar entry already settled: ${id}`);
  }

  // Create corresponding galla entry for cross-book linking
  const gallaType = entry.type === 'given' ? 'inflow' : 'outflow';
  const gallaId = await addGallaEntry({
    type: gallaType,
    amount: entry.amount,
    category: 'other',
    description: `Udhar settlement${entry.description ? `: ${entry.description}` : ''}`,
    contactId: entry.contactId,
  });

  // Mark the udhar entry as settled and link to the galla entry
  await db
    .update(udharTransactions)
    .set({
      settled: true,
      settledDate: today,
      linkedGallaId: gallaId,
      updatedAt: now,
    })
    .where(eq(udharTransactions.id, id));
}

/**
 * Get the due summary for a specific contact.
 * Aggregates only unsettled, non-deleted entries.
 *
 * - totalGiven:    total credit I gave this contact (they owe me)
 * - totalReceived: total credit I received from this contact (I owe them)
 * - netDue:        totalGiven - totalReceived
 *                  Positive = they owe me net; Negative = I owe them net.
 */
export async function getContactDueSummary(
  contactId: string,
): Promise<ContactDueSummary> {
  const result = await db
    .select({
      totalGiven: sql<number>`COALESCE(SUM(CASE WHEN ${udharTransactions.type} = 'given' THEN ${udharTransactions.amount} ELSE 0 END), 0)`,
      totalReceived: sql<number>`COALESCE(SUM(CASE WHEN ${udharTransactions.type} = 'received' THEN ${udharTransactions.amount} ELSE 0 END), 0)`,
    })
    .from(udharTransactions)
    .where(
      and(
        eq(udharTransactions.contactId, contactId),
        eq(udharTransactions.settled, false),
        eq(udharTransactions.isDeleted, false),
      ),
    );

  const row = result[0] ?? { totalGiven: 0, totalReceived: 0 };
  const totalGiven = Number(row.totalGiven);
  const totalReceived = Number(row.totalReceived);

  return {
    totalGiven,
    totalReceived,
    netDue: totalGiven - totalReceived,
  };
}

/**
 * Get due summaries for all contacts that have outstanding (unsettled) entries.
 * Returns a list of { contactId, contactName, netDue } sorted by contact name.
 *
 * netDue: positive = they owe me; negative = I owe them.
 * Only contacts with at least one unsettled entry are included.
 */
export async function getAllDueSummaries(): Promise<ContactDueSummaryRow[]> {
  const result = await db
    .select({
      contactId: udharTransactions.contactId,
      contactName: contacts.name,
      netDue: sql<number>`COALESCE(
        SUM(CASE WHEN ${udharTransactions.type} = 'given' THEN ${udharTransactions.amount} ELSE 0 END)
        - SUM(CASE WHEN ${udharTransactions.type} = 'received' THEN ${udharTransactions.amount} ELSE 0 END),
        0
      )`,
    })
    .from(udharTransactions)
    .innerJoin(contacts, eq(udharTransactions.contactId, contacts.id))
    .where(
      and(
        eq(udharTransactions.settled, false),
        eq(udharTransactions.isDeleted, false),
      ),
    )
    .groupBy(udharTransactions.contactId, contacts.name)
    .orderBy(contacts.name);

  return result.map((row) => ({
    contactId: row.contactId,
    contactName: row.contactName,
    netDue: Number(row.netDue),
  }));
}

/**
 * Fetch all non-deleted udhar entries within a date range (inclusive).
 * Useful for reporting and history views.
 * Results are ordered by date desc, then createdAt desc.
 */
export async function getUdharEntriesByDateRange(
  startDate: string,
  endDate: string,
): Promise<UdharEntry[]> {
  return db
    .select()
    .from(udharTransactions)
    .where(
      and(
        gte(udharTransactions.date, startDate),
        lte(udharTransactions.date, endDate),
        eq(udharTransactions.isDeleted, false),
      ),
    )
    .orderBy(desc(udharTransactions.date), desc(udharTransactions.createdAt));
}

// ---------------------------------------------------------------------------
// Convenience export as a service object
// ---------------------------------------------------------------------------

export const udharService = {
  addUdharEntry,
  updateUdharEntry,
  deleteUdharEntry,
  getUdharEntries,
  getUdharEntriesByType,
  settleUdharEntry,
  getContactDueSummary,
  getAllDueSummaries,
  getUdharEntriesByDateRange,
};
