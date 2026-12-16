import { Order, Product, PurchaseReceiptData, PurchaseReceiptItem } from '../types';
import { formatCurrency } from './imageHelpers';
import { deriveStoreCertificatePrefix } from '../components/CertificateStudio';

function formatReceiptDate(
  input?: string | Date | { toDate?: () => Date } | null
): string {
  const opts: Intl.DateTimeFormatOptions = {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  };
  if (!input) return new Date().toLocaleDateString('en-US', opts);
  if (typeof input === 'object' && typeof (input as { toDate?: () => Date }).toDate === 'function') {
    return (input as { toDate: () => Date }).toDate().toLocaleDateString('en-US', opts);
  }
  const parsed = input instanceof Date ? input : new Date(String(input));
  if (Number.isNaN(parsed.getTime())) return typeof input === 'string' ? input : '';
  return parsed.toLocaleDateString('en-US', opts);
}

export function buildReceiptFromOrder(
  order: Order,
  products: Product[],
  certificateNumber?: string,
  studioName?: string,
  signatureDataUrl?: string,
  signedByLabel?: string
): PurchaseReceiptData {
  const items: PurchaseReceiptItem[] = order.items.map((item) => {
    const matched =
      products.find((p) => p.id === item.productId) ||
      products.find((p) => p.title.toLowerCase() === item.title.toLowerCase());
    const qty = Math.max(1, Number(item.quantity) || 1);
    const unitPrice = Number(item.price) || matched?.price || 0;
    return {
      productId: matched?.id || item.productId,
      title: matched?.title || item.title,
      sculptName: matched?.sculptName || (order.orderType === 'custom' ? 'Bespoke Nursery Sculpt' : 'Nursery Listing'),
      quantity: qty,
      unitPrice,
      lineTotal: Number((unitPrice * qty).toFixed(2)),
      image: item.image || matched?.images?.[0] || '',
      storeLinked: Boolean(matched),
      isCustom: item.isCustom || order.orderType === 'custom',
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const discountApplied = Math.max(0, Number(order.discountApplied) || 0);
  const discountedSubtotal = Math.max(0, subtotal - discountApplied);
  const computedShipping =
    discountedSubtotal >= 500 || discountedSubtotal === 0 || order.orderType === 'custom' ? 0 : 28;
  const totalAmount = Number(order.totalAmount) || Number((discountedSubtotal + computedShipping).toFixed(2));
  const shippingCost =
    Math.abs(discountedSubtotal + computedShipping - totalAmount) < 0.05
      ? computedShipping
      : Math.max(0, Number((totalAmount - discountedSubtotal).toFixed(2)));

  const cleanOrderNum = order.orderNumber || `WB-${order.id.slice(0, 6).toUpperCase()}`;
  const digits = cleanOrderNum.replace(/[^0-9A-Z]/gi, '').slice(-4) || '0001';
  const storePrefix = deriveStoreCertificatePrefix(studioName);
  const defaultCoa = `${storePrefix}-${new Date().getFullYear()}-${digits}`;

  return {
    receiptNumber: `RCP-${cleanOrderNum}`,
    orderNumber: cleanOrderNum,
    issuedAtLabel: formatReceiptDate(order.createdAt),
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone || '',
    shippingAddress: order.shippingAddress,
    status: order.status,
    orderType: order.orderType,
    items,
    subtotal: Number(subtotal.toFixed(2)),
    discountApplied: Number(discountApplied.toFixed(2)),
    discountCode: order.discountCode,
    shippingCost: Number(shippingCost.toFixed(2)),
    totalAmount: Number(totalAmount.toFixed(2)),
    certificateNumber: certificateNumber || (order.items.some((i) => !i.isCustom) || order.orderType === 'custom' ? defaultCoa : undefined),
    notes: order.customSpecs
      ? `${order.customSpecs.baseSculpt} · ${order.customSpecs.sizeInches}" · ${order.customSpecs.weightLbs} lbs · ${order.customSpecs.skinTone}`
      : undefined,
    signatureDataUrl,
    signedByLabel,
  };
}

export function buildReceiptFromProduct(
  product: Product,
  opts: {
    customerName: string;
    customerEmail: string;
    shippingAddress?: string;
    quantity?: number;
    certificateNumber?: string;
    discountApplied?: number;
    orderNumber?: string;
    studioName?: string;
    signatureDataUrl?: string;
    signedByLabel?: string;
  }
): PurchaseReceiptData {
  const qty = Math.max(1, opts.quantity || 1);
  const unitPrice = Number(product.price) || 0;
  const subtotal = Number((unitPrice * qty).toFixed(2));
  const discountApplied = Math.max(0, Number(opts.discountApplied) || 0);
  const afterDiscount = Math.max(0, subtotal - discountApplied);
  const shippingCost = afterDiscount >= 500 || afterDiscount === 0 ? 0 : 28;
  const totalAmount = Number((afterDiscount + shippingCost).toFixed(2));
  const orderNo = opts.orderNumber || `WB-${Date.now().toString(36).slice(-5).toUpperCase()}`;
  const storePrefix = deriveStoreCertificatePrefix(opts.studioName);

  return {
    receiptNumber: `RCP-${orderNo}`,
    orderNumber: orderNo,
    issuedAtLabel: formatReceiptDate(new Date()),
    customerName: opts.customerName || 'Collector',
    customerEmail: opts.customerEmail,
    shippingAddress: opts.shippingAddress || 'Insured Worldwide Courier Delivery',
    status: 'Confirmed Store Purchase',
    orderType: 'store-product',
    items: [
      {
        productId: product.id,
        title: product.title,
        sculptName: product.sculptName,
        quantity: qty,
        unitPrice,
        lineTotal: subtotal,
        image: product.images?.[0] || '',
        storeLinked: true,
        isCustom: false,
      },
    ],
    subtotal,
    discountApplied,
    shippingCost,
    totalAmount,
    certificateNumber:
      opts.certificateNumber ||
      (product.includeCertificate ? `${storePrefix}-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}` : undefined),
    signatureDataUrl: opts.signatureDataUrl,
    signedByLabel: opts.signedByLabel,
  };
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let out = text;
  while (out.length > 3 && ctx.measureText(`${out}…`).width > maxW) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function loadReceiptSigImage(dataUrl?: string): Promise<HTMLImageElement | null> {
  if (!dataUrl || typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export async function renderReceiptPng(
  receipt: PurchaseReceiptData,
  studioName: string
): Promise<string> {
  if (typeof document === 'undefined') return '';
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed
    }
  }

  const sigImg = await loadReceiptSigImage(receipt.signatureDataUrl);
  const width = 1200;
  const rowCount = Math.max(1, receipt.items.length);
  const height = Math.max(1540, 1080 + rowCount * 110);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Paper Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Top Branded Plum Banner
  ctx.fillStyle = '#5E2347';
  ctx.fillRect(0, 0, width, 210);
  ctx.fillStyle = '#B88B4A';
  ctx.fillRect(0, 210, width, 6);

  const safeStore = (studioName || 'Willowbrook Nursery').trim();
  ctx.fillStyle = '#E7C896';
  ctx.font = '600 18px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OFFICIAL STORE PURCHASE RECEIPT', width / 2, 74);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 56px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(safeStore, width / 2, 138);

  ctx.fillStyle = '#F3DCE8';
  ctx.font = '400 20px "DM Sans", sans-serif';
  ctx.fillText(`Receipt ${receipt.receiptNumber} · Order ${receipt.orderNumber}`, width / 2, 180);

  // Meta Info Grid
  const padX = 76;
  let cursorY = 278;

  ctx.fillStyle = '#FAF7F5';
  ctx.strokeStyle = '#E6D9D5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(padX, cursorY, width - padX * 2, 195, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#9E7334';
  ctx.font = '600 17px "DM Sans", sans-serif';
  ctx.fillText('COLLECTOR & DELIVERY', padX + 32, cursorY + 42);
  ctx.fillText('RECEIPT DETAILS', width / 2 + 30, cursorY + 42);

  ctx.fillStyle = '#23141D';
  ctx.font = '600 24px "DM Sans", sans-serif';
  ctx.fillText(fitText(ctx, receipt.customerName, 440), padX + 32, cursorY + 80);

  ctx.fillStyle = '#5A4651';
  ctx.font = '400 20px "DM Sans", sans-serif';
  ctx.fillText(fitText(ctx, receipt.customerEmail, 440), padX + 32, cursorY + 114);
  ctx.fillText(fitText(ctx, receipt.shippingAddress, 450), padX + 32, cursorY + 148);

  ctx.fillStyle = '#23141D';
  ctx.font = '500 20px "DM Sans", sans-serif';
  ctx.fillText(`Issued: ${receipt.issuedAtLabel}`, width / 2 + 30, cursorY + 80);
  ctx.fillText(`Status: ${receipt.status}`, width / 2 + 30, cursorY + 114);
  if (receipt.certificateNumber) {
    ctx.fillStyle = '#5E2347';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(`COA: ${receipt.certificateNumber}`, width / 2 + 30, cursorY + 148);
  }

  cursorY += 238;

  // Table Header
  ctx.fillStyle = '#23141D';
  ctx.font = '600 18px "DM Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STORE PRODUCT & SPECIFICATION', padX + 8, cursorY);
  ctx.textAlign = 'center';
  ctx.fillText('QTY', width - 320, cursorY);
  ctx.textAlign = 'right';
  ctx.fillText('AMOUNT', width - padX - 8, cursorY);

  cursorY += 18;
  ctx.strokeStyle = '#5E2347';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(padX, cursorY);
  ctx.lineTo(width - padX, cursorY);
  ctx.stroke();

  cursorY += 38;

  // Line Items
  receipt.items.forEach((item) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#23141D';
    ctx.font = '600 24px "DM Sans", sans-serif';
    ctx.fillText(fitText(ctx, item.title, 650), padX + 8, cursorY);

    ctx.fillStyle = '#6E5863';
    ctx.font = '400 18px "DM Sans", sans-serif';
    ctx.fillText(
      fitText(
        ctx,
        `${item.sculptName} · Product Ref: ${item.productId}`,
        650
      ),
      padX + 8,
      cursorY + 30
    );

    ctx.textAlign = 'center';
    ctx.fillStyle = '#23141D';
    ctx.font = '500 22px "DM Sans", sans-serif';
    ctx.fillText(String(item.quantity), width - 320, cursorY + 10);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#5E2347';
    ctx.font = '600 24px "DM Sans", sans-serif';
    ctx.fillText(formatCurrency(item.lineTotal), width - padX - 8, cursorY + 10);

    cursorY += 66;
    ctx.strokeStyle = '#E6D9D5';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, cursorY);
    ctx.lineTo(width - padX, cursorY);
    ctx.stroke();
    cursorY += 40;
  });

  // Totals Summary Box
  const sumW = 460;
  const sumX = width - padX - sumW;
  ctx.fillStyle = '#FAF7F5';
  ctx.strokeStyle = '#E6D9D5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(sumX, cursorY, sumW, 210, 14);
  ctx.fill();
  ctx.stroke();

  let sy = cursorY + 46;
  const drawSumRow = (lbl: string, val: string, bold = false, accent = false) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = bold ? '#23141D' : '#6E5863';
    ctx.font = bold ? '600 26px "DM Sans", sans-serif' : '400 21px "DM Sans", sans-serif';
    ctx.fillText(lbl, sumX + 26, sy);

    ctx.textAlign = 'right';
    ctx.fillStyle = accent ? '#5E2347' : '#23141D';
    ctx.font = bold ? '700 30px "DM Sans", sans-serif' : '500 21px "DM Sans", sans-serif';
    ctx.fillText(val, sumX + sumW - 26, sy);
    sy += 44;
  };

  drawSumRow('Subtotal', formatCurrency(receipt.subtotal));
  if (receipt.discountApplied > 0) {
    drawSumRow(
      `Privilege (${receipt.discountCode || 'DISCOUNT'})`,
      `-${formatCurrency(receipt.discountApplied)}`,
      false,
      true
    );
  }
  drawSumRow(
    'Insured Courier',
    receipt.shippingCost === 0 ? 'Complimentary' : formatCurrency(receipt.shippingCost)
  );
  drawSumRow('Total Paid', formatCurrency(receipt.totalAmount), true, true);

  // Authorized Studio Signature Block (left side aligned beside/below totals)
  const sigBoxW = 500;
  const sigBoxH = 210;
  ctx.fillStyle = '#FAF7F5';
  ctx.strokeStyle = '#E6D9D5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(padX, cursorY, sigBoxW, sigBoxH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#9E7334';
  ctx.font = '600 16px "DM Sans", sans-serif';
  ctx.fillText('AUTHORIZED NURSERY SIGNATURE', padX + 26, cursorY + 38);

  const lineY = cursorY + 144;
  ctx.strokeStyle = '#6D5B64';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(padX + 26, lineY);
  ctx.lineTo(padX + sigBoxW - 26, lineY);
  ctx.stroke();

  if (sigImg && sigImg.complete && sigImg.naturalWidth > 0) {
    const maxW = sigBoxW - 72;
    const maxH = 84;
    const scale = Math.min(maxW / sigImg.naturalWidth, maxH / sigImg.naturalHeight);
    const drawW = sigImg.naturalWidth * scale;
    const drawH = sigImg.naturalHeight * scale;
    ctx.drawImage(sigImg, padX + (sigBoxW - drawW) / 2, lineY - drawH - 8, drawW, drawH);
  } else {
    ctx.fillStyle = '#9B8590';
    ctx.font = 'italic 400 18px "DM Sans", sans-serif';
    ctx.fillText('Signed on issue by studio representative', padX + 30, lineY - 16);
  }

  ctx.fillStyle = '#4A3842';
  ctx.font = '500 18px "DM Sans", sans-serif';
  ctx.fillText(
    fitText(ctx, receipt.signedByLabel?.trim() || `${safeStore} Authorized Signer`, sigBoxW - 52),
    padX + 26,
    lineY + 32
  );

  // Footer
  const footerY = height - 74;
  ctx.strokeStyle = '#E6D9D5';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, footerY - 36);
  ctx.lineTo(width - padX, footerY - 36);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#6E5863';
  ctx.font = '400 18px "DM Sans", sans-serif';
  ctx.fillText(
    `${safeStore} · Linked Store Provenance & Purchase Verification · ${receipt.receiptNumber}`,
    width / 2,
    footerY
  );

  return canvas.toDataURL('image/png');
}

export function buildReceiptSummaryHtml(
  receipt: PurchaseReceiptData,
  siteOrigin: string
): string {
  const cleanOrigin = (siteOrigin || '').replace(/\/$/, '');
  const itemRows = receipt.items
    .map((item) => {
      const storeHref = `${cleanOrigin}/?product=${encodeURIComponent(item.productId)}`;
      const titleLink = item.storeLinked && cleanOrigin
        ? `<a href="${storeHref}" style="color:#5E2347;font-weight:600;text-decoration:underline;">${item.title.replace(/</g, '&lt;')}</a>`
        : `<span style="color:#23141D;font-weight:600;">${item.title.replace(/</g, '&lt;')}</span>`;
      const rawImg = String(item.image || '').trim();
      const safeImgSrc = !rawImg
        ? ''
        : rawImg.startsWith('data:image/') && rawImg.length > 2500 && item.productId
        ? `${cleanOrigin}/api/public/product-image/${encodeURIComponent(item.productId)}`
        : rawImg.startsWith('/') && cleanOrigin
        ? `${cleanOrigin}${rawImg}`
        : rawImg;
      const thumbHtml = safeImgSrc
        ? `<img src="${safeImgSrc.replace(/"/g, '&quot;')}" width="52" height="60" alt="${item.title.replace(/"/g, '&quot;')}" style="display:block;width:52px;height:60px;object-fit:cover;border-radius:8px;border:1px solid #E6D9D5;background-color:#F4ECE9;" />`
        : '';
      return `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #E6D9D5;font-size:13px;">
            <table role="presentation" cellspacing="0" cellpadding="0">
              <tr>
                ${thumbHtml ? `<td style="padding-right:10px;vertical-align:top;">${thumbHtml}</td>` : ''}
                <td style="vertical-align:middle;">
                  ${titleLink}<br/>
                  <span style="font-size:11px;color:#6E5863;">${item.sculptName.replace(/</g, '&lt;')} · Ref: ${item.productId.replace(/</g, '&lt;')}</span>
                </td>
              </tr>
            </table>
          </td>
          <td style="padding:10px 12px;border-bottom:1px solid #E6D9D5;font-size:13px;text-align:center;color:#23141D;">${item.quantity}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #E6D9D5;font-size:13px;text-align:right;font-weight:600;color:#5E2347;">${formatCurrency(item.lineTotal)}</td>
        </tr>`;
    })
    .join('');

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;background-color:#FAF7F5;border:1px solid #E6D9D5;border-radius:12px;overflow:hidden;">
      <tr>
        <td colspan="3" style="padding:12px 14px;background-color:#F4ECE9;border-bottom:1px solid #E6D9D5;font-size:12px;font-weight:700;color:#23141D;">
          Purchase Receipt ${receipt.receiptNumber} · Order ${receipt.orderNumber} (${receipt.issuedAtLabel})
        </td>
      </tr>
      ${itemRows}
      <tr>
        <td colspan="2" style="padding:10px 12px;font-size:12px;color:#6E5863;">Insured Worldwide Courier</td>
        <td style="padding:10px 12px;font-size:12px;text-align:right;color:#23141D;">${receipt.shippingCost === 0 ? 'Complimentary' : formatCurrency(receipt.shippingCost)}</td>
      </tr>
      <tr>
        <td colspan="2" style="padding:10px 12px;font-size:14px;font-weight:700;color:#23141D;border-top:1px solid #E6D9D5;">Total Paid</td>
        <td style="padding:10px 12px;font-size:15px;font-weight:700;text-align:right;color:#5E2347;border-top:1px solid #E6D9D5;">${formatCurrency(receipt.totalAmount)}</td>
      </tr>
    </table>
  `;
}
