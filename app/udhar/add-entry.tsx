/**
 * Add Entry Screen - Udhar (Credit Book)
 *
 * Full-screen form for adding a new credit entry.
 * Uses the UdharEntryForm component and calls udharService on submit.
 * Navigates back on success or cancel.
 */

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { UdharEntryForm } from '@/src/components/udhar/UdharEntryForm';
import type { UdharEntryData } from '@/src/components/udhar/UdharEntryForm';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, hitSlop } from '@/src/theme/spacing';

export default function AddUdharEntryScreen() {
  const { t } = useTranslation('udhar');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Contact search function passed to form
  const searchContacts = useCallback(async (query: string) => {
    try {
      const { contactService } = await import('@/src/services/contactService');
      const results = await contactService.searchContacts(query);
      return results.map((c: any) => ({
        id: c.id,
        name: c.name,
        type: c.type || 'customer',
      }));
    } catch (error) {
      console.warn('[AddUdharEntry] Contact search failed:', error);
      return [];
    }
  }, []);

  const handleSubmit = useCallback(
    async (data: UdharEntryData) => {
      if (isSubmitting) return;
      setIsSubmitting(true);

      try {
        const { udharService } = await import('@/src/services/udharService');
        await udharService.addUdharEntry({
          type: data.type,
          amount: data.amount,
          contactId: data.contactId || '',
          description: data.description || undefined,
          dueDate: data.dueDate || undefined,
        });

        console.log('[AddUdharEntry] Entry saved:', data.type, data.amount, data.contactName);

        Alert.alert(
          tCommon('done'),
          `${data.type === 'given' ? t('given') : t('received')} - ${tCommon('rupee')}${data.amount}`,
          [
            {
              text: 'OK',
              onPress: () => router.back(),
            },
          ],
        );
      } catch (error) {
        console.error('[AddUdharEntry] Failed to save:', error);
        Alert.alert(
          tCommon('dbError'),
          String(error),
          [{ text: 'OK' }],
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [isSubmitting, router, t, tCommon],
  );

  const handleCancel = useCallback(() => {
    router.back();
  }, [router]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleCancel}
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
          <Text style={styles.headerTitle}>{t('addEntry')}</Text>
        </View>

        {/* Spacer to balance the back button */}
        <View style={styles.headerSpacer} />
      </View>

      {/* Submitting overlay */}
      {isSubmitting && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.secondary} />
        </View>
      )}

      {/* Entry Form */}
      <UdharEntryForm
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        searchContacts={searchContacts}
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
    backgroundColor: colors.secondary,
  },
  header: {
    backgroundColor: colors.secondary,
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
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
});
