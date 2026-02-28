/**
 * Udhar (Credit Book) - Main Tab Screen
 *
 * Shows:
 * - Teal header with "Udhar (Credit Book)" / "उधार खाता"
 * - Segment control tabs: "Dena Hai" / "Lena Hai"
 * - Search bar to filter contacts
 * - UdharContactList with dues filtered by tab
 * - FAB (+) to add new udhar entry
 * - Pull to refresh
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { ContactAvatar } from '@/src/components/ui/ContactAvatar';
import { DueAmountBadge } from '@/src/components/udhar/DueAmountBadge';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { useUdharStore } from '@/src/stores/useUdharStore';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DueSummary {
  contactId: string;
  contactName: string;
  contactType: string;
  netDue: number;
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function UdharScreen() {
  const { t } = useTranslation('udhar');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();

  const activeTab = useUdharStore((s) => s.activeTab);
  const setActiveTab = useUdharStore((s) => s.setActiveTab);
  const searchQuery = useUdharStore((s) => s.searchQuery);
  const setSearchQuery = useUdharStore((s) => s.setSearchQuery);

  const [dueSummaries, setDueSummaries] = useState<DueSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load due summaries
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      // Dynamic import to handle case where service might not exist yet
      const { udharService } = await import('@/src/services/udharService');
      const summaries = await udharService.getAllDueSummaries();
      setDueSummaries(
        summaries.map((s: any) => ({
          contactId: s.contactId,
          contactName: s.contactName,
          contactType: s.contactType || 'customer',
          netDue: s.netDue,
        })),
      );
    } catch (error) {
      console.warn('[UdharScreen] Failed to load dues:', error);
      // Keep existing data or empty
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Refresh on focus
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  // Filter contacts by tab and search
  const filteredContacts = useMemo(() => {
    let filtered = dueSummaries;

    // Filter by tab: dena = I owe them (netDue < 0), lena = they owe me (netDue > 0)
    if (activeTab === 'dena') {
      filtered = filtered.filter((c) => c.netDue < 0);
    } else {
      filtered = filtered.filter((c) => c.netDue > 0);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter((c) =>
        c.contactName.toLowerCase().includes(query),
      );
    }

    // Sort by highest absolute due first
    return filtered.sort((a, b) => Math.abs(b.netDue) - Math.abs(a.netDue));
  }, [dueSummaries, activeTab, searchQuery]);

  const handleContactPress = useCallback(
    (contactId: string) => {
      router.push(`/contacts/${contactId}`);
    },
    [router],
  );

  const handleAddEntry = useCallback(() => {
    router.push('/udhar/add-entry');
  }, [router]);

  // ---------------------------------------------------------------------------
  // Render helpers
  // ---------------------------------------------------------------------------

  const renderItem = useCallback(
    ({ item }: { item: DueSummary }) => {
      const avatarType =
        item.contactType === 'supplier' || item.contactType === 'customer' || item.contactType === 'both'
          ? (item.contactType as 'supplier' | 'customer' | 'both')
          : 'customer';

      return (
        <TouchableOpacity
          style={styles.contactRow}
          onPress={() => handleContactPress(item.contactId)}
          activeOpacity={0.6}
          accessibilityRole="button"
          accessibilityLabel={`${item.contactName}, due ${item.netDue}`}
        >
          <ContactAvatar name={item.contactName} size={44} type={avatarType} />
          <View style={styles.contactInfo}>
            <Text style={styles.contactName} numberOfLines={1}>
              {item.contactName}
            </Text>
            <Text style={styles.contactType} numberOfLines={1}>
              {item.contactType}
            </Text>
          </View>
          <DueAmountBadge amount={item.netDue} />
        </TouchableOpacity>
      );
    },
    [handleContactPress],
  );

  const keyExtractor = useCallback((item: DueSummary) => item.contactId, []);

  const ItemSeparator = useCallback(
    () => <View style={styles.separator} />,
    [],
  );

  const ListEmptyComponent = useCallback(
    () =>
      isLoading ? null : (
        <EmptyState message={t('noEntries')} icon="notebook-outline" />
      ),
    [isLoading, t],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('title')}</Text>
        <Text style={styles.headerSubtitle}>{'\u0909\u0927\u093E\u0930 \u0916\u093E\u0924\u093E'}</Text>
      </View>

      {/* Tab Segment Control */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'dena' && styles.tabButtonActive,
          ]}
          onPress={() => setActiveTab('dena')}
          activeOpacity={0.7}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'dena' }}
        >
          <MaterialCommunityIcons
            name="arrow-up-bold"
            size={16}
            color={activeTab === 'dena' ? colors.secondary : colors.white + '99'}
            style={styles.tabIcon}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === 'dena' && styles.tabTextActive,
            ]}
          >
            {t('denaHai')} ({'\u0926\u0947\u0928\u093E \u0939\u0948'})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'lena' && styles.tabButtonActive,
          ]}
          onPress={() => setActiveTab('lena')}
          activeOpacity={0.7}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'lena' }}
        >
          <MaterialCommunityIcons
            name="arrow-down-bold"
            size={16}
            color={activeTab === 'lena' ? colors.secondary : colors.white + '99'}
            style={styles.tabIcon}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === 'lena' && styles.tabTextActive,
            ]}
          >
            {t('lenaHai')} ({'\u0932\u0947\u0928\u093E \u0939\u0948'})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Main Content Area */}
      <View style={styles.contentArea}>
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <MaterialCommunityIcons
            name="magnify"
            size={20}
            color={colors.textMuted}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={`${tCommon('search')}...`}
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.clearSearch}
              accessibilityLabel="Clear search"
            >
              <MaterialCommunityIcons
                name="close-circle"
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Contact List */}
        <FlatList
          data={filteredContacts}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          ListEmptyComponent={ListEmptyComponent}
          ItemSeparatorComponent={ItemSeparator}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={loadData}
              tintColor={colors.secondary}
              colors={[colors.secondary]}
            />
          }
        />
      </View>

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
    backgroundColor: colors.secondary,
  },
  header: {
    backgroundColor: colors.secondary,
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
  headerSubtitle: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textOnPrimary,
    opacity: 0.8,
    marginTop: 2,
  },

  // Tab segment control
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.secondaryDark,
    marginHorizontal: spacing.md,
    borderRadius: borderRadius.sm,
    padding: 3,
    marginBottom: spacing.md,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.xs + 2,
  },
  tabButtonActive: {
    backgroundColor: colors.white,
  },
  tabIcon: {
    marginRight: spacing.xs,
  },
  tabText: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.white + '99',
  },
  tabTextActive: {
    color: colors.secondary,
  },

  // Content area
  contentArea: {
    flex: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
  },

  // Search bar
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.sm + 4,
    minHeight: 44,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    padding: 0,
    margin: 0,
  },
  clearSearch: {
    marginLeft: spacing.sm,
    padding: spacing.xs,
  },

  // Contact list items
  listContent: {
    flexGrow: 1,
    paddingBottom: FAB_SIZE + spacing.xl + spacing.md,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  contactInfo: {
    flex: 1,
    marginLeft: spacing.sm + 4,
    marginRight: spacing.sm,
    justifyContent: 'center',
  },
  contactName: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  contactType: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: spacing.md + 44 + 12,
  },

  // FAB
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.md,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: colors.secondary,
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
