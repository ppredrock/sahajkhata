import React from 'react';
import { DatabaseProvider } from './DatabaseProvider';
import { AuthGate } from './AuthGate';
import { SyncProvider } from './SyncProvider';
import '@/src/i18n'; // Initialize i18n

/**
 * AppProviders
 *
 * Wraps the entire app in all required context providers.
 * Order: Database -> Auth -> Sync -> children
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <DatabaseProvider>
      <AuthGate>
        <SyncProvider>{children}</SyncProvider>
      </AuthGate>
    </DatabaseProvider>
  );
}
