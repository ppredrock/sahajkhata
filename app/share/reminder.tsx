/**
 * Reminder Share Screen
 *
 * Full-screen view for previewing and sending payment reminders.
 * Receives contact and amount data via route params. Lets the user:
 * - Preview the reminder message
 * - Edit the message text before sharing
 * - Share via WhatsApp (primary action)
 * - Share via system share sheet (fallback)
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import {
  ReminderTemplate,
  generateReminderText,
  generateReminderHTML,
} from '@/src/components/share/ReminderTemplate';
import type { ReminderTemplateProps } from '@/src/components/share/ReminderTemplate';
import { useWhatsAppShare } from '@/src/hooks/useWhatsAppShare';
import { colors } from '@/src/theme/colors';
import { spacing, borderRadius, hitSlop } from '@/src/theme/spacing';
import {
  fontFamily,
  fontWeight,
  fontSize,
  lineHeight,
} from '@/src/theme/typography';

// ---------------------------------------------------------------------------
// WhatsApp brand color
// ---------------------------------------------------------------------------

const WHATSAPP_GREEN = '#25D366';

// ---------------------------------------------------------------------------
// Screen Component
// ---------------------------------------------------------------------------

export default function ReminderShareScreen() {
  const router = useRouter();
  const { t } = useTranslation('share');
  const { t: tCommon } = useTranslation('common');
  const params = useLocalSearchParams<{
    contactName: string;
    amount: string;
    lastPaymentDate?: string;
    message?: string;
    shopName: string;
    phoneNumber?: string;
  }>();

  const {
    shareViaWhatsApp,
    shareWithPDF,
    isWhatsAppInstalled,
    shareViaSystem,
    isSharing,
  } = useWhatsAppShare();

  // Build reminder props from route params
  const reminderProps: ReminderTemplateProps = useMemo(
    () => ({
      contactName: params.contactName || '',
      amount: parseFloat(params.amount || '0'),
      lastPaymentDate: params.lastPaymentDate || undefined,
      message: params.message || undefined,
      shopName: params.shopName || '',
    }),
    [params],
  );

  // Editable message text
  const defaultMessage = useMemo(
    () => generateReminderText(reminderProps),
    [reminderProps],
  );
  const [messageText, setMessageText] = useState(defaultMessage);

  // Custom note the user can add
  const [customNote, setCustomNote] = useState(params.message || '');

  // When custom note changes, regenerate the message
  const handleCustomNoteChange = useCallback(
    (text: string) => {
      setCustomNote(text);
      const updatedProps = { ...reminderProps, message: text || undefined };
      setMessageText(generateReminderText(updatedProps));
    },
    [reminderProps],
  );

  // ── Share handlers ──────────────────────────────────────────────────────

  const handleShareWhatsApp = useCallback(async () => {
    await shareViaWhatsApp(messageText, params.phoneNumber);
  }, [messageText, params.phoneNumber, shareViaWhatsApp]);

  const handleSharePDF = useCallback(async () => {
    try {
      const updatedProps = { ...reminderProps, message: customNote || undefined };
      const html = generateReminderHTML(updatedProps);
      await shareWithPDF(messageText, html, params.phoneNumber);
    } catch (error) {
      console.error('[ReminderShare] PDF share failed:', error);
    }
  }, [reminderProps, customNote, messageText, params.phoneNumber, shareWithPDF]);

  const handleShareOther = useCallback(async () => {
    await shareViaSystem(messageText);
  }, [messageText, shareViaSystem]);

  const handleResetMessage = useCallback(() => {
    setCustomNote(params.message || '');
    setMessageText(defaultMessage);
  }, [defaultMessage, params.message]);

  // Updated props with custom note for preview
  const previewProps = useMemo(
    () => ({
      ...reminderProps,
      message: customNote || undefined,
    }),
    [reminderProps, customNote],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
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
          <Text style={styles.headerTitle}>{t('sendReminder')}</Text>
          <Text style={styles.headerTitleHi}>रिमाइंडर भेजें</Text>
        </View>

        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Reminder Preview ── */}
          <View style={styles.previewSection}>
            <Text style={styles.sectionLabel}>Preview / पूर्वावलोकन</Text>
            <ReminderTemplate {...previewProps} />
          </View>

          {/* ── Custom Note ── */}
          <View style={styles.noteSection}>
            <Text style={styles.sectionLabel}>
              Add a note / नोट जोड़ें (optional)
            </Text>
            <TextInput
              style={styles.noteInput}
              value={customNote}
              onChangeText={handleCustomNoteChange}
              multiline
              textAlignVertical="top"
              placeholder="Add a personal message..."
              placeholderTextColor={colors.textMuted}
              maxLength={500}
            />
          </View>

          {/* ── Editable Message ── */}
          <View style={styles.messageSection}>
            <View style={styles.messageLabelRow}>
              <Text style={styles.sectionLabel}>{t('editMessage')}</Text>
              <TouchableOpacity
                onPress={handleResetMessage}
                hitSlop={hitSlop.default}
              >
                <Text style={styles.resetLink}>Reset</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.messageInput}
              value={messageText}
              onChangeText={setMessageText}
              multiline
              textAlignVertical="top"
              placeholder="Enter message..."
              placeholderTextColor={colors.textMuted}
            />
          </View>
        </ScrollView>

        {/* ── Action Buttons ── */}
        <View style={styles.actionsContainer}>
          {/* WhatsApp Button */}
          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.whatsappButton,
              isSharing && styles.actionButtonDisabled,
            ]}
            onPress={handleShareWhatsApp}
            disabled={isSharing}
            activeOpacity={0.7}
            accessibilityLabel={t('shareWhatsApp')}
            accessibilityRole="button"
          >
            {isSharing ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <View style={styles.actionContent}>
                <MaterialCommunityIcons
                  name="whatsapp"
                  size={22}
                  color={colors.white}
                  style={styles.actionIcon}
                />
                <Text style={styles.actionTextWhite}>
                  {t('shareWhatsApp')}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Secondary Row */}
          <View style={styles.secondaryRow}>
            {/* PDF Share */}
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.pdfButton,
                styles.halfButton,
                isSharing && styles.actionButtonDisabled,
              ]}
              onPress={handleSharePDF}
              disabled={isSharing}
              activeOpacity={0.7}
              accessibilityLabel={t('savePDF')}
              accessibilityRole="button"
            >
              <View style={styles.actionContent}>
                <MaterialCommunityIcons
                  name="file-pdf-box"
                  size={20}
                  color={colors.primary}
                  style={styles.actionIcon}
                />
                <Text style={styles.actionTextPrimary}>{t('savePDF')}</Text>
              </View>
            </TouchableOpacity>

            {/* System Share */}
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.systemButton,
                styles.halfButton,
                isSharing && styles.actionButtonDisabled,
              ]}
              onPress={handleShareOther}
              disabled={isSharing}
              activeOpacity={0.7}
              accessibilityLabel={t('shareOther')}
              accessibilityRole="button"
            >
              <View style={styles.actionContent}>
                <MaterialCommunityIcons
                  name="share-variant"
                  size={20}
                  color={colors.textSecondary}
                  style={styles.actionIcon}
                />
                <Text style={styles.actionTextSecondary}>
                  {t('shareOther')}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.secondary,
  },

  // ── Header ──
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
  headerTitleHi: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  headerSpacer: {
    width: 36,
  },

  // ── Scroll ──
  scrollView: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },

  // ── Sections ──
  previewSection: {
    marginBottom: spacing.md,
  },
  noteSection: {
    marginBottom: spacing.md,
  },
  messageSection: {
    marginBottom: spacing.md,
  },
  sectionLabel: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },

  // ── Note Input ──
  noteInput: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.text,
    minHeight: 72,
    maxHeight: 120,
  },

  // ── Message Input ──
  messageLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  resetLink: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.primary,
  },
  messageInput: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.text,
    minHeight: 120,
    maxHeight: 200,
  },

  // ── Actions ──
  actionsContainer: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionButton: {
    minHeight: 48,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
  whatsappButton: {
    backgroundColor: WHATSAPP_GREEN,
    marginBottom: spacing.sm,
  },
  pdfButton: {
    backgroundColor: colors.transparent,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  systemButton: {
    backgroundColor: colors.muted,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  halfButton: {
    flex: 1,
  },
  actionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIcon: {
    marginRight: spacing.sm,
  },
  actionTextWhite: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.white,
  },
  actionTextPrimary: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.primary,
  },
  actionTextSecondary: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
  },
});
