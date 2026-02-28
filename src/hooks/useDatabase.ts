/**
 * Sahaj Khata - useDatabase hook
 *
 * Simple hook that returns the Drizzle database instance.
 * Keeps components decoupled from the direct import path of the client.
 */

import { db } from '@/src/db/client';

export function useDatabase() {
  return db;
}
