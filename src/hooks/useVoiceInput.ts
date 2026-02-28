/**
 * Sahaj Khata - useVoiceInput Hook
 *
 * Wraps speech recognition with a fallback mode.
 * If expo-speech-recognition is not installed, provides a mock/text-input
 * fallback so the voice flow still works for manual text entry.
 *
 * The hook auto-parses the transcript using the offline voiceParser.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { parseVoiceInput } from '@/src/utils/voiceParser';
import type { VoiceParsedResult } from '@/src/utils/voiceParser';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type VoiceInputState = {
  /** Whether the microphone is actively listening */
  isListening: boolean;

  /** The current transcript text (live or final) */
  transcript: string;

  /** The parsed result from the current transcript */
  parsedResult: VoiceParsedResult | null;

  /** Any error message */
  error: string | null;

  /** Whether real speech recognition is available */
  isSpeechAvailable: boolean;

  /** Start listening for speech */
  startListening: () => void;

  /** Stop listening */
  stopListening: () => void;

  /** Reset all state */
  reset: () => void;

  /**
   * Manually set the transcript (used for text-input fallback mode
   * or for correcting the speech-to-text result).
   */
  setTranscriptManual: (text: string) => void;
};

// ---------------------------------------------------------------------------
// Try to detect if expo-speech-recognition is available
// ---------------------------------------------------------------------------

let ExpoSpeechRecognitionModule: any = null;
let SpeechRecognitionAvailable = false;

try {
  // Dynamic require to avoid crash if the module is not installed
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require('expo-speech-recognition');
  if (mod && mod.ExpoSpeechRecognitionModule) {
    ExpoSpeechRecognitionModule = mod.ExpoSpeechRecognitionModule;
    SpeechRecognitionAvailable = true;
  }
} catch {
  // Module not installed -- will use fallback mode
  SpeechRecognitionAvailable = false;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * Hook for voice input with automatic transcript parsing.
 *
 * Usage:
 * ```tsx
 * const voice = useVoiceInput();
 *
 * // Start recording
 * voice.startListening();
 *
 * // After recording stops, check the result
 * if (voice.parsedResult) {
 *   console.log(voice.parsedResult.amount);
 * }
 *
 * // For manual text fallback
 * voice.setTranscriptManual("Sharma ko 2000 diya");
 * ```
 */
export function useVoiceInput(): VoiceInputState {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [parsedResult, setParsedResult] = useState<VoiceParsedResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const isMountedRef = useRef(true);

  // Track mount status
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      // Clean up any active recognition session
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  // Auto-parse whenever transcript changes
  useEffect(() => {
    if (transcript.trim().length > 0) {
      const result = parseVoiceInput(transcript);
      setParsedResult(result);
    } else {
      setParsedResult(null);
    }
  }, [transcript]);

  /**
   * Start listening using native speech recognition or indicate fallback mode.
   */
  const startListening = useCallback(() => {
    setError(null);

    if (SpeechRecognitionAvailable && ExpoSpeechRecognitionModule) {
      try {
        setIsListening(true);
        setTranscript('');
        setParsedResult(null);

        // Request permission and start recognition
        ExpoSpeechRecognitionModule.requestPermissionsAsync().then(
          (permResult: { granted: boolean }) => {
            if (!permResult.granted) {
              if (isMountedRef.current) {
                setError('Microphone permission denied / Mic ki permission nahi di');
                setIsListening(false);
              }
              return;
            }

            // Start the speech recognition
            ExpoSpeechRecognitionModule.start({
              lang: 'hi-IN', // Hindi (India) - also picks up English words
              interimResults: true,
              maxAlternatives: 1,
            });

            // Listen for results
            const resultListener = ExpoSpeechRecognitionModule.addListener(
              'result',
              (event: { results: Array<{ transcript: string }> }) => {
                if (isMountedRef.current && event.results?.[0]) {
                  setTranscript(event.results[0].transcript);
                }
              },
            );

            // Listen for errors
            const errorListener = ExpoSpeechRecognitionModule.addListener(
              'error',
              (event: { error: string; message?: string }) => {
                if (isMountedRef.current) {
                  setError(event.message || event.error || 'Speech recognition error');
                  setIsListening(false);
                }
              },
            );

            // Listen for end
            const endListener = ExpoSpeechRecognitionModule.addListener(
              'end',
              () => {
                if (isMountedRef.current) {
                  setIsListening(false);
                }
              },
            );

            recognitionRef.current = {
              stop: () => {
                ExpoSpeechRecognitionModule.stop();
                resultListener?.remove();
                errorListener?.remove();
                endListener?.remove();
              },
            };
          },
        );
      } catch (err: any) {
        setError(err.message || 'Failed to start speech recognition');
        setIsListening(false);
      }
    } else {
      // Fallback mode: just signal that we're in "listening" mode
      // The UI should show a text input instead of actual voice recording
      setIsListening(true);
      setTranscript('');
      setParsedResult(null);
    }
  }, []);

  /**
   * Stop listening.
   */
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore errors during stop
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  /**
   * Reset all state back to initial values.
   */
  const reset = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setTranscript('');
    setParsedResult(null);
    setError(null);
  }, []);

  /**
   * Manually set the transcript text (for text-input fallback mode).
   */
  const setTranscriptManual = useCallback((text: string) => {
    setTranscript(text);
  }, []);

  return {
    isListening,
    transcript,
    parsedResult,
    error,
    isSpeechAvailable: SpeechRecognitionAvailable,
    startListening,
    stopListening,
    reset,
    setTranscriptManual,
  };
}
