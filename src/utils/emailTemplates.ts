import { EmailDesignSettings, EmailEventType } from '../types';

export const DEFAULT_EMAIL_DESIGN: Omit<EmailDesignSettings, 'updatedBy' | 'updatedAt'> = {
  brandTagline: 'Heirloom Reborn Baby & Toddler Doll Nursery',
  greetingPrefix: 'Warm nursery greetings,',
  signatureLine: 'With tender studio care, The Willowbrook Nursery Team',
  footerNotice:
    'Insured Worldwide Courier · Signed Certificate of Authenticity Included With Every Reborn Doll',
  autoSendCartAdd: true,
  autoSendCustomDoll: true,
  autoSendAdoptDoll: true,
  autoSendAccessories: true,
  autoSendDiscount: true,
};

export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface EmailTemplatePayload {
  eventType: EmailEventType;
  recipientName: string;
  design?: Partial<Omit<EmailDesignSettings, 'updatedBy' | 'updatedAt'>>;
  studioName?: string;
  contactEmail?: string;
  // Event-specific details
  itemTitle?: string;
  itemPrice?: string;
  itemSubtitle?: string;
  orderNumber?: string;
  totalAmount?: string;
  shippingAddress?: string;
  itemLines?: string[];
  customSpecsSummary?: string[];
  discountCode?: string;
  discountLabel?: string;
  discountDescription?: string;
}

export function buildBrandedEmailHtml(payload: EmailTemplatePayload): {
  subject: string;
  previewText: string;
  htmlBody: string;
} {
  const rawStudioName = (payload.studioName || 'Willowbrook Nursery').trim() || 'Willowbrook Nursery';
  const studioName = escapeHtml(rawStudioName);
  const contactEmail = escapeHtml(payload.contactEmail || 'concierge@willowbrooknursery.com');
  const recipientName = escapeHtml(payload.recipientName || 'Collector');

  const design = {
    ...DEFAULT_EMAIL_DESIGN,
    ...(payload.design || {}),
  };

  const resolvedSignature =
    design.signatureLine === DEFAULT_EMAIL_DESIGN.signatureLine
      ? `With tender studio care, The ${rawStudioName} Team`
      : design.signatureLine;

  const tagline = escapeHtml(design.brandTagline);
  const greeting = escapeHtml(design.greetingPrefix);
  const signature = escapeHtml(resolvedSignature);
  const footerNotice = escapeHtml(design.footerNotice);

  let badgeLabel = 'Studio Notice';
  let headline = `A note from ${studioName}`;
  let subject = `${rawStudioName} — Studio Update`;
  let previewText = `A tailored update from ${rawStudioName}.`;
  let bodyParagraphs: string[] = [];
  let highlightRows: Array<{ label: string; value: string }> = [];
  let promoBoxHtml = '';

  if (payload.eventType === 'cart-add') {
    const item = escapeHtml(payload.itemTitle || 'Hand-Finished Reborn Doll');
    const price = escapeHtml(payload.itemPrice || '');
    const sub = escapeHtml(payload.itemSubtitle || 'Ready to adopt in our nursery');
    badgeLabel = 'Adoption Bag Saved';
    headline = `You saved ${item} to your Adoption Bag`;
    subject = `${item} is waiting in your ${rawStudioName} Adoption Bag`;
    previewText = `${item} was added to your Adoption Bag (${price}).`;
    bodyParagraphs = [
      `Thank you for browsing our nursery studio. We have placed <strong>${item}</strong> cleanly into your Adoption Bag so you can review weight, hair finishing, and wardrobe pairings at your own pace.`,
      'Each ready-to-adopt doll travels double-boxed via insured worldwide courier with an archival Certificate of Authenticity.',
    ];
    highlightRows = [
      { label: 'Selected Piece', value: item },
      { label: 'Edition & Fit', value: sub },
      ...(price ? [{ label: 'Studio Price', value: price }] : []),
    ];
  } else if (payload.eventType === 'custom-doll') {
    const orderNo = escapeHtml(payload.orderNumber || 'WBC-CUSTOM');
    const total = escapeHtml(payload.totalAmount || '');
    badgeLabel = 'Bespoke Commission Received';
    headline = `Custom Commission ${orderNo} Confirmed`;
    subject = `Your Custom Reborn Commission ${orderNo} — ${rawStudioName}`;
    previewText = `Our artists have received your custom reborn commission ${orderNo}.`;
    bodyParagraphs = [
      `How wonderful—our sculpting bench has received your custom reborn build request (<strong>${orderNo}</strong>). Our lead artists will review your complexion, hair rooting, eye glass, and weighted poise selections before layering translucent pigments.`,
      'You can follow every stage from Sculpting & Painting to Quality Check directly inside your Collector Account.',
    ];
    highlightRows = [
      { label: 'Commission Reference', value: orderNo },
      ...(total ? [{ label: 'Reserved Total', value: total }] : []),
      ...(payload.customSpecsSummary || []).map((line, i) => ({
        label: i === 0 ? 'Sculpt & Build' : 'Specification',
        value: escapeHtml(line),
      })),
    ];
  } else if (payload.eventType === 'adopt-doll') {
    const orderNo = escapeHtml(payload.orderNumber || 'WB-ORDER');
    const total = escapeHtml(payload.totalAmount || '');
    const addr = escapeHtml(payload.shippingAddress || 'Worldwide Courier');
    badgeLabel = 'Adoption Confirmed';
    headline = `Welcome Home — Order ${orderNo} Confirmed`;
    subject = `Adoption Confirmed (${orderNo}) — Welcome From ${rawStudioName}`;
    previewText = `Thank you for your adoption! Order ${orderNo} is now in studio preparation.`;
    bodyParagraphs = [
      `Warmest congratulations on your adoption (<strong>${orderNo}</strong>)! Our nursery caretakers are carefully preparing your doll’s linen homecoming wrap, signed Certificate of Authenticity, and cushioned courier crate.`,
      'We will share courier tracking details as soon as final quality inspection concludes.',
    ];
    highlightRows = [
      { label: 'Adoption Order', value: orderNo },
      ...(payload.itemLines || []).map((line, idx) => ({
        label: idx === 0 ? 'Adopted Doll(s)' : 'Item',
        value: escapeHtml(line),
      })),
      ...(total ? [{ label: 'Total Paid', value: total }] : []),
      { label: 'Delivery Destination', value: addr },
    ];
  } else if (payload.eventType === 'accessories-purchase') {
    const orderNo = escapeHtml(payload.orderNumber || 'WB-WARDROBE');
    const total = escapeHtml(payload.totalAmount || '');
    const addr = escapeHtml(payload.shippingAddress || 'Worldwide Courier');
    badgeLabel = 'Clothing & Accessories Confirmed';
    headline = `Nursery Wardrobe Order ${orderNo} Confirmed`;
    subject = `Your Doll Clothing & Accessories Order (${orderNo}) is Confirmed`;
    previewText = `Thank you for selecting handcrafted doll clothing & nursery essentials (${orderNo}).`;
    bodyParagraphs = [
      `Thank you for selecting handcrafted <strong>Clothing &amp; Accessories</strong> (<strong>${orderNo}</strong>) from our nursery wardrobe studio. Your cotton knits, booties, socks, and care pieces are being tissue-wrapped for safe courier delivery.`,
    ];
    highlightRows = [
      { label: 'Wardrobe Order', value: orderNo },
      ...(payload.itemLines || []).map((line, idx) => ({
        label: idx === 0 ? 'Clothing & Items' : 'Item',
        value: escapeHtml(line),
      })),
      ...(total ? [{ label: 'Total Paid', value: total }] : []),
      { label: 'Shipping To', value: addr },
    ];
  } else {
    // discount
    const code = escapeHtml(payload.discountCode || 'NURSERYVIP');
    const label = escapeHtml(payload.discountLabel || 'Special Collector Savings');
    const desc = escapeHtml(
      payload.discountDescription ||
        'Enjoy an exclusive privilege on finished collector dolls, accessories, or bespoke commissions.'
    );
    badgeLabel = 'Collector Privilege & Savings';
    headline = `You Received ${label}`;
    subject = `${label} (${code}) — From ${rawStudioName}`;
    previewText = `${label} is now active automatically on your account with code ${code}.`;
    bodyParagraphs = [
      desc,
      'This offer is automatically connected to your Adoption Bag at checkout—no extra forms needed. Simply review your saved reborn doll or accessories to claim your savings before limited editions are adopted.',
    ];
    promoBoxHtml = `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;background-color:#FAF3F5;border:1px solid #B88B4A;border-radius:12px;">
        <tr>
          <td style="padding:18px 20px;text-align:center;">
            <p style="margin:0 0 6px 0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9E7334;font-weight:700;">Automatic Checkout Privilege</p>
            <p style="margin:0 0 8px 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;color:#5E2347;font-weight:700;">${label}</p>
            <div style="display:inline-block;padding:6px 14px;background-color:#5E2347;color:#FFFFFF;border-radius:6px;font-family:monospace;font-size:13px;letter-spacing:1.5px;font-weight:700;">CODE: ${code}</div>
          </td>
        </tr>
      </table>
    `;
  }

  const rowsHtml =
    highlightRows.length > 0
      ? `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;background-color:#FAF7F5;border:1px solid #E6D9D5;border-radius:12px;">
        ${highlightRows
          .map(
            (r, idx) => `
          <tr>
            <td style="padding:10px 16px;font-size:12px;color:#6E5863;width:36%;${
              idx > 0 ? 'border-top:1px solid #E6D9D5;' : ''
            }">${r.label}</td>
            <td style="padding:10px 16px;font-size:13px;color:#23141D;font-weight:600;text-align:right;${
              idx > 0 ? 'border-top:1px solid #E6D9D5;' : ''
            }">${r.value}</td>
          </tr>`
          )
          .join('')}
      </table>`
      : '';

  const htmlBody = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF7F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#23141D;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(previewText)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F5;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E6D9D5;border-radius:18px;overflow:hidden;">
          <!-- Branded Plum & Gold Nursery Banner -->
          <tr>
            <td style="background-color:#5E2347;padding:28px 28px 24px 28px;text-align:center;border-bottom:3px solid #B88B4A;">
              <p style="margin:0 0 6px 0;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#E7C896;font-weight:600;">${tagline}</p>
              <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.15;color:#FFFFFF;font-weight:600;">${studioName}</h1>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:28px 28px 24px 28px;">
              <span style="display:inline-block;padding:4px 10px;border-radius:6px;background-color:#FAF3F5;border:1px solid #E6D9D5;color:#9E7334;font-size:11px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;margin-bottom:14px;">${badgeLabel}</span>
              <h2 style="margin:0 0 14px 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;color:#23141D;font-weight:600;">${headline}</h2>
              <p style="margin:0 0 14px 0;font-size:14px;line-height:1.65;color:#4A3842;">${greeting} <strong>${recipientName}</strong>,</p>
              ${bodyParagraphs
                .map(
                  (p) =>
                    `<p style="margin:0 0 14px 0;font-size:14px;line-height:1.65;color:#4A3842;">${p}</p>`
                )
                .join('')}
              ${promoBoxHtml}
              ${rowsHtml}
              <p style="margin:20px 0 0 0;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:15px;color:#5E2347;">${signature}</p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#F4ECE9;padding:18px 28px;border-top:1px solid #E6D9D5;text-align:center;">
              <p style="margin:0 0 6px 0;font-size:11px;color:#4A3842;line-height:1.5;">${footerNotice}</p>
              <p style="margin:0;font-size:11px;color:#6E5863;">Questions? Reach our studio concierge at <a href="mailto:${contactEmail}" style="color:#5E2347;text-decoration:underline;">${contactEmail}</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, previewText, htmlBody };
}
