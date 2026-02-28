/**
 * Monthly Snapshot Screen
 *
 * Comprehensive monthly profit and cash flow overview.
 * Shows big numbers for sales/purchases/margin, visual bars,
 * cash-in-hand trend, top suppliers/customers, and transaction count.
 *
 * Bilingual labels throughout. Pull-to-refresh supported.
 */

import React, { useState, useCallback } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';

import { colors } from '@/src/theme/colors';
import { spacing, borderRadius } from '@/src/theme/spacing';
import {
  fontFamily,
  fontWeight,
  fontSize,
  lineHeight,
  textStyles,
} from '@/src/theme/typography';
import { formatRupee } from '@/src/utils/currency';
import { useMonthlyReport } from '@/src/hooks/useMonthlyReport';
import { MonthSelector } from '@/src/components/reports/MonthSelector';
import { ProfitBar } from '@/src/components/reports/ProfitBar';
import { CashTrendLine } from '@/src/components/reports/CashTrendLine';

export default function MonthlySnapshotScreen() {
  const router = useRouter();
  const { t } = useTranslation('reports');

  // Default to the current calendar month
  const [selectedMonth, setSelectedMonth] = useState(() =>
    format(new Date(), 'yyyy-MM'),
  );

  const { report, isLoading, refresh } = useMonthlyReport(selectedMonth);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handlePullToRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  }, [refresh]);

  const hasData = report !== null && report.transactionCount > 0;

  // Maximum value for the bar chart (used to scale all bars proportionally)
  const barMaxValue = report
    ? Math.max(
        report.totalSales,
        report.totalPurchases,
        report.totalExpenses,
        1, // avoid division by zero
      )
    : 1;

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
            accessibilityLabel={t('common:back')}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons
              name="arrow-left"
              size={24}
              color={colors.textOnPrimary}
            />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {t('monthlySnapshot')}
            {'\n'}
            <Text style={styles.headerTitleHi}>मासिक रिपोर्ट</Text>
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* ── Month Selector ── */}
        <MonthSelector
          currentMonth={selectedMonth}
          onMonthChange={setSelectedMonth}
        />
      </View>

      {/* ── Content ── */}
      {isLoading && !isRefreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.secondary} />
          <Text style={styles.loadingText}>{t('common:loading')}</Text>
        </View>
      ) : !hasData ? (
        <ScrollView
          contentContainerStyle={styles.emptyContainer}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handlePullToRefresh}
              tintColor={colors.secondary}
            />
          }
        >
          <MaterialCommunityIcons
            name="chart-bar"
            size={64}
            color={colors.textMuted}
          />
          <Text style={styles.emptyText}>{t('noData')}</Text>
          <Text style={styles.emptyTextHi}>इस महीने का कोई डेटा नहीं</Text>
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handlePullToRefresh}
              tintColor={colors.secondary}
            />
          }
        >
          {/* ── Big Numbers ── */}
          <View style={styles.card}>
            {/* Total Sales */}
            <View style={styles.bigNumberRow}>
              <View>
                <Text style={styles.bigNumberLabel}>
                  {t('totalSales')} / कुल बिक्री
                </Text>
              </View>
              <Text style={[styles.bigNumber, { color: colors.income }]}>
                {formatRupee(report!.totalSales)}
              </Text>
            </View>

            <View style={styles.divider} />

            {/* Total Purchases */}
            <View style={styles.bigNumberRow}>
              <View>
                <Text style={styles.bigNumberLabel}>
                  {t('totalPurchases')} / कुल खरीद
                </Text>
              </View>
              <Text style={[styles.bigNumber, { color: colors.expense }]}>
                {formatRupee(report!.totalPurchases)}
              </Text>
            </View>

            <View style={styles.divider} />

            {/* Estimated Gross Margin */}
            <View style={styles.bigNumberRow}>
              <View>
                <Text style={styles.bigNumberLabel}>
                  {t('grossMargin')} / सकल मुनाफा
                </Text>
              </View>
              <Text
                style={[
                  styles.bigNumberBold,
                  {
                    color:
                      report!.estimatedGrossMargin >= 0
                        ? colors.secondary
                        : colors.expense,
                  },
                ]}
              >
                {formatRupee(report!.estimatedGrossMargin)}
              </Text>
            </View>
          </View>

          {/* ── Profit Bars ── */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              {t('salesVsPurchases')} / बिक्री बनाम खरीद
            </Text>
            <View style={styles.sectionContent}>
              <ProfitBar
                label={`${t('totalSales')} / बिक्री`}
                value={report!.totalSales}
                maxValue={barMaxValue}
                color={colors.income}
              />
              <ProfitBar
                label={`${t('totalPurchases')} / खरीद`}
                value={report!.totalPurchases}
                maxValue={barMaxValue}
                color={colors.expense}
              />
              <ProfitBar
                label={`${t('totalExpenses')} / खर्चे`}
                value={report!.totalExpenses}
                maxValue={barMaxValue}
                color={colors.warning}
              />
            </View>
          </View>

          {/* ── Cash Trend ── */}
          {report!.cashInHandTrend.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                {t('cashTrend')} / कैश ट्रेंड
              </Text>
              <CashTrendLine data={report!.cashInHandTrend} />
            </View>
          )}

          {/* ── Top Suppliers ── */}
          {report!.topSuppliers.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                {t('topSuppliers')} / प्रमुख सप्लायर
              </Text>
              <View style={styles.sectionContent}>
                {report!.topSuppliers.map((supplier, index) => (
                  <View key={`supplier-${index}`} style={styles.rankRow}>
                    <View style={styles.rankBadge}>
                      <Text style={styles.rankText}>{index + 1}</Text>
                    </View>
                    <Text style={styles.rankName} numberOfLines={1}>
                      {supplier.name}
                    </Text>
                    <Text style={[styles.rankAmount, { color: colors.expense }]}>
                      {formatRupee(supplier.amount)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* ── Top Customers ── */}
          {report!.topCustomers.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                {t('topCustomers')} / प्रमुख ग्राहक
              </Text>
              <View style={styles.sectionContent}>
                {report!.topCustomers.map((customer, index) => (
                  <View key={`customer-${index}`} style={styles.rankRow}>
                    <View
                      style={[
                        styles.rankBadge,
                        { backgroundColor: colors.secondaryLight },
                      ]}
                    >
                      <Text
                        style={[
                          styles.rankText,
                          { color: colors.secondary },
                        ]}
                      >
                        {index + 1}
                      </Text>
                    </View>
                    <Text style={styles.rankName} numberOfLines={1}>
                      {customer.name}
                    </Text>
                    <Text style={[styles.rankAmount, { color: colors.income }]}>
                      {formatRupee(customer.amount)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* ── Transaction Count ── */}
          <View style={styles.card}>
            <View style={styles.transactionCountRow}>
              <MaterialCommunityIcons
                name="receipt"
                size={20}
                color={colors.textSecondary}
              />
              <Text style={styles.transactionCountLabel}>
                {t('transactions')} / लेन-देन
              </Text>
              <Text style={styles.transactionCountValue}>
                {report!.transactionCount}
              </Text>
            </View>
          </View>

          {/* Bottom padding */}
          <View style={styles.bottomSpacer} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.secondary,
  },

  // ── Header ──
  header: {
    backgroundColor: colors.secondary,
    paddingBottom: spacing.sm,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.full,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.textOnPrimary,
  },
  headerTitleHi: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  headerSpacer: {
    width: 40,
  },

  // ── Loading ──
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
  },

  // ── Empty State ──
  emptyContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyText: {
    marginTop: spacing.md,
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emptyTextHi: {
    marginTop: spacing.xs,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textMuted,
    textAlign: 'center',
  },

  // ── Scroll Content ──
  scrollView: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.md,
  },

  // ── Card ──
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },

  // ── Big Numbers ──
  bigNumberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  bigNumberLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
  },
  bigNumber: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
  },
  bigNumberBold: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h2,
    lineHeight: lineHeight.h2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  // ── Section ──
  sectionTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    marginBottom: spacing.md,
  },
  sectionContent: {
    // No extra styles needed, just a container
  },

  // ── Rank rows (Top Suppliers / Customers) ──
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.muted,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  rankText: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.primary,
  },
  rankName: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    marginRight: spacing.sm,
  },
  rankAmount: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
  },

  // ── Transaction Count ──
  transactionCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionCountLabel: {
    flex: 1,
    marginLeft: spacing.sm,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
  },
  transactionCountValue: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
  },

  // ── Spacer ──
  bottomSpacer: {
    height: spacing.xl,
  },
});
