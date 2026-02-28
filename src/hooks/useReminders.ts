/**
 * Sahaj Khata - useReminders hook
 *
 * Provides reactive state for payment reminders:
 * - Active reminders (pending) with contact names
 * - Smart suggestions for overdue contacts
 * - Methods to add, dismiss, and refresh reminders
 *
 * Uses manual refresh (same pattern as useLiveUdharSummary).
 */

import { useState, useEffect, useCallback } from 'react';
import {
  reminderService,
  type ReminderInput,
  type SuggestedReminder,
} from '@/src/services/reminderService';
import type { Reminder } from '@/src/services/reminderService';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ReminderWithContact = Reminder & { contactName: string };

type UseRemindersState = {
  /** Active (pending) reminders with contact names */
  reminders: ReminderWithContact[];
  /** Smart suggestions based on overdue entries and patterns */
  suggestions: SuggestedReminder[];
  /** Whether the initial data load is in progress */
  isLoading: boolean;
  /** Add a new reminder */
  addReminder: (data: ReminderInput) => Promise<void>;
  /** Dismiss (mark as dismissed) a reminder */
  dismissReminder: (id: string) => Promise<void>;
  /** Delete a reminder permanently */
  deleteReminder: (id: string) => Promise<void>;
  /** Manually re-fetch all reminders and suggestions */
  refresh: () => Promise<void>;
};

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useReminders(): UseRemindersState {
  const [remindersList, setRemindersList] = useState<ReminderWithContact[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestedReminder[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [activeReminders, suggestedReminders] = await Promise.all([
        reminderService.getActiveRemindersWithContacts(),
        reminderService.getSuggestedReminders(),
      ]);
      setRemindersList(activeReminders);
      setSuggestions(suggestedReminders);
    } catch (error) {
      console.error('[useReminders] Failed to refresh:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleAddReminder = useCallback(
    async (data: ReminderInput) => {
      await reminderService.addReminder(data);
      await refresh();
    },
    [refresh],
  );

  const handleDismissReminder = useCallback(
    async (id: string) => {
      await reminderService.dismissReminder(id);
      await refresh();
    },
    [refresh],
  );

  const handleDeleteReminder = useCallback(
    async (id: string) => {
      await reminderService.deleteReminder(id);
      await refresh();
    },
    [refresh],
  );

  return {
    reminders: remindersList,
    suggestions,
    isLoading,
    addReminder: handleAddReminder,
    dismissReminder: handleDismissReminder,
    deleteReminder: handleDeleteReminder,
    refresh,
  };
}
