import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { expoDb } from '@/src/db/client';
import { colors } from '@/src/theme/colors';

/**
 * DatabaseProvider
 *
 * Runs SQLite migrations on mount, shows a loading indicator while
 * the schema is being created, and renders children once ready.
 */
export function DatabaseProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      // Run migrations synchronously using execSync.
      // All statements use CREATE TABLE IF NOT EXISTS so they are safe to re-run.
      expoDb.execSync(`
        CREATE TABLE IF NOT EXISTS \`contacts\` (
          \`id\`          text PRIMARY KEY NOT NULL,
          \`name\`        text NOT NULL,
          \`phone\`       text,
          \`type\`        text NOT NULL,
          \`notes\`       text,
          \`created_at\`  integer NOT NULL,
          \`updated_at\`  integer NOT NULL,
          \`synced_at\`   integer,
          \`is_deleted\`  integer DEFAULT false
        );

        CREATE TABLE IF NOT EXISTS \`galla_transactions\` (
          \`id\`              text PRIMARY KEY NOT NULL,
          \`date\`            text NOT NULL,
          \`type\`            text NOT NULL,
          \`amount\`          real NOT NULL,
          \`category\`        text,
          \`description\`     text,
          \`contact_id\`      text REFERENCES \`contacts\`(\`id\`),
          \`payment_mode\`    text DEFAULT 'cash',
          \`linked_udhar_id\` text,
          \`voice_raw\`       text,
          \`created_at\`      integer NOT NULL,
          \`updated_at\`      integer NOT NULL,
          \`synced_at\`       integer,
          \`is_deleted\`      integer DEFAULT false
        );

        CREATE TABLE IF NOT EXISTS \`udhar_transactions\` (
          \`id\`              text PRIMARY KEY NOT NULL,
          \`date\`            text NOT NULL,
          \`type\`            text NOT NULL,
          \`amount\`          real NOT NULL,
          \`contact_id\`      text NOT NULL REFERENCES \`contacts\`(\`id\`),
          \`description\`     text,
          \`due_date\`        text,
          \`linked_galla_id\` text,
          \`settled\`         integer DEFAULT false,
          \`settled_date\`    text,
          \`voice_raw\`       text,
          \`created_at\`      integer NOT NULL,
          \`updated_at\`      integer NOT NULL,
          \`synced_at\`       integer,
          \`is_deleted\`      integer DEFAULT false
        );

        CREATE TABLE IF NOT EXISTS \`daily_closings\` (
          \`id\`               text PRIMARY KEY NOT NULL,
          \`date\`             text NOT NULL UNIQUE,
          \`opening_balance\`  real NOT NULL,
          \`total_inflow\`     real NOT NULL,
          \`total_outflow\`    real NOT NULL,
          \`expected_balance\` real NOT NULL,
          \`actual_balance\`   real,
          \`mismatch\`         real,
          \`mismatch_note\`    text,
          \`closed_at\`        integer,
          \`status\`           text DEFAULT 'open',
          \`created_at\`       integer NOT NULL,
          \`synced_at\`        integer
        );

        CREATE TABLE IF NOT EXISTS \`reminders\` (
          \`id\`              text PRIMARY KEY NOT NULL,
          \`contact_id\`      text NOT NULL REFERENCES \`contacts\`(\`id\`),
          \`udhar_id\`        text REFERENCES \`udhar_transactions\`(\`id\`),
          \`type\`            text NOT NULL,
          \`scheduled_date\`  text NOT NULL,
          \`scheduled_time\`  text,
          \`message\`         text,
          \`status\`          text DEFAULT 'pending',
          \`notification_id\` text,
          \`created_at\`      integer NOT NULL,
          \`synced_at\`       integer
        );

        CREATE TABLE IF NOT EXISTS \`sync_outbox\` (
          \`id\`            text PRIMARY KEY NOT NULL,
          \`table_name\`    text NOT NULL,
          \`record_id\`     text NOT NULL,
          \`operation\`     text NOT NULL,
          \`payload\`       text NOT NULL,
          \`created_at\`    integer NOT NULL,
          \`synced_at\`     integer,
          \`status\`        text DEFAULT 'pending',
          \`retry_count\`   integer DEFAULT 0,
          \`error_message\` text
        );

        CREATE TABLE IF NOT EXISTS \`app_settings\` (
          \`key\`   text PRIMARY KEY NOT NULL,
          \`value\` text NOT NULL
        );
      `);
      setIsReady(true);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown database error';
      console.error('DatabaseProvider migration error:', message);
      setError(message);
    }
  }, []);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Database Error</Text>
        <Text style={styles.errorMessage}>{error}</Text>
      </View>
    );
  }

  if (!isReady) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: 24,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.error,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
