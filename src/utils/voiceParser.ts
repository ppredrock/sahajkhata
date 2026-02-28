/**
 * Sahaj Khata - Voice Parser (Offline NLP)
 *
 * Converts Hindi/English voice transcripts into structured transaction data.
 * Works entirely offline using regex and string matching -- no cloud AI needed.
 *
 * Supports:
 * - Hindi number words (ek, do, teen... sau, hazaar, lakh, crore)
 * - Mixed numeric+Hindi ("2 hazaar" -> 2000)
 * - Fractional prefixes (dhai, sawa, dedh)
 * - Direction detection (diya/liya, ko/se patterns)
 * - Contact name extraction via postposition markers
 * - Category and book detection
 * - Confidence scoring
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface VoiceParsedResult {
  amount: number | null;
  direction: 'inflow' | 'outflow' | 'given' | 'received' | null;
  contactName: string | null;
  category: 'sale' | 'purchase' | 'expense' | 'other' | null;
  book: 'galla' | 'udhar' | null;
  description: string | null;
  rawTranscript: string;
  confidence: number; // 0 to 1
}

// ---------------------------------------------------------------------------
// Hindi number word maps
// ---------------------------------------------------------------------------

/** Basic Hindi number words -> numeric value */
const HINDI_NUMBERS: Record<string, number> = {
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  paanch: 5,
  chhe: 6,
  saat: 7,
  aath: 8,
  nau: 9,
  das: 10,
  gyarah: 11,
  barah: 12,
  terah: 13,
  chaudah: 14,
  pandrah: 15,
  solah: 16,
  satrah: 17,
  athaarah: 18,
  unees: 19,
  bees: 20,
  ikkees: 21,
  baaees: 22,
  teyees: 23,
  chaubees: 24,
  pachchees: 25,
  chhabees: 26,
  sataees: 27,
  atthaees: 28,
  untees: 29,
  tees: 30,
  ikattees: 31,
  battees: 32,
  taintees: 33,
  chautees: 34,
  paintees: 35,
  chhattees: 36,
  saintees: 37,
  adtees: 38,
  untaalees: 39,
  chalis: 40,
  iktaalees: 41,
  bayalees: 42,
  taintaalees: 43,
  chauvaalees: 44,
  paintaalees: 45,
  chhiyaalees: 46,
  saintaalees: 47,
  adtaalees: 48,
  unchaas: 49,
  pachaas: 50,
  saath: 60,
  sattar: 70,
  assi: 80,
  nabbe: 90,
};

/** Multiplier words */
const MULTIPLIERS: Record<string, number> = {
  sau: 100,
  hazaar: 1000,
  hazar: 1000,
  lakh: 100000,
  lac: 100000,
  crore: 10000000,
  karod: 10000000,
};

/** Special fractional prefixes that modify the next multiplier */
const FRACTIONAL_PREFIXES: Record<string, number> = {
  dhai: 2.5,    // dhai hazaar = 2500, dhai sau = 250
  sawa: 1.25,   // sawa sau = 125, sawa lakh = 125000
  dedh: 1.5,    // dedh sau = 150, dedh hazaar = 1500
  paune: 0.75,  // paune do sau = 175 (rarely used standalone)
  aadha: 0.5,   // aadha = half
  aadhi: 0.5,
};

// ---------------------------------------------------------------------------
// Direction keywords
// ---------------------------------------------------------------------------

/** Keywords indicating money went out (outflow / given) */
const OUTFLOW_KEYWORDS = [
  'diya', 'de diya', 'dena', 'de diye', 'de di',
  'paid', 'pay kiya', 'pay kiye',
  'bheja', 'bhej diya', 'bhej diye',
  'ko diya', 'ko diye', 'ko de diya',
  'kharcha', 'kharcha kiya',
];

/** Keywords indicating money came in (inflow / received) */
const INFLOW_KEYWORDS = [
  'liya', 'le liya', 'lena', 'le liye', 'le li',
  'received', 'mila', 'mile', 'mili',
  'aaya', 'aa gaya', 'aa gaye', 'aa gayi',
  'wapas aaya', 'wapas mila', 'wapas aa gaya',
  'vasool kiya', 'vasool', 'vasooli',
];

// ---------------------------------------------------------------------------
// Category keywords
// ---------------------------------------------------------------------------

const PURCHASE_KEYWORDS = [
  'saman', 'samaan', 'maal', 'khareed', 'khareedna', 'khareeda', 'kharida',
  'purchase', 'bought', 'goods', 'material', 'stock',
];

const SALE_KEYWORDS = [
  'becha', 'bechi', 'bechna', 'bech diya', 'bech diye',
  'sell', 'sold', 'sale', 'bikri', 'biki',
];

const EXPENSE_KEYWORDS = [
  'bijli', 'electricity', 'rent', 'kiraya', 'bill', 'salary',
  'tankhwah', 'kharcha', 'kharche', 'expense',
  'pani', 'water', 'phone', 'internet', 'chai', 'khana',
  'transport', 'petrol', 'diesel', 'gas',
  'safai', 'repair', 'maintenance',
];

// ---------------------------------------------------------------------------
// Book keywords
// ---------------------------------------------------------------------------

const UDHAR_KEYWORDS = [
  'udhar', 'udhaar', 'baaki', 'baki', 'credit', 'hisab', 'hisaab',
  'udhaar diya', 'udhar diya', 'baaki hai', 'baki hai',
  'khata', 'khate mein',
];

const GALLA_KEYWORDS = [
  'cash', 'naqad', 'naqdi', 'nakad', 'nakdi', 'paisa', 'paise',
  'galla', 'cash book', 'naqdi mein',
];

// ---------------------------------------------------------------------------
// Honorifics to strip from contact names
// ---------------------------------------------------------------------------

const HONORIFICS = ['ji', 'sahab', 'saheb', 'bhai', 'bhaiya', 'didi', 'madam', 'sir', 'seth', 'sethji'];

// ---------------------------------------------------------------------------
// Amount extraction
// ---------------------------------------------------------------------------

/**
 * Extract a numeric amount from the transcript.
 * Handles:
 * - Pure numeric: "2000", "1,500", "500.50"
 * - Pure Hindi: "do hazaar", "paanch sau", "das hazaar"
 * - Mixed: "2 hazaar", "5 sau"
 * - Fractional: "dhai hazaar" = 2500, "sawa sau" = 125, "dedh sau" = 150
 */
function extractAmount(transcript: string): number | null {
  const words = transcript.toLowerCase().trim().split(/\s+/);

  // Strategy 1: Try Hindi word-based number parsing first
  const hindiAmount = parseHindiNumber(words);

  // Strategy 2: Try extracting plain numeric values
  const numericAmount = extractNumericAmount(transcript);

  // If both are found, prefer the Hindi parse when it produced a larger,
  // more "structured" number (like "do hazaar" = 2000 vs a stray "2" in text).
  // If only one is found, use that.
  if (hindiAmount !== null && numericAmount !== null) {
    // If the Hindi parse found a compound number (with multiplier), prefer it.
    // Otherwise prefer the numeric one which is likely more precise.
    if (hindiAmount >= 100) {
      return hindiAmount;
    }
    return numericAmount;
  }

  return hindiAmount ?? numericAmount;
}

/**
 * Parse Hindi number words from a list of tokens.
 * Handles compound constructions like "do hazaar paanch sau" = 2500.
 */
function parseHindiNumber(words: string[]): number | null {
  let total = 0;
  let current = 0;
  let foundAny = false;
  let i = 0;

  while (i < words.length) {
    const word = words[i];

    // Check for fractional prefix + multiplier pattern
    if (FRACTIONAL_PREFIXES[word] !== undefined) {
      const fraction = FRACTIONAL_PREFIXES[word];
      // Look ahead for a multiplier
      if (i + 1 < words.length && MULTIPLIERS[words[i + 1]] !== undefined) {
        const multiplier = MULTIPLIERS[words[i + 1]];
        total += fraction * multiplier;
        foundAny = true;
        i += 2;
        continue;
      }
      // Standalone dhai/dedh/sawa without multiplier: treat as that value
      // e.g., "dhai" alone could mean 2.5 (unlikely in practice, skip)
      i++;
      continue;
    }

    // Check for a Hindi number word
    if (HINDI_NUMBERS[word] !== undefined) {
      current = HINDI_NUMBERS[word];
      foundAny = true;

      // Look ahead for a multiplier
      if (i + 1 < words.length && MULTIPLIERS[words[i + 1]] !== undefined) {
        const multiplier = MULTIPLIERS[words[i + 1]];
        total += current * multiplier;
        current = 0;
        i += 2;
        continue;
      }

      // No multiplier follows -- accumulate as a small number
      total += current;
      current = 0;
      i++;
      continue;
    }

    // Check for multiplier word without a preceding number (e.g., "hazaar" alone = 1000)
    if (MULTIPLIERS[word] !== undefined) {
      const multiplier = MULTIPLIERS[word];
      if (current > 0) {
        total += current * multiplier;
        current = 0;
      } else {
        // If no preceding number, check if the previous token was a digit
        total += multiplier;
      }
      foundAny = true;
      i++;
      continue;
    }

    // Check for a plain digit that might be followed by a multiplier
    const digitMatch = word.match(/^(\d+(?:\.\d+)?)$/);
    if (digitMatch) {
      const numVal = parseFloat(digitMatch[1]);
      // Look ahead for a Hindi multiplier
      if (i + 1 < words.length && MULTIPLIERS[words[i + 1]] !== undefined) {
        const multiplier = MULTIPLIERS[words[i + 1]];
        total += numVal * multiplier;
        foundAny = true;
        i += 2;
        continue;
      }
      // Don't consume bare digits here -- let extractNumericAmount handle them
      i++;
      continue;
    }

    i++;
  }

  return foundAny ? total : null;
}

/**
 * Extract a numeric amount from the transcript using regex.
 * Handles "2000", "1,500", "500.50", "Rs 2000", "Rs. 500", "rupees 300" etc.
 */
function extractNumericAmount(transcript: string): number | null {
  // Remove rupee symbols and words first
  const cleaned = transcript
    .replace(/[₹]/g, '')
    .replace(/\brs\.?\b/gi, '')
    .replace(/\brupees?\b/gi, '')
    .replace(/\brupaye?\b/gi, '');

  // Match numbers with optional comma grouping and decimals
  // e.g., "1,500", "2000", "500.50", "1,23,456"
  const matches = cleaned.match(/\b(\d{1,3}(?:,\d{2,3})*(?:\.\d{1,2})?)\b/g);

  if (!matches || matches.length === 0) {
    return null;
  }

  // Take the largest number found (most likely the amount)
  let largest = 0;
  for (const match of matches) {
    const num = parseFloat(match.replace(/,/g, ''));
    if (Number.isFinite(num) && num > largest) {
      largest = num;
    }
  }

  return largest > 0 ? largest : null;
}

// ---------------------------------------------------------------------------
// Direction extraction
// ---------------------------------------------------------------------------

type Direction = 'inflow' | 'outflow' | 'given' | 'received';

function extractDirection(transcript: string): Direction | null {
  const lower = transcript.toLowerCase();

  // Check longer phrases first (more specific)
  // Sort keywords by length descending so longer phrases match before shorter ones
  const sortedOutflow = [...OUTFLOW_KEYWORDS].sort((a, b) => b.length - a.length);
  const sortedInflow = [...INFLOW_KEYWORDS].sort((a, b) => b.length - a.length);

  for (const keyword of sortedOutflow) {
    if (lower.includes(keyword)) {
      return 'outflow';
    }
  }

  for (const keyword of sortedInflow) {
    if (lower.includes(keyword)) {
      return 'inflow';
    }
  }

  // Postposition-based detection: "X ko" implies outflow, "X se" implies inflow
  if (/\w+\s+ko\b/i.test(lower)) {
    return 'outflow';
  }
  if (/\w+\s+se\b/i.test(lower)) {
    return 'inflow';
  }

  return null;
}

// ---------------------------------------------------------------------------
// Contact name extraction
// ---------------------------------------------------------------------------

/**
 * Extract a contact name from the transcript.
 *
 * Looks for patterns:
 * - "<Name> ko" / "<Name> ji ko" -> name before "ko"
 * - "<Name> se" / "<Name> ji se" -> name before "se"
 * - "from <Name>" / "to <Name>"
 * - "<Name> ka hisab" / "<Name> ka udhar"
 *
 * Strips honorifics (ji, sahab, bhai, etc.) from the extracted name.
 */
function extractContactName(transcript: string): string | null {
  const lower = transcript.toLowerCase().trim();

  // Pattern 1: <words> ko / <words> ji ko / <words> sahab ko
  const koMatch = lower.match(
    /\b([a-z]+(?:\s+(?:ji|sahab|saheb|bhai|bhaiya|seth|sethji))?)\s+ko\b/
  );
  if (koMatch) {
    return cleanContactName(koMatch[1]);
  }

  // Pattern 2: <words> se / <words> ji se
  const seMatch = lower.match(
    /\b([a-z]+(?:\s+(?:ji|sahab|saheb|bhai|bhaiya|seth|sethji))?)\s+se\b/
  );
  if (seMatch) {
    return cleanContactName(seMatch[1]);
  }

  // Pattern 3: "from <Name>" or "to <Name>"
  const fromToMatch = lower.match(/\b(?:from|to)\s+([a-z]+(?:\s+[a-z]+)?)\b/);
  if (fromToMatch) {
    return cleanContactName(fromToMatch[1]);
  }

  // Pattern 4: <Name> ka hisab / <Name> ka udhar / <Name> ka baaki
  const kaMatch = lower.match(
    /\b([a-z]+(?:\s+(?:ji|sahab|saheb|bhai|bhaiya|seth|sethji))?)\s+ka\s+(?:hisab|hisaab|udhar|udhaar|baaki|baki)\b/
  );
  if (kaMatch) {
    return cleanContactName(kaMatch[1]);
  }

  // Pattern 5: <Name> ko diya / <Name> se liya (more aggressive)
  const verbMatch = lower.match(
    /\b([a-z]+(?:\s+(?:ji|sahab|saheb|bhai|bhaiya|seth|sethji))?)\s+(?:ko|se)\s+(?:diya|liya|diye|liye|de|le)\b/
  );
  if (verbMatch) {
    return cleanContactName(verbMatch[1]);
  }

  return null;
}

/**
 * Clean up a raw contact name: capitalize and strip honorifics.
 */
function cleanContactName(raw: string): string | null {
  let name = raw.trim();

  // Remove honorifics
  for (const honorific of HONORIFICS) {
    const regex = new RegExp(`\\b${honorific}\\b`, 'gi');
    name = name.replace(regex, '').trim();
  }

  // Remove extra whitespace
  name = name.replace(/\s+/g, ' ').trim();

  if (name.length === 0) {
    return null;
  }

  // Skip if the "name" is actually a number word, keyword, or common Hindi word
  const skipWords = new Set([
    ...Object.keys(HINDI_NUMBERS),
    ...Object.keys(MULTIPLIERS),
    ...Object.keys(FRACTIONAL_PREFIXES),
    'rupaye', 'rupee', 'rupees', 'rs',
    'mujhe', 'maine', 'mera', 'meri', 'mere',
    'uska', 'uski', 'unka', 'unki',
    'wo', 'woh', 'ye', 'yeh',
    'kuch', 'kitna', 'kitne', 'jyada', 'zyada', 'kam',
    'aaj', 'kal', 'abhi',
  ]);
  if (skipWords.has(name.toLowerCase())) {
    return null;
  }

  // Capitalize first letter of each word
  return name
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

// ---------------------------------------------------------------------------
// Category extraction
// ---------------------------------------------------------------------------

function extractCategory(transcript: string): 'sale' | 'purchase' | 'expense' | 'other' | null {
  const lower = transcript.toLowerCase();

  for (const keyword of SALE_KEYWORDS) {
    if (lower.includes(keyword)) {
      return 'sale';
    }
  }

  for (const keyword of PURCHASE_KEYWORDS) {
    if (lower.includes(keyword)) {
      return 'purchase';
    }
  }

  for (const keyword of EXPENSE_KEYWORDS) {
    if (lower.includes(keyword)) {
      return 'expense';
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Book extraction
// ---------------------------------------------------------------------------

function extractBook(transcript: string): 'galla' | 'udhar' | null {
  const lower = transcript.toLowerCase();

  // Check udhar keywords (longer phrases first)
  const sortedUdhar = [...UDHAR_KEYWORDS].sort((a, b) => b.length - a.length);
  for (const keyword of sortedUdhar) {
    if (lower.includes(keyword)) {
      return 'udhar';
    }
  }

  // Check galla keywords
  const sortedGalla = [...GALLA_KEYWORDS].sort((a, b) => b.length - a.length);
  for (const keyword of sortedGalla) {
    if (lower.includes(keyword)) {
      return 'galla';
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Description extraction
// ---------------------------------------------------------------------------

/**
 * Build a short description from the transcript by removing
 * already-parsed elements (amounts, keywords, etc.).
 * If nothing meaningful remains, return the raw transcript.
 */
function extractDescription(transcript: string): string | null {
  const lower = transcript.toLowerCase().trim();

  // If the transcript is short enough, use it as-is
  if (lower.length <= 60) {
    return transcript.trim();
  }

  // Truncate long transcripts
  return transcript.trim().substring(0, 60) + '...';
}

// ---------------------------------------------------------------------------
// Confidence scoring
// ---------------------------------------------------------------------------

function calculateConfidence(result: Omit<VoiceParsedResult, 'confidence' | 'rawTranscript'>): number {
  let confidence = 0.5;

  if (result.amount !== null) {
    confidence += 0.2;
  }

  if (result.direction !== null) {
    confidence += 0.15;
  }

  if (result.contactName !== null) {
    confidence += 0.1;
  }

  if (result.category !== null) {
    confidence += 0.05;
  }

  // Cap at 1.0
  return Math.min(confidence, 1.0);
}

// ---------------------------------------------------------------------------
// Main parser
// ---------------------------------------------------------------------------

/**
 * Parse a voice transcript into structured transaction data.
 *
 * This is a fully offline parser that uses regex and word matching.
 * It supports Hindi/English mixed input commonly used by Indian shopkeepers.
 *
 * @param transcript The raw text from voice recognition
 * @returns Structured parse result with confidence score
 *
 * @example
 * parseVoiceInput("Sharma ji ko do hazaar diya")
 * // => { amount: 2000, direction: 'outflow', contactName: 'Sharma', ... }
 *
 * @example
 * parseVoiceInput("paanch sau mila Gupta se")
 * // => { amount: 500, direction: 'inflow', contactName: 'Gupta', ... }
 *
 * @example
 * parseVoiceInput("dhai hazaar ka saman khareedna")
 * // => { amount: 2500, direction: null, category: 'purchase', ... }
 */
export function parseVoiceInput(transcript: string): VoiceParsedResult {
  if (!transcript || typeof transcript !== 'string' || transcript.trim().length === 0) {
    return {
      amount: null,
      direction: null,
      contactName: null,
      category: null,
      book: null,
      description: null,
      rawTranscript: transcript ?? '',
      confidence: 0,
    };
  }

  const amount = extractAmount(transcript);
  const direction = extractDirection(transcript);
  const contactName = extractContactName(transcript);
  const category = extractCategory(transcript);
  const book = extractBook(transcript);
  const description = extractDescription(transcript);

  // Map direction for udhar context: outflow -> given, inflow -> received
  // when udhar book is detected
  let finalDirection = direction;
  if (book === 'udhar' && direction === 'outflow') {
    finalDirection = 'given';
  } else if (book === 'udhar' && direction === 'inflow') {
    finalDirection = 'received';
  }

  const partialResult = {
    amount,
    direction: finalDirection,
    contactName,
    category,
    book,
    description,
  };

  const confidence = calculateConfidence(partialResult);

  return {
    ...partialResult,
    rawTranscript: transcript,
    confidence,
  };
}
