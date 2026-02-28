/**
 * Add Entry Screen - Galla (Cash Book)
 *
 * Full-screen form for adding a new cash book entry.
 * Uses the GallaEntryForm component and calls gallaService on submit.
 * Navigates back on success or cancel.
 */

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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

import { GallaEntryForm } from '@/src/components/galla/GallaEntryForm';
import type { EntryData } from '@/src/components/galla/GallaEntryForm';
import { gallaService } from '@/src/services/gallaService';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, hitSlop } from '@/src/theme/spacing';

export default function AddEntryScreen() {
  const { t } = useTranslation('galla');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = useCallback(
    async (data: EntryData) => {
      if (isSubmitting) return;
      setIsSubmitting(true);

      try {
        await gallaService.addGallaEntry({
          type: data.type,
          amount: data.amount,
          category: data.category as 'sale' | 'purchase' | 'expense' | 'other',
          description: data.description || undefined,
        });

        console.log('[AddEntry] Entry saved successfully:', data.type, data.amount);

        // Brief success feedback
        Alert.alert(
          tCommon('done'),
          `${data.type === 'inflow' ? t('cashIn') : t('cashOut')} - ${tCommon('rupee')}${data.amount}`,
          [
            {
              text: 'OK',
              onPress: () => router.back(),
            },
          ],
        );
      } catch (error) {
        console.error('[AddEntry] Failed to save entry:', error);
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
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}

      {/* Entry Form */}
      <GallaEntryForm onSubmit={handleSubmit} onCancel={handleCancel} />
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
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
});
