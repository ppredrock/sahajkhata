/**
 * Receipt Share Screen
 *
 * Full-screen view for previewing and sharing payment receipts.
 * Receives transaction data via route params. Lets the user:
 * - Preview the receipt
 * - Edit the message text before sharing
 * - Share via WhatsApp (primary action)
 * - Save as PDF
 * - Share via system share sheet
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  Alert,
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
  ReceiptTemplate,
  generateReceiptText,
  generateReceiptHTML,
} from '@/src/components/share/ReceiptTemplate';
import type { ReceiptTemplateProps } from '@/src/components/share/ReceiptTemplate';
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
const WHATSAPP_DARK = '#128C7E';

// ---------------------------------------------------------------------------
// Screen Component
// ---------------------------------------------------------------------------

export default function ReceiptShareScreen() {
  const router = useRouter();
  const { t } = useTranslation('share');
  const { t: tCommon } = useTranslation('common');
  const params = useLocalSearchParams<{
    type: 'inflow' | 'outflow';
    amount: string;
    contactName: string;
    date: string;
    description?: string;
    shopName: string;
    remainingBalance?: string;
    phoneNumber?: string;
  }>();

  const {
    shareViaWhatsApp,
    shareWithPDF,
    isWhatsAppInstalled,
    shareViaSystem,
    isSharing,
  } = useWhatsAppShare();

  // Build receipt props from route params
  const receiptProps: ReceiptTemplateProps = useMemo(
    () => ({
      type: (params.type as 'inflow' | 'outflow') || 'outflow',
      amount: parseFloat(params.amount || '0'),
      contactName: params.contactName || '',
      date: params.date || new Date().toISOString(),
      description: params.description,
      shopName: params.shopName || '',
      remainingBalance: params.remainingBalance
        ? parseFloat(params.remainingBalance)
        : undefined,
    }),
    [params],
  );

  // Editable message text
  const defaultMessage = useMemo(
    () => generateReceiptText(receiptProps),
    [receiptProps],
  );
  const [messageText, setMessageText] = useState(defaultMessage);
  const [isSavingPDF, setIsSavingPDF] = useState(false);

  // ── Share handlers ──────────────────────────────────────────────────────

  const handleShareWhatsApp = useCallback(async () => {
    await shareViaWhatsApp(messageText, params.phoneNumber);
  }, [messageText, params.phoneNumber, shareViaWhatsApp]);

  const handleSavePDF = useCallback(async () => {
    setIsSavingPDF(true);
    try {
      const html = generateReceiptHTML(receiptProps);
      await shareWithPDF(messageText, html, params.phoneNumber);
    } catch (error) {
      console.error('[ReceiptShare] PDF save failed:', error);
      Alert.alert('Error', 'Could not generate PDF. Please try again.');
    } finally {
      setIsSavingPDF(false);
    }
  }, [receiptProps, messageText, params.phoneNumber, shareWithPDF]);

  const handleShareOther = useCallback(async () => {
    await shareViaSystem(messageText);
  }, [messageText, shareViaSystem]);

  const handleResetMessage = useCallback(() => {
    setMessageText(defaultMessage);
  }, [defaultMessage]);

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
          <Text style={styles.headerTitle}>{t('receipt')}</Text>
          <Text style={styles.headerTitleHi}>रसीद</Text>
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
          {/* ── Receipt Preview ── */}
          <View style={styles.previewSection}>
            <Text style={styles.sectionLabel}>Preview / पूर्वावलोकन</Text>
            <ReceiptTemplate {...receiptProps} />
          </View>

          {/* ── Editable Message ── */}
          <View style={styles.messageSection}>
            <View style={styles.messageLabelRow}>
              <Text style={styles.sectionLabel}>
                {t('editMessage')}
              </Text>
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
              (isSharing && !isSavingPDF) && styles.actionButtonDisabled,
            ]}
            onPress={handleShareWhatsApp}
            disabled={isSharing}
            activeOpacity={0.7}
            accessibilityLabel={t('shareWhatsApp')}
            accessibilityRole="button"
          >
            {isSharing && !isSavingPDF ? (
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

          {/* Secondary Row: PDF + System Share */}
          <View style={styles.secondaryRow}>
            {/* Save as PDF */}
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.pdfButton,
                styles.halfButton,
                isSavingPDF && styles.actionButtonDisabled,
              ]}
              onPress={handleSavePDF}
              disabled={isSharing}
              activeOpacity={0.7}
              accessibilityLabel={t('savePDF')}
              accessibilityRole="button"
            >
              {isSavingPDF ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <View style={styles.actionContent}>
                  <MaterialCommunityIcons
                    name="file-pdf-box"
                    size={20}
                    color={colors.primary}
                    style={styles.actionIcon}
                  />
                  <Text style={styles.actionTextPrimary}>{t('savePDF')}</Text>
                </View>
              )}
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

  // ── Preview Section ──
  previewSection: {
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

  // ── Message Section ──
  messageSection: {
    marginBottom: spacing.md,
  },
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
