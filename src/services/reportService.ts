/**
 * Sahaj Khata - Report Service
 *
 * Business logic for generating monthly profit snapshots.
 * Aggregates galla (cash book) transactions, daily closings,
 * and contact data to produce a comprehensive monthly report.
 */

import { eq, and, desc, asc, sql, gte, lte } from 'drizzle-orm';
import { db } from '@/src/db/client';
import { gallaTransactions, dailyClosings, contacts } from '@/src/db/schema';
import {
  format,
  parseISO,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
} from 'date-fns';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface MonthlyReport {
  /** Month identifier as YYYY-MM */
  month: string;
  /** Total galla inflows categorised as 'sale' */
  totalSales: number;
  /** Total galla outflows categorised as 'purchase' */
  totalPurchases: number;
  /** Total galla outflows categorised as 'expense' */
  totalExpenses: number;
  /** All galla inflows regardless of category */
  totalInflow: number;
  /** All galla outflows regardless of category */
  totalOutflow: number;
  /** totalSales - totalPurchases */
  estimatedGrossMargin: number;
  /** Daily closing balances for the month */
  cashInHandTrend: { date: string; balance: number }[];
  /** Top 5 suppliers by transaction volume */
  topSuppliers: { name: string; amount: number }[];
  /** Top 5 customers by transaction volume */
  topCustomers: { name: string; amount: number }[];
  /** Total number of non-deleted transactions in the month */
  transactionCount: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Derive start and end date strings from a YYYY-MM month identifier.
 * Correctly handles month lengths including leap years.
 */
function getMonthDateRange(yearMonth: string): {
  startDate: string;
  endDate: string;
} {
  const firstDay = parseISO(`${yearMonth}-01`);
  const start = startOfMonth(firstDay);
  const end = endOfMonth(firstDay);

  return {
    startDate: format(start, 'yyyy-MM-dd'),
    endDate: format(end, 'yyyy-MM-dd'),
  };
}

// ---------------------------------------------------------------------------
// Service functions
// ---------------------------------------------------------------------------

/**
 * Generate a comprehensive monthly report for the given YYYY-MM.
 */
export async function getMonthlyReport(
  yearMonth: string,
): Promise<MonthlyReport> {
  const { startDate, endDate } = getMonthDateRange(yearMonth);

  // ---- 1. Aggregate galla transactions by type and category ----
  const aggregateResult = await db
    .select({
      totalSales: sql<number>`COALESCE(SUM(CASE WHEN ${gallaTransactions.type} = 'inflow' AND ${gallaTransactions.category} = 'sale' THEN ${gallaTransactions.amount} ELSE 0 END), 0)`,
      totalPurchases: sql<number>`COALESCE(SUM(CASE WHEN ${gallaTransactions.type} = 'outflow' AND ${gallaTransactions.category} = 'purchase' THEN ${gallaTransactions.amount} ELSE 0 END), 0)`,
      totalExpenses: sql<number>`COALESCE(SUM(CASE WHEN ${gallaTransactions.type} = 'outflow' AND ${gallaTransactions.category} = 'expense' THEN ${gallaTransactions.amount} ELSE 0 END), 0)`,
      totalInflow: sql<number>`COALESCE(SUM(CASE WHEN ${gallaTransactions.type} = 'inflow' THEN ${gallaTransactions.amount} ELSE 0 END), 0)`,
      totalOutflow: sql<number>`COALESCE(SUM(CASE WHEN ${gallaTransactions.type} = 'outflow' THEN ${gallaTransactions.amount} ELSE 0 END), 0)`,
      transactionCount: sql<number>`COUNT(*)`,
    })
    .from(gallaTransactions)
    .where(
      and(
        gte(gallaTransactions.date, startDate),
        lte(gallaTransactions.date, endDate),
        eq(gallaTransactions.isDeleted, false),
      ),
    );

  const agg = aggregateResult[0] ?? {
    totalSales: 0,
    totalPurchases: 0,
    totalExpenses: 0,
    totalInflow: 0,
    totalOutflow: 0,
    transactionCount: 0,
  };

  const totalSales = Number(agg.totalSales);
  const totalPurchases = Number(agg.totalPurchases);
  const totalExpenses = Number(agg.totalExpenses);
  const totalInflow = Number(agg.totalInflow);
  const totalOutflow = Number(agg.totalOutflow);
  const transactionCount = Number(agg.transactionCount);

  // ---- 2. Cash-in-hand trend from daily closings ----
  const closings = await db
    .select({
      date: dailyClosings.date,
      balance: dailyClosings.expectedBalance,
      actualBalance: dailyClosings.actualBalance,
      status: dailyClosings.status,
    })
    .from(dailyClosings)
    .where(
      and(
        gte(dailyClosings.date, startDate),
        lte(dailyClosings.date, endDate),
      ),
    )
    .orderBy(asc(dailyClosings.date));

  // Build a map for quick lookup
  const closingMap = new Map<
    string,
    { balance: number; actualBalance: number | null; status: string | null }
  >();
  for (const c of closings) {
    closingMap.set(c.date, {
      balance: c.balance,
      actualBalance: c.actualBalance,
      status: c.status,
    });
  }

  // Create a trend entry for each day of the month (fill gaps with last known balance)
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  const allDays = eachDayOfInterval({ start, end });

  const cashInHandTrend: { date: string; balance: number }[] = [];
  let lastBalance = 0;

  for (const day of allDays) {
    const dateStr = format(day, 'yyyy-MM-dd');
    const closing = closingMap.get(dateStr);

    if (closing) {
      // Use actual balance if the day was closed, otherwise expected
      const balance =
        closing.status === 'closed' && closing.actualBalance != null
          ? closing.actualBalance
          : closing.balance;
      lastBalance = balance;
      cashInHandTrend.push({ date: dateStr, balance });
    } else {
      // Carry forward the last known balance
      cashInHandTrend.push({ date: dateStr, balance: lastBalance });
    }
  }

  // ---- 3. Top suppliers (contacts linked to outflow transactions) ----
  const topSuppliers = await db
    .select({
      name: contacts.name,
      amount: sql<number>`COALESCE(SUM(${gallaTransactions.amount}), 0)`,
    })
    .from(gallaTransactions)
    .innerJoin(contacts, eq(gallaTransactions.contactId, contacts.id))
    .where(
      and(
        gte(gallaTransactions.date, startDate),
        lte(gallaTransactions.date, endDate),
        eq(gallaTransactions.isDeleted, false),
        eq(gallaTransactions.type, 'outflow'),
      ),
    )
    .groupBy(contacts.id, contacts.name)
    .orderBy(desc(sql`SUM(${gallaTransactions.amount})`))
    .limit(5);

  // ---- 4. Top customers (contacts linked to inflow transactions) ----
  const topCustomers = await db
    .select({
      name: contacts.name,
      amount: sql<number>`COALESCE(SUM(${gallaTransactions.amount}), 0)`,
    })
    .from(gallaTransactions)
    .innerJoin(contacts, eq(gallaTransactions.contactId, contacts.id))
    .where(
      and(
        gte(gallaTransactions.date, startDate),
        lte(gallaTransactions.date, endDate),
        eq(gallaTransactions.isDeleted, false),
        eq(gallaTransactions.type, 'inflow'),
      ),
    )
    .groupBy(contacts.id, contacts.name)
    .orderBy(desc(sql`SUM(${gallaTransactions.amount})`))
    .limit(5);

  return {
    month: yearMonth,
    totalSales,
    totalPurchases,
    totalExpenses,
    totalInflow,
    totalOutflow,
    estimatedGrossMargin: totalSales - totalPurchases,
    cashInHandTrend,
    topSuppliers: topSuppliers.map((s) => ({
      name: s.name,
      amount: Number(s.amount),
    })),
    topCustomers: topCustomers.map((c) => ({
      name: c.name,
      amount: Number(c.amount),
    })),
    transactionCount,
  };
}

/**
 * Get a list of YYYY-MM strings for months that have at least one
 * galla transaction. Ordered newest-first.
 */
export async function getAvailableMonths(): Promise<string[]> {
  const result = await db
    .selectDistinct({
      month: sql<string>`SUBSTR(${gallaTransactions.date}, 1, 7)`,
    })
    .from(gallaTransactions)
    .where(eq(gallaTransactions.isDeleted, false))
    .orderBy(desc(sql`SUBSTR(${gallaTransactions.date}, 1, 7)`));

  return result.map((r) => r.month);
}

// ---------------------------------------------------------------------------
// Convenience export as a service object
// ---------------------------------------------------------------------------

export const reportService = {
  getMonthlyReport,
  getAvailableMonths,
};
