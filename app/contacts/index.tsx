/**
 * Contacts List Screen
 *
 * Shows all contacts with:
 * - Header "Contacts" / "संपर्क" with back button
 * - Search bar
 * - Filter chips: All / Supplier / Customer
 * - FlatList of contacts with ContactAvatar, name, phone, type badge
 * - FAB (+) to add contact
 * - Tap contact to navigate to contacts/[contactId]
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
import { EmptyState } from '@/src/components/ui/EmptyState';
import { useContactStore } from '@/src/stores/useContactStore';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius, hitSlop } from '@/src/theme/spacing';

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

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function ContactsScreen() {
  const { t } = useTranslation('contacts');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();

  const searchQuery = useContactStore((s) => s.searchQuery);
  const setSearchQuery = useContactStore((s) => s.setSearchQuery);
  const filterType = useContactStore((s) => s.filterType);
  const setFilterType = useContactStore((s) => s.setFilterType);

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load contacts
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const { contactService } = await import('@/src/services/contactService');
      const result = await contactService.getAllContacts();
      setContacts(
        result.map((c: any) => ({
          id: c.id,
          name: c.name,
          phone: c.phone,
          type: c.type || 'customer',
          notes: c.notes,
        })),
      );
    } catch (error) {
      console.warn('[ContactsScreen] Failed to load contacts:', error);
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

  // Filter contacts
  const filteredContacts = useMemo(() => {
    let filtered = contacts;

    // Filter by type
    if (filterType !== 'all') {
      filtered = filtered.filter(
        (c) => c.type === filterType || c.type === 'both',
      );
    }

    // Filter by search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          (c.phone && c.phone.includes(query)),
      );
    }

    return filtered.sort((a, b) => a.name.localeCompare(b.name));
  }, [contacts, filterType, searchQuery]);

  const handleContactPress = useCallback(
    (contactId: string) => {
      router.push(`/contacts/${contactId}`);
    },
    [router],
  );

  const handleAddContact = useCallback(() => {
    router.push('/contacts/add');
  }, [router]);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  // ---------------------------------------------------------------------------
  // Filter chips
  // ---------------------------------------------------------------------------

  const FILTER_OPTIONS: Array<{ key: 'all' | 'supplier' | 'customer'; label: string }> = [
    { key: 'all', label: tCommon('all') },
    { key: 'supplier', label: t('supplier') },
    { key: 'customer', label: t('customer') },
  ];

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  const renderItem = useCallback(
    ({ item }: { item: Contact }) => (
      <TouchableOpacity
        style={styles.contactRow}
        onPress={() => handleContactPress(item.id)}
        activeOpacity={0.6}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${item.type}`}
      >
        <ContactAvatar
          name={item.name}
          size={44}
          type={item.type}
        />
        <View style={styles.contactInfo}>
          <Text style={styles.contactName} numberOfLines={1}>
            {item.name}
          </Text>
          {item.phone ? (
            <Text style={styles.contactPhone} numberOfLines={1}>
              {item.phone}
            </Text>
          ) : null}
        </View>
        <View
          style={[
            styles.typeBadge,
            item.type === 'supplier' && styles.typeBadgeSupplier,
            item.type === 'both' && styles.typeBadgeBoth,
          ]}
        >
          <Text
            style={[
              styles.typeBadgeText,
              item.type === 'supplier' && styles.typeBadgeTextSupplier,
              item.type === 'both' && styles.typeBadgeTextBoth,
            ]}
            numberOfLines={1}
          >
            {t(item.type)}
          </Text>
        </View>
      </TouchableOpacity>
    ),
    [handleContactPress, t],
  );

  const keyExtractor = useCallback((item: Contact) => item.id, []);

  const ItemSeparator = useCallback(
    () => <View style={styles.separator} />,
    [],
  );

  const ListEmptyComponent = useCallback(
    () =>
      isLoading ? null : (
        <EmptyState message={t('noContacts')} icon="account-group-outline" />
      ),
    [isLoading, t],
  );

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
          <Text style={styles.headerTitle}>{t('title')}</Text>
          <Text style={styles.headerSubtitle}>{'\u0938\u0902\u092A\u0930\u094D\u0915'}</Text>
        </View>

        <View style={styles.headerSpacer} />
      </View>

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

        {/* Filter chips */}
        <View style={styles.filterRow}>
          {FILTER_OPTIONS.map((option) => {
            const isSelected = filterType === option.key;
            return (
              <TouchableOpacity
                key={option.key}
                style={[
                  styles.filterChip,
                  isSelected && styles.filterChipSelected,
                ]}
                onPress={() => setFilterType(option.key)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isSelected && styles.filterChipTextSelected,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Contacts List */}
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
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        />
      </View>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={handleAddContact}
        activeOpacity={0.8}
        accessibilityLabel={t('addContact')}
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
  headerSubtitle: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textOnPrimary,
    opacity: 0.8,
    marginTop: 2,
  },
  headerSpacer: {
    width: 36,
  },

  // Content area
  contentArea: {
    flex: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
  },

  // Search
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

  // Filter chips
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  filterChip: {
    paddingVertical: spacing.sm - 2,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  filterChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
  },
  filterChipTextSelected: {
    color: colors.textOnPrimary,
  },

  // Contact list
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
  contactPhone: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  typeBadge: {
    paddingVertical: spacing.xs - 1,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryLight,
  },
  typeBadgeSupplier: {
    backgroundColor: colors.secondaryLight,
  },
  typeBadgeBoth: {
    backgroundColor: '#EDE9FE', // light purple
  },
  typeBadgeText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption - 1,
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
