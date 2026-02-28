/**
 * Add Contact Screen
 *
 * Full-screen form for creating a new contact.
 * Uses the ContactForm component and calls contactService on submit.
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

import { ContactForm } from '@/src/components/contacts/ContactForm';
import type { ContactFormData } from '@/src/components/contacts/ContactForm';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, hitSlop } from '@/src/theme/spacing';

export default function AddContactScreen() {
  const { t } = useTranslation('contacts');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = useCallback(
    async (data: ContactFormData) => {
      if (isSubmitting) return;
      setIsSubmitting(true);

      try {
        const { contactService } = await import('@/src/services/contactService');
        await contactService.addContact({
          name: data.name,
          phone: data.phone || undefined,
          type: data.type,
          notes: data.notes || undefined,
        });

        console.log('[AddContact] Contact saved:', data.name, data.type);

        Alert.alert(
          tCommon('done'),
          `${t('addContact')}: ${data.name}`,
          [
            {
              text: 'OK',
              onPress: () => router.back(),
            },
          ],
        );
      } catch (error) {
        console.error('[AddContact] Failed to save:', error);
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
          <Text style={styles.headerTitle}>{t('addContact')}</Text>
        </View>

        <View style={styles.headerSpacer} />
      </View>

      {/* Submitting overlay */}
      {isSubmitting && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}

      {/* Contact Form */}
      <ContactForm onSubmit={handleSubmit} onCancel={handleCancel} />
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
