/**
 * CashVerificationInput - "Count your cash" input section
 *
 * Used in the daily closing ritual screen. Lets the shopkeeper:
 *   1. See the expected balance prominently
 *   2. Enter the actual cash count using AmountInput
 *   3. See the mismatch amount (green for surplus, red for deficit)
 *   4. Optionally add a note explaining any mismatch
 *   5. Confirm with the "Close Galla" BigButton
 *
 * All labels are bilingual (via i18n galla namespace).
 */

import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { formatRupee } from '@/src/utils/currency';
import { AmountInput } from '@/src/components/ui/AmountInput';
import { BigButton } from '@/src/components/ui/BigButton';

interface CashVerificationInputProps {
  expectedBalance: number;
  onSubmit: (actualBalance: number, note?: string) => void;
  onCancel: () => void;
}

export function CashVerificationInput({
  expectedBalance,
  onSubmit,
  onCancel,
}: CashVerificationInputProps) {
  const { t } = useTranslation('galla');
  const { t: tCommon } = useTranslation('common');
  const [actualBalance, setActualBalance] = useState(0);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasMismatch = actualBalance > 0 && actualBalance !== expectedBalance;
  const mismatchAmount = actualBalance - expectedBalance;
  const isSurplus = mismatchAmount > 0;
  const canSubmit = actualBalance > 0 && !isSubmitting;

  const handleSubmit = useCallback(async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    try {
      onSubmit(actualBalance, note.trim() || undefined);
    } finally {
      setIsSubmitting(false);
    }
  }, [canSubmit, actualBalance, note, onSubmit]);

  return (
    <View style={styles.container}>
      {/* Expected balance display */}
      <View style={styles.expectedSection}>
        <Text style={styles.expectedLabel}>{t('expectedBalance')}</Text>
        <Text style={styles.expectedAmount}>{formatRupee(expectedBalance)}</Text>
      </View>

      {/* Actual cash count input */}
      <View style={styles.inputSection}>
        <AmountInput
          value={actualBalance}
          onChangeValue={setActualBalance}
          label={t('enterActualCash')}
          autoFocus
        />
      </View>

      {/* Mismatch indicator */}
      {hasMismatch && (
        <View
          style={[
            styles.mismatchContainer,
            isSurplus ? styles.mismatchSurplus : styles.mismatchDeficit,
          ]}
        >
          <Text
            style={[
              styles.mismatchLabel,
              isSurplus ? styles.mismatchTextGreen : styles.mismatchTextRed,
            ]}
          >
            {isSurplus ? t('surplus') : t('deficit')}
          </Text>
          <Text
            style={[
              styles.mismatchAmount,
              isSurplus ? styles.mismatchTextGreen : styles.mismatchTextRed,
            ]}
          >
            {isSurplus ? '+' : ''}{formatRupee(mismatchAmount)}
          </Text>
        </View>
      )}

      {/* Mismatch note input (only when there is a mismatch) */}
      {hasMismatch && (
        <View style={styles.noteSection}>
          <Text style={styles.noteLabel}>{t('mismatchNote')}</Text>
          <TextInput
            style={styles.noteInput}
            value={note}
            onChangeText={setNote}
            placeholder={t('mismatchNotePlaceholder')}
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={2}
            maxLength={200}
            textAlignVertical="top"
          />
        </View>
      )}

      {/* Action buttons */}
      <View style={styles.actions}>
        <BigButton
          title={t('closeGalla')}
          onPress={handleSubmit}
          variant="primary"
          icon="cash-lock"
          disabled={!canSubmit}
          loading={isSubmitting}
        />
        <View style={styles.cancelSpacer} />
        <BigButton
          title={tCommon('cancel')}
          onPress={onCancel}
          variant="secondary"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.md,
  },
  expectedSection: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.muted,
    borderRadius: borderRadius.md,
  },
  expectedLabel: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  expectedAmount: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.amount,
    lineHeight: lineHeight.amount,
    color: colors.text,
  },
  inputSection: {
    marginBottom: spacing.md,
  },
  mismatchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.md,
  },
  mismatchSurplus: {
    backgroundColor: colors.successLight,
  },
  mismatchDeficit: {
    backgroundColor: colors.errorLight,
  },
  mismatchLabel: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
  },
  mismatchAmount: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
  },
  mismatchTextGreen: {
    color: colors.success,
  },
  mismatchTextRed: {
    color: colors.error,
  },
  noteSection: {
    marginBottom: spacing.lg,
  },
  noteLabel: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  noteInput: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    minHeight: 64,
  },
  actions: {
    marginTop: spacing.md,
  },
  cancelSpacer: {
    height: spacing.sm,
  },
});

export default CashVerificationInput;
