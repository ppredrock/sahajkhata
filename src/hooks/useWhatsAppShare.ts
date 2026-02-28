/**
 * Sahaj Khata - useWhatsAppShare hook
 *
 * Provides WhatsApp sharing capabilities:
 * - Direct WhatsApp sharing with pre-formatted text
 * - PDF attachment sharing via WhatsApp or system share sheet
 * - Fallback to system share when WhatsApp is not installed
 *
 * Uses expo-linking for URL schemes and expo-sharing for file sharing.
 */

import { useState, useEffect, useCallback } from 'react';
import { Alert, Linking, Platform, Share } from 'react-native';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type UseWhatsAppShareReturn = {
  /** Send a plain-text message via WhatsApp */
  shareViaWhatsApp: (message: string, phoneNumber?: string) => Promise<void>;
  /** Share a message along with a PDF attachment */
  shareWithPDF: (
    message: string,
    htmlContent: string,
    phoneNumber?: string,
  ) => Promise<void>;
  /** Whether WhatsApp is available on this device */
  isWhatsAppInstalled: boolean;
  /** Fallback: use the system share sheet */
  shareViaSystem: (message: string) => Promise<void>;
  /** Generate a PDF from HTML and return its local file URI */
  generatePDF: (htmlContent: string) => Promise<string>;
  /** Whether a share operation is in progress */
  isSharing: boolean;
};

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useWhatsAppShare(): UseWhatsAppShareReturn {
  const [isWhatsAppInstalled, setIsWhatsAppInstalled] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  // Check if WhatsApp is available on mount
  useEffect(() => {
    checkWhatsAppAvailability();
  }, []);

  const checkWhatsAppAvailability = async () => {
    try {
      const canOpen = await Linking.canOpenURL('whatsapp://send');
      setIsWhatsAppInstalled(canOpen);
    } catch {
      setIsWhatsAppInstalled(false);
    }
  };

  // ── Share via WhatsApp ────────────────────────────────────────────────────

  const shareViaWhatsApp = useCallback(
    async (message: string, phoneNumber?: string) => {
      if (isSharing) return;
      setIsSharing(true);

      try {
        const encodedMessage = encodeURIComponent(message);
        let url: string;

        if (phoneNumber) {
          // Strip non-digits and ensure country code
          const cleanPhone = phoneNumber.replace(/\D/g, '');
          const phone = cleanPhone.startsWith('91')
            ? cleanPhone
            : `91${cleanPhone}`;
          url = `whatsapp://send?phone=${phone}&text=${encodedMessage}`;
        } else {
          url = `whatsapp://send?text=${encodedMessage}`;
        }

        const canOpen = await Linking.canOpenURL(url);
        if (canOpen) {
          await Linking.openURL(url);
        } else {
          // Fallback to system share
          await shareViaSystem(message);
        }
      } catch (error) {
        console.error('[useWhatsAppShare] WhatsApp share failed:', error);
        // Try system share as fallback
        await shareViaSystem(message);
      } finally {
        setIsSharing(false);
      }
    },
    [isSharing],
  );

  // ── Share via System Share Sheet ──────────────────────────────────────────

  const shareViaSystem = useCallback(
    async (message: string) => {
      if (isSharing) return;
      setIsSharing(true);

      try {
        await Share.share(
          {
            message,
            ...(Platform.OS === 'ios' ? { title: 'Sahaj Khata' } : {}),
          },
          {
            dialogTitle: 'Sahaj Khata',
          },
        );
      } catch (error) {
        // User cancelled share - not an error
        if ((error as any)?.message !== 'User did not share') {
          console.error('[useWhatsAppShare] System share failed:', error);
        }
      } finally {
        setIsSharing(false);
      }
    },
    [isSharing],
  );

  // ── Generate PDF from HTML ───────────────────────────────────────────────

  const generatePDF = useCallback(async (htmlContent: string): Promise<string> => {
    try {
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });

      // Move to a more accessible location with a proper filename
      const pdfDir = `${FileSystem.cacheDirectory}sahajkhata-pdfs/`;
      const dirInfo = await FileSystem.getInfoAsync(pdfDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(pdfDir, { intermediates: true });
      }

      const timestamp = Date.now();
      const newPath = `${pdfDir}sahajkhata-${timestamp}.pdf`;
      await FileSystem.moveAsync({ from: uri, to: newPath });

      return newPath;
    } catch (error) {
      console.error('[useWhatsAppShare] PDF generation failed:', error);
      throw error;
    }
  }, []);

  // ── Share with PDF Attachment ────────────────────────────────────────────

  const shareWithPDF = useCallback(
    async (message: string, htmlContent: string, phoneNumber?: string) => {
      if (isSharing) return;
      setIsSharing(true);

      try {
        const pdfPath = await generatePDF(htmlContent);

        // Check if sharing is available
        const isAvailable = await Sharing.isAvailableAsync();
        if (!isAvailable) {
          Alert.alert(
            'Sharing not available',
            'PDF sharing is not supported on this device. Sharing as text instead.',
          );
          await shareViaWhatsApp(message, phoneNumber);
          return;
        }

        // Share the PDF via system share sheet (which includes WhatsApp)
        await Sharing.shareAsync(pdfPath, {
          mimeType: 'application/pdf',
          dialogTitle: 'Sahaj Khata',
          UTI: 'com.adobe.pdf',
        });
      } catch (error) {
        console.error('[useWhatsAppShare] PDF share failed:', error);
        // Fallback: share as plain text via WhatsApp
        Alert.alert(
          'PDF Error',
          'Could not create PDF. Sharing as text message instead.',
          [
            {
              text: 'OK',
              onPress: () => shareViaWhatsApp(message, phoneNumber),
            },
          ],
        );
      } finally {
        setIsSharing(false);
      }
    },
    [isSharing, generatePDF, shareViaWhatsApp],
  );

  return {
    shareViaWhatsApp,
    shareWithPDF,
    isWhatsAppInstalled,
    shareViaSystem,
    generatePDF,
    isSharing,
  };
}
