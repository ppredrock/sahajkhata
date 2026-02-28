/**
 * ContactForm - Form for adding or editing a contact
 *
 * Features:
 * - Name input (required)
 * - Phone input (optional, numeric keyboard)
 * - Type selector: 3 chips - Supplier / Customer / Both
 * - Notes input (optional, multiline)
 * - Save and Cancel buttons
 */

import React, { useState, useCallback } from 'react';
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
import { BigButton } from '@/src/components/ui/BigButton';

export interface ContactFormData {
  name: string;
  phone: string;
  type: 'supplier' | 'customer' | 'both';
  notes: string;
}

interface ContactFormProps {
  onSubmit: (data: ContactFormData) => void;
  onCancel: () => void;
  initialData?: Partial<ContactFormData>;
}

interface TypeOption {
  key: 'supplier' | 'customer' | 'both';
  icon: string;
  color: string;
}

const TYPE_OPTIONS: TypeOption[] = [
  { key: 'supplier', icon: 'truck-delivery-outline', color: colors.secondary },
  { key: 'customer', icon: 'account-outline', color: colors.primary },
  { key: 'both', icon: 'account-switch-outline', color: '#7C3AED' },
];

export function ContactForm({
  onSubmit,
  onCancel,
  initialData,
}: ContactFormProps) {
  const { t } = useTranslation('contacts');
  const { t: tCommon } = useTranslation('common');

  const [name, setName] = useState(initialData?.name || '');
  const [phone, setPhone] = useState(initialData?.phone || '');
  const [type, setType] = useState<'supplier' | 'customer' | 'both'>(
    initialData?.type || 'customer',
  );
  const [notes, setNotes] = useState(initialData?.notes || '');

  const handleSubmit = useCallback(() => {
    if (!name.trim()) return;
    onSubmit({
      name: name.trim(),
      phone: phone.trim(),
      type,
      notes: notes.trim(),
    });
  }, [name, phone, type, notes, onSubmit]);

  const isValid = name.trim().length > 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Name input */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>
          {t('name')} ({'\u0928\u093E\u092E'}) *
        </Text>
        <TextInput
          style={styles.textInput}
          value={name}
          onChangeText={setName}
          placeholder={t('name')}
          placeholderTextColor={colors.textMuted}
          maxLength={100}
          returnKeyType="next"
          autoFocus
        />
      </View>

      {/* Phone input */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>
          {t('phone')} ({'\u092B\u093C\u094B\u0928'})
        </Text>
        <TextInput
          style={styles.textInput}
          value={phone}
          onChangeText={setPhone}
          placeholder="9876543210"
          placeholderTextColor={colors.textMuted}
          maxLength={15}
          keyboardType="phone-pad"
          returnKeyType="next"
        />
      </View>

      {/* Type selector */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>
          {t('type')} ({'\u092A\u094D\u0930\u0915\u093E\u0930'})
        </Text>
        <View style={styles.typeRow}>
          {TYPE_OPTIONS.map((option) => {
            const isSelected = type === option.key;
            return (
              <TouchableOpacity
                key={option.key}
                style={[
                  styles.typeChip,
                  isSelected && { backgroundColor: option.color, borderColor: option.color },
                ]}
                onPress={() => setType(option.key)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <MaterialCommunityIcons
                  name={option.icon as any}
                  size={16}
                  color={isSelected ? colors.white : colors.textSecondary}
                  style={styles.typeChipIcon}
                />
                <Text
                  style={[
                    styles.typeChipText,
                    isSelected && styles.typeChipTextSelected,
                  ]}
                >
                  {t(option.key)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Notes input */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>
          {t('notes')} ({'\u0928\u094B\u091F\u094D\u0938'})
        </Text>
        <TextInput
          style={[styles.textInput, styles.multilineInput]}
          value={notes}
          onChangeText={setNotes}
          placeholder={t('notes')}
          placeholderTextColor={colors.textMuted}
          maxLength={500}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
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
  multilineInput: {
    minHeight: 80,
    paddingTop: spacing.sm + 4,
  },

  // Type selector
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm + 4, // 12px
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  typeChipIcon: {
    marginRight: spacing.xs,
  },
  typeChipText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
  },
  typeChipTextSelected: {
    color: colors.white,
  },

  // Actions
  actions: {
    marginTop: spacing.md,
  },
  cancelSpacer: {
    height: spacing.sm + 4, // 12px
  },
});

export default ContactForm;
