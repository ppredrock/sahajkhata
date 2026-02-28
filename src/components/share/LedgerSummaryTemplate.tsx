/**
 * LedgerSummaryTemplate - Ledger Summary Preview & Generators
 *
 * Tabular summary of all transactions with a contact, showing:
 * - Transaction date, type, amount, and description
 * - Running balance column
 * - Total due at the bottom
 *
 * Renders as React Native component, plain text, and HTML.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/src/theme/colors';
import { spacing, borderRadius } from '@/src/theme/spacing';
import {
  fontFamily,
  fontWeight,
  fontSize,
  lineHeight,
} from '@/src/theme/typography';
import { formatRupee } from '@/src/utils/currency';
import { formatDate, formatDateShort } from '@/src/utils/date';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface LedgerEntry {
  date: string;
  type: 'inflow' | 'outflow';
  amount: number;
  description?: string;
}

export interface LedgerSummaryTemplateProps {
  contactName: string;
  entries: LedgerEntry[];
  totalDue: number;
  dateRange: string;
  shopName: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Compute running balances for each entry.
 * Outflow increases the balance due; inflow decreases it.
 */
function computeRunningBalances(entries: LedgerEntry[]): number[] {
  const balances: number[] = [];
  let running = 0;
  for (const entry of entries) {
    if (entry.type === 'outflow') {
      running += entry.amount;
    } else {
      running -= entry.amount;
    }
    balances.push(running);
  }
  return balances;
}

// ---------------------------------------------------------------------------
// React Native Component (Preview)
// ---------------------------------------------------------------------------

export function LedgerSummaryTemplate({
  contactName,
  entries,
  totalDue,
  dateRange,
  shopName,
}: LedgerSummaryTemplateProps) {
  const runningBalances = computeRunningBalances(entries);

  return (
    <View style={styles.ledger}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.brandName}>Sahaj Khata</Text>
        <Text style={styles.brandNameHi}>सहज खाता</Text>
      </View>

      <View style={styles.divider} />

      {/* Title */}
      <Text style={styles.title}>Ledger Summary / खाता विवरण</Text>

      {/* Meta Info */}
      <View style={styles.metaRow}>
        <Text style={styles.metaLabel}>Contact / संपर्क</Text>
        <Text style={styles.metaValue}>{contactName}</Text>
      </View>

      {shopName ? (
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Shop / दुकान</Text>
          <Text style={styles.metaValue}>{shopName}</Text>
        </View>
      ) : null}

      <View style={styles.metaRow}>
        <Text style={styles.metaLabel}>Period / अवधि</Text>
        <Text style={styles.metaValue}>{dateRange}</Text>
      </View>

      <View style={styles.thinDivider} />

      {/* Table Header */}
      <View style={styles.tableHeader}>
        <Text style={[styles.tableHeaderCell, styles.colDate]}>Date</Text>
        <Text style={[styles.tableHeaderCell, styles.colDesc]}>Details</Text>
        <Text style={[styles.tableHeaderCell, styles.colAmount]}>Amount</Text>
        <Text style={[styles.tableHeaderCell, styles.colBalance]}>Balance</Text>
      </View>

      {/* Table Body */}
      {entries.length > 0 ? (
        entries.map((entry, index) => {
          const isInflow = entry.type === 'inflow';
          return (
            <View
              key={`entry-${index}`}
              style={[
                styles.tableRow,
                index % 2 === 0 ? styles.tableRowEven : undefined,
              ]}
            >
              <Text style={[styles.tableCell, styles.colDate]} numberOfLines={1}>
                {formatDateShort(entry.date)}
              </Text>
              <Text style={[styles.tableCell, styles.colDesc]} numberOfLines={1}>
                {entry.description || (isInflow ? 'Payment In' : 'Credit')}
              </Text>
              <Text
                style={[
                  styles.tableCell,
                  styles.colAmount,
                  { color: isInflow ? colors.income : colors.expense },
                ]}
              >
                {isInflow ? '-' : '+'}
                {formatRupee(entry.amount)}
              </Text>
              <Text style={[styles.tableCell, styles.colBalance]}>
                {formatRupee(Math.abs(runningBalances[index]))}
              </Text>
            </View>
          );
        })
      ) : (
        <View style={styles.emptyRow}>
          <Text style={styles.emptyText}>No entries / कोई एंट्री नहीं</Text>
        </View>
      )}

      {/* Total Due */}
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total Due / कुल बकाया</Text>
        <Text
          style={[
            styles.totalAmount,
            { color: totalDue >= 0 ? colors.expense : colors.income },
          ]}
        >
          {formatRupee(Math.abs(totalDue))}
        </Text>
      </View>

      <View style={styles.divider} />

      {/* Footer */}
      <Text style={styles.footer}>Generated by Sahaj Khata</Text>
      <Text style={styles.footerHi}>सहज खाता द्वारा बनाया गया</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Plain Text Generator (for WhatsApp / SMS)
// ---------------------------------------------------------------------------

export function generateLedgerSummaryText(
  props: LedgerSummaryTemplateProps,
): string {
  const { contactName, entries, totalDue, dateRange, shopName } = props;
  const runningBalances = computeRunningBalances(entries);

  const lines: string[] = [
    '━━━━━━━━━━━━━━━━━━━━━━━━',
    '     SAHAJ KHATA',
    '      सहज खाता',
    '━━━━━━━━━━━━━━━━━━━━━━━━',
    '',
    '*Ledger Summary / खाता विवरण*',
    '',
    `Contact: *${contactName}*`,
  ];

  if (shopName) {
    lines.push(`Shop: ${shopName}`);
  }

  lines.push(`Period: ${dateRange}`, '');

  if (entries.length > 0) {
    // Column header
    lines.push('─────────────────────────');
    lines.push('Date       | Amount    | Bal');
    lines.push('─────────────────────────');

    entries.forEach((entry, i) => {
      const isInflow = entry.type === 'inflow';
      const sign = isInflow ? '-' : '+';
      const datePart = formatDateShort(entry.date).padEnd(10);
      const amountPart = `${sign}${formatRupee(entry.amount)}`.padEnd(11);
      const balPart = formatRupee(Math.abs(runningBalances[i]));

      lines.push(`${datePart} | ${amountPart} | ${balPart}`);

      if (entry.description) {
        lines.push(`  _${entry.description}_`);
      }
    });

    lines.push('─────────────────────────');
  } else {
    lines.push('No entries / कोई एंट्री नहीं');
  }

  lines.push(
    '',
    `*Total Due / कुल बकाया: ${formatRupee(Math.abs(totalDue))}*`,
    '',
    '━━━━━━━━━━━━━━━━━━━━━━━━',
    'Generated by Sahaj Khata',
  );

  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// HTML Generator (for PDF)
// ---------------------------------------------------------------------------

export function generateLedgerSummaryHTML(
  props: LedgerSummaryTemplateProps,
): string {
  const { contactName, entries, totalDue, dateRange, shopName } = props;
  const runningBalances = computeRunningBalances(entries);
  const totalColor = totalDue >= 0 ? '#DC2626' : '#16A34A';

  const tableRows = entries
    .map((entry, i) => {
      const isInflow = entry.type === 'inflow';
      const amountColor = isInflow ? '#16A34A' : '#DC2626';
      const sign = isInflow ? '-' : '+';
      return `
      <tr style="background:${i % 2 === 0 ? '#FBF7F2' : '#FFFFFF'}">
        <td style="padding:8px 6px;font-size:12px;color:#1C1917">${formatDateShort(entry.date)}</td>
        <td style="padding:8px 6px;font-size:12px;color:#1C1917">${entry.description || (isInflow ? 'Payment In' : 'Credit')}</td>
        <td style="padding:8px 6px;font-size:12px;color:${amountColor};text-align:right;font-weight:600">${sign}${formatRupee(entry.amount)}</td>
        <td style="padding:8px 6px;font-size:12px;color:#1C1917;text-align:right;font-weight:500">${formatRupee(Math.abs(runningBalances[i]))}</td>
      </tr>`;
    })
    .join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #FBF7F2;
      padding: 20px;
      color: #1C1917;
    }
    .ledger {
      max-width: 520px;
      margin: 0 auto;
      background: #FFFFFF;
      border-radius: 12px;
      padding: 20px;
      border: 1px solid #E7E5E4;
    }
    .header {
      text-align: center;
      padding-bottom: 12px;
      border-bottom: 2px solid #E8772E;
    }
    .brand-name {
      font-size: 20px;
      font-weight: 700;
      color: #E8772E;
    }
    .brand-name-hi {
      font-size: 12px;
      color: #78716C;
    }
    .title {
      text-align: center;
      margin: 14px 0;
      font-size: 16px;
      font-weight: 600;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
    }
    .meta-label {
      font-size: 12px;
      color: #78716C;
    }
    .meta-value {
      font-size: 13px;
      font-weight: 600;
      color: #1C1917;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0;
    }
    thead th {
      background: #2A7B6F;
      color: #FFFFFF;
      font-size: 11px;
      font-weight: 600;
      padding: 8px 6px;
      text-align: left;
    }
    thead th:nth-child(3),
    thead th:nth-child(4) {
      text-align: right;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px;
      background: #FEE2E2;
      border-radius: 8px;
      margin-top: 8px;
    }
    .total-label {
      font-size: 14px;
      font-weight: 600;
      color: #1C1917;
    }
    .total-amount {
      font-size: 22px;
      font-weight: 700;
      color: ${totalColor};
    }
    .footer {
      text-align: center;
      padding-top: 12px;
      border-top: 2px solid #E8772E;
      margin-top: 14px;
    }
    .footer-text {
      font-size: 10px;
      color: #A8A29E;
    }
  </style>
</head>
<body>
  <div class="ledger">
    <div class="header">
      <div class="brand-name">Sahaj Khata</div>
      <div class="brand-name-hi">सहज खाता</div>
    </div>

    <div class="title">Ledger Summary / खाता विवरण</div>

    <div class="meta-row">
      <span class="meta-label">Contact / संपर्क</span>
      <span class="meta-value">${contactName}</span>
    </div>

    ${shopName ? `
    <div class="meta-row">
      <span class="meta-label">Shop / दुकान</span>
      <span class="meta-value">${shopName}</span>
    </div>
    ` : ''}

    <div class="meta-row">
      <span class="meta-label">Period / अवधि</span>
      <span class="meta-value">${dateRange}</span>
    </div>

    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Details</th>
          <th>Amount</th>
          <th>Balance</th>
        </tr>
      </thead>
      <tbody>
        ${entries.length > 0 ? tableRows : `
        <tr>
          <td colspan="4" style="padding:20px;text-align:center;color:#78716C;font-size:13px">
            No entries / कोई एंट्री नहीं
          </td>
        </tr>
        `}
      </tbody>
    </table>

    <div class="total-row">
      <span class="total-label">Total Due / कुल बकाया</span>
      <span class="total-amount">${formatRupee(Math.abs(totalDue))}</span>
    </div>

    <div class="footer">
      <div class="footer-text">Generated by Sahaj Khata | सहज खाता द्वारा बनाया गया</div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

// ---------------------------------------------------------------------------
// Styles (React Native Preview)
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  ledger: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    alignItems: 'center',
    paddingBottom: spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
  },
  brandName: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.primary,
  },
  brandNameHi: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
  },
  divider: {
    height: 2,
    backgroundColor: colors.primary,
    marginVertical: spacing.md,
  },
  thinDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  title: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    textAlign: 'center',
    marginVertical: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  metaLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
  },
  metaValue: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.text,
  },

  // Table
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: colors.secondary,
    borderRadius: borderRadius.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    marginTop: spacing.sm,
  },
  tableHeaderCell: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: 11,
    color: colors.textOnPrimary,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.muted,
  },
  tableRowEven: {
    backgroundColor: colors.background,
  },
  tableCell: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
  },
  colDate: {
    width: 60,
  },
  colDesc: {
    flex: 1,
    paddingHorizontal: spacing.xs,
  },
  colAmount: {
    width: 80,
    textAlign: 'right',
  },
  colBalance: {
    width: 70,
    textAlign: 'right',
  },

  // Empty state
  emptyRow: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textMuted,
  },

  // Total
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.expenseLight,
    borderRadius: borderRadius.sm,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  totalLabel: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.text,
  },
  totalAmount: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
  },

  // Footer
  footer: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
    textAlign: 'center',
  },
  footerHi: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
});

export default LedgerSummaryTemplate;
