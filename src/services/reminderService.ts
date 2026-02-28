/**
 * Sahaj Khata - Reminder Service
 *
 * Business logic for managing payment reminders and nudges.
 * Supports:
 * - CRUD operations on reminders (stored in SQLite via Drizzle)
 * - Smart suggestions based on unsettled udhar entries
 * - Local notification scheduling via expo-notifications (graceful fallback)
 *
 * Reminder types:
 *   payment_due  - A specific udhar entry is overdue or approaching its due date
 *   follow_up    - Based on historical settlement patterns for a contact
 *   custom       - User-created reminder with custom message
 */

import { eq, and, desc, sql } from 'drizzle-orm';
import { db } from '@/src/db/client';
import { reminders, udharTransactions, contacts } from '@/src/db/schema';
import { getToday, formatDate } from '@/src/utils/date';
import { differenceInDays, parseISO } from 'date-fns';
import type { InferSelectModel } from 'drizzle-orm';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Reminder = InferSelectModel<typeof reminders>;

export type ReminderType = 'payment_due' | 'follow_up' | 'custom';
export type ReminderStatus = 'pending' | 'sent' | 'dismissed';

export type ReminderInput = {
  contactId: string;
  udharId?: string;
  type: ReminderType;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime?: string; // HH:mm
  message?: string;
};

export type SuggestedReminder = {
  contactId: string;
  contactName: string;
  type: ReminderType;
  reason: string;
  daysSinceLastActivity: number;
  netDue: number;
  suggestedDate: string; // YYYY-MM-DD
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
 * Try to import expo-notifications. Returns null if unavailable.
 * This makes the service work even in environments where
 * expo-notifications is not installed or configured.
 */
async function getNotificationsModule(): Promise<typeof import('expo-notifications') | null> {
  try {
    const mod = await import('expo-notifications');
    return mod;
  } catch {
    console.warn('[reminderService] expo-notifications not available; notifications disabled.');
    return null;
  }
}

// ---------------------------------------------------------------------------
// CRUD Operations
// ---------------------------------------------------------------------------

/**
 * Add a new reminder.
 * Optionally schedules a local notification if expo-notifications is available.
 * @returns The generated UUID of the new reminder.
 */
export async function addReminder(data: ReminderInput): Promise<string> {
  const id = generateId();
  const now = new Date();

  // Attempt to schedule a local notification
  let notificationId: string | null = null;
  try {
    notificationId = await scheduleReminderNotification({
      id,
      contactId: data.contactId,
      udharId: data.udharId ?? null,
      type: data.type,
      scheduledDate: data.scheduledDate,
      scheduledTime: data.scheduledTime ?? null,
      message: data.message ?? null,
      status: 'pending',
      notificationId: null,
      createdAt: now,
      syncedAt: null,
    });
  } catch (error) {
    console.warn('[reminderService] Failed to schedule notification:', error);
  }

  await db.insert(reminders).values({
    id,
    contactId: data.contactId,
    udharId: data.udharId ?? null,
    type: data.type,
    scheduledDate: data.scheduledDate,
    scheduledTime: data.scheduledTime ?? null,
    message: data.message ?? null,
    status: 'pending',
    notificationId,
    createdAt: now,
  });

  return id;
}

/**
 * Update an existing reminder.
 * If the scheduled date/time changes, reschedules the notification.
 */
export async function updateReminder(
  id: string,
  data: Partial<ReminderInput>,
): Promise<void> {
  // Fetch the existing reminder to check for notification rescheduling
  const existing = await db
    .select()
    .from(reminders)
    .where(eq(reminders.id, id))
    .limit(1);

  const current = existing[0];

  // Cancel old notification if date/time is changing
  if (
    current?.notificationId &&
    (data.scheduledDate !== undefined || data.scheduledTime !== undefined)
  ) {
    await cancelReminderNotification(current.notificationId);
  }

  // Reschedule if date or time changed
  let notificationId = current?.notificationId ?? null;
  if (data.scheduledDate !== undefined || data.scheduledTime !== undefined) {
    try {
      const updatedReminder: Reminder = {
        ...current!,
        ...(data.contactId !== undefined && { contactId: data.contactId }),
        ...(data.scheduledDate !== undefined && { scheduledDate: data.scheduledDate }),
        ...(data.scheduledTime !== undefined && { scheduledTime: data.scheduledTime }),
        ...(data.message !== undefined && { message: data.message }),
      };
      notificationId = await scheduleReminderNotification(updatedReminder);
    } catch {
      notificationId = null;
    }
  }

  await db
    .update(reminders)
    .set({
      ...(data.contactId !== undefined && { contactId: data.contactId }),
      ...(data.udharId !== undefined && { udharId: data.udharId }),
      ...(data.type !== undefined && { type: data.type }),
      ...(data.scheduledDate !== undefined && { scheduledDate: data.scheduledDate }),
      ...(data.scheduledTime !== undefined && { scheduledTime: data.scheduledTime }),
      ...(data.message !== undefined && { message: data.message }),
      ...(notificationId !== undefined && { notificationId }),
    })
    .where(eq(reminders.id, id));
}

/**
 * Delete a reminder and cancel its associated notification.
 */
export async function deleteReminder(id: string): Promise<void> {
  // Cancel notification first
  const existing = await db
    .select()
    .from(reminders)
    .where(eq(reminders.id, id))
    .limit(1);

  if (existing[0]?.notificationId) {
    await cancelReminderNotification(existing[0].notificationId);
  }

  await db.delete(reminders).where(eq(reminders.id, id));
}

/**
 * Dismiss a reminder (mark as dismissed) and cancel its notification.
 */
export async function dismissReminder(id: string): Promise<void> {
  const existing = await db
    .select()
    .from(reminders)
    .where(eq(reminders.id, id))
    .limit(1);

  if (existing[0]?.notificationId) {
    await cancelReminderNotification(existing[0].notificationId);
  }

  await db
    .update(reminders)
    .set({ status: 'dismissed' })
    .where(eq(reminders.id, id));
}

/**
 * Fetch reminders, optionally filtered by status.
 * Results are ordered by scheduled date ascending (soonest first).
 */
export async function getReminders(status?: ReminderStatus): Promise<Reminder[]> {
  if (status) {
    return db
      .select()
      .from(reminders)
      .where(eq(reminders.status, status))
      .orderBy(reminders.scheduledDate);
  }

  return db
    .select()
    .from(reminders)
    .orderBy(reminders.scheduledDate);
}

/**
 * Fetch all pending (active) reminders with their contact names.
 * Joins the contacts table to provide the contact name.
 */
export async function getActiveRemindersWithContacts(): Promise<
  Array<Reminder & { contactName: string }>
> {
  const rows = await db
    .select({
      id: reminders.id,
      contactId: reminders.contactId,
      udharId: reminders.udharId,
      type: reminders.type,
      scheduledDate: reminders.scheduledDate,
      scheduledTime: reminders.scheduledTime,
      message: reminders.message,
      status: reminders.status,
      notificationId: reminders.notificationId,
      createdAt: reminders.createdAt,
      syncedAt: reminders.syncedAt,
      contactName: contacts.name,
    })
    .from(reminders)
    .innerJoin(contacts, eq(reminders.contactId, contacts.id))
    .where(
      and(
        eq(reminders.status, 'pending'),
      ),
    )
    .orderBy(reminders.scheduledDate);

  return rows as Array<Reminder & { contactName: string }>;
}

// ---------------------------------------------------------------------------
// Smart Suggestions
// ---------------------------------------------------------------------------

/**
 * Generate suggested reminders based on:
 * 1. Contacts with unsettled udhar entries older than 7 days
 * 2. Historical settlement patterns (average days to settle per contact)
 *
 * Returns up to 10 suggestions, sorted by urgency (oldest first).
 */
export async function getSuggestedReminders(): Promise<SuggestedReminder[]> {
  const today = getToday();
  const todayDate = parseISO(today);
  const suggestions: SuggestedReminder[] = [];

  // -----------------------------------------------------------------------
  // Strategy 1: Contacts with unsettled entries older than 7 days
  // -----------------------------------------------------------------------
  const unsettledByContact = await db
    .select({
      contactId: udharTransactions.contactId,
      contactName: contacts.name,
      oldestDate: sql<string>`MIN(${udharTransactions.date})`,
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
    .orderBy(sql`MIN(${udharTransactions.date})`);

  for (const row of unsettledByContact) {
    const oldestDate = parseISO(row.oldestDate);
    const daysSince = differenceInDays(todayDate, oldestDate);

    if (daysSince >= 7 && Number(row.netDue) !== 0) {
      // Check that there isn't already a pending reminder for this contact
      const existingReminder = await db
        .select({ id: reminders.id })
        .from(reminders)
        .where(
          and(
            eq(reminders.contactId, row.contactId),
            eq(reminders.status, 'pending'),
          ),
        )
        .limit(1);

      if (existingReminder.length === 0) {
        suggestions.push({
          contactId: row.contactId,
          contactName: row.contactName,
          type: 'payment_due',
          reason: 'noPaidIn',
          daysSinceLastActivity: daysSince,
          netDue: Number(row.netDue),
          suggestedDate: today,
        });
      }
    }
  }

  // -----------------------------------------------------------------------
  // Strategy 2: Detect payment patterns
  // For contacts who have settled entries, compute the average settlement
  // time. If they have new unsettled entries nearing that average, suggest
  // a follow-up.
  // -----------------------------------------------------------------------
  const settlementPatterns = await db
    .select({
      contactId: udharTransactions.contactId,
      contactName: contacts.name,
      avgDaysToSettle: sql<number>`AVG(
        CAST(JULIANDAY(${udharTransactions.settledDate}) - JULIANDAY(${udharTransactions.date}) AS REAL)
      )`,
      settledCount: sql<number>`COUNT(*)`,
    })
    .from(udharTransactions)
    .innerJoin(contacts, eq(udharTransactions.contactId, contacts.id))
    .where(
      and(
        eq(udharTransactions.settled, true),
        eq(udharTransactions.isDeleted, false),
        sql`${udharTransactions.settledDate} IS NOT NULL`,
      ),
    )
    .groupBy(udharTransactions.contactId, contacts.name);

  for (const pattern of settlementPatterns) {
    const avgDays = Math.round(Number(pattern.avgDaysToSettle));
    const settledCount = Number(pattern.settledCount);

    // Only suggest if there's a meaningful pattern (at least 2 settlements)
    if (avgDays > 0 && settledCount >= 2) {
      // Check for unsettled entries for this contact
      const unsettled = await db
        .select({
          oldestDate: sql<string>`MIN(${udharTransactions.date})`,
          netDue: sql<number>`COALESCE(
            SUM(CASE WHEN ${udharTransactions.type} = 'given' THEN ${udharTransactions.amount} ELSE 0 END)
            - SUM(CASE WHEN ${udharTransactions.type} = 'received' THEN ${udharTransactions.amount} ELSE 0 END),
            0
          )`,
        })
        .from(udharTransactions)
        .where(
          and(
            eq(udharTransactions.contactId, pattern.contactId),
            eq(udharTransactions.settled, false),
            eq(udharTransactions.isDeleted, false),
          ),
        );

      const unsettledRow = unsettled[0];
      if (unsettledRow?.oldestDate && Number(unsettledRow.netDue) !== 0) {
        const daysSince = differenceInDays(todayDate, parseISO(unsettledRow.oldestDate));

        // Suggest if approaching or past the average settlement window
        if (daysSince >= avgDays - 2) {
          // Skip if already suggested by strategy 1
          const alreadySuggested = suggestions.some(
            (s) => s.contactId === pattern.contactId,
          );

          if (!alreadySuggested) {
            // Also skip if there's already a pending reminder
            const existingReminder = await db
              .select({ id: reminders.id })
              .from(reminders)
              .where(
                and(
                  eq(reminders.contactId, pattern.contactId),
                  eq(reminders.status, 'pending'),
                ),
              )
              .limit(1);

            if (existingReminder.length === 0) {
              suggestions.push({
                contactId: pattern.contactId,
                contactName: pattern.contactName,
                type: 'follow_up',
                reason: 'usuallyPays',
                daysSinceLastActivity: avgDays,
                netDue: Number(unsettledRow.netDue),
                suggestedDate: today,
              });
            }
          }
        }
      }
    }
  }

  // Return at most 10 suggestions, sorted by days since (most urgent first)
  return suggestions
    .sort((a, b) => b.daysSinceLastActivity - a.daysSinceLastActivity)
    .slice(0, 10);
}

// ---------------------------------------------------------------------------
// Notification Scheduling
// ---------------------------------------------------------------------------

/**
 * Schedule a local notification for a reminder.
 * Uses expo-notifications if available; returns the notification identifier.
 * Returns null if notifications are unavailable.
 */
export async function scheduleReminderNotification(
  reminder: Reminder,
): Promise<string | null> {
  const Notifications = await getNotificationsModule();
  if (!Notifications) {
    return null;
  }

  try {
    // Request permission (no-op if already granted)
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      console.warn('[reminderService] Notification permissions not granted.');
      return null;
    }

    // Build trigger date
    const [year, month, day] = reminder.scheduledDate.split('-').map(Number);
    let hours = 9; // Default to 9 AM
    let minutes = 0;

    if (reminder.scheduledTime) {
      const [h, m] = reminder.scheduledTime.split(':').map(Number);
      hours = h;
      minutes = m;
    }

    const triggerDate = new Date(year, month - 1, day, hours, minutes, 0);

    // Don't schedule if the date is in the past
    if (triggerDate.getTime() <= Date.now()) {
      return null;
    }

    // Fetch contact name for the notification body
    let contactName = 'Contact';
    try {
      const contactRows = await db
        .select({ name: contacts.name })
        .from(contacts)
        .where(eq(contacts.id, reminder.contactId))
        .limit(1);
      if (contactRows[0]) {
        contactName = contactRows[0].name;
      }
    } catch {
      // Ignore - use default
    }

    const title = reminder.type === 'payment_due'
      ? 'Payment Reminder'
      : reminder.type === 'follow_up'
        ? 'Follow Up'
        : 'Reminder';

    const body = reminder.message
      ? `${contactName}: ${reminder.message}`
      : `Reminder for ${contactName} - ${formatDate(reminder.scheduledDate)}`;

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: {
          reminderId: reminder.id,
          contactId: reminder.contactId,
          type: reminder.type,
        },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
      },
    });

    return notificationId;
  } catch (error) {
    console.warn('[reminderService] Failed to schedule notification:', error);
    return null;
  }
}

/**
 * Cancel a previously scheduled notification.
 */
export async function cancelReminderNotification(
  notificationId: string,
): Promise<void> {
  const Notifications = await getNotificationsModule();
  if (!Notifications) {
    return;
  }

  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.warn('[reminderService] Failed to cancel notification:', error);
  }
}

// ---------------------------------------------------------------------------
// Convenience export as a service object
// ---------------------------------------------------------------------------

export const reminderService = {
  addReminder,
  updateReminder,
  deleteReminder,
  dismissReminder,
  getReminders,
  getActiveRemindersWithContacts,
  getSuggestedReminders,
  scheduleReminderNotification,
  cancelReminderNotification,
};
