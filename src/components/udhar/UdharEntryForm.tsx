/**
 * UdharEntryForm - Form for adding a credit (udhar) entry
 *
 * Features:
 * - Type toggle: "Given (diya)" / "Received (liya)"
 * - AmountInput for entering the amount
 * - Contact picker with search and inline creation
 * - Description (optional)
 * - Due date (optional, text input for now)
 * - Save and Cancel buttons
 * - All labels bilingual
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { AmountInput } from '@/src/components/ui/AmountInput';
import { BigButton } from '@/src/components/ui/BigButton';
import { ContactAvatar } from '@/src/components/ui/ContactAvatar';

export interface UdharEntryData {
  type: 'given' | 'received';
  amount: number;
  contactId?: string;
  contactName: string;
  description: string;
  dueDate: string;
}

interface ContactSuggestion {
  id: string;
  name: string;
  type: string;
}

interface UdharEntryFormProps {
  onSubmit: (data: UdharEntryData) => void;
  onCancel: () => void;
  initialData?: Partial<UdharEntryData>;
  searchContacts?: (query: string) => Promise<ContactSuggestion[]>;
}

export function UdharEntryForm({
  onSubmit,
  onCancel,
  initialData,
  searchContacts,
}: UdharEntryFormProps) {
  const { t } = useTranslation('udhar');
  const { t: tCommon } = useTranslation('common');
  const { t: tContacts } = useTranslation('contacts');

  const [type, setType] = useState<'given' | 'received'>(
    initialData?.type || 'given',
  );
  const [amount, setAmount] = useState(initialData?.amount || 0);
  const [contactId, setContactId] = useState(initialData?.contactId || '');
  const [contactName, setContactName] = useState(initialData?.contactName || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [dueDate, setDueDate] = useState(initialData?.dueDate || '');

  // Contact search state
  const [contactQuery, setContactQuery] = useState('');
  const [suggestions, setSuggestions] = useState<ContactSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Search contacts when query changes
  useEffect(() => {
    if (!searchContacts || contactQuery.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchContacts(contactQuery);
        if (!cancelled) {
          setSuggestions(results);
          setShowSuggestions(results.length > 0);
        }
      } catch (error) {
        console.warn('[UdharEntryForm] Contact search failed:', error);
        if (!cancelled) {
          setSuggestions([]);
          setShowSuggestions(false);
        }
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [contactQuery, searchContacts]);

  const handleSelectContact = useCallback((contact: ContactSuggestion) => {
    setContactId(contact.id);
    setContactName(contact.name);
    setContactQuery(contact.name);
    setShowSuggestions(false);
  }, []);

  const handleContactQueryChange = useCallback((text: string) => {
    setContactQuery(text);
    setContactName(text);
    setContactId(''); // Clear selection when typing
  }, []);

  const handleSubmit = useCallback(() => {
    if (amount <= 0 || !contactName.trim()) return;
    onSubmit({
      type,
      amount,
      contactId: contactId || undefined,
      contactName: contactName.trim(),
      description: description.trim(),
      dueDate: dueDate.trim(),
    });
  }, [type, amount, contactId, contactName, description, dueDate, onSubmit]);

  const isValid = amount > 0 && contactName.trim().length > 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Type toggle */}
      <View style={styles.section}>
        <View style={styles.typeToggle}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              type === 'given' && styles.givenActive,
            ]}
            onPress={() => setType('given')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityState={{ selected: type === 'given' }}
          >
            <MaterialCommunityIcons
              name="arrow-up-bold-circle"
              size={22}
              color={type === 'given' ? colors.white : colors.expense}
              style={styles.typeIcon}
            />
            <Text
              style={[
                styles.typeText,
                type === 'given' && styles.typeTextActive,
              ]}
            >
              {t('given')} ({'\u0926\u093F\u092F\u093E'})
            </Text>
          </TouchableOpacity>

          <View style={styles.typeGap} />

          <TouchableOpacity
            style={[
              styles.typeButton,
              type === 'received' && styles.receivedActive,
            ]}
            onPress={() => setType('received')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityState={{ selected: type === 'received' }}
          >
            <MaterialCommunityIcons
              name="arrow-down-bold-circle"
              size={22}
              color={type === 'received' ? colors.white : colors.income}
              style={styles.typeIcon}
            />
            <Text
              style={[
                styles.typeText,
                type === 'received' && styles.typeTextActive,
              ]}
            >
              {t('received')} ({'\u0932\u093F\u092F\u093E'})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Amount input */}
      <View style={styles.section}>
        <AmountInput
          value={amount}
          onChangeValue={setAmount}
          label={tCommon('amount')}
          autoFocus
        />
      </View>

      {/* Contact picker */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>
          {t('selectContact')} / {'\u0938\u0902\u092A\u0930\u094D\u0915'}
        </Text>
        <View style={styles.contactInputContainer}>
          {contactName.length > 0 && (
            <ContactAvatar name={contactName} size={32} />
          )}
          <TextInput
            style={[
              styles.textInput,
              styles.contactInput,
              contactName.length > 0 && styles.contactInputWithAvatar,
            ]}
            value={contactQuery}
            onChangeText={handleContactQueryChange}
            placeholder={tContacts('name')}
            placeholderTextColor={colors.textMuted}
            maxLength={100}
            returnKeyType="next"
            onFocus={() => {
              if (suggestions.length > 0) setShowSuggestions(true);
            }}
            onBlur={() => {
              // Delay hiding to allow tap on suggestion
              setTimeout(() => setShowSuggestions(false), 200);
            }}
          />
        </View>

        {/* Suggestions dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <View style={styles.suggestionsContainer}>
            {suggestions.map((contact) => (
              <TouchableOpacity
                key={contact.id}
                style={styles.suggestionRow}
                onPress={() => handleSelectContact(contact)}
                activeOpacity={0.6}
              >
                <ContactAvatar
                  name={contact.name}
                  size={28}
                  type={contact.type as 'supplier' | 'customer' | 'both'}
                />
                <Text style={styles.suggestionName} numberOfLines={1}>
                  {contact.name}
                </Text>
                <Text style={styles.suggestionType} numberOfLines={1}>
                  {contact.type}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* New contact hint */}
        {contactQuery.length >= 2 && !contactId && !showSuggestions && (
          <Text style={styles.newContactHint}>
            New contact will be created: "{contactQuery}"
          </Text>
        )}
      </View>

      {/* Description input */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>
          {tCommon('description')} ({'\u0935\u093F\u0935\u0930\u0923'})
        </Text>
        <TextInput
          style={styles.textInput}
          value={description}
          onChangeText={setDescription}
          placeholder={tCommon('description')}
          placeholderTextColor={colors.textMuted}
          maxLength={200}
          returnKeyType="next"
        />
      </View>

      {/* Due date input */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>
          {t('dueDate')} ({'\u0935\u093E\u092A\u0938\u0940 \u0924\u093E\u0930\u0940\u0916'})
        </Text>
        <TextInput
          style={styles.textInput}
          value={dueDate}
          onChangeText={setDueDate}
          placeholder="DD/MM/YYYY (optional)"
          placeholderTextColor={colors.textMuted}
          maxLength={10}
          keyboardType="numeric"
          returnKeyType="done"
        />
      </View>

      {/* Action buttons */}
      <View style={styles.actions}>
        <BigButton
          title={tCommon('save')}
          onPress={handleSubmit}
          variant="primary"
          icon="check"
          disabled={!isValid}
        />
        <View style={styles.cancelSpacer} />
        <BigButton
          title={tCommon('cancel')}
          onPress={onCancel}
          variant="secondary"
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionLabel: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },

  // Type toggle
  typeToggle: {
    flexDirection: 'row',
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    minHeight: 52,
  },
  givenActive: {
    backgroundColor: colors.expense,
    borderColor: colors.expense,
  },
  receivedActive: {
    backgroundColor: colors.income,
    borderColor: colors.income,
  },
  typeGap: {
    width: spacing.sm + 4, // 12px
  },
  typeIcon: {
    marginRight: spacing.sm,
  },
  typeText: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.text,
  },
  typeTextActive: {
    color: colors.white,
  },

  // Contact picker
  contactInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactInput: {
    flex: 1,
  },
  contactInputWithAvatar: {
    marginLeft: spacing.sm,
  },
  suggestionsContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    marginTop: spacing.xs,
    overflow: 'hidden',
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm + 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  suggestionName: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.text,
    marginLeft: spacing.sm,
  },
  suggestionType: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    textTransform: 'capitalize',
    marginLeft: spacing.sm,
  },
  newContactHint: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.secondary,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },

  // Text inputs
  textInput: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4, // 12px
    minHeight: 48,
  },

  // Actions
  actions: {
    marginTop: spacing.md,
  },
  cancelSpacer: {
    height: spacing.sm + 4, // 12px
  },
});

export default UdharEntryForm;
