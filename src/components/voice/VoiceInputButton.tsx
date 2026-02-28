/**
 * VoiceInputButton - Floating microphone button for voice-to-ledger
 *
 * A 56px round button positioned at the bottom-right that opens a full-screen
 * modal for voice input. Features an animated pulse effect while recording
 * and a text-input fallback when speech recognition is not available.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '@/src/theme/colors';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { useVoiceInput } from '@/src/hooks/useVoiceInput';
import { VoiceWaveform } from '@/src/components/voice/VoiceWaveform';
import { VoiceParsingFeedback } from '@/src/components/voice/VoiceParsingFeedback';
import type { VoiceParsedResult } from '@/src/utils/voiceParser';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface VoiceInputButtonProps {
  /** Callback when a voice result is confirmed */
  onResult: (result: VoiceParsedResult) => void;
  /** Currently active book tab */
  activeBook: 'galla' | 'udhar';
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function VoiceInputButton({ onResult, activeBook }: VoiceInputButtonProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const voice = useVoiceInput();

  // Pulse animation when recording
  useEffect(() => {
    if (voice.isListening) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.3,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [voice.isListening, pulseAnim]);

  // When listening stops and we have a parsed result, show feedback
  useEffect(() => {
    if (!voice.isListening && voice.parsedResult && modalVisible) {
      setShowFeedback(true);
    }
  }, [voice.isListening, voice.parsedResult, modalVisible]);

  const handleOpenModal = () => {
    voice.reset();
    setShowFeedback(false);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    voice.reset();
    setShowFeedback(false);
    setModalVisible(false);
  };

  const handleStartRecording = () => {
    setShowFeedback(false);
    voice.startListening();
  };

  const handleStopRecording = () => {
    voice.stopListening();
  };

  const handleConfirm = () => {
    if (voice.parsedResult) {
      onResult(voice.parsedResult);
      handleCloseModal();
    }
  };

  const handleEdit = () => {
    // Go back to the transcript editing mode
    setShowFeedback(false);
  };

  const handleCancel = () => {
    handleCloseModal();
  };

  const handleTextSubmit = () => {
    if (voice.transcript.trim().length > 0) {
      voice.stopListening();
      setShowFeedback(true);
    }
  };

  return (
    <>
      {/* Floating microphone button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={handleOpenModal}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Voice input / Awaaz se entry"
      >
        <MaterialCommunityIcons
          name="microphone"
          size={26}
          color={colors.textOnPrimary}
        />
      </TouchableOpacity>

      {/* Full-screen voice input modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={handleCloseModal}
      >
        <KeyboardAvoidingView
          style={styles.modalContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {/* Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={handleCloseModal}
              style={styles.closeButton}
              hitSlop={{ top: 12, right: 12, bottom: 12, left: 12 }}
            >
              <MaterialCommunityIcons
                name="close"
                size={24}
                color={colors.text}
              />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {activeBook === 'galla' ? 'Galla Entry' : 'Udhar Entry'}
            </Text>
            <Text style={styles.modalSubtitle}>
              Bolo ya type karo / Speak or type
            </Text>
          </View>

          {/* Main content area */}
          <View style={styles.modalContent}>
            {showFeedback && voice.parsedResult ? (
              /* Show parsed result for confirmation */
              <VoiceParsingFeedback
                result={voice.parsedResult}
                onConfirm={handleConfirm}
                onEdit={handleEdit}
                onCancel={handleCancel}
              />
            ) : (
              /* Recording / text input view */
              <View style={styles.recordingArea}>
                {/* Transcript display */}
                {voice.transcript.length > 0 ? (
                  <View style={styles.transcriptContainer}>
                    <Text style={styles.transcriptLabel}>
                      Sunai diya / Heard:
                    </Text>
                    <Text style={styles.transcriptText}>
                      "{voice.transcript}"
                    </Text>
                  </View>
                ) : (
                  <View style={styles.transcriptContainer}>
                    <Text style={styles.placeholderText}>
                      {voice.isListening
                        ? 'Bol rahe hain... / Listening...'
                        : 'Mic dabao ya neeche type karo\nTap mic or type below'}
                    </Text>
                  </View>
                )}

                {/* Waveform visualization */}
                <VoiceWaveform isRecording={voice.isListening} />

                {/* Error display */}
                {voice.error && (
                  <View style={styles.errorContainer}>
                    <MaterialCommunityIcons
                      name="alert-circle-outline"
                      size={18}
                      color={colors.error}
                    />
                    <Text style={styles.errorText}>{voice.error}</Text>
                  </View>
                )}

                {/* Recording button */}
                <View style={styles.recordButtonContainer}>
                  <TouchableOpacity
                    style={[
                      styles.recordButton,
                      voice.isListening && styles.recordButtonActive,
                    ]}
                    onPress={
                      voice.isListening
                        ? handleStopRecording
                        : handleStartRecording
                    }
                    activeOpacity={0.7}
                  >
                    <Animated.View
                      style={[
                        styles.recordButtonPulse,
                        voice.isListening && {
                          transform: [{ scale: pulseAnim }],
                          backgroundColor: colors.error + '20',
                        },
                      ]}
                    />
                    <MaterialCommunityIcons
                      name={voice.isListening ? 'stop' : 'microphone'}
                      size={32}
                      color={
                        voice.isListening ? colors.white : colors.textOnPrimary
                      }
                    />
                  </TouchableOpacity>
                  <Text style={styles.recordButtonLabel}>
                    {voice.isListening
                      ? 'Rokne ke liye dabao / Tap to stop'
                      : 'Bolne ke liye dabao / Tap to speak'}
                  </Text>
                </View>

                {/* Text input fallback */}
                <View style={styles.textInputContainer}>
                  <Text style={styles.orDividerText}>--- ya / or ---</Text>
                  <View style={styles.textInputRow}>
                    <TextInput
                      style={styles.textInput}
                      value={voice.transcript}
                      onChangeText={voice.setTranscriptManual}
                      placeholder="Type karo... e.g. Sharma ko 2000 diya"
                      placeholderTextColor={colors.textMuted}
                      returnKeyType="done"
                      onSubmitEditing={handleTextSubmit}
                      multiline={false}
                    />
                    <TouchableOpacity
                      style={[
                        styles.submitButton,
                        voice.transcript.trim().length === 0 &&
                          styles.submitButtonDisabled,
                      ]}
                      onPress={handleTextSubmit}
                      disabled={voice.transcript.trim().length === 0}
                    >
                      <MaterialCommunityIcons
                        name="arrow-right"
                        size={22}
                        color={
                          voice.transcript.trim().length > 0
                            ? colors.textOnPrimary
                            : colors.textMuted
                        }
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 88,
    right: spacing.md,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.27,
    shadowRadius: 4.65,
    zIndex: 100,
  },

  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : 36,
    right: spacing.md,
    zIndex: 10,
  },
  modalTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
  },
  modalSubtitle: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  // Content
  modalContent: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },

  // Recording area
  recordingArea: {
    flex: 1,
    justifyContent: 'space-between',
  },
  transcriptContainer: {
    minHeight: 80,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.md,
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
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
    textAlign: 'center',
  },
  placeholderText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textMuted,
    textAlign: 'center',
  },

  // Error
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.errorLight,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.sm,
    marginVertical: spacing.sm,
  },
  errorText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.error,
    marginLeft: spacing.sm,
  },

  // Record button
  recordButtonContainer: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    overflow: 'visible',
  },
  recordButtonActive: {
    backgroundColor: colors.error,
  },
  recordButtonPulse: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.transparent,
  },
  recordButtonLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },

  // Text input fallback
  textInputContainer: {
    paddingBottom: Platform.OS === 'ios' ? spacing.xl : spacing.lg,
  },
  orDividerText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  textInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
  },
  textInput: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    paddingVertical: spacing.md,
  },
  submitButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: colors.muted,
  },
});

export default VoiceInputButton;
