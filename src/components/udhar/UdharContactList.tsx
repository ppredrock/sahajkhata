/**
 * UdharContactList - List of contacts with their pending dues
 *
 * Each item shows:
 * - ContactAvatar with type-based color
 * - Contact name
 * - Due amount badge (green if they owe me, red if I owe them)
 * Sorted by highest absolute due first.
 */

import React, { useMemo } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing } from '@/src/theme/spacing';
import { ContactAvatar } from '@/src/components/ui/ContactAvatar';
import { DueAmountBadge } from '@/src/components/udhar/DueAmountBadge';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { useTranslation } from 'react-i18next';

interface ContactDueItem {
  contactId: string;
  contactName: string;
  contactType: string;
  netDue: number;
}

interface UdharContactListProps {
  contacts: ContactDueItem[];
  onContactPress: (contactId: string) => void;
}

export function UdharContactList({
  contacts,
  onContactPress,
}: UdharContactListProps) {
  const { t } = useTranslation('udhar');

  // Sort by highest absolute due first
  const sortedContacts = useMemo(() => {
    return [...contacts].sort((a, b) => Math.abs(b.netDue) - Math.abs(a.netDue));
  }, [contacts]);

  const renderItem = ({ item }: { item: ContactDueItem }) => {
    const avatarType = (item.contactType === 'supplier' || item.contactType === 'customer' || item.contactType === 'both')
      ? item.contactType as 'supplier' | 'customer' | 'both'
      : 'customer';

    return (
      <TouchableOpacity
        style={styles.row}
        onPress={() => onContactPress(item.contactId)}
        activeOpacity={0.6}
        accessibilityRole="button"
        accessibilityLabel={`${item.contactName}, due ${item.netDue}`}
      >
        <ContactAvatar
          name={item.contactName}
          size={44}
          type={avatarType}
        />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {item.contactName}
          </Text>
          <Text style={styles.typeLabel} numberOfLines={1}>
            {item.contactType}
          </Text>
        </View>
        <DueAmountBadge amount={item.netDue} />
      </TouchableOpacity>
    );
  };

  const keyExtractor = (item: ContactDueItem) => item.contactId;

  if (sortedContacts.length === 0) {
    return <EmptyState message={t('noEntries')} icon="notebook-outline" />;
  }

  return (
    <FlatList
      data={sortedContacts}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    paddingVertical: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 4, // 12px
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  info: {
    flex: 1,
    marginLeft: spacing.sm + 4, // 12px
    marginRight: spacing.sm,
    justifyContent: 'center',
  },
  name: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  typeLabel: {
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
    marginLeft: spacing.md + 44 + 12, // align with text start
  },
});

export default UdharContactList;
