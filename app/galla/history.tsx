/**
 * History Screen - Galla (Cash Book)
 *
 * Browse past transactions by date.
 * Features:
 * - Prev/Next day navigation with displayed date
 * - FlatList of entries for the selected date
 * - TransactionRow for each entry
 * - EmptyState when no entries for the selected date
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { format, addDays, subDays, parseISO, isToday as dfIsToday } from 'date-fns';

import { TransactionRow } from '@/src/components/ui/TransactionRow';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { useLiveGallaEntries } from '@/src/hooks/useLiveGallaEntries';
import type { GallaEntry } from '@/src/services/gallaService';
import { getToday, formatDate, formatTime } from '@/src/utils/date';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius, hitSlop } from '@/src/theme/spacing';

export default function HistoryScreen() {
  const { t } = useTranslation('galla');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();

  const todayStr = getToday();
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const { entries, isLoading, refresh } = useLiveGallaEntries(selectedDate);

  // Determine if we are on today (disable "next" button)
  const isOnToday = selectedDate === todayStr;

  // Formatted display date
  const displayDate = useMemo(() => {
    const d = parseISO(selectedDate);
    if (dfIsToday(d)) {
      return `${tCommon('today')} - ${formatDate(selectedDate)}`;
    }
    return formatDate(selectedDate);
  }, [selectedDate, tCommon]);

  const handleGoBack = useCallback(() => {
    router.back();
  }, [router]);

  const handlePrevDay = useCallback(() => {
    setSelectedDate((prev) => {
      const d = parseISO(prev);
      return format(subDays(d, 1), 'yyyy-MM-dd');
    });
  }, []);

  const handleNextDay = useCallback(() => {
    if (isOnToday) return;
    setSelectedDate((prev) => {
      const d = parseISO(prev);
      const next = addDays(d, 1);
      const todayDate = parseISO(todayStr);
      // Don't go past today
      if (next > todayDate) {
        return todayStr;
      }
      return format(next, 'yyyy-MM-dd');
    });
  }, [isOnToday, todayStr]);

  const handleGoToToday = useCallback(() => {
    setSelectedDate(todayStr);
  }, [todayStr]);

  const renderEntry = useCallback(
    ({ item }: { item: GallaEntry }) => (
      <TransactionRow
        type={item.type as 'inflow' | 'outflow'}
        amount={item.amount}
        description={item.description ?? undefined}
        category={item.category ?? undefined}
        contactName={undefined}
        time={item.createdAt ? formatTime(item.createdAt) : ''}
      />
    ),
    [],
  );

  const keyExtractor = useCallback((item: GallaEntry) => item.id, []);

  const ListEmptyComponent = useCallback(
    () =>
      isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <EmptyState message={t('noEntries')} icon="calendar-blank-outline" />
      ),
    [isLoading, t],
  );

  // Compute summary for the selected date
  const daySummary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    for (const entry of entries) {
      if (entry.type === 'inflow') {
        totalIn += entry.amount;
      } else {
        totalOut += entry.amount;
      }
    }
    return { totalIn, totalOut, net: totalIn - totalOut };
  }, [entries]);

  const ListFooterComponent = useCallback(
    () =>
      entries.length > 0 ? (
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryAmount, styles.inflowColor]}>
                +{daySummary.totalIn}
              </Text>
              <Text style={styles.summaryLabel}>{t('totalIn')}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryAmount, styles.outflowColor]}>
                -{daySummary.totalOut}
              </Text>
              <Text style={styles.summaryLabel}>{t('totalOut')}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryAmount, styles.netColor]}>
                {daySummary.net >= 0 ? '+' : ''}{daySummary.net}
              </Text>
              <Text style={styles.summaryLabel}>{t('net')}</Text>
            </View>
          </View>
        </View>
      ) : null,
    [entries.length, daySummary, t],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleGoBack}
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
          <Text style={styles.headerTitle}>{t('history')}</Text>
        </View>

        {/* Today button - quick jump to today */}
        {!isOnToday ? (
          <TouchableOpacity
            onPress={handleGoToToday}
            hitSlop={hitSlop.large}
            style={styles.todayButton}
            accessibilityLabel={tCommon('today')}
            accessibilityRole="button"
          >
            <Text style={styles.todayButtonText}>{tCommon('today')}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      {/* Date Navigation */}
      <View style={styles.dateNav}>
        <TouchableOpacity
          onPress={handlePrevDay}
          hitSlop={hitSlop.large}
          style={styles.dateNavButton}
          accessibilityLabel="Previous day"
          accessibilityRole="button"
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={28}
            color={colors.text}
          />
        </TouchableOpacity>

        <View style={styles.dateDisplay}>
          <MaterialCommunityIcons
            name="calendar"
            size={18}
            color={colors.primary}
            style={styles.calendarIcon}
          />
          <Text style={styles.dateText}>{displayDate}</Text>
        </View>

        <TouchableOpacity
          onPress={handleNextDay}
          hitSlop={hitSlop.large}
          style={[
            styles.dateNavButton,
            isOnToday && styles.dateNavButtonDisabled,
          ]}
          disabled={isOnToday}
          accessibilityLabel="Next day"
          accessibilityRole="button"
        >
          <MaterialCommunityIcons
            name="chevron-right"
            size={28}
            color={isOnToday ? colors.textMuted : colors.text}
          />
        </TouchableOpacity>
      </View>

      {/* Entry count */}
      {entries.length > 0 && (
        <View style={styles.entryCountRow}>
          <Text style={styles.entryCount}>
            {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
          </Text>
        </View>
      )}

      {/* Entry List */}
      <FlatList
        data={entries}
        renderItem={renderEntry}
        keyExtractor={keyExtractor}
        ListEmptyComponent={ListEmptyComponent}
        ListFooterComponent={ListFooterComponent}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshing={isLoading}
        onRefresh={refresh}
      />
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
    width: 50,
  },
  todayButton: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  todayButtonText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textOnPrimary,
  },

  // Date navigation
  dateNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dateNavButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.sm,
  },
  dateNavButtonDisabled: {
    opacity: 0.4,
  },
  dateDisplay: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarIcon: {
    marginRight: spacing.sm,
  },
  dateText: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },

  // Entry count
  entryCountRow: {
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm + 4,
    paddingBottom: spacing.xs,
  },
  entryCount: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
  },

  // List
  listContent: {
    backgroundColor: colors.background,
    flexGrow: 1,
    paddingBottom: spacing.xl,
  },

  // Loading
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },

  // Summary
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryDivider: {
    width: 1,
    height: 36,
    backgroundColor: colors.border,
  },
  summaryAmount: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    marginBottom: spacing.xs,
  },
  inflowColor: {
    color: colors.income,
  },
  outflowColor: {
    color: colors.expense,
  },
  netColor: {
    color: colors.secondary,
  },
  summaryLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
  },
});
