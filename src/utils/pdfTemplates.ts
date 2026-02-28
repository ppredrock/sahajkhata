/**
 * Sahaj Khata - PDF HTML Templates
 *
 * Clean, print-friendly HTML templates with inline CSS for PDF generation.
 * All templates include Sahaj Khata branding and support bilingual labels
 * (Hindi + English).
 */

import { RUPEE_SYMBOL, APP_NAME, APP_TAGLINE } from '@/src/utils/constants';

// ---------------------------------------------------------------------------
// Shared styles
// ---------------------------------------------------------------------------

const BASE_STYLES = `
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
        'Helvetica Neue', Arial, 'Noto Sans Devanagari', sans-serif;
      color: #1C1917;
      background: #FFFFFF;
      padding: 24px;
      font-size: 12px;
      line-height: 1.5;
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #E8772E;
      padding-bottom: 16px;
      margin-bottom: 24px;
    }
    .header h1 {
      font-size: 22px;
      color: #E8772E;
      margin-bottom: 4px;
      font-weight: 700;
    }
    .header .tagline {
      font-size: 10px;
      color: #78716C;
      margin-bottom: 8px;
    }
    .header .shop-name {
      font-size: 16px;
      font-weight: 600;
      color: #1C1917;
      margin-bottom: 4px;
    }
    .header .date-range {
      font-size: 12px;
      color: #78716C;
    }
    .summary {
      display: flex;
      justify-content: space-around;
      background: #FBF7F2;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 24px;
    }
    .summary-item {
      text-align: center;
    }
    .summary-item .label {
      font-size: 10px;
      color: #78716C;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 4px;
    }
    .summary-item .value {
      font-size: 18px;
      font-weight: 700;
    }
    .summary-item .value.income {
      color: #16A34A;
    }
    .summary-item .value.expense {
      color: #DC2626;
    }
    .summary-item .value.net {
      color: #E8772E;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 24px;
    }
    thead {
      background: #E8772E;
      color: #FFFFFF;
    }
    th {
      padding: 8px 12px;
      text-align: left;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    td {
      padding: 8px 12px;
      font-size: 11px;
      border-bottom: 1px solid #E7E5E4;
    }
    tr:nth-child(even) {
      background: #FBF7F2;
    }
    .amount-in {
      color: #16A34A;
      font-weight: 600;
    }
    .amount-out {
      color: #DC2626;
      font-weight: 600;
    }
    .settled {
      color: #78716C;
      text-decoration: line-through;
    }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 9px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .badge-inflow {
      background: #DCFCE7;
      color: #16A34A;
    }
    .badge-outflow {
      background: #FEE2E2;
      color: #DC2626;
    }
    .badge-given {
      background: #FEE2E2;
      color: #DC2626;
    }
    .badge-received {
      background: #DCFCE7;
      color: #16A34A;
    }
    .badge-settled {
      background: #E7E5E4;
      color: #78716C;
    }
    .footer {
      text-align: center;
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid #E7E5E4;
      font-size: 10px;
      color: #A8A29E;
    }
    .no-data {
      text-align: center;
      padding: 32px;
      color: #78716C;
      font-style: italic;
    }
    @media print {
      body {
        padding: 12px;
      }
      .header {
        padding-bottom: 12px;
        margin-bottom: 16px;
      }
    }
  </style>
`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatAmount(amount: number): string {
  return `${RUPEE_SYMBOL}${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function escapeHtml(text: string | null | undefined): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function generateTimestamp(): string {
  const now = new Date();
  return now.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ---------------------------------------------------------------------------
// Galla (Cash Book) Report Template
// ---------------------------------------------------------------------------

/**
 * Generate HTML for a Galla (cash book) report.
 */
export function gallaReportHTML(data: {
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
}): string {
  const { entries, summary, shopName, dateRange } = data;

  const categoryLabels: Record<string, string> = {
    sale: 'Sale / बिक्री',
    purchase: 'Purchase / खरीद',
    expense: 'Expense / खर्च',
    other: 'Other / अन्य',
  };

  const tableRows =
    entries.length > 0
      ? entries
          .map(
            (entry) => `
    <tr>
      <td>${escapeHtml(entry.date)}</td>
      <td>
        <span class="badge ${entry.type === 'inflow' ? 'badge-inflow' : 'badge-outflow'}">
          ${entry.type === 'inflow' ? 'IN / जमा' : 'OUT / नाम'}
        </span>
      </td>
      <td class="${entry.type === 'inflow' ? 'amount-in' : 'amount-out'}">
        ${formatAmount(entry.amount)}
      </td>
      <td>${categoryLabels[entry.category ?? ''] ?? escapeHtml(entry.category)}</td>
      <td>${escapeHtml(entry.description) || '-'}</td>
    </tr>
  `,
          )
          .join('')
      : `<tr><td colspan="5" class="no-data">No entries found / कोई एंट्री नहीं मिली</td></tr>`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Galla Report - ${escapeHtml(shopName)}</title>
  ${BASE_STYLES}
</head>
<body>
  <div class="header">
    <h1>${APP_NAME}</h1>
    <div class="tagline">${APP_TAGLINE}</div>
    <div class="shop-name">${escapeHtml(shopName)}</div>
    <div class="date-range">
      Galla Report / गल्ला रिपोर्ट &bull; ${escapeHtml(dateRange)}
    </div>
  </div>

  <div class="summary">
    <div class="summary-item">
      <div class="label">Total In / कुल जमा</div>
      <div class="value income">${formatAmount(summary.totalInflow)}</div>
    </div>
    <div class="summary-item">
      <div class="label">Total Out / कुल नाम</div>
      <div class="value expense">${formatAmount(summary.totalOutflow)}</div>
    </div>
    <div class="summary-item">
      <div class="label">Net / शुद्ध</div>
      <div class="value net">${formatAmount(summary.net)}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Date / तारीख</th>
        <th>Type / प्रकार</th>
        <th>Amount / रकम</th>
        <th>Category / श्रेणी</th>
        <th>Note / विवरण</th>
      </tr>
    </thead>
    <tbody>
      ${tableRows}
    </tbody>
  </table>

  <div class="footer">
    Generated by ${APP_NAME} &bull; ${generateTimestamp()}
    <br/>
    Total entries / कुल एंट्री: ${entries.length}
  </div>
</body>
</html>
  `.trim();
}

// ---------------------------------------------------------------------------
// Udhar (Credit Book) Report Template
// ---------------------------------------------------------------------------

/**
 * Generate HTML for an Udhar (credit book) report.
 */
export function udharReportHTML(data: {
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
}): string {
  const { entries, contactName, totalDue } = data;

  const tableRows =
    entries.length > 0
      ? entries
          .map(
            (entry) => `
    <tr class="${entry.settled ? 'settled' : ''}">
      <td>${escapeHtml(entry.date) || '-'}</td>
      <td>${escapeHtml(entry.contactName)}</td>
      <td>
        <span class="badge ${entry.settled ? 'badge-settled' : entry.type === 'given' ? 'badge-given' : 'badge-received'}">
          ${
            entry.settled
              ? 'Settled / चुकता'
              : entry.type === 'given'
                ? 'Given / दिया'
                : 'Received / लिया'
          }
        </span>
      </td>
      <td class="${entry.type === 'given' ? 'amount-out' : 'amount-in'}">
        ${formatAmount(entry.amount)}
      </td>
      <td>${escapeHtml(entry.description) || '-'}</td>
    </tr>
  `,
          )
          .join('')
      : `<tr><td colspan="5" class="no-data">No entries found / कोई एंट्री नहीं मिली</td></tr>`;

  const dueLabel =
    totalDue >= 0
      ? 'They owe you / उनको देना है'
      : 'You owe them / आपको देना है';
  const dueClass = totalDue >= 0 ? 'expense' : 'income';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Udhar Report - ${escapeHtml(contactName)}</title>
  ${BASE_STYLES}
</head>
<body>
  <div class="header">
    <h1>${APP_NAME}</h1>
    <div class="tagline">${APP_TAGLINE}</div>
    <div class="shop-name">${escapeHtml(contactName)}</div>
    <div class="date-range">Udhar Report / उधार रिपोर्ट</div>
  </div>

  <div class="summary">
    <div class="summary-item">
      <div class="label">${dueLabel}</div>
      <div class="value ${dueClass}">${formatAmount(Math.abs(totalDue))}</div>
    </div>
    <div class="summary-item">
      <div class="label">Total Entries / कुल एंट्री</div>
      <div class="value net">${entries.length}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Date / तारीख</th>
        <th>Contact / संपर्क</th>
        <th>Type / प्रकार</th>
        <th>Amount / रकम</th>
        <th>Note / विवरण</th>
      </tr>
    </thead>
    <tbody>
      ${tableRows}
    </tbody>
  </table>

  <div class="footer">
    Generated by ${APP_NAME} &bull; ${generateTimestamp()}
  </div>
</body>
</html>
  `.trim();
}

// ---------------------------------------------------------------------------
// Receipt Template
// ---------------------------------------------------------------------------

/**
 * Generate HTML for a single transaction receipt.
 */
export function receiptHTML(data: {
  type: string;
  amount: number;
  contactName: string;
  date: string;
  description?: string;
}): string {
  const { type, amount, contactName, date, description } = data;

  const typeLabels: Record<string, string> = {
    inflow: 'Payment Received / भुगतान प्राप्त',
    outflow: 'Payment Made / भुगतान किया',
    given: 'Credit Given / उधार दिया',
    received: 'Credit Received / उधार लिया',
  };

  const typeLabel = typeLabels[type] ?? type;
  const amountClass =
    type === 'inflow' || type === 'received' ? 'income' : 'expense';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Receipt - ${APP_NAME}</title>
  ${BASE_STYLES}
  <style>
    .receipt {
      max-width: 400px;
      margin: 0 auto;
      border: 2px solid #E8772E;
      border-radius: 12px;
      padding: 24px;
    }
    .receipt-type {
      text-align: center;
      font-size: 14px;
      font-weight: 600;
      color: #78716C;
      margin-bottom: 16px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .receipt-amount {
      text-align: center;
      font-size: 32px;
      font-weight: 700;
      margin-bottom: 16px;
    }
    .receipt-detail {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-bottom: 1px solid #E7E5E4;
      font-size: 12px;
    }
    .receipt-detail .label {
      color: #78716C;
    }
    .receipt-detail .value {
      font-weight: 600;
      color: #1C1917;
    }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="header" style="border-bottom: none; margin-bottom: 16px; padding-bottom: 8px;">
      <h1 style="font-size: 18px;">${APP_NAME}</h1>
      <div class="tagline">${APP_TAGLINE}</div>
    </div>

    <div class="receipt-type">${typeLabel}</div>
    <div class="receipt-amount ${amountClass}">${formatAmount(amount)}</div>

    <div class="receipt-detail">
      <span class="label">Contact / संपर्क</span>
      <span class="value">${escapeHtml(contactName)}</span>
    </div>
    <div class="receipt-detail">
      <span class="label">Date / तारीख</span>
      <span class="value">${escapeHtml(date)}</span>
    </div>
    ${
      description
        ? `
    <div class="receipt-detail">
      <span class="label">Note / विवरण</span>
      <span class="value">${escapeHtml(description)}</span>
    </div>
    `
        : ''
    }

    <div class="footer" style="margin-top: 24px;">
      Generated by ${APP_NAME} &bull; ${generateTimestamp()}
    </div>
  </div>
</body>
</html>
  `.trim();
}
