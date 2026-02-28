/**
 * ReminderTemplate - Payment Due Reminder Preview & Generators
 *
 * Polite, bilingual (English + Hindi) reminder for pending amounts.
 * Renders as:
 * 1. React Native component (in-app preview)
 * 2. Plain-text string (WhatsApp / SMS)
 * 3. HTML string (PDF generation)
 *
 * The tone is friendly and professional, suitable for shopkeeper-customer
 * relationships in India.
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
import { formatDate } from '@/src/utils/date';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ReminderTemplateProps {
  contactName: string;
  amount: number;
  lastPaymentDate?: string;
  message?: string;
  shopName: string;
}

// ---------------------------------------------------------------------------
// React Native Component (Preview)
// ---------------------------------------------------------------------------

export function ReminderTemplate({
  contactName,
  amount,
  lastPaymentDate,
  message,
  shopName,
}: ReminderTemplateProps) {
  return (
    <View style={styles.reminder}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.brandName}>Sahaj Khata</Text>
        <Text style={styles.brandNameHi}>सहज खाता</Text>
      </View>

      <View style={styles.divider} />

      {/* Reminder Title */}
      <View style={styles.titleContainer}>
        <Text style={styles.reminderTitle}>Payment Reminder</Text>
        <Text style={styles.reminderTitleHi}>भुगतान अनुस्मारक</Text>
      </View>

      {/* English Message */}
      <View style={styles.messageCard}>
        <Text style={styles.greeting}>Dear {contactName},</Text>
        <Text style={styles.messageText}>
          This is a friendly reminder about a pending amount of{' '}
          <Text style={styles.amountInline}>{formatRupee(amount)}</Text>
          {shopName ? ` with ${shopName}` : ''}.
        </Text>
        {lastPaymentDate ? (
          <Text style={styles.lastPaymentText}>
            Last payment was on {formatDate(lastPaymentDate)}.
          </Text>
        ) : null}
      </View>

      {/* Hindi Message */}
      <View style={styles.messageCardHi}>
        <Text style={styles.greetingHi}>प्रिय {contactName},</Text>
        <Text style={styles.messageTextHi}>
          {formatRupee(amount)} की बकाया राशि की याद दिला रहे हैं
          {shopName ? ` (${shopName})` : ''}।
        </Text>
        {lastPaymentDate ? (
          <Text style={styles.lastPaymentTextHi}>
            अंतिम भुगतान {formatDate(lastPaymentDate)} को हुआ था।
          </Text>
        ) : null}
      </View>

      {/* Amount Highlight */}
      <View style={styles.amountContainer}>
        <Text style={styles.amountLabel}>Pending Amount / बकाया रकम</Text>
        <Text style={styles.amountValue}>{formatRupee(amount)}</Text>
      </View>

      {/* Custom Message */}
      {message ? (
        <View style={styles.customMessageContainer}>
          <Text style={styles.customMessage}>{message}</Text>
        </View>
      ) : null}

      {/* Polite Close */}
      <Text style={styles.closeText}>
        Please settle at your earliest convenience. Thank you!
      </Text>
      <Text style={styles.closeTextHi}>
        कृपया जल्द से जल्द भुगतान करें। धन्यवाद!
      </Text>

      <View style={styles.divider} />

      {/* Footer */}
      <Text style={styles.footer}>Sent via Sahaj Khata</Text>
      <Text style={styles.footerHi}>सहज खाता से भेजा गया</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Plain Text Generator (for WhatsApp / SMS)
// ---------------------------------------------------------------------------

export function generateReminderText(props: ReminderTemplateProps): string {
  const { contactName, amount, lastPaymentDate, message, shopName } = props;

  const lines: string[] = [
    '━━━━━━━━━━━━━━━━━━━━',
    '    PAYMENT REMINDER',
    '    भुगतान अनुस्मारक',
    '━━━━━━━━━━━━━━━━━━━━',
    '',
    `Dear *${contactName}*,`,
    '',
    `This is a friendly reminder about a pending amount of *${formatRupee(amount)}*${shopName ? ` with ${shopName}` : ''}.`,
    '',
    `प्रिय *${contactName}*,`,
    `*${formatRupee(amount)}* की बकाया राशि की याद दिला रहे हैं${shopName ? ` (${shopName})` : ''}।`,
  ];

  if (lastPaymentDate) {
    lines.push(
      '',
      `Last payment / अंतिम भुगतान: ${formatDate(lastPaymentDate)}`,
    );
  }

  lines.push(
    '',
    '─────────────────',
    `Pending Amount / बकाया रकम:`,
    `  *${formatRupee(amount)}*`,
    '─────────────────',
  );

  if (message) {
    lines.push('', message);
  }

  lines.push(
    '',
    'Please settle at your earliest convenience. Thank you!',
    'कृपया जल्द से जल्द भुगतान करें। धन्यवाद!',
    '',
    '━━━━━━━━━━━━━━━━━━━━',
    'Sent via Sahaj Khata',
  );

  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// HTML Generator (for PDF)
// ---------------------------------------------------------------------------

export function generateReminderHTML(props: ReminderTemplateProps): string {
  const { contactName, amount, lastPaymentDate, message, shopName } = props;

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
      padding: 24px;
      color: #1C1917;
    }
    .reminder {
      max-width: 440px;
      margin: 0 auto;
      background: #FFFFFF;
      border-radius: 12px;
      padding: 24px;
      border: 1px solid #E7E5E4;
    }
    .header {
      text-align: center;
      padding-bottom: 16px;
      border-bottom: 2px solid #E8772E;
    }
    .brand-name {
      font-size: 22px;
      font-weight: 700;
      color: #E8772E;
    }
    .brand-name-hi {
      font-size: 13px;
      color: #78716C;
      margin-top: 2px;
    }
    .title {
      text-align: center;
      margin: 16px 0;
    }
    .title h2 {
      font-size: 18px;
      font-weight: 600;
      color: #1C1917;
    }
    .title-hi {
      font-size: 13px;
      color: #78716C;
    }
    .msg-card {
      background: #FBF7F2;
      border-radius: 8px;
      padding: 16px;
      margin: 12px 0;
    }
    .msg-card-hi {
      background: #FFF0E5;
      border-radius: 8px;
      padding: 16px;
      margin: 0 0 12px 0;
    }
    .greeting {
      font-weight: 600;
      font-size: 15px;
      margin-bottom: 6px;
    }
    .msg-text {
      font-size: 14px;
      line-height: 1.5;
      color: #1C1917;
    }
    .amount-inline {
      font-weight: 700;
      color: #DC2626;
    }
    .last-payment {
      font-size: 12px;
      color: #78716C;
      margin-top: 6px;
    }
    .amount-section {
      text-align: center;
      padding: 20px 0;
      margin: 8px 0;
      background: #FEE2E2;
      border-radius: 8px;
    }
    .amount-label {
      font-size: 13px;
      color: #78716C;
      margin-bottom: 6px;
    }
    .amount-value {
      font-size: 32px;
      font-weight: 700;
      color: #DC2626;
    }
    .custom-msg {
      background: #F5F5F4;
      border-left: 3px solid #E8772E;
      padding: 12px;
      margin: 12px 0;
      font-size: 14px;
      color: #1C1917;
      font-style: italic;
    }
    .close-text {
      font-size: 13px;
      color: #78716C;
      text-align: center;
      margin-top: 12px;
      line-height: 1.5;
    }
    .footer {
      text-align: center;
      padding-top: 16px;
      border-top: 2px solid #E8772E;
      margin-top: 16px;
    }
    .footer-text {
      font-size: 11px;
      color: #A8A29E;
    }
  </style>
</head>
<body>
  <div class="reminder">
    <div class="header">
      <div class="brand-name">Sahaj Khata</div>
      <div class="brand-name-hi">सहज खाता</div>
    </div>

    <div class="title">
      <h2>Payment Reminder</h2>
      <div class="title-hi">भुगतान अनुस्मारक</div>
    </div>

    <div class="msg-card">
      <div class="greeting">Dear ${contactName},</div>
      <div class="msg-text">
        This is a friendly reminder about a pending amount of
        <span class="amount-inline">${formatRupee(amount)}</span>${shopName ? ` with ${shopName}` : ''}.
      </div>
      ${lastPaymentDate ? `<div class="last-payment">Last payment: ${formatDate(lastPaymentDate)}</div>` : ''}
    </div>

    <div class="msg-card-hi">
      <div class="greeting">प्रिय ${contactName},</div>
      <div class="msg-text">
        <span class="amount-inline">${formatRupee(amount)}</span>
        की बकाया राशि की याद दिला रहे हैं${shopName ? ` (${shopName})` : ''}।
      </div>
      ${lastPaymentDate ? `<div class="last-payment">अंतिम भुगतान: ${formatDate(lastPaymentDate)}</div>` : ''}
    </div>

    <div class="amount-section">
      <div class="amount-label">Pending Amount / बकाया रकम</div>
      <div class="amount-value">${formatRupee(amount)}</div>
    </div>

    ${message ? `<div class="custom-msg">${message}</div>` : ''}

    <div class="close-text">
      Please settle at your earliest convenience. Thank you!<br>
      कृपया जल्द से जल्द भुगतान करें। धन्यवाद!
    </div>

    <div class="footer">
      <div class="footer-text">Sent via Sahaj Khata</div>
      <div class="footer-text">सहज खाता से भेजा गया</div>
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
  reminder: {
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
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: 2,
    backgroundColor: colors.primary,
    marginVertical: spacing.md,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  reminderTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
  },
  reminderTitleHi: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
  },
  messageCard: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.sm,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  messageCardHi: {
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  greeting: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  greetingHi: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  messageText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  messageTextHi: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  amountInline: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    color: colors.expense,
  },
  lastPaymentText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  lastPaymentTextHi: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  amountContainer: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    marginVertical: spacing.sm,
    backgroundColor: colors.expenseLight,
    borderRadius: borderRadius.sm,
  },
  amountLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  amountValue: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.amount,
    lineHeight: lineHeight.amount,
    color: colors.expense,
  },
  customMessageContainer: {
    backgroundColor: colors.muted,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    padding: spacing.md,
    marginVertical: spacing.sm,
    borderRadius: borderRadius.xs,
  },
  customMessage: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.text,
    fontStyle: 'italic',
  },
  closeText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  closeTextHi: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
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

export default ReminderTemplate;
