/**
 * GallaEntryForm - Form for adding a cash entry
 *
 * Features:
 * - Type toggle: Cash In (green) / Cash Out (red)
 * - AmountInput for entering the amount
 * - Category picker with chips: Sale, Purchase, Expense, Other
 * - Optional description text input
 * - Contact picker placeholder (text input for now)
 * - Save button at the bottom
 * - All labels bilingual via useTranslation('galla')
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
import { AmountInput } from '@/src/components/ui/AmountInput';
import { BigButton } from '@/src/components/ui/BigButton';

export interface EntryData {
  type: 'inflow' | 'outflow';
  amount: number;
  category: string;
  description: string;
  contactName: string;
}

interface GallaEntryFormProps {
  onSubmit: (data: EntryData) => void;
  onCancel: () => void;
  initialData?: Partial<EntryData>;
}

interface CategoryOption {
  key: string;
  icon: string;
}

const CATEGORIES: CategoryOption[] = [
  { key: 'sale', icon: 'cart-outline' },
  { key: 'purchase', icon: 'package-variant-closed' },
  { key: 'expense', icon: 'cash-minus' },
  { key: 'other', icon: 'dots-horizontal-circle-outline' },
];

export function GallaEntryForm({
  onSubmit,
  onCancel,
  initialData,
}: GallaEntryFormProps) {
  const { t } = useTranslation('galla');
  const { t: tCommon } = useTranslation('common');

  const [type, setType] = useState<'inflow' | 'outflow'>(
    initialData?.type || 'inflow',
  );
  const [amount, setAmount] = useState(initialData?.amount || 0);
  const [category, setCategory] = useState(initialData?.category || 'sale');
  const [description, setDescription] = useState(initialData?.description || '');
  const [contactName, setContactName] = useState(initialData?.contactName || '');

  const handleSubmit = useCallback(() => {
    if (amount <= 0) return;
    onSubmit({
      type,
      amount,
      category,
      description: description.trim(),
      contactName: contactName.trim(),
    });
  }, [type, amount, category, description, contactName, onSubmit]);

  const isValid = amount > 0;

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
              type === 'inflow' && styles.inflowActive,
            ]}
            onPress={() => setType('inflow')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityState={{ selected: type === 'inflow' }}
          >
            <MaterialCommunityIcons
              name="arrow-down-bold-circle"
              size={22}
              color={type === 'inflow' ? colors.white : colors.income}
              style={styles.typeIcon}
            />
            <Text
              style={[
                styles.typeText,
                type === 'inflow' && styles.typeTextActive,
              ]}
            >
              {t('cashIn')}
            </Text>
          </TouchableOpacity>

          <View style={styles.typeGap} />

          <TouchableOpacity
            style={[
              styles.typeButton,
              type === 'outflow' && styles.outflowActive,
            ]}
            onPress={() => setType('outflow')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityState={{ selected: type === 'outflow' }}
          >
            <MaterialCommunityIcons
              name="arrow-up-bold-circle"
              size={22}
              color={type === 'outflow' ? colors.white : colors.expense}
              style={styles.typeIcon}
            />
            <Text
              style={[
                styles.typeText,
                type === 'outflow' && styles.typeTextActive,
              ]}
            >
              {t('cashOut')}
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

      {/* Category picker */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{tCommon('description')}</Text>
        <View style={styles.categoryRow}>
          {CATEGORIES.map((cat) => {
            const isSelected = category === cat.key;
            return (
              <TouchableOpacity
                key={cat.key}
                style={[
                  styles.categoryChip,
                  isSelected && styles.categoryChipSelected,
                ]}
                onPress={() => setCategory(cat.key)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <MaterialCommunityIcons
                  name={cat.icon as any}
                  size={16}
                  color={isSelected ? colors.textOnPrimary : colors.textSecondary}
                  style={styles.categoryChipIcon}
                />
                <Text
                  style={[
                    styles.categoryChipText,
                    isSelected && styles.categoryChipTextSelected,
                  ]}
                >
                  {t(cat.key)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Description input */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{tCommon('description')}</Text>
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

      {/* Contact name input (placeholder for future upgrade) */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Contact</Text>
        <TextInput
          style={styles.textInput}
          value={contactName}
          onChangeText={setContactName}
          placeholder="Name (optional)"
          placeholderTextColor={colors.textMuted}
          maxLength={100}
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
  inflowActive: {
    backgroundColor: colors.income,
    borderColor: colors.income,
  },
  outflowActive: {
    backgroundColor: colors.expense,
    borderColor: colors.expense,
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
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  typeTextActive: {
    color: colors.white,
  },

  // Category chips
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm + 4, // 12px
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  categoryChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryChipIcon: {
    marginRight: spacing.xs,
  },
  categoryChipText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
  },
  categoryChipTextSelected: {
    color: colors.textOnPrimary,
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

export default GallaEntryForm;
