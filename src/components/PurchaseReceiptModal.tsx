import React, { useEffect, useState } from 'react';
import {
  Award,
  Download,
  ExternalLink,
  PenTool,
  Printer,
  Receipt,
  X,
} from 'lucide-react';
import { PurchaseReceiptData } from '../types';
import { formatCurrency } from '../utils/imageHelpers';
import { renderReceiptPng } from '../utils/receiptHelpers';
import { ResilientImage } from './ResilientImage';
import { SignaturePad } from './SignaturePad';

interface PurchaseReceiptModalProps {
  receipt: PurchaseReceiptData | null;
  studioName: string;
  canSign?: boolean;
  defaultStoreSignature?: string;
  onSaveSignature?: (
    receiptNumber: string,
    signatureDataUrl: string,
    signedByLabel: string
  ) => void;
  onClose: () => void;
  onOpenProduct?: (productId: string) => void;
}

export const PurchaseReceiptModal: React.FC<PurchaseReceiptModalProps> = ({
  receipt,
  studioName,
  canSign = false,
  defaultStoreSignature = '',
  onSaveSignature,
  onClose,
  onOpenProduct,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [signPadOpen, setSignPadOpen] = useState(false);
  const [localSignature, setLocalSignature] = useState('');
  const [localSignerLabel, setLocalSignerLabel] = useState('');

  useEffect(() => {
    if (!receipt) return;
    setLocalSignature(receipt.signatureDataUrl || '');
    setLocalSignerLabel(receipt.signedByLabel || `${studioName} Authorized Representative`);
    setSignPadOpen(false);
  }, [receipt, studioName]);

  useEffect(() => {
    if (!receipt) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [receipt, onClose]);

  if (!receipt) return null;

  const activeReceiptWithSignature: PurchaseReceiptData = {
    ...receipt,
    signatureDataUrl: localSignature || undefined,
    signedByLabel: localSignerLabel.trim() || `${studioName} Authorized Representative`,
  };

  const handlePrint = () => {
    document.body.classList.add('printing-receipt');
    const cleanup = () => {
      document.body.classList.remove('printing-receipt');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
        setTimeout(cleanup, 1200);
      }, 60);
    });
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const dataUrl = await renderReceiptPng(activeReceiptWithSignature, studioName);
      if (!dataUrl) return;
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `${receipt.receiptNumber.replace(/[^a-zA-Z0-9_-]/g, '-')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setDownloading(false);
    }
  };

  const ReceiptCardContent = () => (
    <div className="bg-white border border-[#E6D9D5] rounded-2xl overflow-hidden shadow-xl">
      <div className="bg-[#5E2347] px-6 py-5 border-b-4 border-[#B88B4A] flex flex-wrap items-center justify-between gap-3 text-white">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#E7C896]">
            Official Store Purchase Receipt
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold mt-0.5">
            {studioName}
          </h2>
        </div>
        <div className="text-left sm:text-right text-xs">
          <p className="font-mono font-semibold text-[#E7C896]">{receipt.receiptNumber}</p>
          <p className="text-white/80">Order {receipt.orderNumber}</p>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-4 text-xs">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E7334]">
              Collector &amp; Shipping
            </p>
            <p className="text-sm font-semibold text-[#23141D]">{receipt.customerName}</p>
            <p className="text-[#5A4651]">{receipt.customerEmail}</p>
            {receipt.customerPhone && <p className="text-[#5A4651]">{receipt.customerPhone}</p>}
            <p className="text-[#5A4651] pt-0.5">{receipt.shippingAddress}</p>
          </div>
          <div className="space-y-1 sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9E7334]">
              Verification Summary
            </p>
            <p className="text-[#23141D]">
              Issued: <span className="font-medium">{receipt.issuedAtLabel}</span>
            </p>
            <p className="text-[#23141D]">
              Status: <span className="font-semibold text-[#5E2347]">{receipt.status}</span>
            </p>
            {receipt.certificateNumber && (
              <p className="inline-flex sm:justify-end items-center gap-1 font-mono font-semibold text-[#5E2347] pt-0.5">
                <Award className="w-3.5 h-3.5 text-[#B88B4A]" />
                COA {receipt.certificateNumber}
              </p>
            )}
          </div>
        </div>

        {/* Linked Store Products Table */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#6E5863] border-b border-[#E6D9D5] pb-2">
            <span>Linked Store Items</span>
            <span>Line Total</span>
          </div>

          <div className="divide-y divide-[#E6D9D5]">
            {receipt.items.map((item, idx) => (
              <div
                key={`${item.productId}-${idx}`}
                className="py-3.5 flex items-center gap-3.5 justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.image && (
                    <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F4ECE9] border border-[#E6D9D5] shrink-0">
                      <ResilientImage
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#23141D] truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#6E5863] truncate">
                      {item.sculptName} · Qty {item.quantity} × {formatCurrency(item.unitPrice)}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] text-[#8C6D79]">
                        ID: {item.productId}
                      </span>
                      {item.storeLinked && onOpenProduct && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenProduct(item.productId);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5E2347] hover:underline print:hidden"
                        >
                          View Product in Store
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <span className="text-sm font-semibold text-[#5E2347] tabular-nums shrink-0">
                  {formatCurrency(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {receipt.notes && (
          <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-3 text-xs text-[#4A3842]">
            <strong className="text-[#23141D]">Commission Details:</strong> {receipt.notes}
          </div>
        )}

        {/* Signature & Totals Side-by-Side */}
        <div className="border-t border-[#E6D9D5] pt-4 grid grid-cols-1 sm:grid-cols-2 gap-5 items-end">
          <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-4 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9E7334]">
              Authorized Nursery Signature
            </p>
            <div className="h-16 flex items-end justify-center border-b border-[#8C6D79] pb-1">
              {localSignature ? (
                <img
                  src={localSignature}
                  alt="Authorized store receipt signature"
                  className="max-h-14 w-auto object-contain"
                />
              ) : (
                <span className="text-[11px] italic text-[#9B8590]">
                  Not yet signed on receipt
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#4A3842] font-medium truncate">
              {localSignerLabel || `${studioName} Authorized Representative`}
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-[#6E5863]">
              <span>Items Subtotal</span>
              <span className="tabular-nums text-[#23141D]">
                {formatCurrency(receipt.subtotal)}
              </span>
            </div>
            {receipt.discountApplied > 0 && (
              <div className="flex justify-between text-[#5E2347]">
                <span>Privilege ({receipt.discountCode || 'DISCOUNT'})</span>
                <span className="tabular-nums font-medium">
                  -{formatCurrency(receipt.discountApplied)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[#6E5863]">
              <span>Insured Nursery Courier</span>
              <span className="tabular-nums text-[#23141D]">
                {receipt.shippingCost === 0
                  ? 'Complimentary'
                  : formatCurrency(receipt.shippingCost)}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#23141D] pt-2 border-t border-[#E6D9D5]">
              <span>Total Paid</span>
              <span className="tabular-nums text-[#5E2347]">
                {formatCurrency(receipt.totalAmount)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-[#23141D]/70 backdrop-blur-xs overflow-y-auto p-4 sm:p-6 flex items-start sm:items-center justify-center"
        role="dialog"
        aria-modal="true"
        aria-label={`Purchase Receipt ${receipt.receiptNumber}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="w-full max-w-2xl space-y-3 my-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#23141D] text-white px-4 py-2.5 rounded-xl border border-white/10">
            <div className="flex items-center gap-2 text-xs font-medium">
              <Receipt className="w-4 h-4 text-[#E7C896]" />
              <span>Purchase Receipt · {receipt.receiptNumber}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canSign && (
                <button
                  type="button"
                  onClick={() => setSignPadOpen((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                    signPadOpen
                      ? 'bg-[#B88B4A] text-[#1F1319]'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" />
                  {localSignature ? 'Re-Sign Receipt' : 'Sign Receipt'}
                </button>
              )}
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownloadPng}
                className="px-3 py-1.5 rounded-lg bg-[#5E2347] hover:bg-[#7A335F] text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 text-[#E7C896]" />
                {downloading ? 'Rendering...' : 'Download PNG'}
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5 text-[#E7C896]" />
                Print
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close purchase receipt"
                className="p-1.5 rounded-lg hover:bg-white/10 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {canSign && signPadOpen && (
            <div className="bg-white border border-[#B88B4A] rounded-2xl p-4 sm:p-5 space-y-3 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5E2347]">
                  Admin Receipt Signature Pad
                </p>
                <input
                  type="text"
                  maxLength={80}
                  value={localSignerLabel}
                  onChange={(e) => {
                    const nextLabel = e.target.value;
                    setLocalSignerLabel(nextLabel);
                    onSaveSignature?.(receipt.receiptNumber, localSignature, nextLabel);
                  }}
                  placeholder="Signer Name / Role"
                  className="px-3 py-1.5 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg w-full sm:w-64"
                />
              </div>
              <SignaturePad
                label="Sign Purchase Receipt"
                helperText="Draw your signature below. Use Clear & Re-Sign anytime to erase and sign again."
                compact
                value={localSignature}
                hasDefaultSignature={Boolean(defaultStoreSignature)}
                onApplyDefault={() => {
                  if (!defaultStoreSignature) return;
                  setLocalSignature(defaultStoreSignature);
                  onSaveSignature?.(receipt.receiptNumber, defaultStoreSignature, localSignerLabel);
                }}
                onChange={(sigDataUrl) => {
                  setLocalSignature(sigDataUrl);
                  onSaveSignature?.(receipt.receiptNumber, sigDataUrl, localSignerLabel);
                }}
              />
            </div>
          )}

          <ReceiptCardContent />
        </div>
      </div>

      <div className="receipt-print-sheet" aria-hidden="true">
        <ReceiptCardContent />
      </div>
    </>
  );
};
