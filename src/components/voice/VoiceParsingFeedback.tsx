/**
 * VoiceParsingFeedback - Parsed result confirmation card
 *
 * Displays each parsed field (amount, direction, contact, category) in a
 * readable card format for the user to confirm, edit, or cancel.
 * Fields with low confidence are highlighted in warning color.
 * Labels are bilingual (Hindi / English).
 */

import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '@/src/theme/colors';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { formatRupee } from '@/src/utils/currency';
import type { VoiceParsedResult } from '@/src/utils/voiceParser';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface VoiceParsingFeedbackProps {
  /** The parsed result from the voice parser */
  result: VoiceParsedResult;
  /** Called when user confirms the parsed data */
  onConfirm: () => void;
  /** Called when user wants to edit the parsed data */
  onEdit: () => void;
  /** Called when user cancels entirely */
  onCancel: () => void;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Get a bilingual display label for the direction */
function getDirectionLabel(
  direction: VoiceParsedResult['direction'],
): { hindi: string; english: string; icon: string; color: string } {
  switch (direction) {
    case 'inflow':
      return { hindi: 'Paisa Aaya', english: 'Cash In', icon: 'arrow-down-bold', color: colors.income };
    case 'outflow':
      return { hindi: 'Paisa Gaya', english: 'Cash Out', icon: 'arrow-up-bold', color: colors.expense };
    case 'given':
      return { hindi: 'Diya (Dena Hai)', english: 'Given', icon: 'arrow-up-bold', color: colors.expense };
    case 'received':
      return { hindi: 'Liya (Lena Hai)', english: 'Received', icon: 'arrow-down-bold', color: colors.income };
    default:
      return { hindi: 'Pata nahi', english: 'Unknown', icon: 'help-circle-outline', color: colors.textMuted };
  }
}

/** Get a bilingual display label for the category */
function getCategoryLabel(
  category: VoiceParsedResult['category'],
): string {
  switch (category) {
    case 'sale':
      return 'Bikri / Sale';
    case 'purchase':
      return 'Khareed / Purchase';
    case 'expense':
      return 'Kharcha / Expense';
    case 'other':
      return 'Anya / Other';
    default:
      return '-- / Not detected';
  }
}

/** Get a bilingual display label for the book */
function getBookLabel(book: VoiceParsedResult['book']): string {
  switch (book) {
    case 'galla':
      return 'Galla (Cash Book)';
    case 'udhar':
      return 'Udhar (Credit Book)';
    default:
      return '-- / Not detected';
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function VoiceParsingFeedback({
  result,
  onConfirm,
  onEdit,
  onCancel,
}: VoiceParsingFeedbackProps) {
  const directionInfo = getDirectionLabel(result.direction);
  const isLowConfidence = result.confidence < 0.7;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Raw transcript */}
      <View style={styles.transcriptCard}>
        <Text style={styles.transcriptLabel}>
          Aapne bola / You said:
        </Text>
        <Text style={styles.transcriptText}>
          "{result.rawTranscript}"
        </Text>
      </View>

      {/* Confidence indicator */}
      <View
        style={[
          styles.confidenceBadge,
          isLowConfidence
            ? styles.confidenceLow
            : styles.confidenceHigh,
        ]}
      >
        <MaterialCommunityIcons
          name={isLowConfidence ? 'alert-outline' : 'check-circle-outline'}
          size={16}
          color={isLowConfidence ? colors.warning : colors.success}
        />
        <Text
          style={[
            styles.confidenceText,
            { color: isLowConfidence ? colors.warning : colors.success },
          ]}
        >
          {isLowConfidence
            ? `Kam bharosa / Low confidence (${Math.round(result.confidence * 100)}%)`
            : `Sahi laga / Confident (${Math.round(result.confidence * 100)}%)`}
        </Text>
      </View>

      {/* Parsed fields */}
      <View style={styles.fieldsCard}>
        {/* Amount */}
        <FieldRow
          icon="currency-inr"
          labelHindi="Raqam"
          labelEnglish="Amount"
          value={result.amount !== null ? formatRupee(result.amount) : '-- / Not detected'}
          isPresent={result.amount !== null}
          isHighlighted={result.amount === null}
        />

        {/* Direction */}
        <FieldRow
          icon={directionInfo.icon}
          labelHindi="Disha"
          labelEnglish="Direction"
          value={
            result.direction
              ? `${directionInfo.hindi} / ${directionInfo.english}`
              : '-- / Not detected'
          }
          isPresent={result.direction !== null}
          isHighlighted={result.direction === null}
          valueColor={result.direction ? directionInfo.color : undefined}
        />

        {/* Contact */}
        <FieldRow
          icon="account-outline"
          labelHindi="Vyakti"
          labelEnglish="Contact"
          value={result.contactName ?? '-- / Not detected'}
          isPresent={result.contactName !== null}
          isHighlighted={false}
        />

        {/* Category */}
        <FieldRow
          icon="tag-outline"
          labelHindi="Prakar"
          labelEnglish="Category"
          value={getCategoryLabel(result.category)}
          isPresent={result.category !== null}
          isHighlighted={false}
        />

        {/* Book */}
        <FieldRow
          icon="book-outline"
          labelHindi="Khata"
          labelEnglish="Book"
          value={getBookLabel(result.book)}
          isPresent={result.book !== null}
          isHighlighted={false}
        />
      </View>

      {/* Action buttons */}
      <View style={styles.buttonRow}>
        {/* Cancel */}
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={onCancel}
          activeOpacity={0.7}
        >
          <Text style={styles.cancelButtonText}>Radd / Cancel</Text>
        </TouchableOpacity>

        {/* Edit */}
        <TouchableOpacity
          style={styles.editButton}
          onPress={onEdit}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons
            name="pencil-outline"
            size={18}
            color={colors.primary}
            style={styles.buttonIcon}
          />
          <Text style={styles.editButtonText}>Badlo / Edit</Text>
        </TouchableOpacity>

        {/* Confirm */}
        <TouchableOpacity
          style={[
            styles.confirmButton,
            (result.amount === null) && styles.confirmButtonDisabled,
          ]}
          onPress={onConfirm}
          activeOpacity={0.7}
          disabled={result.amount === null}
        >
          <MaterialCommunityIcons
            name="check"
            size={18}
            color={result.amount !== null ? colors.white : colors.textMuted}
            style={styles.buttonIcon}
          />
          <Text
            style={[
              styles.confirmButtonText,
              result.amount === null && styles.confirmButtonTextDisabled,
            ]}
          >
            Sahi hai / Confirm
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// FieldRow sub-component
// ---------------------------------------------------------------------------

interface FieldRowProps {
  icon: string;
  labelHindi: string;
  labelEnglish: string;
  value: string;
  isPresent: boolean;
  isHighlighted: boolean;
  valueColor?: string;
}

function FieldRow({
  icon,
  labelHindi,
  labelEnglish,
  value,
  isPresent,
  isHighlighted,
  valueColor,
}: FieldRowProps) {
  return (
    <View
      style={[
        styles.fieldRow,
        isHighlighted && styles.fieldRowHighlighted,
      ]}
    >
      <View style={styles.fieldIconContainer}>
        <MaterialCommunityIcons
          name={icon as any}
          size={20}
          color={isPresent ? colors.primary : colors.textMuted}
        />
      </View>
      <View style={styles.fieldContent}>
        <Text style={styles.fieldLabel}>
          {labelHindi} / {labelEnglish}
        </Text>
        <Text
          style={[
            styles.fieldValue,
            !isPresent && styles.fieldValueMissing,
            valueColor ? { color: valueColor } : null,
          ]}
          numberOfLines={1}
        >
          {value}
        </Text>
      </View>
      {isHighlighted && (
        <MaterialCommunityIcons
          name="alert-circle-outline"
          size={18}
          color={colors.warning}
        />
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: spacing.xl,
  },

  // Transcript card
  transcriptCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  transcriptLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  transcriptText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    fontStyle: 'italic',
  },

  // Confidence badge
  confidenceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.full,
    marginBottom: spacing.md,
  },
  confidenceLow: {
    backgroundColor: colors.warningLight,
  },
  confidenceHigh: {
    backgroundColor: colors.successLight,
  },
  confidenceText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    marginLeft: spacing.xs,
  },

  // Fields card
  fieldsCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },

  // Field row
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  fieldRowHighlighted: {
    backgroundColor: colors.warningLight,
  },
  fieldIconContainer: {
    width: 32,
    alignItems: 'center',
  },
  fieldContent: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  fieldLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
  },
  fieldValue: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    marginTop: 2,
  },
  fieldValueMissing: {
    color: colors.textMuted,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
  },

  // Buttons
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cancelButton: {
    flex: 1,
    minHeight: 48,
    backgroundColor: colors.muted,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  cancelButtonText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
  },
  editButton: {
    flex: 1,
    minHeight: 48,
    backgroundColor: colors.transparent,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: borderRadius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  editButtonText: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.primary,
  },
  confirmButton: {
    flex: 1.5,
    minHeight: 48,
    backgroundColor: colors.success,
    borderRadius: borderRadius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  confirmButtonDisabled: {
    backgroundColor: colors.muted,
  },
  confirmButtonText: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.white,
  },
  confirmButtonTextDisabled: {
    color: colors.textMuted,
  },
  buttonIcon: {
    marginRight: spacing.xs,
  },
});

export default VoiceParsingFeedback;
