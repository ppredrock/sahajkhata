/**
 * Reminders Management Screen
 *
 * Shows:
 * - Suggested reminders at top (contacts with overdue payments)
 * - Active reminders list with color coding
 * - FAB (+) to create custom reminders
 * - Inline add-reminder modal with contact picker, date picker, message
 *
 * Layout: SafeAreaView with saffron header, same style as contacts screen.
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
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
import { differenceInDays, parseISO } from 'date-fns';

import { EmptyState } from '@/src/components/ui/EmptyState';
import { BigButton } from '@/src/components/ui/BigButton';
import { useReminders } from '@/src/hooks/useReminders';
import { getAllContacts } from '@/src/services/contactService';
import { colors } from '@/src/theme/colors';
import {
  fontFamily,
  fontWeight,
  fontSize,
  lineHeight,
} from '@/src/theme/typography';
import { spacing, borderRadius, hitSlop } from '@/src/theme/spacing';
import { formatDate, getToday } from '@/src/utils/date';
import { formatRupee } from '@/src/utils/currency';
import type { ReminderInput, SuggestedReminder } from '@/src/services/reminderService';
import type { Reminder } from '@/src/services/reminderService';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ReminderWithContact = Reminder & { contactName: string };

type ContactOption = {
  id: string;
  name: string;
};

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function RemindersScreen() {
  const { t } = useTranslation('reminders');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();

  const {
    reminders,
    suggestions,
    isLoading,
    addReminder,
    dismissReminder,
    refresh,
  } = useReminders();

  // Modal state
  const [isModalVisible, setModalVisible] = useState(false);
  const [contactOptions, setContactOptions] = useState<ContactOption[]>([]);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [selectedTime, setSelectedTime] = useState('09:00');
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showContactPicker, setShowContactPicker] = useState(false);
  const [contactSearchQuery, setContactSearchQuery] = useState('');

  // Refresh on focus
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  // Load contacts when modal opens
  const openAddModal = useCallback(
    async (prefillContactId?: string) => {
      try {
        const allContacts = await getAllContacts();
        setContactOptions(
          allContacts.map((c) => ({ id: c.id, name: c.name })),
        );
      } catch (error) {
        console.warn('[RemindersScreen] Failed to load contacts:', error);
      }
      setSelectedContactId(prefillContactId ?? null);
      setSelectedDate(getToday());
      setSelectedTime('09:00');
      setMessage('');
      setShowContactPicker(false);
      setContactSearchQuery('');
      setModalVisible(true);
    },
    [],
  );

  const closeModal = useCallback(() => {
    setModalVisible(false);
    setShowContactPicker(false);
    setContactSearchQuery('');
  }, []);

  // Handle creating reminder from suggestion
  const handleSetSuggestionReminder = useCallback(
    async (suggestion: SuggestedReminder) => {
      await openAddModal(suggestion.contactId);
    },
    [openAddModal],
  );

  // Handle saving a new reminder
  const handleSaveReminder = useCallback(async () => {
    if (!selectedContactId) return;

    setIsSaving(true);
    try {
      const input: ReminderInput = {
        contactId: selectedContactId,
        type: 'custom',
        scheduledDate: selectedDate,
        scheduledTime: selectedTime || undefined,
        message: message.trim() || undefined,
      };
      await addReminder(input);
      closeModal();
    } catch (error) {
      console.warn('[RemindersScreen] Failed to save reminder:', error);
    } finally {
      setIsSaving(false);
    }
  }, [selectedContactId, selectedDate, selectedTime, message, addReminder, closeModal]);

  // Handle dismiss
  const handleDismiss = useCallback(
    async (id: string) => {
      await dismissReminder(id);
    },
    [dismissReminder],
  );

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  // -------------------------------------------------------------------------
  // Computed: classify reminders by status
  // -------------------------------------------------------------------------
  const today = getToday();

  const classifiedReminders = useMemo(() => {
    return reminders.map((r) => {
      const daysUntil = differenceInDays(parseISO(r.scheduledDate), parseISO(today));
      let colorStatus: 'overdue' | 'upcoming' | 'dismissed' = 'upcoming';
      if (r.status === 'dismissed') {
        colorStatus = 'dismissed';
      } else if (daysUntil < 0) {
        colorStatus = 'overdue';
      }
      return { ...r, colorStatus, daysUntil };
    });
  }, [reminders, today]);

  // -------------------------------------------------------------------------
  // Filtered contact options
  // -------------------------------------------------------------------------
  const filteredContacts = useMemo(() => {
    if (!contactSearchQuery.trim()) return contactOptions;
    const q = contactSearchQuery.toLowerCase().trim();
    return contactOptions.filter((c) => c.name.toLowerCase().includes(q));
  }, [contactOptions, contactSearchQuery]);

  // Selected contact name
  const selectedContactName = useMemo(() => {
    return contactOptions.find((c) => c.id === selectedContactId)?.name ?? '';
  }, [contactOptions, selectedContactId]);

  // -------------------------------------------------------------------------
  // Render helpers
  // -------------------------------------------------------------------------

  const renderSuggestionCard = useCallback(
    (suggestion: SuggestedReminder, index: number) => {
      const reasonText =
        suggestion.reason === 'noPaidIn'
          ? t('noPaidIn', {
              name: suggestion.contactName,
              days: suggestion.daysSinceLastActivity,
            })
          : t('usuallyPays', {
              name: suggestion.contactName,
              days: suggestion.daysSinceLastActivity,
            });

      const dueText = formatRupee(Math.abs(suggestion.netDue));
      const dueDirection = suggestion.netDue > 0 ? 'lena' : 'dena';

      return (
        <View key={`suggestion-${index}`} style={styles.suggestionCard}>
          <View style={styles.suggestionInfo}>
            <Text style={styles.suggestionName}>{suggestion.contactName}</Text>
            <Text style={styles.suggestionReason}>{reasonText}</Text>
            <Text
              style={[
                styles.suggestionAmount,
                dueDirection === 'lena'
                  ? styles.amountPositive
                  : styles.amountNegative,
              ]}
            >
              {dueText}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.setReminderButton}
            onPress={() => handleSetSuggestionReminder(suggestion)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('setReminder')}
          >
            <MaterialCommunityIcons
              name="bell-plus-outline"
              size={16}
              color={colors.textOnPrimary}
            />
            <Text style={styles.setReminderText}>{t('setReminder')}</Text>
          </TouchableOpacity>
        </View>
      );
    },
    [t, handleSetSuggestionReminder],
  );

  const renderReminderItem = useCallback(
    ({
      item,
    }: {
      item: ReminderWithContact & {
        colorStatus: 'overdue' | 'upcoming' | 'dismissed';
        daysUntil: number;
      };
    }) => {
      const statusColors = {
        overdue: { bg: colors.errorLight, text: colors.error, border: colors.error },
        upcoming: { bg: '#DBEAFE', text: '#2563EB', border: '#2563EB' },
        dismissed: { bg: colors.muted, text: colors.textMuted, border: colors.border },
      };
      const scheme = statusColors[item.colorStatus];

      const statusLabel =
        item.colorStatus === 'overdue' ? t('overdue') : t('upcoming');

      return (
        <View style={[styles.reminderCard, { borderLeftColor: scheme.border }]}>
          <View style={styles.reminderHeader}>
            <Text style={styles.reminderContactName} numberOfLines={1}>
              {item.contactName}
            </Text>
            <View
              style={[styles.statusBadge, { backgroundColor: scheme.bg }]}
            >
              <Text
                style={[styles.statusBadgeText, { color: scheme.text }]}
              >
                {statusLabel}
              </Text>
            </View>
          </View>

          {item.message ? (
            <Text style={styles.reminderMessage} numberOfLines={2}>
              {item.message}
            </Text>
          ) : null}

          <View style={styles.reminderFooter}>
            <View style={styles.reminderDateRow}>
              <MaterialCommunityIcons
                name="calendar-clock"
                size={14}
                color={colors.textSecondary}
              />
              <Text style={styles.reminderDateText}>
                {t('scheduledFor', { date: formatDate(item.scheduledDate) })}
              </Text>
              {item.scheduledTime ? (
                <Text style={styles.reminderTimeText}>
                  {item.scheduledTime}
                </Text>
              ) : null}
            </View>

            <TouchableOpacity
              onPress={() => handleDismiss(item.id)}
              style={styles.dismissButton}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={t('dismiss')}
              hitSlop={hitSlop.large}
            >
              <MaterialCommunityIcons
                name="bell-off-outline"
                size={18}
                color={colors.textMuted}
              />
              <Text style={styles.dismissButtonText}>{t('dismiss')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    },
    [t, handleDismiss],
  );

  const keyExtractor = useCallback(
    (item: ReminderWithContact) => item.id,
    [],
  );

  // -------------------------------------------------------------------------
  // List header: suggestions section
  // -------------------------------------------------------------------------
  const ListHeaderComponent = useMemo(() => {
    return (
      <View>
        {/* Suggested Reminders Section */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons
              name="lightbulb-on-outline"
              size={20}
              color={colors.warning}
            />
            <Text style={styles.sectionTitle}>{t('suggested')}</Text>
          </View>

          {suggestions.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.suggestionsRow}
            >
              {suggestions.map((s, i) => renderSuggestionCard(s, i))}
            </ScrollView>
          ) : (
            <View style={styles.noSuggestionsContainer}>
              <MaterialCommunityIcons
                name="check-circle-outline"
                size={32}
                color={colors.success}
              />
              <Text style={styles.noSuggestionsText}>{t('noSuggestions')}</Text>
              <Text style={styles.noSuggestionsHint}>{t('suggestedHint')}</Text>
            </View>
          )}
        </View>

        {/* Active Reminders Section Header */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons
              name="bell-outline"
              size={20}
              color={colors.primary}
            />
            <Text style={styles.sectionTitle}>{t('active')}</Text>
            <Text style={styles.sectionCount}>
              {classifiedReminders.length}
            </Text>
          </View>
        </View>
      </View>
    );
  }, [suggestions, classifiedReminders.length, t, renderSuggestionCard]);

  // -------------------------------------------------------------------------
  // Main render
  // -------------------------------------------------------------------------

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
          <Text style={styles.headerSubtitle}>
            {'\u0930\u093F\u092E\u093E\u0907\u0902\u0921\u0930'}
          </Text>
        </View>

        <View style={styles.headerSpacer} />
      </View>

      {/* Content */}
      <View style={styles.contentArea}>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={classifiedReminders}
            renderItem={renderReminderItem}
            keyExtractor={keyExtractor}
            ListHeaderComponent={ListHeaderComponent}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <EmptyState
                  message={t('noReminders')}
                  icon="bell-off-outline"
                />
              </View>
            }
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isLoading}
                onRefresh={refresh}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          />
        )}
      </View>

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => openAddModal()}
        activeOpacity={0.8}
        accessibilityLabel={t('addReminder')}
        accessibilityRole="button"
      >
        <MaterialCommunityIcons name="plus" size={28} color={colors.white} />
      </TouchableOpacity>

      {/* ─── Add Reminder Modal ──────────────────────────────────────────── */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('customReminder')}</Text>
              <TouchableOpacity
                onPress={closeModal}
                hitSlop={hitSlop.large}
                accessibilityLabel={tCommon('cancel')}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={24}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalBody}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Contact Picker */}
              <Text style={styles.fieldLabel}>{t('selectContact')}</Text>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => setShowContactPicker(!showContactPicker)}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons
                  name="account-outline"
                  size={20}
                  color={
                    selectedContactId
                      ? colors.text
                      : colors.textMuted
                  }
                />
                <Text
                  style={[
                    styles.pickerButtonText,
                    !selectedContactId && styles.pickerButtonPlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {selectedContactName || t('selectContact')}
                </Text>
                <MaterialCommunityIcons
                  name={showContactPicker ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={colors.textMuted}
                />
              </TouchableOpacity>

              {/* Contact Picker Dropdown */}
              {showContactPicker && (
                <View style={styles.contactDropdown}>
                  <View style={styles.contactSearchContainer}>
                    <MaterialCommunityIcons
                      name="magnify"
                      size={18}
                      color={colors.textMuted}
                    />
                    <TextInput
                      style={styles.contactSearchInput}
                      value={contactSearchQuery}
                      onChangeText={setContactSearchQuery}
                      placeholder={`${tCommon('search')}...`}
                      placeholderTextColor={colors.textMuted}
                      autoFocus
                    />
                  </View>
                  <ScrollView
                    style={styles.contactList}
                    nestedScrollEnabled
                    keyboardShouldPersistTaps="handled"
                  >
                    {filteredContacts.map((c) => (
                      <TouchableOpacity
                        key={c.id}
                        style={[
                          styles.contactOption,
                          c.id === selectedContactId &&
                            styles.contactOptionSelected,
                        ]}
                        onPress={() => {
                          setSelectedContactId(c.id);
                          setShowContactPicker(false);
                          setContactSearchQuery('');
                        }}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.contactOptionText,
                            c.id === selectedContactId &&
                              styles.contactOptionTextSelected,
                          ]}
                          numberOfLines={1}
                        >
                          {c.name}
                        </Text>
                        {c.id === selectedContactId && (
                          <MaterialCommunityIcons
                            name="check"
                            size={18}
                            color={colors.primary}
                          />
                        )}
                      </TouchableOpacity>
                    ))}
                    {filteredContacts.length === 0 && (
                      <Text style={styles.noContactsText}>
                        {tCommon('noResults')}
                      </Text>
                    )}
                  </ScrollView>
                </View>
              )}

              {/* Date Picker */}
              <Text style={styles.fieldLabel}>{t('selectDate')}</Text>
              <View style={styles.dateTimeRow}>
                <View style={styles.dateInputContainer}>
                  <MaterialCommunityIcons
                    name="calendar"
                    size={20}
                    color={colors.textSecondary}
                  />
                  <TextInput
                    style={styles.dateInput}
                    value={selectedDate}
                    onChangeText={setSelectedDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numbers-and-punctuation"
                    maxLength={10}
                  />
                </View>
                <View style={styles.timeInputContainer}>
                  <MaterialCommunityIcons
                    name="clock-outline"
                    size={20}
                    color={colors.textSecondary}
                  />
                  <TextInput
                    style={styles.timeInput}
                    value={selectedTime}
                    onChangeText={setSelectedTime}
                    placeholder="HH:mm"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                  />
                </View>
              </View>

              {/* Message */}
              <Text style={styles.fieldLabel}>{t('reminderMessage')}</Text>
              <TextInput
                style={styles.messageInput}
                value={message}
                onChangeText={setMessage}
                placeholder={t('reminderMessage')}
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
                maxLength={200}
                textAlignVertical="top"
              />

              {/* Save Button */}
              <View style={styles.modalButtonContainer}>
                <BigButton
                  title={t('addReminder')}
                  onPress={handleSaveReminder}
                  icon="bell-plus-outline"
                  disabled={!selectedContactId || !selectedDate}
                  loading={isSaving}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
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

  // Header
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

  // Content
  contentArea: {
    flex: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: FAB_SIZE + spacing.xl + spacing.md,
  },

  // Sections
  sectionContainer: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  sectionTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    flex: 1,
  },
  sectionCount: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    backgroundColor: colors.muted,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },

  // Suggestions
  suggestionsRow: {
    paddingRight: spacing.md,
    gap: spacing.sm,
  },
  suggestionCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    width: 260,
    borderWidth: 1,
    borderColor: colors.border,
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  suggestionInfo: {
    marginBottom: spacing.sm,
  },
  suggestionName: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  suggestionReason: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  suggestionAmount: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
  },
  amountPositive: {
    color: colors.income,
  },
  amountNegative: {
    color: colors.expense,
  },
  setReminderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.sm,
    gap: spacing.xs,
  },
  setReminderText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textOnPrimary,
  },

  // No suggestions
  noSuggestionsContainer: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  noSuggestionsText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    marginTop: spacing.sm,
  },
  noSuggestionsHint: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },

  // Reminder cards
  reminderCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  reminderContactName: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  statusBadgeText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption - 1,
    lineHeight: lineHeight.caption,
  },
  reminderMessage: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  reminderFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  reminderDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  reminderDateText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
  },
  reminderTimeText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
  },
  dismissButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  dismissButtonText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
  },

  // Empty state
  emptyContainer: {
    paddingTop: spacing.xl,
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

  // ─── Modal ──────────────────────────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
  },
  modalBody: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },

  // Field label
  fieldLabel: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },

  // Contact picker
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm + 4,
    gap: spacing.sm,
  },
  pickerButtonText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    flex: 1,
  },
  pickerButtonPlaceholder: {
    color: colors.textMuted,
  },

  // Contact dropdown
  contactDropdown: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    marginTop: spacing.xs,
    maxHeight: 200,
  },
  contactSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.xs,
  },
  contactSearchInput: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.text,
    padding: 0,
  },
  contactList: {
    maxHeight: 150,
  },
  contactOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm + 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  contactOptionSelected: {
    backgroundColor: colors.primaryLight,
  },
  contactOptionText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    flex: 1,
  },
  contactOptionTextSelected: {
    color: colors.primary,
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
  },
  noContactsText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },

  // Date / Time row
  dateTimeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dateInputContainer: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm + 4,
    gap: spacing.sm,
  },
  dateInput: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    paddingVertical: spacing.sm + 2,
  },
  timeInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm + 4,
    gap: spacing.sm,
  },
  timeInput: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    paddingVertical: spacing.sm + 2,
  },

  // Message input
  messageInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm + 2,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    minHeight: 80,
  },

  // Modal save button
  modalButtonContainer: {
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
});
