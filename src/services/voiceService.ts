/**
 * Sahaj Khata - Voice Service
 *
 * Orchestrates the voice-to-ledger flow:
 * 1. Parses the transcript using the offline NLP parser
 * 2. Looks up contacts in the local database
 * 3. Fills in defaults based on the active book
 * 4. Returns a structured result ready for user confirmation
 */

import { parseVoiceInput } from '@/src/utils/voiceParser';
import type { VoiceParsedResult } from '@/src/utils/voiceParser';
import { searchContacts, getContactByName } from '@/src/services/contactService';
import type { Contact } from '@/src/services/contactService';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ProcessedVoiceResult = {
  /** The raw NLP parse result */
  parsed: VoiceParsedResult;

  /** Matched contact from the database, if found */
  matchedContact: Contact | null;

  /** If a name was parsed but no DB match found, suggest creating a new contact */
  suggestNewContact: boolean;

  /** The suggested new contact name (cleaned up from the parse) */
  suggestedContactName: string | null;

  /** Final resolved book (falls back to activeBook if parser didn't detect) */
  resolvedBook: 'galla' | 'udhar';

  /** Final resolved direction, with defaults applied */
  resolvedDirection: 'inflow' | 'outflow' | 'given' | 'received' | null;

  /** Whether the result is confident enough to fast-track (skip editing) */
  isHighConfidence: boolean;
};

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

/**
 * Process a voice transcript into a structured transaction result.
 *
 * @param transcript  Raw text from voice recognition
 * @param activeBook  The currently active book tab ('galla' or 'udhar')
 * @returns A fully processed result with contact lookup and defaults applied
 *
 * @example
 * const result = await processVoiceInput("Sharma ji ko do hazaar diya", "galla");
 * // result.parsed.amount === 2000
 * // result.parsed.direction === 'outflow'
 * // result.matchedContact === { id: '...', name: 'Sharma', ... } (if in DB)
 * // result.resolvedBook === 'galla'
 */
export async function processVoiceInput(
  transcript: string,
  activeBook: 'galla' | 'udhar',
): Promise<ProcessedVoiceResult> {
  // Step 1: Parse the transcript using the offline NLP parser
  const parsed = parseVoiceInput(transcript);

  // Step 2: Look up contact in the database
  let matchedContact: Contact | null = null;
  let suggestNewContact = false;
  let suggestedContactName: string | null = null;

  if (parsed.contactName) {
    try {
      // First try exact/fuzzy match via getContactByName
      const contact = await getContactByName(parsed.contactName);
      if (contact) {
        matchedContact = contact;
      } else {
        // Try a broader search
        const searchResults = await searchContacts(parsed.contactName);
        if (searchResults.length > 0) {
          // Take the first match
          matchedContact = searchResults[0];
        } else {
          // No match found -- suggest creating a new contact
          suggestNewContact = true;
          suggestedContactName = parsed.contactName;
        }
      }
    } catch (error) {
      console.warn('[voiceService] Contact lookup failed:', error);
      // Still suggest the name even if DB lookup fails
      suggestNewContact = true;
      suggestedContactName = parsed.contactName;
    }
  }

  // Step 3: Resolve the book (parser result takes priority, fallback to active)
  const resolvedBook = parsed.book ?? activeBook;

  // Step 4: Resolve direction with context-aware defaults
  let resolvedDirection = parsed.direction;

  // If we are in udhar book and direction is generic inflow/outflow, map to given/received
  if (resolvedBook === 'udhar') {
    if (resolvedDirection === 'outflow') {
      resolvedDirection = 'given';
    } else if (resolvedDirection === 'inflow') {
      resolvedDirection = 'received';
    }
  }

  // If we are in galla book and direction is given/received, map to outflow/inflow
  if (resolvedBook === 'galla') {
    if (resolvedDirection === 'given') {
      resolvedDirection = 'outflow';
    } else if (resolvedDirection === 'received') {
      resolvedDirection = 'inflow';
    }
  }

  // Step 5: Determine confidence level
  // High confidence = amount found + direction found + confidence >= 0.8
  const isHighConfidence =
    parsed.amount !== null &&
    resolvedDirection !== null &&
    parsed.confidence >= 0.8;

  return {
    parsed,
    matchedContact,
    suggestNewContact,
    suggestedContactName,
    resolvedBook,
    resolvedDirection,
    isHighConfidence,
  };
}

/**
 * Quick parse without DB lookup -- useful for real-time preview
 * as the user speaks.
 */
export function quickParseVoice(transcript: string): VoiceParsedResult {
  return parseVoiceInput(transcript);
}

// ---------------------------------------------------------------------------
// Convenience export as a service object
// ---------------------------------------------------------------------------

export const voiceService = {
  processVoiceInput,
  quickParseVoice,
};
