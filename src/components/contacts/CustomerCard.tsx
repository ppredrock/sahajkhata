/**
 * CustomerCard - Rich stats card for customer contacts
 *
 * Similar to SupplierCard but oriented for customers:
 * - Shows "Received This Month" instead of "Paid This Month"
 * - Uses primary/saffron color scheme instead of teal
 * - Data is pulled from the same useContactStats hook
 *
 * Displayed on the contact detail screen when the contact type
 * is "customer" or falls back as the default card variant.
 */

import React from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';

import { ContactAvatar } from '@/src/components/ui/ContactAvatar';
import { useContactStats } from '@/src/hooks/useContactStats';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { formatRupee } from '@/src/utils/currency';
import { formatRelativeDate } from '@/src/utils/date';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CustomerCardProps {
  contactId: string;
  name: string;
  phone?: string;
  type: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CustomerCard({ contactId, name, phone, type }: CustomerCardProps) {
  const { t } = useTranslation('contacts');
  const stats = useContactStats(contactId);

  // Determine display type safely
  const displayType = (type === 'supplier' || type === 'customer' || type === 'both')
    ? type
    : 'customer';

  // ---------------------------------------------------------------------------
  // Loading skeleton
  // ---------------------------------------------------------------------------

  if (stats.isLoading) {
    return (
      <View style={[styles.card, styles.loadingCard]}>
        {/* Avatar placeholder */}
        <View style={styles.skeletonAvatar} />
        {/* Name placeholder */}
        <View style={styles.skeletonName} />
        {/* Stats placeholder */}
        <View style={styles.statsGrid}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={styles.statTile}>
              <View style={styles.skeletonValue} />
              <View style={styles.skeletonLabel} />
            </View>
          ))}
        </View>
        <ActivityIndicator
          size="small"
          color={colors.primary}
          style={styles.loader}
        />
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // Pending dues color
  // ---------------------------------------------------------------------------

  const duesColor = stats.pendingDues >= 0 ? colors.income : colors.expense;

  // ---------------------------------------------------------------------------
  // Last transaction display
  // ---------------------------------------------------------------------------

  const lastTxDisplay = stats.lastTransactionDate
    ? `${formatRelativeDate(stats.lastTransactionDate)} \u00B7 ${formatRupee(stats.lastTransactionAmount ?? 0)}`
    : '-';

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <View style={styles.card}>
      {/* Avatar */}
      <View style={styles.avatarContainer}>
        <ContactAvatar name={name} size={80} type={displayType} />
      </View>

      {/* Name & Phone */}
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
      {phone ? (
        <Text style={styles.phone} numberOfLines={1}>
          {phone}
        </Text>
      ) : null}

      {/* Type Badge */}
      <View style={styles.typeBadgeWrapper}>
        <View style={[
          styles.typeBadge,
          displayType === 'supplier' && styles.typeBadgeSupplier,
          displayType === 'both' && styles.typeBadgeBoth,
        ]}>
          <Text style={[
            styles.typeBadgeText,
            displayType === 'supplier' && styles.typeBadgeTextSupplier,
            displayType === 'both' && styles.typeBadgeTextBoth,
          ]}>
            {t(displayType)}
          </Text>
        </View>
      </View>

      {/* 2x2 Stats Grid */}
      <View style={styles.statsGrid}>
        {/* Received This Month (customer-oriented) */}
        <View style={[styles.statTile, styles.statTileCustomer]}>
          <Text style={styles.statLabel} numberOfLines={1}>
            {t('receivedThisMonth')}
          </Text>
          <Text style={styles.statValue} numberOfLines={1}>
            {formatRupee(stats.totalPaidThisMonth)}
          </Text>
        </View>

        {/* Pending Dues */}
        <View style={[styles.statTile, styles.statTileCustomer]}>
          <Text style={styles.statLabel} numberOfLines={1}>
            {t('pendingDues')}
          </Text>
          <Text
            style={[styles.statValue, { color: duesColor }]}
            numberOfLines={1}
          >
            {formatRupee(stats.pendingDues)}
          </Text>
        </View>

        {/* Last Transaction */}
        <View style={[styles.statTile, styles.statTileCustomer]}>
          <Text style={styles.statLabel} numberOfLines={1}>
            {t('lastTransaction')}
          </Text>
          <Text style={styles.statValueSmall} numberOfLines={1}>
            {lastTxDisplay}
          </Text>
        </View>

        {/* Avg Purchase */}
        <View style={[styles.statTile, styles.statTileCustomer]}>
          <Text style={styles.statLabel} numberOfLines={1}>
            {t('avgPurchase')}
          </Text>
          <Text style={styles.statValue} numberOfLines={1}>
            {formatRupee(stats.avgPurchaseAmount)}
          </Text>
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  loadingCard: {
    minHeight: 300,
    justifyContent: 'center',
  },

  // Avatar
  avatarContainer: {
    marginBottom: spacing.sm + 4,
  },

  // Name & Phone
  name: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h2,
    lineHeight: lineHeight.h2,
    color: colors.text,
    textAlign: 'center',
  },
  phone: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },

  // Type Badge
  typeBadgeWrapper: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  typeBadge: {
    paddingVertical: spacing.xs - 1,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryLight,
  },
  typeBadgeSupplier: {
    backgroundColor: colors.secondaryLight,
  },
  typeBadgeBoth: {
    backgroundColor: '#EDE9FE',
  },
  typeBadgeText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.primary,
    textTransform: 'capitalize',
  },
  typeBadgeTextSupplier: {
    color: colors.secondary,
  },
  typeBadgeTextBoth: {
    color: '#7C3AED',
  },

  // Stats Grid (2x2)
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    gap: spacing.sm,
  },
  statTile: {
    width: '48%',
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: '46%',
    backgroundColor: colors.muted,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.sm + 4,
    alignItems: 'center',
  },
  statTileCustomer: {
    backgroundColor: colors.primaryLight,
  },
  statLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  statValue: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    textAlign: 'center',
  },
  statValueSmall: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.text,
    textAlign: 'center',
  },

  // Loading skeleton placeholders
  skeletonAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.muted,
    marginBottom: spacing.sm,
  },
  skeletonName: {
    width: 140,
    height: 20,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.muted,
    marginBottom: spacing.md,
  },
  skeletonValue: {
    width: 80,
    height: 16,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.mutedDark,
    marginBottom: spacing.xs,
  },
  skeletonLabel: {
    width: 60,
    height: 12,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.mutedDark,
  },
  loader: {
    marginTop: spacing.md,
  },
});

export default CustomerCard;
