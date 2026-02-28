/**
 * Galla (Cash Book) - Main Tab Screen
 *
 * The home screen of Sahaj Khata. Shows:
 * - Balance header card (opening, running, inflow/outflow)
 * - Today's transaction list with pull-to-refresh
 * - Daily summary at the bottom
 * - Floating action button to add new entries
 * - Tap an entry for edit/delete options
 */

import React, { useCallback } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { GallaBalanceHeader } from '@/src/components/galla/GallaBalanceHeader';
import { GallaDailySummary } from '@/src/components/galla/GallaDailySummary';
import { TransactionRow } from '@/src/components/ui/TransactionRow';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { useLiveGallaBalance } from '@/src/hooks/useLiveGallaBalance';
import { useLiveGallaEntries } from '@/src/hooks/useLiveGallaEntries';
import { gallaService } from '@/src/services/gallaService';
import type { GallaEntry } from '@/src/services/gallaService';
import { getToday, formatTime } from '@/src/utils/date';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';

export default function GallaScreen() {
  const { t } = useTranslation('galla');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();
  const today = getToday();

  const {
    openingBalance,
    todaySummary,
    runningBalance,
    isLoading: isBalanceLoading,
    refresh: refreshBalance,
  } = useLiveGallaBalance();

  const {
    entries,
    isLoading: isEntriesLoading,
    refresh: refreshEntries,
  } = useLiveGallaEntries(today);

  const isRefreshing = isBalanceLoading || isEntriesLoading;

  const handleRefresh = useCallback(async () => {
    await Promise.all([refreshBalance(), refreshEntries()]);
  }, [refreshBalance, refreshEntries]);

  // Refresh data every time the screen regains focus (e.g. after adding an entry)
  useFocusEffect(
    useCallback(() => {
      handleRefresh();
    }, [handleRefresh]),
  );

  const handleAddEntry = useCallback(() => {
    router.push('/galla/add-entry');
  }, [router]);

  const handleViewHistory = useCallback(() => {
    router.push('/galla/history');
  }, [router]);

  const handleEntryPress = useCallback(
    (entry: GallaEntry) => {
      Alert.alert(
        entry.description || entry.category || t('addEntry'),
        `${entry.type === 'inflow' ? t('cashIn') : t('cashOut')}`,
        [
          {
            text: tCommon('delete'),
            style: 'destructive',
            onPress: async () => {
              try {
                await gallaService.deleteGallaEntry(entry.id);
                await handleRefresh();
              } catch (error) {
                console.error('[GallaScreen] Delete failed:', error);
              }
            },
          },
          {
            text: tCommon('cancel'),
            style: 'cancel',
          },
        ],
      );
    },
    [t, tCommon, handleRefresh],
  );

  const renderEntry = useCallback(
    ({ item }: { item: GallaEntry }) => (
      <TransactionRow
        type={item.type as 'inflow' | 'outflow'}
        amount={item.amount}
        description={item.description ?? undefined}
        category={item.category ?? undefined}
        contactName={undefined}
        time={item.createdAt ? formatTime(item.createdAt) : ''}
        onPress={() => handleEntryPress(item)}
      />
    ),
    [handleEntryPress],
  );

  const keyExtractor = useCallback((item: GallaEntry) => item.id, []);

  const ListHeaderComponent = useCallback(
    () => (
      <View>
        {/* Balance Header Card */}
        <GallaBalanceHeader
          openingBalance={openingBalance}
          runningBalance={runningBalance}
          todayInflow={todaySummary.totalInflow}
          todayOutflow={todaySummary.totalOutflow}
          isLoading={isBalanceLoading}
        />

        {/* Section header with History link */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{tCommon('today')}</Text>
          <TouchableOpacity onPress={handleViewHistory} activeOpacity={0.6}>
            <Text style={styles.historyLink}>{t('history')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    ),
    [
      openingBalance,
      runningBalance,
      todaySummary,
      isBalanceLoading,
      tCommon,
      t,
      handleViewHistory,
    ],
  );

  const ListEmptyComponent = useCallback(
    () =>
      isEntriesLoading ? null : (
        <EmptyState message={t('noEntries')} icon="cash-register" />
      ),
    [isEntriesLoading, t],
  );

  const ListFooterComponent = useCallback(
    () =>
      entries.length > 0 ? (
        <GallaDailySummary
          totalInflow={todaySummary.totalInflow}
          totalOutflow={todaySummary.totalOutflow}
          net={todaySummary.net}
        />
      ) : null,
    [entries.length, todaySummary],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('title')}</Text>
      </View>

      {/* Transaction List */}
      <FlatList
        data={entries}
        renderItem={renderEntry}
        keyExtractor={keyExtractor}
        ListHeaderComponent={ListHeaderComponent}
        ListEmptyComponent={ListEmptyComponent}
        ListFooterComponent={ListFooterComponent}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshing={isRefreshing}
        onRefresh={handleRefresh}
      />

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={handleAddEntry}
        activeOpacity={0.8}
        accessibilityLabel={t('addEntry')}
        accessibilityRole="button"
      >
        <MaterialCommunityIcons name="plus" size={28} color={colors.white} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const FAB_SIZE = 56;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  header: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h2,
    lineHeight: lineHeight.h2,
    color: colors.textOnPrimary,
  },
  listContent: {
    backgroundColor: colors.background,
    flexGrow: 1,
    paddingBottom: FAB_SIZE + spacing.xl + spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  sectionTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  historyLink: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.primary,
  },
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.md,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
      },
      android: {
        elevation: 8,
      },
    }),
  },
});
