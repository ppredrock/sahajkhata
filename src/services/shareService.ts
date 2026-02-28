/**
 * Sahaj Khata - Share & PDF Export Service
 *
 * Generates PDF reports from HTML templates using expo-print
 * and shares them via the system share sheet using expo-sharing.
 *
 * Supports:
 *   - Galla (cash book) reports
 *   - Udhar (credit book) reports
 *   - Custom HTML-to-PDF conversion
 */

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { gallaReportHTML, udharReportHTML } from '@/src/utils/pdfTemplates';
import { getGallaEntriesByDateRange, getTodaysSummary } from '@/src/services/gallaService';
import {
  getUdharEntries,
  getAllDueSummaries,
  getContactDueSummary,
  getUdharEntriesByDateRange,
} from '@/src/services/udharService';
import { getContact, getAllContacts } from '@/src/services/contactService';
import { useSettingsStore } from '@/src/stores/useSettingsStore';
import { RUPEE_SYMBOL, APP_NAME } from '@/src/utils/constants';
import { format } from 'date-fns';
import { eq, and, sql, gte, lte } from 'drizzle-orm';
import { db } from '@/src/db/client';
import { gallaTransactions } from '@/src/db/schema';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface GallaReportData {
  entries: Array<{
    date: string;
    type: string;
    amount: number;
    category: string | null;
    description: string | null;
  }>;
  summary: {
    totalInflow: number;
    totalOutflow: number;
    net: number;
  };
  shopName: string;
  dateRange: string;
}

export interface UdharReportData {
  entries: Array<{
    date: string;
    type: string;
    amount: number;
    contactName: string;
    description: string | null;
    settled: boolean;
  }>;
  contactName: string;
  totalDue: number;
}

// ---------------------------------------------------------------------------
// Core PDF functions
// ---------------------------------------------------------------------------

/**
 * Generate a PDF file from raw HTML content.
 *
 * @param htmlContent - The full HTML document to render as PDF.
 * @returns The local file URI of the generated PDF.
 */
export async function generatePDF(htmlContent: string): Promise<string> {
  const { uri } = await Print.printToFileAsync({
    html: htmlContent,
    base64: false,
  });

  return uri;
}

/**
 * Share a PDF file via the system share sheet.
 *
 * @param filePath - The local file URI of the PDF to share.
 */
export async function sharePDF(filePath: string): Promise<void> {
  const isAvailable = await Sharing.isAvailableAsync();
  if (!isAvailable) {
    throw new Error(
      'Sharing is not available on this device.',
    );
  }

  await Sharing.shareAsync(filePath, {
    mimeType: 'application/pdf',
    dialogTitle: `${APP_NAME} Report`,
    UTI: 'com.adobe.pdf',
  });
}

// ---------------------------------------------------------------------------
// Galla Report PDF
// ---------------------------------------------------------------------------

/**
 * Generate a Galla (cash book) report PDF for a date range.
 *
 * @param startDate - Start date in YYYY-MM-DD format.
 * @param endDate   - End date in YYYY-MM-DD format.
 * @returns The local file URI of the generated PDF.
 */
export async function generateGallaReportPDF(
  startDate: string,
  endDate: string,
): Promise<string> {
  // Fetch entries for the date range
  const entries = await getGallaEntriesByDateRange(startDate, endDate);

  // Calculate summary
  let totalInflow = 0;
  let totalOutflow = 0;

  const formattedEntries = entries.map((entry) => {
    if (entry.type === 'inflow') totalInflow += entry.amount;
    else totalOutflow += entry.amount;

    return {
      date: entry.date,
      type: entry.type,
      amount: entry.amount,
      category: entry.category,
      description: entry.description,
    };
  });

  // Get shop name from settings
  const shopName = useSettingsStore.getState().shopName || APP_NAME;

  const dateRange = `${format(new Date(startDate), 'dd MMM yyyy')} - ${format(
    new Date(endDate),
    'dd MMM yyyy',
  )}`;

  const html = gallaReportHTML({
    entries: formattedEntries,
    summary: {
      totalInflow,
      totalOutflow,
      net: totalInflow - totalOutflow,
    },
    shopName,
    dateRange,
  });

  return generatePDF(html);
}

// ---------------------------------------------------------------------------
// Udhar Report PDF
// ---------------------------------------------------------------------------

/**
 * Generate an Udhar (credit book) report PDF.
 *
 * If a contactId is provided, generates a report for that specific contact.
 * Otherwise, generates a summary report for all contacts with outstanding dues.
 *
 * @param contactId - Optional contact ID to filter by.
 * @returns The local file URI of the generated PDF.
 */
export async function generateUdharReportPDF(
  contactId?: string,
): Promise<string> {
  if (contactId) {
    // Single contact report
    const contact = await getContact(contactId);
    const contactName = contact?.name ?? 'Unknown';

    const entries = await getUdharEntries(contactId);
    const dueSummary = await getContactDueSummary(contactId);

    const formattedEntries = entries.map((entry) => ({
      date: entry.date,
      type: entry.type,
      amount: entry.amount,
      contactName,
      description: entry.description,
      settled: entry.settled ?? false,
    }));

    const html = udharReportHTML({
      entries: formattedEntries,
      contactName,
      totalDue: dueSummary.netDue,
    });

    return generatePDF(html);
  }

  // All contacts summary
  const allDues = await getAllDueSummaries();

  const formattedEntries = allDues.map((due) => ({
    date: '',
    type: due.netDue >= 0 ? 'given' : 'received',
    amount: Math.abs(due.netDue),
    contactName: due.contactName,
    description: null,
    settled: false,
  }));

  const totalDue = allDues.reduce((sum, d) => sum + d.netDue, 0);

  const html = udharReportHTML({
    entries: formattedEntries,
    contactName: 'All Contacts / सभी संपर्क',
    totalDue,
  });

  return generatePDF(html);
}

// ---------------------------------------------------------------------------
// Convenience export as a service object
// ---------------------------------------------------------------------------

export const shareService = {
  generatePDF,
  sharePDF,
  generateGallaReportPDF,
  generateUdharReportPDF,
};
