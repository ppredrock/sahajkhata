/**
 * Ledger Summary Share Screen
 *
 * Full-screen view for previewing and sharing a contact's ledger summary.
 * Shows all transactions in a table format with running balances.
 * Supports optional date range filtering.
 *
 * Receives contact data via route params with entries as a JSON string.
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
import { format, subMonths, startOfMonth, endOfMonth, parseISO } from 'date-fns';

import {
  LedgerSummaryTemplate,
  generateLedgerSummaryText,
  generateLedgerSummaryHTML,
} from '@/src/components/share/LedgerSummaryTemplate';
import type {
  LedgerEntry,
  LedgerSummaryTemplateProps,
} from '@/src/components/share/LedgerSummaryTemplate';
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
// Date Range Presets
// ---------------------------------------------------------------------------

type DateRangePreset = 'all' | 'thisMonth' | 'lastMonth' | 'last3Months';

function getDateRangeLabel(preset: DateRangePreset): string {
  switch (preset) {
    case 'thisMonth':
      return `This Month / इस महीने`;
    case 'lastMonth':
      return `Last Month / पिछला महीना`;
    case 'last3Months':
      return `Last 3 Months / पिछले 3 महीने`;
    case 'all':
    default:
      return `All Time / सभी`;
  }
}

function getDateRange(preset: DateRangePreset): { start: Date; end: Date } | null {
  const now = new Date();
  switch (preset) {
    case 'thisMonth':
      return { start: startOfMonth(now), end: endOfMonth(now) };
    case 'lastMonth': {
      const lastMonth = subMonths(now, 1);
      return { start: startOfMonth(lastMonth), end: endOfMonth(lastMonth) };
    }
    case 'last3Months': {
      const threeMonthsAgo = subMonths(now, 3);
      return { start: startOfMonth(threeMonthsAgo), end: endOfMonth(now) };
    }
    case 'all':
    default:
      return null;
  }
}

function formatDateRangeString(preset: DateRangePreset): string {
  const range = getDateRange(preset);
  if (!range) return 'All Time';
  return `${format(range.start, 'dd MMM yyyy')} - ${format(range.end, 'dd MMM yyyy')}`;
}

// ---------------------------------------------------------------------------
// Screen Component
// ---------------------------------------------------------------------------

export default function LedgerSummaryShareScreen() {
  const router = useRouter();
  const { t } = useTranslation('share');
  const { t: tCommon } = useTranslation('common');
  const params = useLocalSearchParams<{
    contactName: string;
    entries: string; // JSON-encoded LedgerEntry[]
    totalDue: string;
    dateRange?: string;
    shopName: string;
    phoneNumber?: string;
  }>();

  const {
    shareViaWhatsApp,
    shareWithPDF,
    shareViaSystem,
    isSharing,
  } = useWhatsAppShare();

  // Parse entries from JSON
  const allEntries: LedgerEntry[] = useMemo(() => {
    try {
      return JSON.parse(params.entries || '[]');
    } catch {
      console.warn('[LedgerSummary] Failed to parse entries');
      return [];
    }
  }, [params.entries]);

  // Date range filter
  const [selectedPreset, setSelectedPreset] = useState<DateRangePreset>('all');

  // Filter entries by date range
  const filteredEntries = useMemo(() => {
    const range = getDateRange(selectedPreset);
    if (!range) return allEntries;

    return allEntries.filter((entry) => {
      const entryDate = parseISO(entry.date);
      return entryDate >= range.start && entryDate <= range.end;
    });
  }, [allEntries, selectedPreset]);

  // Build summary props
  const summaryProps: LedgerSummaryTemplateProps = useMemo(
    () => ({
      contactName: params.contactName || '',
      entries: filteredEntries,
      totalDue: parseFloat(params.totalDue || '0'),
      dateRange: params.dateRange || formatDateRangeString(selectedPreset),
      shopName: params.shopName || '',
    }),
    [params, filteredEntries, selectedPreset],
  );

  // Editable message text
  const defaultMessage = useMemo(
    () => generateLedgerSummaryText(summaryProps),
    [summaryProps],
  );
  const [messageText, setMessageText] = useState(defaultMessage);

  // Update message when filters change
  const handlePresetChange = useCallback(
    (preset: DateRangePreset) => {
      setSelectedPreset(preset);
      // The message will be recalculated via the useMemo chain
    },
    [],
  );

  // Refresh message when summary props change
  React.useEffect(() => {
    setMessageText(generateLedgerSummaryText(summaryProps));
  }, [summaryProps]);

  // ── Share handlers ──────────────────────────────────────────────────────

  const handleShareWhatsApp = useCallback(async () => {
    await shareViaWhatsApp(messageText, params.phoneNumber);
  }, [messageText, params.phoneNumber, shareViaWhatsApp]);

  const handleSharePDF = useCallback(async () => {
    try {
      const html = generateLedgerSummaryHTML(summaryProps);
      await shareWithPDF(messageText, html, params.phoneNumber);
    } catch (error) {
      console.error('[LedgerSummaryShare] PDF share failed:', error);
    }
  }, [summaryProps, messageText, params.phoneNumber, shareWithPDF]);

  const handleShareOther = useCallback(async () => {
    await shareViaSystem(messageText);
  }, [messageText, shareViaSystem]);

  const handleResetMessage = useCallback(() => {
    setMessageText(defaultMessage);
  }, [defaultMessage]);

  const presets: DateRangePreset[] = ['all', 'thisMonth', 'lastMonth', 'last3Months'];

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
          <Text style={styles.headerTitle}>{t('ledgerSummary')}</Text>
          <Text style={styles.headerTitleHi}>खाता विवरण</Text>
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
          {/* ── Date Range Selector ── */}
          <View style={styles.filterSection}>
            <Text style={styles.sectionLabel}>
              {t('dateRange')} / अवधि चुनें
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterChips}
            >
              {presets.map((preset) => (
                <TouchableOpacity
                  key={preset}
                  style={[
                    styles.chip,
                    selectedPreset === preset && styles.chipActive,
                  ]}
                  onPress={() => handlePresetChange(preset)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedPreset === preset && styles.chipTextActive,
                    ]}
                  >
                    {getDateRangeLabel(preset)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* ── Ledger Preview ── */}
          <View style={styles.previewSection}>
            <Text style={styles.sectionLabel}>Preview / पूर्वावलोकन</Text>
            <LedgerSummaryTemplate {...summaryProps} />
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

  // ── Filter Section ──
  filterSection: {
    marginBottom: spacing.md,
  },
  filterChips: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.secondary,
    borderColor: colors.secondary,
  },
  chipText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.textOnPrimary,
  },

  // ── Sections ──
  previewSection: {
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
