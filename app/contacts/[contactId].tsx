/**
 * Contact Detail Screen - Smart Supplier/Customer Card with Live Intelligence
 *
 * Shows:
 * - Header with contact name and back button
 * - SupplierCard or CustomerCard based on contact type (with live stats from useContactStats)
 * - DueAmountBadge for outstanding amounts
 * - Combined transaction history (galla + udhar entries)
 * - Action buttons: "Add Entry", "Send Reminder"
 *
 * Stats are refreshed automatically when the screen gains focus via useFocusEffect.
 */

import React, { useCallback, useState } from 'react';
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { SupplierCard } from '@/src/components/contacts/SupplierCard';
import { CustomerCard } from '@/src/components/contacts/CustomerCard';
import { DueAmountBadge } from '@/src/components/udhar/DueAmountBadge';
import { BigButton } from '@/src/components/ui/BigButton';
import { TransactionRow } from '@/src/components/ui/TransactionRow';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { useContactStats } from '@/src/hooks/useContactStats';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius, hitSlop } from '@/src/theme/spacing';
import { formatRupee } from '@/src/utils/currency';
import { formatRelativeDate, formatTime } from '@/src/utils/date';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Contact {
  id: string;
  name: string;
  phone?: string;
  type: 'supplier' | 'customer' | 'both';
  notes?: string;
}

/** Unified transaction entry from galla or udhar */
interface CombinedTransaction {
  id: string;
  source: 'galla' | 'udhar';
  type: 'inflow' | 'outflow';
  amount: number;
  description?: string;
  date: string;
  createdAt: string;
  settled?: boolean;
  category?: string;
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function ContactDetailScreen() {
  const { t } = useTranslation('contacts');
  const { t: tUdhar } = useTranslation('udhar');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();
  const { contactId } = useLocalSearchParams<{ contactId: string }>();

  const [contact, setContact] = useState<Contact | null>(null);
  const [combinedTransactions, setCombinedTransactions] = useState<CombinedTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Live stats from the useContactStats hook
  const stats = useContactStats(contactId ?? '');

  // ---------------------------------------------------------------------------
  // Data loading
  // ---------------------------------------------------------------------------

  const loadData = useCallback(async () => {
    if (!contactId) return;
    setIsLoading(true);

    try {
      // Load contact details
      try {
        const { contactService } = await import('@/src/services/contactService');
        const contactData = await contactService.getContact(contactId);
        if (contactData) {
          setContact({
            id: contactData.id,
            name: contactData.name,
            phone: contactData.phone ?? undefined,
            type: (contactData.type as 'supplier' | 'customer' | 'both') || 'customer',
            notes: contactData.notes ?? undefined,
          });
        }
      } catch (error) {
        console.warn('[ContactDetail] Failed to load contact:', error);
      }

      // Load combined transaction history (galla + udhar)
      const transactions: CombinedTransaction[] = [];

      try {
        const { udharService } = await import('@/src/services/udharService');
        const udharEntries = await udharService.getUdharEntries(contactId);
        for (const e of udharEntries) {
          transactions.push({
            id: `udhar-${e.id}`,
            source: 'udhar',
            type: e.type === 'given' ? 'outflow' : 'inflow',
            amount: e.amount,
            description: e.description ?? undefined,
            date: e.date ?? String(e.createdAt),
            createdAt: String(e.createdAt),
            settled: e.settled || false,
            category: e.type === 'given' ? 'given' : 'received',
          });
        }
      } catch (error) {
        console.warn('[ContactDetail] Failed to load udhar entries:', error);
      }

      try {
        const { gallaService } = await import('@/src/services/gallaService');
        const gallaEntries = await gallaService.getGallaEntriesByDateRange('2000-01-01', '2099-12-31');
        const contactGallaEntries = gallaEntries.filter((e: any) => e.contactId === contactId);
        for (const e of contactGallaEntries) {
          transactions.push({
            id: `galla-${e.id}`,
            source: 'galla',
            type: e.type as 'inflow' | 'outflow',
            amount: e.amount,
            description: e.description ?? e.category ?? undefined,
            date: e.date,
            createdAt: String(e.createdAt),
            category: e.category ?? undefined,
          });
        }
      } catch (error) {
        // gallaService.getTransactionsByContact may not exist yet; that's ok
        console.warn('[ContactDetail] Failed to load galla entries:', error);
      }

      // Sort combined transactions by date (newest first), then by createdAt
      transactions.sort((a, b) => {
        const dateCompare = b.date.localeCompare(a.date);
        if (dateCompare !== 0) return dateCompare;
        return b.createdAt.localeCompare(a.createdAt);
      });

      setCombinedTransactions(transactions);
    } finally {
      setIsLoading(false);
    }
  }, [contactId]);

  // Refresh data + stats when screen is focused
  useFocusEffect(
    useCallback(() => {
      loadData();
      stats.refresh();
    }, [loadData, stats.refresh]),
  );

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleAddEntry = useCallback(() => {
    router.push('/udhar/add-entry');
  }, [router]);

  const handleSendReminder = useCallback(() => {
    console.log('[ContactDetail] Send reminder tapped for:', contactId);
  }, [contactId]);

  const handleSettleEntry = useCallback(
    async (entryId: string) => {
      // entryId is prefixed with "udhar-", strip the prefix
      const realId = entryId.replace('udhar-', '');
      try {
        const { udharService } = await import('@/src/services/udharService');
        await udharService.settleUdharEntry(realId);
        await loadData();
        await stats.refresh();
      } catch (error) {
        console.warn('[ContactDetail] Failed to settle entry:', error);
      }
    },
    [loadData, stats.refresh],
  );

  // ---------------------------------------------------------------------------
  // Derived values
  // ---------------------------------------------------------------------------

  const displayName = contact?.name || 'Contact';
  const displayType = (contact?.type || 'customer') as 'supplier' | 'customer' | 'both';
  const isSupplier = displayType === 'supplier';

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleBack}
          hitSlop={hitSlop.large}
          style={styles.backButton}
          accessibilityLabel={tCommon('back')}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={colors.textOnPrimary}
          />
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {displayName}
          </Text>
        </View>

        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={async () => {
              await loadData();
              await stats.refresh();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Smart Card: SupplierCard or CustomerCard based on type */}
        {isSupplier ? (
          <SupplierCard
            contactId={contactId ?? ''}
            name={displayName}
            phone={contact?.phone}
            type={displayType}
          />
        ) : (
          <CustomerCard
            contactId={contactId ?? ''}
            name={displayName}
            phone={contact?.phone}
            type={displayType}
          />
        )}

        {/* Due Amount Badge (if non-zero) */}
        {!stats.isLoading && stats.pendingDues !== 0 && (
          <View style={styles.dueBadgeContainer}>
            <DueAmountBadge amount={stats.pendingDues} size="large" />
          </View>
        )}

        {/* Contact Notes */}
        {contact?.notes ? (
          <View style={styles.notesContainer}>
            <Text style={styles.contactNotes}>{contact.notes}</Text>
          </View>
        ) : null}

        {/* Transaction History (combined galla + udhar) */}
        <View style={styles.transactionSection}>
          <Text style={styles.sectionTitle}>
            {t('transactionHistory')}
          </Text>
          {combinedTransactions.length === 0 && !isLoading ? (
            <EmptyState message={t('noTransactions')} icon="notebook-outline" />
          ) : (
            combinedTransactions.map((tx) => (
              <TouchableOpacity
                key={tx.id}
                onPress={() => {
                  if (tx.source === 'udhar' && !tx.settled) {
                    handleSettleEntry(tx.id);
                  }
                }}
                activeOpacity={tx.source === 'udhar' && !tx.settled ? 0.6 : 1}
              >
                <TransactionRow
                  type={tx.type}
                  amount={tx.amount}
                  description={tx.description}
                  category={tx.category ?? tx.type}
                  time={tx.createdAt ? formatTime(tx.createdAt) : ''}
                />
                {/* Source indicator + settled badge */}
                <View style={styles.txMetaRow}>
                  <View style={[
                    styles.sourceBadge,
                    tx.source === 'galla' ? styles.sourceBadgeGalla : styles.sourceBadgeUdhar,
                  ]}>
                    <Text style={[
                      styles.sourceBadgeText,
                      tx.source === 'galla' ? styles.sourceBadgeTextGalla : styles.sourceBadgeTextUdhar,
                    ]}>
                      {tx.source === 'galla' ? tCommon('tabs.galla') : tCommon('tabs.udhar')}
                    </Text>
                  </View>
                  {tx.settled && (
                    <View style={styles.settledBadge}>
                      <Text style={styles.settledText}>{tUdhar('settled')}</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        <View style={styles.actionButton}>
          <BigButton
            title={tUdhar('addEntry')}
            onPress={handleAddEntry}
            variant="primary"
            icon="plus"
          />
        </View>
        <View style={styles.actionGap} />
        <View style={styles.actionButton}>
          <BigButton
            title={t('sendReminder')}
            onPress={handleSendReminder}
            variant="secondary"
            icon="bell-outline"
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  header: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.textOnPrimary,
  },
  headerSpacer: {
    width: 36,
  },

  // Scrollable content
  scrollView: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: spacing.xxl + 120, // space for action buttons
  },

  // Due badge
  dueBadgeContainer: {
    alignItems: 'center',
    marginTop: spacing.sm,
  },

  // Notes
  notesContainer: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  contactNotes: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },

  // Transaction section
  transactionSection: {
    marginTop: spacing.md,
  },
  sectionTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },

  // Transaction meta row (source badge + settled badge)
  txMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  sourceBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
  },
  sourceBadgeGalla: {
    backgroundColor: colors.primaryLight,
  },
  sourceBadgeUdhar: {
    backgroundColor: colors.secondaryLight,
  },
  sourceBadgeText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption - 1,
    lineHeight: lineHeight.caption,
  },
  sourceBadgeTextGalla: {
    color: colors.primary,
  },
  sourceBadgeTextUdhar: {
    color: colors.secondary,
  },
  settledBadge: {
    backgroundColor: colors.successLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.xs,
  },
  settledText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption - 1,
    lineHeight: lineHeight.caption,
    color: colors.income,
  },

  // Action buttons
  actionsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    paddingBottom: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  actionButton: {
    flex: 1,
  },
  actionGap: {
    width: spacing.sm + 4,
  },
});
