/**
 * PDF Export Screen
 *
 * Allows users to generate and share PDF reports:
 *   - Date range picker (start/end)
 *   - Content selector: Galla / Udhar / Both
 *   - Optional contact filter for Udhar
 *   - Export button (generates PDF and opens share sheet)
 *
 * All labels are bilingual (Hindi / English).
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { format, subDays, subMonths } from 'date-fns';

import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { useSettingsStore } from '@/src/stores/useSettingsStore';
import {
  generateGallaReportPDF,
  generateUdharReportPDF,
  sharePDF,
  generatePDF,
} from '@/src/services/shareService';
import { gallaReportHTML, udharReportHTML } from '@/src/utils/pdfTemplates';
import { getAllContacts } from '@/src/services/contactService';
import { RUPEE_SYMBOL, APP_NAME } from '@/src/utils/constants';
import type { Contact } from '@/src/services/contactService';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ReportType = 'galla' | 'udhar' | 'both';

// ---------------------------------------------------------------------------
// Quick range options
// ---------------------------------------------------------------------------

const QUICK_RANGES = [
  {
    label: 'Last 7 Days',
    labelHi: 'पिछले 7 दिन',
    getDates: () => ({
      start: format(subDays(new Date(), 7), 'yyyy-MM-dd'),
      end: format(new Date(), 'yyyy-MM-dd'),
    }),
  },
  {
    label: 'Last 30 Days',
    labelHi: 'पिछले 30 दिन',
    getDates: () => ({
      start: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
      end: format(new Date(), 'yyyy-MM-dd'),
    }),
  },
  {
    label: 'This Month',
    labelHi: 'इस महीने',
    getDates: () => ({
      start: format(new Date(), 'yyyy-MM-01'),
      end: format(new Date(), 'yyyy-MM-dd'),
    }),
  },
  {
    label: 'Last Month',
    labelHi: 'पिछला महीना',
    getDates: () => {
      const lastMonth = subMonths(new Date(), 1);
      return {
        start: format(lastMonth, 'yyyy-MM-01'),
        end: format(new Date(lastMonth.getFullYear(), lastMonth.getMonth() + 1, 0), 'yyyy-MM-dd'),
      };
    },
  },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ExportScreen() {
  const router = useRouter();
  const { t } = useTranslation('settings');
  const { t: tc } = useTranslation('common');

  const language = useSettingsStore((s) => s.language);

  // Form state
  const [startDate, setStartDate] = useState(
    format(subDays(new Date(), 30), 'yyyy-MM-dd'),
  );
  const [endDate, setEndDate] = useState(
    format(new Date(), 'yyyy-MM-dd'),
  );
  const [reportType, setReportType] = useState<ReportType>('galla');
  const [selectedContactId, setSelectedContactId] = useState<string | undefined>();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [showContactPicker, setShowContactPicker] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // -----------------------------------------------------------------
  // Load contacts for udhar filter
  // -----------------------------------------------------------------

  useEffect(() => {
    if (reportType === 'udhar' || reportType === 'both') {
      getAllContacts().then(setContacts);
    }
  }, [reportType]);

  // -----------------------------------------------------------------
  // Quick range selection
  // -----------------------------------------------------------------

  const handleQuickRange = useCallback(
    (getDates: () => { start: string; end: string }) => {
      const { start, end } = getDates();
      setStartDate(start);
      setEndDate(end);
    },
    [],
  );

  // -----------------------------------------------------------------
  // Export
  // -----------------------------------------------------------------

  const handleExport = useCallback(async () => {
    if (isExporting) return;

    // Validate dates
    if (!startDate || !endDate) {
      Alert.alert(
        language === 'hi' ? 'तारीख चुनें' : 'Select Dates',
        language === 'hi'
          ? 'शुरू और अंत तारीख दर्ज करें।'
          : 'Please enter start and end dates.',
      );
      return;
    }

    if (startDate > endDate) {
      Alert.alert(
        language === 'hi' ? 'गलत तारीख' : 'Invalid Dates',
        language === 'hi'
          ? 'शुरू तारीख अंत तारीख से पहले होनी चाहिए।'
          : 'Start date must be before end date.',
      );
      return;
    }

    setIsExporting(true);

    try {
      const filePaths: string[] = [];

      if (reportType === 'galla' || reportType === 'both') {
        const gallaPath = await generateGallaReportPDF(startDate, endDate);
        filePaths.push(gallaPath);
      }

      if (reportType === 'udhar' || reportType === 'both') {
        const udharPath = await generateUdharReportPDF(selectedContactId);
        filePaths.push(udharPath);
      }

      // Share the first PDF (or both if both were generated)
      if (filePaths.length > 0) {
        // Share the first one; user can export the other type separately
        await sharePDF(filePaths[0]);
      }
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unknown error';
      Alert.alert(
        language === 'hi' ? 'एक्सपोर्ट विफल' : 'Export Failed',
        language === 'hi'
          ? `PDF बनाने में समस्या: ${msg}`
          : `Failed to generate PDF: ${msg}`,
      );
    } finally {
      setIsExporting(false);
    }
  }, [
    isExporting,
    startDate,
    endDate,
    reportType,
    selectedContactId,
    language,
  ]);

  // -----------------------------------------------------------------
  // Get selected contact name
  // -----------------------------------------------------------------

  const selectedContactName = contacts.find(
    (c) => c.id === selectedContactId,
  )?.name;

  // -----------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityLabel={tc('back')}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={colors.text}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {language === 'hi' ? 'PDF एक्सपोर्ट' : 'Export PDF'}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Report Type ────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>
          {language === 'hi' ? 'रिपोर्ट प्रकार' : 'REPORT TYPE'}
        </Text>
        <View style={styles.typeSelector}>
          {(
            [
              { key: 'galla' as const, label: 'Galla', labelHi: 'गल्ला', icon: 'cash-register' },
              { key: 'udhar' as const, label: 'Udhar', labelHi: 'उधार', icon: 'account-cash' },
              { key: 'both' as const, label: 'Both', labelHi: 'दोनों', icon: 'file-document-multiple' },
            ] as const
          ).map((option) => (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.typeOption,
                reportType === option.key && styles.typeOptionActive,
              ]}
              onPress={() => {
                setReportType(option.key);
                if (option.key === 'galla') {
                  setSelectedContactId(undefined);
                }
              }}
              activeOpacity={0.6}
            >
              <MaterialCommunityIcons
                name={option.icon as any}
                size={24}
                color={
                  reportType === option.key
                    ? colors.primary
                    : colors.textMuted
                }
              />
              <Text
                style={[
                  styles.typeOptionText,
                  reportType === option.key && styles.typeOptionTextActive,
                ]}
              >
                {language === 'hi' ? option.labelHi : option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ─── Quick Date Ranges ──────────────────────────────── */}
        <Text style={styles.sectionTitle}>
          {language === 'hi' ? 'तारीख चुनें' : 'DATE RANGE'}
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickRangeContainer}
          style={styles.quickRangeScroll}
        >
          {QUICK_RANGES.map((range, index) => (
            <TouchableOpacity
              key={index}
              style={styles.quickRangeChip}
              onPress={() => handleQuickRange(range.getDates)}
              activeOpacity={0.6}
            >
              <Text style={styles.quickRangeText}>
                {language === 'hi' ? range.labelHi : range.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Date Inputs */}
        <View style={styles.card}>
          <View style={styles.dateRow}>
            <View style={styles.dateField}>
              <Text style={styles.dateLabel}>
                {language === 'hi' ? 'शुरू' : 'Start'}
              </Text>
              <View style={styles.dateInputContainer}>
                <MaterialCommunityIcons
                  name="calendar-start"
                  size={18}
                  color={colors.textMuted}
                  style={styles.dateIcon}
                />
                <TextInput
                  style={styles.dateInput}
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="default"
                  maxLength={10}
                />
              </View>
            </View>
            <View style={styles.dateSeparator}>
              <MaterialCommunityIcons
                name="arrow-right"
                size={20}
                color={colors.textMuted}
              />
            </View>
            <View style={styles.dateField}>
              <Text style={styles.dateLabel}>
                {language === 'hi' ? 'अंत' : 'End'}
              </Text>
              <View style={styles.dateInputContainer}>
                <MaterialCommunityIcons
                  name="calendar-end"
                  size={18}
                  color={colors.textMuted}
                  style={styles.dateIcon}
                />
                <TextInput
                  style={styles.dateInput}
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="default"
                  maxLength={10}
                />
              </View>
            </View>
          </View>
        </View>

        {/* ─── Contact Filter (for Udhar) ─────────────────────── */}
        {(reportType === 'udhar' || reportType === 'both') && (
          <>
            <Text style={styles.sectionTitle}>
              {language === 'hi' ? 'संपर्क फिल्टर (वैकल्पिक)' : 'CONTACT FILTER (OPTIONAL)'}
            </Text>
            <View style={styles.card}>
              <TouchableOpacity
                style={styles.settingRow}
                onPress={() => setShowContactPicker(!showContactPicker)}
                activeOpacity={0.6}
              >
                <View style={styles.settingInfo}>
                  <MaterialCommunityIcons
                    name="account-filter-outline"
                    size={22}
                    color={colors.secondary}
                    style={styles.settingIcon}
                  />
                  <View style={styles.settingTextContainer}>
                    <Text style={styles.settingLabel}>
                      {selectedContactName
                        ? selectedContactName
                        : language === 'hi'
                          ? 'सभी संपर्क'
                          : 'All Contacts'}
                    </Text>
                    <Text style={styles.settingDescription}>
                      {language === 'hi'
                        ? 'किसी एक संपर्क की रिपोर्ट बनाएं'
                        : 'Generate report for a specific contact'}
                    </Text>
                  </View>
                </View>
                <MaterialCommunityIcons
                  name={showContactPicker ? 'chevron-up' : 'chevron-down'}
                  size={22}
                  color={colors.textMuted}
                />
              </TouchableOpacity>

              {showContactPicker && (
                <View style={styles.contactList}>
                  {/* "All" option */}
                  <TouchableOpacity
                    style={[
                      styles.contactOption,
                      !selectedContactId && styles.contactOptionActive,
                    ]}
                    onPress={() => {
                      setSelectedContactId(undefined);
                      setShowContactPicker(false);
                    }}
                    activeOpacity={0.6}
                  >
                    <Text
                      style={[
                        styles.contactOptionText,
                        !selectedContactId && styles.contactOptionTextActive,
                      ]}
                    >
                      {language === 'hi' ? 'सभी संपर्क' : 'All Contacts'}
                    </Text>
                    {!selectedContactId && (
                      <MaterialCommunityIcons
                        name="check"
                        size={18}
                        color={colors.primary}
                      />
                    )}
                  </TouchableOpacity>

                  {contacts.map((contact) => (
                    <TouchableOpacity
                      key={contact.id}
                      style={[
                        styles.contactOption,
                        selectedContactId === contact.id &&
                          styles.contactOptionActive,
                      ]}
                      onPress={() => {
                        setSelectedContactId(contact.id);
                        setShowContactPicker(false);
                      }}
                      activeOpacity={0.6}
                    >
                      <View>
                        <Text
                          style={[
                            styles.contactOptionText,
                            selectedContactId === contact.id &&
                              styles.contactOptionTextActive,
                          ]}
                        >
                          {contact.name}
                        </Text>
                        {contact.phone && (
                          <Text style={styles.contactPhone}>
                            {contact.phone}
                          </Text>
                        )}
                      </View>
                      {selectedContactId === contact.id && (
                        <MaterialCommunityIcons
                          name="check"
                          size={18}
                          color={colors.primary}
                        />
                      )}
                    </TouchableOpacity>
                  ))}

                  {contacts.length === 0 && (
                    <Text style={styles.noContactsText}>
                      {language === 'hi'
                        ? 'कोई संपर्क नहीं मिला'
                        : 'No contacts found'}
                    </Text>
                  )}
                </View>
              )}
            </View>
          </>
        )}

        {/* ─── Preview Summary ────────────────────────────────── */}
        <Text style={styles.sectionTitle}>
          {language === 'hi' ? 'सारांश' : 'PREVIEW'}
        </Text>
        <View style={styles.previewCard}>
          <View style={styles.previewRow}>
            <MaterialCommunityIcons
              name="file-pdf-box"
              size={40}
              color={colors.error}
            />
            <View style={styles.previewInfo}>
              <Text style={styles.previewTitle}>
                {reportType === 'galla'
                  ? language === 'hi'
                    ? 'गल्ला रिपोर्ट'
                    : 'Galla Report'
                  : reportType === 'udhar'
                    ? language === 'hi'
                      ? 'उधार रिपोर्ट'
                      : 'Udhar Report'
                    : language === 'hi'
                      ? 'गल्ला + उधार रिपोर्ट'
                      : 'Galla + Udhar Report'}
              </Text>
              <Text style={styles.previewDate}>
                {startDate} - {endDate}
              </Text>
              {selectedContactName && (
                <Text style={styles.previewContact}>
                  {language === 'hi' ? 'संपर्क: ' : 'Contact: '}
                  {selectedContactName}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* ─── Export Button ──────────────────────────────────── */}
        <TouchableOpacity
          style={[
            styles.exportButton,
            isExporting && styles.exportButtonDisabled,
          ]}
          onPress={handleExport}
          disabled={isExporting}
          activeOpacity={0.7}
        >
          {isExporting ? (
            <ActivityIndicator size="small" color={colors.textOnPrimary} />
          ) : (
            <MaterialCommunityIcons
              name="share-variant"
              size={20}
              color={colors.textOnPrimary}
              style={{ marginRight: spacing.sm }}
            />
          )}
          <Text style={styles.exportButtonText}>
            {isExporting
              ? language === 'hi'
                ? 'PDF बन रही है...'
                : 'Generating PDF...'
              : language === 'hi'
                ? 'PDF बनाएं और शेयर करें'
                : 'Generate & Share PDF'}
          </Text>
        </TouchableOpacity>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
  },
  headerSpacer: {
    width: 40,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
  },
  sectionTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Report Type Selector
  typeSelector: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  typeOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  typeOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  typeOptionText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    color: colors.textMuted,
  },
  typeOptionTextActive: {
    color: colors.primary,
  },

  // Quick Ranges
  quickRangeScroll: {
    marginBottom: spacing.sm,
  },
  quickRangeContainer: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  quickRangeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickRangeText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption,
    color: colors.textSecondary,
  },

  // Date Inputs
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  dateField: {
    flex: 1,
  },
  dateLabel: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  dateInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.muted,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
  },
  dateIcon: {
    marginRight: spacing.xs,
  },
  dateInput: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    color: colors.text,
    paddingVertical: Platform.OS === 'ios' ? spacing.sm : spacing.xs,
  },
  dateSeparator: {
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.md,
  },

  // Contact Filter
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.md,
  },
  settingIcon: {
    marginRight: spacing.md,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingLabel: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  settingDescription: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  contactList: {
    paddingLeft: 38,
    paddingBottom: spacing.sm,
    maxHeight: 250,
  },
  contactOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    marginBottom: 2,
  },
  contactOptionActive: {
    backgroundColor: colors.primaryLight,
  },
  contactOptionText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
  },
  contactOptionTextActive: {
    color: colors.primary,
    fontWeight: fontWeight.medium,
  },
  contactPhone: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    color: colors.textMuted,
    marginTop: 1,
  },
  noContactsText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    color: colors.textMuted,
    fontStyle: 'italic',
    paddingVertical: spacing.md,
    textAlign: 'center',
  },

  // Preview
  previewCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewInfo: {
    marginLeft: spacing.md,
    flex: 1,
  },
  previewTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  previewDate: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  previewContact: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    color: colors.secondary,
    marginTop: 2,
  },

  // Export Button
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    marginTop: spacing.lg,
  },
  exportButtonDisabled: {
    opacity: 0.6,
  },
  exportButtonText: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    color: colors.textOnPrimary,
  },
  bottomSpacer: {
    height: spacing.xxl,
  },
});
