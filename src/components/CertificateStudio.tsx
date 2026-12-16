import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Download,
  FileImage,
  Globe,
  History,
  Mail,
  Maximize2,
  Printer,
  RectangleHorizontal,
  RectangleVertical,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { Order, Product } from '../types';
import { SignaturePad } from './SignaturePad';

export type CertificatePaletteId = 'plum-gold' | 'champagne-espresso' | 'burgundy-rose';
export type CertificatePaperMode = 'parchment' | 'clean-white';
export type CertificateOrientation = 'landscape' | 'portrait';
export type CertificateDesignId =
  | 'royal-crest'
  | 'botanical-arch'
  | 'heirloom-ledger'
  | 'museum-filigree';
export type CertificateLanguage = 'en' | 'es' | 'fr' | 'de' | 'it' | 'pt' | 'nl' | 'ja';

export interface CertificateDraft {
  studioName: string;
  serialNumber: string;
  dollTitle: string;
  sculptor: string;
  specsLine: string;
  collectorName: string;
  leaveCollectorBlank: boolean;
  adoptionDate: string;
  leaveDateBlank: boolean;
  artistSignature: string;
  artistRole: string;
  palette: CertificatePaletteId;
  paperMode: CertificatePaperMode;
  orientation: CertificateOrientation;
  designId: CertificateDesignId;
  language: CertificateLanguage;
  handwrittenSignatureDataUrl?: string;
}

export interface EmailCertificatePayload {
  dollTitle: string;
  sculptName: string;
  artist: string;
  editionType: string;
  sizeWeight: string;
  recipientName: string;
  recipientEmail?: string;
  adoptionDate: string;
  serialNumber: string;
  productId?: string;
  price?: number;
  orderNumber?: string;
  language: CertificateLanguage;
  designId: CertificateDesignId;
  orientation: CertificateOrientation;
  pngBase64: string;
  dataUrl: string;
}

interface IssuedCertificateRecord {
  id: string;
  createdAtIso: string;
  draft: CertificateDraft;
}

interface CertificateStudioProps {
  studioName: string;
  products: Product[];
  orders: Order[];
  prefillOrder?: Order | null;
  onClearPrefillOrder?: () => void;
  onNotify: (msg: string) => void;
  onEmailCertificate?: (payload: EmailCertificatePayload) => void;
  adminSignatureDataUrl?: string;
  onAdminSignatureChange?: (dataUrl: string) => void;
}

const HISTORY_STORAGE_KEY = 'wb_admin_issued_certificates_v2';

export interface CertificateTranslation {
  label: string;
  bcp47: string;
  heading: string;
  subline: string;
  serialPrefix: string;
  sculptEditionLabel: string;
  specsLabel: string;
  collectorLabel: string;
  adoptionDateLabel: string;
  defaultRole: string;
  sealTop: string;
  sealBottom: string;
}

export const CERTIFICATE_LANGUAGES: Record<CertificateLanguage, CertificateTranslation> = {
  en: {
    label: 'English',
    bcp47: 'en-US',
    heading: 'CERTIFICATE OF AUTHENTICITY',
    subline: 'Official Hand-Finished Collectible Provenance',
    serialPrefix: 'No.',
    sculptEditionLabel: 'Sculpt Edition',
    specsLabel: 'Weight & Length',
    collectorLabel: 'Collector',
    adoptionDateLabel: 'Adoption Date',
    defaultRole: 'Master Nursery Artist',
    sealTop: 'AUTHENTIC',
    sealBottom: 'EDITION',
  },
  es: {
    label: 'Español',
    bcp47: 'es-ES',
    heading: 'CERTIFICADO DE AUTENTICIDAD',
    subline: 'Registro Oficial de Procedencia Artesanal',
    serialPrefix: 'N.º',
    sculptEditionLabel: 'Edición y Escultura',
    specsLabel: 'Peso y Medida',
    collectorLabel: 'Coleccionista',
    adoptionDateLabel: 'Fecha de Adopción',
    defaultRole: 'Artista Maestra',
    sealTop: 'EDICIÓN',
    sealBottom: 'AUTÉNTICA',
  },
  fr: {
    label: 'Français',
    bcp47: 'fr-FR',
    heading: "CERTIFICAT D'AUTHENTICITÉ",
    subline: 'Provenance Officielle Peinte à la Main',
    serialPrefix: 'N°',
    sculptEditionLabel: 'Édition & Sculpture',
    specsLabel: 'Poids & Taille',
    collectorLabel: 'Collectionneur',
    adoptionDateLabel: "Date d'Adoption",
    defaultRole: 'Artiste Principale',
    sealTop: 'ÉDITION',
    sealBottom: 'AUTHENTIQUE',
  },
  de: {
    label: 'Deutsch',
    bcp47: 'de-DE',
    heading: 'ECHTHEITSZERTIFIKAT',
    subline: 'Offizieller Herkunftsnachweis der Manufaktur',
    serialPrefix: 'Nr.',
    sculptEditionLabel: 'Modell & Edition',
    specsLabel: 'Gewicht & Größe',
    collectorLabel: 'Sammler/in',
    adoptionDateLabel: 'Adoptionsdatum',
    defaultRole: 'Meisterkünstlerin',
    sealTop: 'ECHTE',
    sealBottom: 'EDITION',
  },
  it: {
    label: 'Italiano',
    bcp47: 'it-IT',
    heading: 'CERTIFICATO DI AUTENTICITÀ',
    subline: 'Provenienza Ufficiale Dipinta a Mano',
    serialPrefix: 'N.',
    sculptEditionLabel: 'Edizione & Scultura',
    specsLabel: 'Peso & Altezza',
    collectorLabel: 'Collezionista',
    adoptionDateLabel: 'Data di Adozione',
    defaultRole: 'Artista Maestra',
    sealTop: 'EDIZIONE',
    sealBottom: 'AUTENTICA',
  },
  pt: {
    label: 'Português',
    bcp47: 'pt-PT',
    heading: 'CERTIFICADO DE AUTENTICIDADE',
    subline: 'Registo Oficial de Procedência Artesanal',
    serialPrefix: 'N.º',
    sculptEditionLabel: 'Edição & Escultura',
    specsLabel: 'Peso & Tamanho',
    collectorLabel: 'Colecionador',
    adoptionDateLabel: 'Data de Adoção',
    defaultRole: 'Artista Mestre',
    sealTop: 'EDIÇÃO',
    sealBottom: 'AUTÊNTICA',
  },
  nl: {
    label: 'Nederlands',
    bcp47: 'nl-NL',
    heading: 'CERTIFICAAT VAN ECHTHEID',
    subline: 'Officiële Handgeschilderde Herkomst',
    serialPrefix: 'Nr.',
    sculptEditionLabel: 'Editie & Sculptuur',
    specsLabel: 'Gewicht & Lengte',
    collectorLabel: 'Verzamelaar',
    adoptionDateLabel: 'Adoptiedatum',
    defaultRole: 'Meesterkunstenaar',
    sealTop: 'ECHTE',
    sealBottom: 'UITGAVE',
  },
  ja: {
    label: '日本語',
    bcp47: 'ja-JP',
    heading: '真正証明書 · CERTIFICATE',
    subline: '手彩色コレクター作品 公式来歴証明書',
    serialPrefix: '番号',
    sculptEditionLabel: '造形・エディション',
    specsLabel: '全長・重量',
    collectorLabel: 'オーナー名',
    adoptionDateLabel: 'お迎え日',
    defaultRole: '専属アーティスト',
    sealTop: 'AUTHENTIC',
    sealBottom: '認定証',
  },
};

export const CERTIFICATE_DESIGNS: Record<
  CertificateDesignId,
  { name: string; subtitle: string }
> = {
  'royal-crest': {
    name: 'Royal Guilloche Crest',
    subtitle: 'Guilloche border, corner sprigs & heraldic crown shield',
  },
  'botanical-arch': {
    name: 'Botanical Arch Sanctuary',
    subtitle: 'Cathedral arch frame, laurel wreath halo & delicate sprays',
  },
  'heirloom-ledger': {
    name: 'Heirloom Ledger Border',
    subtitle: 'Faceted brass ledger rails, corner rosettes & circular ribbon stamp',
  },
  'museum-filigree': {
    name: 'Gallery Passepartout',
    subtitle: 'Triple gallery bevel matting, filigree cartouche & crest medallion',
  },
};

interface PaletteColors {
  label: string;
  primary: string;
  primaryDark: string;
  ribbonHighlight: string;
  goldLight: string;
  goldMid: string;
  goldDark: string;
  ink: string;
  mutedInk: string;
}

const PALETTES: Record<CertificatePaletteId, PaletteColors> = {
  'plum-gold': {
    label: 'Classic Plum & Gold',
    primary: '#5E2347',
    primaryDark: '#381128',
    ribbonHighlight: '#7A335F',
    goldLight: '#F3DDA8',
    goldMid: '#C59A4B',
    goldDark: '#8B6220',
    ink: '#1F1319',
    mutedInk: '#5B4852',
  },
  'champagne-espresso': {
    label: 'Champagne & Espresso',
    primary: '#3B252E',
    primaryDark: '#201318',
    ribbonHighlight: '#553743',
    goldLight: '#F6E4B8',
    goldMid: '#C9A155',
    goldDark: '#8F6A25',
    ink: '#1C1418',
    mutedInk: '#594C52',
  },
  'burgundy-rose': {
    label: 'Burgundy & Rose Gold',
    primary: '#6E2138',
    primaryDark: '#441120',
    ribbonHighlight: '#8B324D',
    goldLight: '#F5D8CE',
    goldMid: '#C88D79',
    goldDark: '#8E5A49',
    ink: '#211318',
    mutedInk: '#5D4850',
  },
};

export function deriveStoreCertificatePrefix(studioName?: string): string {
  const words = String(studioName || '')
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'WBN';
  if (words.length === 1) {
    const clean = words[0].toUpperCase();
    return clean.length >= 3 ? clean.slice(0, 3) : `${clean}C`;
  }
  return words
    .map((w) => w[0].toUpperCase())
    .join('')
    .slice(0, 4);
}

function generateNextSerialNumber(existingSerials: string[], studioName?: string): string {
  const year = new Date().getFullYear();
  const prefix = deriveStoreCertificatePrefix(studioName);
  const used = new Set(existingSerials.map((s) => s.trim().toUpperCase()));
  for (let i = 0; i < 40; i++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${prefix}-${year}-${num}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${prefix}-${year}-${String(Date.now()).slice(-4)}`;
}

export function formatLocalizedCertificateDate(
  input?: string | Date | { toDate?: () => Date } | null,
  lang: CertificateLanguage = 'en'
): string {
  const locale = CERTIFICATE_LANGUAGES[lang]?.bcp47 || 'en-US';
  if (!input) {
    return new Date().toLocaleDateString(locale, {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }
  if (typeof input === 'object' && typeof (input as { toDate?: () => Date }).toDate === 'function') {
    const dt = (input as { toDate: () => Date }).toDate();
    return dt.toLocaleDateString(locale, {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }
  const parsed = input instanceof Date ? input : new Date(String(input));
  if (Number.isNaN(parsed.getTime())) return typeof input === 'string' ? input : '';
  return parsed.toLocaleDateString(locale, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  letterSpacing: number
) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + letterSpacing * Math.max(0, chars.length - 1);
  let cursorX = cx - totalWidth / 2;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, cursorX, y);
    cursorX += widths[idx] + letterSpacing;
  });
  ctx.textAlign = prevAlign;
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  fillStyle: string | CanvasGradient
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.45, -width, length, 0);
  ctx.quadraticCurveTo(length * 0.45, width, 0, 0);
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.restore();
}

function drawCornerSprig(
  ctx: CanvasRenderingContext2D,
  cornerX: number,
  cornerY: number,
  dirX: 1 | -1,
  dirY: 1 | -1,
  goldGrad: CanvasGradient
) {
  ctx.save();
  ctx.translate(cornerX, cornerY);
  ctx.scale(dirX, dirY);

  ctx.beginPath();
  ctx.moveTo(6, 6);
  ctx.quadraticCurveTo(64, 52, 134, 108);
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(14, 8);
  ctx.quadraticCurveTo(88, 12, 162, 32);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.quadraticCurveTo(12, 88, 32, 162);
  ctx.stroke();

  const diagLeaves = [
    { x: 34, y: 28, a: -0.45, l: 28, w: 6.5 },
    { x: 28, y: 34, a: 2.0, l: 28, w: 6.5 },
    { x: 66, y: 55, a: -0.35, l: 30, w: 7 },
    { x: 56, y: 66, a: 1.9, l: 30, w: 7 },
    { x: 100, y: 82, a: -0.25, l: 28, w: 6.5 },
    { x: 84, y: 98, a: 1.8, l: 28, w: 6.5 },
    { x: 130, y: 106, a: 0.65, l: 24, w: 5.5 },
    { x: 74, y: 15, a: -0.45, l: 26, w: 6 },
    { x: 118, y: 22, a: -0.25, l: 25, w: 5.5 },
    { x: 158, y: 31, a: 0.15, l: 22, w: 5 },
    { x: 15, y: 74, a: 2.05, l: 26, w: 6 },
    { x: 22, y: 118, a: 1.85, l: 25, w: 5.5 },
    { x: 31, y: 158, a: 1.42, l: 22, w: 5 },
  ];

  for (const lf of diagLeaves) {
    drawLeaf(ctx, lf.x, lf.y, lf.a, lf.l, lf.w, goldGrad);
  }
  ctx.restore();
}

function drawGuillocheBorder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: PaletteColors,
  goldGrad: CanvasGradient
) {
  const outerPad = 56;
  const bandWidth = 34;
  const innerPad = outerPad + bandWidth;
  const frameW = w - outerPad * 2;
  const frameH = h - outerPad * 2;

  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 4;
  ctx.strokeRect(outerPad - 10, outerPad - 10, frameW + 20, frameH + 20);

  ctx.strokeStyle = palette.primaryDark;
  ctx.lineWidth = 4;
  ctx.strokeRect(outerPad, outerPad, frameW, frameH);
  ctx.strokeRect(innerPad, innerPad, w - innerPad * 2, h - innerPad * 2);

  ctx.save();
  ctx.strokeStyle = palette.primary;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.85;

  const drawWaveSegment = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    normalX: number,
    normalY: number
  ) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const steps = Math.max(40, Math.floor(len / 5));
    const amp = bandWidth * 0.36;
    const freq = (Math.PI * 2 * Math.round(len / 28)) / len;

    for (const phase of [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5]) {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const dist = t * len;
        const offset = Math.sin(dist * freq + phase) * amp;
        const px = x1 + dx * t + normalX * offset;
        const py = y1 + dy * t + normalY * offset;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  };

  const midPad = outerPad + bandWidth / 2;
  drawWaveSegment(outerPad, midPad, w - outerPad, midPad, 0, 1);
  drawWaveSegment(outerPad, h - midPad, w - outerPad, h - midPad, 0, 1);
  drawWaveSegment(midPad, outerPad, midPad, h - outerPad, 1, 0);
  drawWaveSegment(w - midPad, outerPad, w - midPad, h - outerPad, 1, 0);
  ctx.restore();

  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 3;
  ctx.strokeRect(innerPad + 12, innerPad + 12, w - (innerPad + 12) * 2, h - (innerPad + 12) * 2);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(innerPad + 22, innerPad + 22, w - (innerPad + 22) * 2, h - (innerPad + 22) * 2);

  const sprigPad = innerPad + 28;
  drawCornerSprig(ctx, sprigPad, sprigPad, 1, 1, goldGrad);
  drawCornerSprig(ctx, w - sprigPad, sprigPad, -1, 1, goldGrad);
  drawCornerSprig(ctx, sprigPad, h - sprigPad, 1, -1, goldGrad);
  drawCornerSprig(ctx, w - sprigPad, h - sprigPad, -1, -1, goldGrad);
}

function drawBotanicalArchBorder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: PaletteColors,
  goldGrad: CanvasGradient
) {
  const pad = 62;
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 4;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  ctx.strokeStyle = palette.primary;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(pad + 14, pad + 14, w - (pad + 14) * 2, h - (pad + 14) * 2);

  // Cathedral dome arch inside frame
  const inner = pad + 32;
  const archTopY = inner + 160;
  const bottomY = h - inner;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(inner, bottomY);
  ctx.lineTo(inner, archTopY);
  ctx.quadraticCurveTo(w / 2, inner - 52, w - inner, archTopY);
  ctx.lineTo(w - inner, bottomY);
  ctx.closePath();
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(inner + 12, bottomY - 12);
  ctx.lineTo(inner + 12, archTopY + 8);
  ctx.quadraticCurveTo(w / 2, inner - 32, w - inner - 12, archTopY + 8);
  ctx.lineTo(w - inner - 12, bottomY - 12);
  ctx.closePath();
  ctx.strokeStyle = palette.primary;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();

  // Four corner diamond medallions
  const cPad = pad + 14;
  for (const [cx, cy] of [
    [cPad, cPad],
    [w - cPad, cPad],
    [cPad, h - cPad],
    [w - cPad, h - cPad],
  ]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = palette.primary;
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(16, 0);
    ctx.lineTo(0, 16);
    ctx.lineTo(-16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Graceful botanical sprays at bottom corners
  drawCornerSprig(ctx, inner + 14, bottomY - 14, 1, -1, goldGrad);
  drawCornerSprig(ctx, w - inner - 14, bottomY - 14, -1, -1, goldGrad);
}

function drawHeirloomLedgerBorder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: PaletteColors,
  goldGrad: CanvasGradient
) {
  const pad = 54;
  ctx.fillStyle = palette.primaryDark;
  ctx.fillRect(pad, pad, w - pad * 2, 12);
  ctx.fillRect(pad, h - pad - 12, w - pad * 2, 12);

  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 3.6;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  // Faceted chamfered inner ledger border
  const inP = pad + 28;
  const ch = 46;
  ctx.beginPath();
  ctx.moveTo(inP + ch, inP);
  ctx.lineTo(w - inP - ch, inP);
  ctx.lineTo(w - inP, inP + ch);
  ctx.lineTo(w - inP, h - inP - ch);
  ctx.lineTo(w - inP - ch, h - inP);
  ctx.lineTo(inP + ch, h - inP);
  ctx.lineTo(inP, h - inP - ch);
  ctx.lineTo(inP, inP + ch);
  ctx.closePath();
  ctx.strokeStyle = palette.primary;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(inP + 12, inP + 12, w - (inP + 12) * 2, h - (inP + 12) * 2);

  // Rosettes inside chamfers
  const corners = [
    [inP + 16, inP + 16],
    [w - inP - 16, inP + 16],
    [inP + 16, h - inP - 16],
    [w - inP - 16, h - inP - 16],
  ];
  for (const [rx, ry] of corners) {
    ctx.save();
    ctx.translate(rx, ry);
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fillStyle = palette.primary;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = goldGrad;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = goldGrad;
    ctx.fill();
    ctx.restore();
  }
}

function drawMuseumFiligreeBorder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: PaletteColors,
  goldGrad: CanvasGradient
) {
  // Subtle cream passepartout shadow border
  const outer = 48;
  ctx.strokeStyle = palette.primaryDark;
  ctx.lineWidth = 8;
  ctx.strokeRect(outer, outer, w - outer * 2, h - outer * 2);

  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(outer + 16, outer + 16, w - (outer + 16) * 2, h - (outer + 16) * 2);

  // Delicate dotted pearl rail
  ctx.save();
  ctx.fillStyle = palette.goldMid;
  const railPad = outer + 30;
  for (let x = railPad; x <= w - railPad; x += 22) {
    ctx.beginPath();
    ctx.arc(x, railPad, 2.3, 0, Math.PI * 2);
    ctx.arc(x, h - railPad, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = railPad; y <= h - railPad; y += 22) {
    ctx.beginPath();
    ctx.arc(railPad, y, 2.3, 0, Math.PI * 2);
    ctx.arc(w - railPad, y, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const inner = outer + 46;
  ctx.strokeStyle = palette.primary;
  ctx.lineWidth = 2;
  ctx.strokeRect(inner, inner, w - inner * 2, h - inner * 2);
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(inner + 8, inner + 8, w - (inner + 8) * 2, h - (inner + 8) * 2);
}

function drawTopCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  monogram: string,
  designId: CertificateDesignId,
  palette: PaletteColors,
  goldGrad: CanvasGradient
) {
  ctx.save();
  ctx.translate(cx, cy);

  if (designId === 'botanical-arch') {
    // Open circular laurel wreath medallion
    for (const side of [-1, 1] as const) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.beginPath();
      ctx.arc(0, 0, 68, -Math.PI * 0.42, Math.PI * 0.45);
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.34;
        drawLeaf(ctx, Math.cos(a) * 68, Math.sin(a) * 68, a + 1.25, 22, 5.5, goldGrad);
      }
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 50, 0, Math.PI * 2);
    ctx.fillStyle = palette.primary;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = goldGrad;
    ctx.stroke();

    ctx.fillStyle = '#FCF9F4';
    ctx.font = '600 54px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(monogram, 0, 3);
    ctx.restore();
    return;
  }

  if (designId === 'heirloom-ledger') {
    // Architectural double-ribbon diamond emblem
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-180, 0);
    ctx.lineTo(-74, 0);
    ctx.moveTo(74, 0);
    ctx.lineTo(180, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.lineTo(64, 0);
    ctx.lineTo(0, 64);
    ctx.lineTo(-64, 0);
    ctx.closePath();
    ctx.fillStyle = palette.primaryDark;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = goldGrad;
    ctx.stroke();

    ctx.fillStyle = palette.goldLight;
    ctx.font = '600 54px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(monogram, 0, 3);
    ctx.restore();
    return;
  }

  // Royal Crest & Museum Filigree shared refined shield + crown
  ctx.save();
  ctx.translate(0, -92);
  ctx.beginPath();
  ctx.moveTo(-22, 12);
  ctx.lineTo(-26, -8);
  ctx.lineTo(-10, 3);
  ctx.lineTo(0, -15);
  ctx.lineTo(10, 3);
  ctx.lineTo(26, -8);
  ctx.lineTo(22, 12);
  ctx.closePath();
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-23, 14, 46, 5, 2.5);
  ctx.fill();
  ctx.restore();

  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.beginPath();
    ctx.moveTo(8, 66);
    ctx.quadraticCurveTo(80, 44, 78, -42);
    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    const sprayLeaves = [
      { x: 24, y: 58, a: -0.45, l: 22, w: 5.5 },
      { x: 45, y: 46, a: -0.7, l: 24, w: 6 },
      { x: 62, y: 28, a: -0.95, l: 24, w: 6 },
      { x: 73, y: 6, a: -1.15, l: 22, w: 5.5 },
      { x: 77, y: -16, a: -1.35, l: 20, w: 5 },
      { x: 76, y: -36, a: -1.55, l: 18, w: 4.5 },
    ];
    for (const lf of sprayLeaves) {
      drawLeaf(ctx, lf.x, lf.y, lf.a, lf.l, lf.w, goldGrad);
    }
    ctx.restore();
  }

  ctx.beginPath();
  ctx.moveTo(-50, -54);
  ctx.lineTo(50, -54);
  ctx.lineTo(50, 4);
  ctx.quadraticCurveTo(48, 44, 0, 68);
  ctx.quadraticCurveTo(-48, 44, -50, 4);
  ctx.closePath();
  ctx.fillStyle = palette.primary;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = goldGrad;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-40, -44);
  ctx.lineTo(40, -44);
  ctx.lineTo(40, 2);
  ctx.quadraticCurveTo(38, 36, 0, 56);
  ctx.quadraticCurveTo(-38, 36, -40, 2);
  ctx.closePath();
  ctx.fillStyle = '#FCF9F4';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.primary;
  ctx.stroke();

  ctx.fillStyle = palette.primaryDark;
  ctx.font = '600 58px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(monogram, 0, 4);

  ctx.restore();
}

function drawGoldFoilSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  palette: PaletteColors,
  t: CertificateTranslation
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  for (const dir of [-1, 1] as const) {
    ctx.save();
    ctx.rotate(dir * 0.28);
    ctx.beginPath();
    ctx.moveTo(-26, 70);
    ctx.lineTo(26, 70);
    ctx.lineTo(30, 198);
    ctx.lineTo(0, 166);
    ctx.lineTo(-30, 198);
    ctx.closePath();

    const ribGrad = ctx.createLinearGradient(-28, 70, 28, 180);
    ribGrad.addColorStop(0, palette.primaryDark);
    ribGrad.addColorStop(0.5, palette.primary);
    ribGrad.addColorStop(1, palette.ribbonHighlight);
    ctx.fillStyle = ribGrad;
    ctx.fill();
    ctx.strokeStyle = palette.goldMid;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.shadowColor = 'rgba(28, 14, 22, 0.28)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 10;

  const teeth = 28;
  const outerR = 112;
  const innerR = 99;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / teeth;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  const sealGrad = ctx.createLinearGradient(-110, -110, 110, 110);
  sealGrad.addColorStop(0, '#FFF1BE');
  sealGrad.addColorStop(0.26, '#DFB55B');
  sealGrad.addColorStop(0.5, '#A77924');
  sealGrad.addColorStop(0.75, '#ECD186');
  sealGrad.addColorStop(1, '#8D621B');
  ctx.fillStyle = sealGrad;
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(0, 0, 84, 0, Math.PI * 2);
  const discGrad = ctx.createRadialGradient(-22, -26, 8, 0, 0, 88);
  discGrad.addColorStop(0, '#F6DF98');
  discGrad.addColorStop(0.58, '#C89941');
  discGrad.addColorStop(1, '#986C1E');
  ctx.fillStyle = discGrad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#FFF0C2';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(255, 245, 212, 0.72)';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(110, 74, 15, 0.55)';
  ctx.stroke();

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const lx = Math.cos(a) * 62;
    const ly = Math.sin(a) * 62;
    drawLeaf(ctx, lx, ly, a + Math.PI / 2, 11, 3, 'rgba(255, 242, 198, 0.68)');
  }

  ctx.fillStyle = '#5A3B09';
  ctx.font = '600 16px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t.sealTop, 0, -9);
  ctx.fillText(t.sealBottom, 0, 13);

  ctx.restore();
}

function fitTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 3 && ctx.measureText(`${truncated}…`).width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return `${truncated}…`;
}

export function drawCertificateToCanvas(
  canvas: HTMLCanvasElement,
  draft: CertificateDraft,
  signatureImage?: HTMLImageElement | null
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isPortrait = draft.orientation === 'portrait';
  const canvasW = isPortrait ? 1500 : 2000;
  const canvasH = isPortrait ? 2000 : 1500;
  const palette = PALETTES[draft.palette] || PALETTES['plum-gold'];
  const tr = CERTIFICATE_LANGUAGES[draft.language] || CERTIFICATE_LANGUAGES.en;

  canvas.width = canvasW;
  canvas.height = canvasH;

  // 1. Paper Surface
  if (draft.paperMode === 'parchment') {
    const bgGrad = ctx.createRadialGradient(
      canvasW / 2,
      canvasH / 2,
      180,
      canvasW / 2,
      canvasH / 2,
      1350
    );
    bgGrad.addColorStop(0, '#FEFCF9');
    bgGrad.addColorStop(0.7, '#FAF5EE');
    bgGrad.addColorStop(1, '#F1E8DC');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    ctx.save();
    ctx.strokeStyle = 'rgba(130, 108, 86, 0.028)';
    ctx.lineWidth = 1;
    for (let y = 0; y < canvasH; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvasW, y);
      ctx.stroke();
    }
    for (let x = 0; x < canvasW; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvasH);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvasW, canvasH);
  }

  const goldGrad = ctx.createLinearGradient(120, 100, canvasW - 120, canvasH - 100);
  goldGrad.addColorStop(0, palette.goldDark);
  goldGrad.addColorStop(0.28, palette.goldLight);
  goldGrad.addColorStop(0.55, palette.goldMid);
  goldGrad.addColorStop(0.82, palette.goldLight);
  goldGrad.addColorStop(1, palette.goldDark);

  // 2. Decorative Border per selected designId
  if (draft.designId === 'botanical-arch') {
    drawBotanicalArchBorder(ctx, canvasW, canvasH, palette, goldGrad);
  } else if (draft.designId === 'heirloom-ledger') {
    drawHeirloomLedgerBorder(ctx, canvasW, canvasH, palette, goldGrad);
  } else if (draft.designId === 'museum-filigree') {
    drawMuseumFiligreeBorder(ctx, canvasW, canvasH, palette, goldGrad);
  } else {
    drawGuillocheBorder(ctx, canvasW, canvasH, palette, goldGrad);
  }

  const cx = canvasW / 2;
  const storeTitle = draft.studioName.trim() || 'Willowbrook Nursery';
  const monogramChar = (storeTitle[0] || 'W').toUpperCase();

  // 3. Monogram Crest + Header Rhythm
  const crestY = isPortrait ? 275 : 230;
  drawTopCrest(ctx, cx, crestY, monogramChar, draft.designId, palette, goldGrad);

  const storeY = isPortrait ? 415 : 368;
  ctx.fillStyle = palette.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 ${isPortrait ? 46 : 50}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(storeTitle, cx, storeY);

  const headingY = isPortrait ? 505 : 460;
  const maxHeadW = canvasW - (isPortrait ? 260 : 340);
  let headFontSize = isPortrait ? 58 : 70;
  ctx.font = `600 ${headFontSize}px "Cormorant Garamond", Georgia, serif`;
  while (headFontSize > 38 && ctx.measureText(tr.heading).width + tr.heading.length * 4 > maxHeadW) {
    headFontSize -= 2;
    ctx.font = `600 ${headFontSize}px "Cormorant Garamond", Georgia, serif`;
  }
  drawSpacedText(ctx, tr.heading, cx, headingY, draft.language === 'ja' ? 2 : 4.5);

  // Subline under main heading
  ctx.fillStyle = palette.mutedInk;
  ctx.font = `italic 500 ${isPortrait ? 26 : 27}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(tr.subline, cx, headingY + 40);

  // 4. Serial Number Ornamental Plaque
  const plaqueW = isPortrait ? 500 : 540;
  const plaqueH = 78;
  const plaqueX = cx - plaqueW / 2;
  const plaqueY = headingY + (isPortrait ? 74 : 62);
  const notch = 16;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(plaqueX + notch, plaqueY);
  ctx.lineTo(plaqueX + plaqueW - notch, plaqueY);
  ctx.quadraticCurveTo(
    plaqueX + plaqueW - notch,
    plaqueY + notch,
    plaqueX + plaqueW,
    plaqueY + notch
  );
  ctx.lineTo(plaqueX + plaqueW, plaqueY + plaqueH - notch);
  ctx.quadraticCurveTo(
    plaqueX + plaqueW - notch,
    plaqueY + plaqueH - notch,
    plaqueX + plaqueW - notch,
    plaqueY + plaqueH
  );
  ctx.lineTo(plaqueX + notch, plaqueY + plaqueH);
  ctx.quadraticCurveTo(plaqueX + notch, plaqueY + plaqueH - notch, plaqueX, plaqueY + plaqueH - notch);
  ctx.lineTo(plaqueX, plaqueY + notch);
  ctx.quadraticCurveTo(plaqueX + notch, plaqueY + notch, plaqueX + notch, plaqueY);
  ctx.closePath();

  ctx.fillStyle = draft.paperMode === 'parchment' ? '#FCF9F3' : '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = goldGrad;
  ctx.stroke();

  ctx.strokeStyle = palette.primary;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(plaqueX + 10, plaqueY + 10, plaqueW - 20, plaqueH - 20);

  const defaultSerial = `${deriveStoreCertificatePrefix(storeTitle)}-${new Date().getFullYear()}-0001`;
  const serialDisplay = `${tr.serialPrefix} ${draft.serialNumber.trim() || defaultSerial}`;
  ctx.fillStyle = palette.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 38px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(serialDisplay, cx, plaqueY + plaqueH / 2 + 2);
  ctx.restore();

  // 5. Provenance Fields
  if (isPortrait) {
    // Stacked centered provenance layout ideal for vertical portrait framing
    const rows: Array<{ label: string; value: string; subValue?: string; y: number }> = [
      {
        label: tr.sculptEditionLabel,
        value: draft.dollTitle,
        subValue: draft.sculptor,
        y: 785,
      },
      {
        label: tr.specsLabel,
        value: draft.specsLine,
        y: 970,
      },
      {
        label: tr.collectorLabel,
        value: draft.leaveCollectorBlank ? '' : draft.collectorName,
        y: 1140,
      },
      {
        label: tr.adoptionDateLabel,
        value: draft.leaveDateBlank ? '' : draft.adoptionDate,
        y: 1310,
      },
    ];

    rows.forEach((row) => {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = palette.mutedInk;
      ctx.font = 'italic 500 28px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(row.label, cx, row.y);

      const lineHalfW = 470;
      const lineY = row.y + 62;
      ctx.beginPath();
      ctx.moveTo(cx - lineHalfW, lineY);
      ctx.lineTo(cx + lineHalfW, lineY);
      ctx.strokeStyle = '#6D5B64';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      if (row.value.trim()) {
        ctx.fillStyle = palette.ink;
        ctx.font = 'italic 600 38px "Cormorant Garamond", Georgia, serif';
        ctx.fillText(fitTextToWidth(ctx, row.value.trim(), lineHalfW * 1.9), cx, lineY - 10);
      }
      if (row.subValue?.trim()) {
        ctx.fillStyle = palette.primary;
        ctx.font = 'italic 500 27px "Cormorant Garamond", Georgia, serif';
        ctx.fillText(fitTextToWidth(ctx, row.subValue.trim(), lineHalfW * 1.8), cx, lineY + 32);
      }
    });

    // Portrait Seal & Signature balanced side-by-side at bottom
    drawGoldFoilSeal(ctx, 360, 1605, 0.92, palette, tr);

    const sigCenterX = 1040;
    const sigLineY = 1650;
    const sigHalfW = 230;
    ctx.beginPath();
    ctx.moveTo(sigCenterX - sigHalfW, sigLineY);
    ctx.lineTo(sigCenterX + sigHalfW, sigLineY);
    ctx.strokeStyle = '#3B2C34';
    ctx.lineWidth = 2;
    ctx.stroke();

    const sigText = draft.artistSignature.trim();
    if (signatureImage && signatureImage.complete && signatureImage.naturalWidth > 0) {
      const maxSigW = sigHalfW * 1.7;
      const maxSigH = 112;
      const scale = Math.min(
        maxSigW / signatureImage.naturalWidth,
        maxSigH / signatureImage.naturalHeight
      );
      const drawW = signatureImage.naturalWidth * scale;
      const drawH = signatureImage.naturalHeight * scale;
      ctx.drawImage(
        signatureImage,
        sigCenterX - drawW / 2,
        sigLineY - drawH - 10,
        drawW,
        drawH
      );
    } else if (sigText) {
      ctx.fillStyle = palette.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.font = 'italic 600 58px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(fitTextToWidth(ctx, sigText, sigHalfW * 1.9), sigCenterX, sigLineY - 18);
    }

    ctx.fillStyle = palette.mutedInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'italic 500 26px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(draft.artistRole.trim() || tr.defaultRole, sigCenterX, sigLineY + 36);
  } else {
    // Classic wide landscape provenance table
    const drawLabeledLine = ({
      label,
      value,
      rightValue,
      y,
      lineStartX,
      lineEndX,
      centeredValue = false,
    }: {
      label: string;
      value: string;
      rightValue?: string;
      y: number;
      lineStartX: number;
      lineEndX: number;
      centeredValue?: boolean;
    }) => {
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = palette.ink;
      ctx.font = 'italic 500 31px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText(label, lineStartX - 18, y);

      ctx.beginPath();
      ctx.moveTo(lineStartX, y + 6);
      ctx.lineTo(lineEndX, y + 6);
      ctx.strokeStyle = '#6D5B64';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const maxW = lineEndX - lineStartX - 24;
      ctx.fillStyle = palette.ink;
      ctx.font = 'italic 600 39px "Cormorant Garamond", Georgia, serif';

      if (rightValue && rightValue.trim()) {
        ctx.textAlign = 'right';
        const fittedRight = fitTextToWidth(ctx, rightValue.trim(), maxW * 0.34);
        const rightWidth = ctx.measureText(fittedRight).width;
        ctx.fillText(fittedRight, lineEndX - 12, y - 4);

        if (value.trim()) {
          ctx.textAlign = 'left';
          const fittedLeft = fitTextToWidth(ctx, value.trim(), maxW - rightWidth - 28);
          ctx.fillText(fittedLeft, lineStartX + 16, y - 4);
        }
      } else if (value.trim()) {
        if (centeredValue) {
          ctx.textAlign = 'center';
          const fitted = fitTextToWidth(ctx, value.trim(), maxW);
          ctx.fillText(fitted, (lineStartX + lineEndX) / 2, y - 4);
        } else {
          ctx.textAlign = 'left';
          const fitted = fitTextToWidth(ctx, value.trim(), maxW);
          ctx.fillText(fitted, lineStartX + 22, y - 4);
        }
      }
    };

    drawLabeledLine({
      label: tr.sculptEditionLabel,
      value: draft.dollTitle,
      rightValue: draft.sculptor,
      y: 728,
      lineStartX: 520,
      lineEndX: 1680,
    });

    drawLabeledLine({
      label: tr.specsLabel,
      value: draft.specsLine,
      y: 832,
      lineStartX: 740,
      lineEndX: 1520,
      centeredValue: true,
    });

    drawLabeledLine({
      label: tr.collectorLabel,
      value: draft.leaveCollectorBlank ? '' : draft.collectorName,
      y: 936,
      lineStartX: 720,
      lineEndX: 1420,
      centeredValue: true,
    });

    drawLabeledLine({
      label: tr.adoptionDateLabel,
      value: draft.leaveDateBlank ? '' : draft.adoptionDate,
      y: 1040,
      lineStartX: 890,
      lineEndX: 1380,
      centeredValue: true,
    });

    drawGoldFoilSeal(ctx, 412, 1086, 1, palette, tr);

    const sigCenterX = 1485;
    const sigLineY = 1228;
    const sigHalfW = 240;

    ctx.beginPath();
    ctx.moveTo(sigCenterX - sigHalfW, sigLineY);
    ctx.lineTo(sigCenterX + sigHalfW, sigLineY);
    ctx.strokeStyle = '#3B2C34';
    ctx.lineWidth = 2;
    ctx.stroke();

    const sigText = draft.artistSignature.trim();
    if (signatureImage && signatureImage.complete && signatureImage.naturalWidth > 0) {
      const maxSigW = sigHalfW * 1.75;
      const maxSigH = 120;
      const scale = Math.min(
        maxSigW / signatureImage.naturalWidth,
        maxSigH / signatureImage.naturalHeight
      );
      const drawW = signatureImage.naturalWidth * scale;
      const drawH = signatureImage.naturalHeight * scale;
      ctx.drawImage(
        signatureImage,
        sigCenterX - drawW / 2,
        sigLineY - drawH - 10,
        drawW,
        drawH
      );
    } else if (sigText) {
      ctx.fillStyle = palette.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.font = 'italic 600 62px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(fitTextToWidth(ctx, sigText, sigHalfW * 1.9), sigCenterX, sigLineY - 18);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sigCenterX - 110, sigLineY - 9);
      ctx.bezierCurveTo(
        sigCenterX - 30,
        sigLineY - 15,
        sigCenterX + 45,
        sigLineY - 5,
        sigCenterX + 125,
        sigLineY - 13
      );
      ctx.strokeStyle = palette.primary;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = palette.mutedInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'italic 500 28px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(draft.artistRole.trim() || tr.defaultRole, sigCenterX, sigLineY + 38);
  }
}

function loadSignatureHtmlImage(dataUrl?: string): Promise<HTMLImageElement | null> {
  if (!dataUrl || typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export async function renderCertificateToDataUrl(
  draft: CertificateDraft,
  format: 'png' | 'jpeg' = 'png'
): Promise<{ dataUrl: string; pngBase64: string }> {
  if (typeof document === 'undefined') {
    return { dataUrl: '', pngBase64: '' };
  }
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with loaded fonts
    }
  }
  const sigImg = await loadSignatureHtmlImage(draft.handwrittenSignatureDataUrl);
  const offscreen = document.createElement('canvas');
  drawCertificateToCanvas(offscreen, draft, sigImg);
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const dataUrl = offscreen.toDataURL(mime, format === 'jpeg' ? 0.95 : undefined);
  const pngUrl = format === 'png' ? dataUrl : offscreen.toDataURL('image/png');
  const pngBase64 = pngUrl.includes(',') ? pngUrl.split(',')[1] : '';
  return { dataUrl, pngBase64 };
}

export const CertificateStudio: React.FC<CertificateStudioProps> = ({
  studioName,
  products,
  orders,
  prefillOrder,
  onClearPrefillOrder,
  onNotify,
  onEmailCertificate,
  adminSignatureDataUrl = '',
  onAdminSignatureChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedSigImgRef = useRef<HTMLImageElement | null>(null);
  const prevStudioNameRef = useRef<string>(studioName);

  const [history, setHistory] = useState<IssuedCertificateRecord[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 16) : [];
    } catch {
      return [];
    }
  });

  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  const [draft, setDraft] = useState<CertificateDraft>(() => {
    const firstDoll = products.find((p) => p.includeCertificate) || products[0];
    return {
      studioName: studioName || 'Willowbrook Nursery',
      serialNumber: generateNextSerialNumber([], studioName),
      dollTitle: firstDoll ? `${firstDoll.title}` : 'Baby Alanna — Artist Edition',
      sculptor: firstDoll ? firstDoll.sculptor : 'Ping Lau',
      specsLine: firstDoll
        ? `${firstDoll.sizeInches} Inches · ${firstDoll.weightLbs} lbs`
        : '25 Inches · 6.5 lbs',
      collectorName: '',
      leaveCollectorBlank: true,
      adoptionDate: formatLocalizedCertificateDate(null, 'en'),
      leaveDateBlank: true,
      artistSignature: 'Clara Westbrook',
      artistRole: 'Master Nursery Artist',
      palette: 'plum-gold',
      paperMode: 'parchment',
      orientation: 'landscape',
      designId: 'royal-crest',
      language: 'en',
      handwrittenSignatureDataUrl: adminSignatureDataUrl || '',
    };
  });

  useEffect(() => {
    if (!studioName) return;
    const prevName = prevStudioNameRef.current;
    const prevPrefix = deriveStoreCertificatePrefix(prevName);
    const nextPrefix = deriveStoreCertificatePrefix(studioName);
    prevStudioNameRef.current = studioName;

    setDraft((prev) => {
      let nextSerial = prev.serialNumber;
      const serialUpper = prev.serialNumber.trim().toUpperCase();
      if (serialUpper.startsWith(`${prevPrefix}-`)) {
        nextSerial = `${nextPrefix}-${prev.serialNumber.slice(prevPrefix.length + 1)}`;
      } else if (serialUpper.startsWith('WBA-') && nextPrefix !== 'WBA') {
        nextSerial = `${nextPrefix}-${prev.serialNumber.slice(4)}`;
      }
      return {
        ...prev,
        studioName,
        serialNumber: nextSerial,
      };
    });
  }, [studioName]);

  useEffect(() => {
    if (!fullscreenOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreenOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreenOpen]);

  const applyOrderToDraft = useCallback(
    (order: Order) => {
      const matchedProduct =
        order.items.length > 0
          ? products.find((p) => p.id === order.items[0].productId)
          : undefined;

      const dollTitle = order.customSpecs
        ? `${order.customSpecs.birthCertificateName || order.customSpecs.baseSculpt} — Custom Commission`
        : order.items[0]?.title || matchedProduct?.title || 'Collector Reborn Edition';

      const sculptor = order.customSpecs
        ? studioName
        : matchedProduct?.sculptor || studioName;

      const specsLine = order.customSpecs
        ? `${order.customSpecs.sizeInches} Inches · ${order.customSpecs.weightLbs} lbs`
        : matchedProduct
        ? `${matchedProduct.sizeInches} Inches · ${matchedProduct.weightLbs} lbs`
        : 'Collector Edition';

      const cleanOrderDigits = order.orderNumber.replace(/[^0-9A-Z]/gi, '').slice(-4) || '0001';
      const orderYear = new Date().getFullYear();
      const storePrefix = deriveStoreCertificatePrefix(studioName);

      setSelectedOrderId(order.id);
      setSelectedProductId(matchedProduct?.id || '');
      setDraft((prev) => ({
        ...prev,
        studioName: studioName || prev.studioName,
        serialNumber: `${storePrefix}-${orderYear}-${cleanOrderDigits}`,
        dollTitle,
        sculptor,
        specsLine,
        collectorName: order.customerName,
        leaveCollectorBlank: false,
        adoptionDate: formatLocalizedCertificateDate(order.createdAt, prev.language),
        leaveDateBlank: false,
      }));
    },
    [products, studioName]
  );

  useEffect(() => {
    if (!prefillOrder) return;
    applyOrderToDraft(prefillOrder);
    onClearPrefillOrder?.();
  }, [prefillOrder, applyOrderToDraft, onClearPrefillOrder]);

  const applyProductToDraft = (productId: string) => {
    setSelectedProductId(productId);
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    setDraft((prev) => ({
      ...prev,
      dollTitle: `${prod.title} — ${prod.editionType}`,
      sculptor: prod.sculptor,
      specsLine: `${prod.sizeInches} Inches · ${prod.weightLbs} lbs`,
    }));
  };

  const handleLanguageChange = (nextLang: CertificateLanguage) => {
    const prevDefaultRole = CERTIFICATE_LANGUAGES[draft.language]?.defaultRole;
    const nextRole = CERTIFICATE_LANGUAGES[nextLang].defaultRole;
    setDraft((prev) => ({
      ...prev,
      language: nextLang,
      artistRole:
        !prev.artistRole.trim() || prev.artistRole === prevDefaultRole
          ? nextRole
          : prev.artistRole,
      adoptionDate: prev.leaveDateBlank
        ? formatLocalizedCertificateDate(null, nextLang)
        : prev.adoptionDate,
    }));
  };

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      if (document.fonts?.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // Proceed
        }
      }
      const sigImg = await loadSignatureHtmlImage(draft.handwrittenSignatureDataUrl);
      loadedSigImgRef.current = sigImg;
      if (cancelled || !canvasRef.current) return;
      drawCertificateToCanvas(canvasRef.current, draft, sigImg);
      try {
        setPreviewDataUrl(canvasRef.current.toDataURL('image/png'));
      } catch {
        // Ignore export error
      }
    };
    render();
    return () => {
      cancelled = true;
    };
  }, [draft]);

  const saveToHistory = useCallback((entryDraft: CertificateDraft) => {
    const newRecord: IssuedCertificateRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAtIso: new Date().toISOString(),
      draft: entryDraft,
    };
    setHistory((prev) => {
      const filtered = prev.filter(
        (item) => item.draft.serialNumber !== entryDraft.serialNumber
      );
      const next = [newRecord, ...filtered].slice(0, 16);
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1800);
  }, []);

  const handleDownloadImage = (format: 'png' | 'jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawCertificateToCanvas(canvas, draft, loadedSigImgRef.current);
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const ext = format === 'png' ? 'png' : 'jpg';
    const dataUrl = canvas.toDataURL(mime, format === 'jpeg' ? 0.96 : undefined);
    const safeSerial = (draft.serialNumber.trim() || 'certificate').replace(
      /[^a-zA-Z0-9_-]/g,
      '-'
    );

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `certificate-${safeSerial}-${draft.language}-${draft.orientation}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    saveToHistory(draft);
    onNotify(
      `Downloaded Certificate ${draft.serialNumber} (${CERTIFICATE_LANGUAGES[draft.language].label} · ${ext.toUpperCase()})`
    );
  };

  const handlePrintCertificate = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawCertificateToCanvas(canvas, draft, loadedSigImgRef.current);
    const dataUrl = canvas.toDataURL('image/png');
    setPreviewDataUrl(dataUrl);
    saveToHistory(draft);

    document.body.classList.add('printing-coa');
    if (draft.orientation === 'portrait') {
      document.body.classList.add('printing-coa-portrait');
    } else {
      document.body.classList.remove('printing-coa-portrait');
    }

    const cleanup = () => {
      document.body.classList.remove('printing-coa');
      document.body.classList.remove('printing-coa-portrait');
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

  const handleTriggerEmail = () => {
    if (!onEmailCertificate) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawCertificateToCanvas(canvas, draft, loadedSigImgRef.current);
    const dataUrl = canvas.toDataURL('image/png');
    const pngBase64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
    const matchedProd = products.find((p) => p.id === selectedProductId);
    const matchedOrder = orders.find((o) => o.id === selectedOrderId);

    saveToHistory(draft);
    onEmailCertificate({
      dollTitle: draft.dollTitle,
      sculptName: matchedProd?.sculptName || draft.dollTitle,
      artist: draft.sculptor,
      editionType: matchedProd?.editionType || 'Collector Edition',
      sizeWeight: draft.specsLine,
      recipientName: draft.leaveCollectorBlank
        ? matchedOrder?.customerName || 'Collector'
        : draft.collectorName || matchedOrder?.customerName || 'Collector',
      recipientEmail: matchedOrder?.customerEmail,
      adoptionDate: draft.leaveDateBlank
        ? formatLocalizedCertificateDate(null, draft.language)
        : draft.adoptionDate,
      serialNumber: draft.serialNumber,
      productId: matchedProd?.id,
      price: matchedProd?.price,
      orderNumber: matchedOrder?.orderNumber,
      language: draft.language,
      designId: draft.designId,
      orientation: draft.orientation,
      pngBase64,
      dataUrl,
    });
  };

  const handleGenerateSerial = () => {
    const existingSerials = [
      draft.serialNumber,
      ...history.map((h) => h.draft.serialNumber),
    ];
    setDraft((prev) => ({
      ...prev,
      serialNumber: generateNextSerialNumber(existingSerials, studioName || prev.studioName),
    }));
  };

  const removeHistoryItem = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const dollOptions = useMemo(
    () => [...products].sort((a, b) => a.title.localeCompare(b.title)),
    [products]
  );

  const dimsLabel = draft.orientation === 'portrait' ? '1500 × 2000 Portrait' : '2000 × 1500 Landscape';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 5 Columns: Generator Form Controls */}
        <div className="lg:col-span-5 bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="border-b border-[#E6D9D5] pb-4">
            <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A] mb-1">
              Admin Provenance Studio
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#23141D]">
              Numbered Certificate Generator
            </h2>
            <p className="text-xs text-[#6E5863] mt-1 leading-relaxed">
              Generate high-resolution numbered Certificates of Authenticity in 8 languages,
              landscape or portrait, across 4 ornamental designs—then inspect full screen, print,
              download, or send directly via email.
            </p>
          </div>

          {/* Quick Auto-Fill from Catalog or Orders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-[#E6D9D5]">
            <div>
              <label className="block text-xs font-medium text-[#23141D] mb-1">
                Auto-Fill From Doll
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => applyProductToDraft(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
              >
                <option value="">Select a doll listing...</option>
                {dollOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.sizeInches}&quot;)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#23141D] mb-1">
                Auto-Fill From Order
              </label>
              <select
                value={selectedOrderId}
                onChange={(e) => {
                  const found = orders.find((o) => o.id === e.target.value);
                  if (found) applyOrderToDraft(found);
                }}
                className="w-full px-3 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
              >
                <option value="">Select an order...</option>
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} — {o.customerName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Language, Orientation & Certificate Design */}
          <div className="space-y-4 pb-4 border-b border-[#E6D9D5]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#23141D] mb-1 inline-flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-[#B88B4A]" />
                  Certificate Language
                </label>
                <select
                  value={draft.language}
                  onChange={(e) => handleLanguageChange(e.target.value as CertificateLanguage)}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                >
                  {(Object.keys(CERTIFICATE_LANGUAGES) as CertificateLanguage[]).map((code) => (
                    <option key={code} value={code}>
                      {CERTIFICATE_LANGUAGES[code].label} ({code.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#23141D] mb-1">
                  Orientation
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, orientation: 'landscape' })}
                    className={`py-2 px-2 rounded-lg border text-[11px] font-medium inline-flex items-center justify-center gap-1 ${
                      draft.orientation === 'landscape'
                        ? 'border-[#5E2347] bg-[#FAF3F5] text-[#5E2347]'
                        : 'border-[#E6D9D5] bg-white text-[#5A4651]'
                    }`}
                  >
                    <RectangleHorizontal className="w-3.5 h-3.5" />
                    Landscape
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, orientation: 'portrait' })}
                    className={`py-2 px-2 rounded-lg border text-[11px] font-medium inline-flex items-center justify-center gap-1 ${
                      draft.orientation === 'portrait'
                        ? 'border-[#5E2347] bg-[#FAF3F5] text-[#5E2347]'
                        : 'border-[#E6D9D5] bg-white text-[#5A4651]'
                    }`}
                  >
                    <RectangleVertical className="w-3.5 h-3.5" />
                    Portrait
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                Ornamental Certificate Design
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(Object.keys(CERTIFICATE_DESIGNS) as CertificateDesignId[]).map((designKey) => (
                  <button
                    key={designKey}
                    type="button"
                    onClick={() => setDraft({ ...draft, designId: designKey })}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      draft.designId === designKey
                        ? 'border-[#5E2347] bg-[#FAF3F5] text-[#5E2347]'
                        : 'border-[#E6D9D5] bg-white text-[#5A4651] hover:text-[#23141D]'
                    }`}
                  >
                    <p className="text-xs font-semibold leading-tight">
                      {CERTIFICATE_DESIGNS[designKey].name}
                    </p>
                    <p className="text-[10px] text-[#6E5863] mt-0.5 line-clamp-1">
                      {CERTIFICATE_DESIGNS[designKey].subtitle}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Core Certificate Fields */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <label className="block text-xs font-medium text-[#23141D]">
                    Certificate Store Name
                  </label>
                  <span className="text-[10px] text-[#9E7334] font-medium">Auto-synced</span>
                </div>
                <input
                  type="text"
                  maxLength={80}
                  value={draft.studioName}
                  onChange={(e) => setDraft({ ...draft, studioName: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-[#23141D]">
                    Certificate Serial #
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateSerial}
                    className="text-[11px] font-medium text-[#5E2347] hover:underline inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    New Number
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={32}
                  value={draft.serialNumber}
                  onChange={(e) => setDraft({ ...draft, serialNumber: e.target.value })}
                  placeholder="WBA-2026-0894"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#23141D] mb-1">
                  Sculpt / Doll Edition
                </label>
                <input
                  type="text"
                  maxLength={90}
                  value={draft.dollTitle}
                  onChange={(e) => setDraft({ ...draft, dollTitle: e.target.value })}
                  placeholder="Baby Alanna — Artist Edition"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#23141D] mb-1">
                  Sculptor / Artist Credit
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={draft.sculptor}
                  onChange={(e) => setDraft({ ...draft, sculptor: e.target.value })}
                  placeholder="Ping Lau"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#23141D] mb-1">
                Weight &amp; Length Line
              </label>
              <input
                type="text"
                maxLength={80}
                value={draft.specsLine}
                onChange={(e) => setDraft({ ...draft, specsLine: e.target.value })}
                placeholder="25 Inches · 6.5 lbs"
                className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-medium text-[#23141D]">
                    Collector Name
                  </label>
                  <label className="inline-flex items-center gap-1 text-[11px] text-[#6E5863] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.leaveCollectorBlank}
                      onChange={(e) =>
                        setDraft({ ...draft, leaveCollectorBlank: e.target.checked })
                      }
                      className="w-3.5 h-3.5 accent-[#5E2347]"
                    />
                    Blank line
                  </label>
                </div>
                <input
                  type="text"
                  maxLength={60}
                  disabled={draft.leaveCollectorBlank}
                  value={draft.collectorName}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      collectorName: e.target.value,
                      leaveCollectorBlank: false,
                    })
                  }
                  placeholder="e.g. Clara Bennett"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347] disabled:bg-[#FAF7F5] disabled:text-[#8C6D79]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-medium text-[#23141D]">
                    Adoption Date
                  </label>
                  <label className="inline-flex items-center gap-1 text-[11px] text-[#6E5863] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.leaveDateBlank}
                      onChange={(e) =>
                        setDraft({ ...draft, leaveDateBlank: e.target.checked })
                      }
                      className="w-3.5 h-3.5 accent-[#5E2347]"
                    />
                    Blank line
                  </label>
                </div>
                <input
                  type="text"
                  maxLength={40}
                  disabled={draft.leaveDateBlank}
                  value={draft.adoptionDate}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      adoptionDate: e.target.value,
                      leaveDateBlank: false,
                    })
                  }
                  placeholder="December 14, 2026"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347] disabled:bg-[#FAF7F5] disabled:text-[#8C6D79]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#23141D] mb-1">
                  Artist Signature Name (Text Fallback)
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={draft.artistSignature}
                  onChange={(e) => setDraft({ ...draft, artistSignature: e.target.value })}
                  placeholder="Optional typed signature"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#23141D] mb-1">
                  Signature Title
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={draft.artistRole}
                  onChange={(e) => setDraft({ ...draft, artistRole: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[#E6D9D5]">
              <SignaturePad
                label="Certificate Signature Pad"
                helperText="Draw your handwritten signature onto the certificate. Click Clear & Re-Sign anytime."
                compact
                value={draft.handwrittenSignatureDataUrl || ''}
                hasDefaultSignature={Boolean(adminSignatureDataUrl)}
                onApplyDefault={() => {
                  if (!adminSignatureDataUrl) return;
                  setDraft((prev) => ({
                    ...prev,
                    handwrittenSignatureDataUrl: adminSignatureDataUrl,
                  }));
                }}
                onChange={(sigDataUrl) => {
                  setDraft((prev) => ({
                    ...prev,
                    handwrittenSignatureDataUrl: sigDataUrl,
                  }));
                  onAdminSignatureChange?.(sigDataUrl);
                }}
              />
            </div>
          </div>

          {/* Finish Palette & Paper Background */}
          <div className="pt-4 border-t border-[#E6D9D5] space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                Border &amp; Ribbon Finish
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(Object.keys(PALETTES) as CertificatePaletteId[]).map((pid) => (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => setDraft({ ...draft, palette: pid })}
                    className={`px-2.5 py-2 rounded-lg border text-left text-[11px] font-medium transition-colors flex items-center gap-2 ${
                      draft.palette === pid
                        ? 'border-[#5E2347] bg-[#FAF3F5] text-[#5E2347]'
                        : 'border-[#E6D9D5] bg-white text-[#5A4651] hover:text-[#23141D]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                      style={{ backgroundColor: PALETTES[pid].primary }}
                    />
                    <span className="truncate">{PALETTES[pid].label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                Paper Surface Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, paperMode: 'parchment' })}
                  className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors ${
                    draft.paperMode === 'parchment'
                      ? 'border-[#5E2347] bg-[#FAF3F5] text-[#5E2347]'
                      : 'border-[#E6D9D5] bg-white text-[#5A4651]'
                  }`}
                >
                  Ivory Cotton Parchment
                </button>
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, paperMode: 'clean-white' })}
                  className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors ${
                    draft.paperMode === 'clean-white'
                      ? 'border-[#5E2347] bg-[#FAF3F5] text-[#5E2347]'
                      : 'border-[#E6D9D5] bg-white text-[#5A4651]'
                  }`}
                >
                  Clean White Cardstock
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right 7 Columns: Live High-Res Preview + Fullscreen, Email, Print & Download */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A]">
                  {dimsLabel} · {CERTIFICATE_LANGUAGES[draft.language].label}
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#23141D]">
                  Live Certificate Preview ·{' '}
                  <span className="font-mono text-base text-[#5E2347]">
                    {CERTIFICATE_LANGUAGES[draft.language].serialPrefix} {draft.serialNumber}
                  </span>
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFullscreenOpen(true)}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#FAF7F5] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#5E2347]" />
                  Full Screen
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadImage('png')}
                  className="btn-shine px-3.5 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-[#E7C896]" />
                  Download PNG
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadImage('jpeg')}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#FAF7F5] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FileImage className="w-3.5 h-3.5 text-[#B88B4A]" />
                  JPG
                </button>
                <button
                  type="button"
                  onClick={handlePrintCertificate}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-[#5E2347] bg-[#FAF3F5] text-[#5E2347] hover:bg-[#F4ECE9] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                {onEmailCertificate && (
                  <button
                    type="button"
                    onClick={handleTriggerEmail}
                    className="px-3 py-2 rounded-lg text-xs font-medium border border-[#B88B4A] bg-[#FAF7F5] text-[#5E2347] hover:bg-[#F4ECE9] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#B88B4A]" />
                    Email Certificate
                  </button>
                )}
              </div>
            </div>

            <div
              onClick={() => setFullscreenOpen(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFullscreenOpen(true);
                }
              }}
              aria-label="Open Certificate in Full Screen View"
              className="bg-[#F4ECE9] border border-[#E6D9D5] rounded-xl p-3 sm:p-4 cursor-zoom-in group relative"
            >
              <canvas
                ref={canvasRef}
                aria-label={`Certificate of Authenticity ${draft.serialNumber}`}
                className={`block mx-auto rounded-lg shadow-md border border-[#E6D9D5] bg-white ${
                  draft.orientation === 'portrait'
                    ? 'max-h-[640px] w-auto max-w-full'
                    : 'w-full h-auto'
                }`}
              />
              <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-5 right-5 px-2.5 py-1 rounded-md bg-[#23141D]/85 text-white text-[11px] font-medium inline-flex items-center gap-1 pointer-events-none">
                <Maximize2 className="w-3 h-3" />
                Click for full-screen inspection
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E5863]">
              <span>
                Tip: Switch languages, portrait/landscape, or ornamental designs anytime—downloaded
                files include the selected language code and orientation.
              </span>
              {savedFeedback && (
                <span className="inline-flex items-center gap-1 font-medium text-[#5E2347]">
                  <Check className="w-3.5 h-3.5" />
                  Logged to recent history
                </span>
              )}
            </div>
          </div>

          {/* Recent Generated Certificates Registry */}
          <div className="bg-white border border-[#E6D9D5] rounded-2xl p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#B88B4A]" />
                <h3 className="font-display text-lg font-semibold text-[#23141D]">
                  Recently Generated Certificates ({history.length})
                </h3>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    try {
                      localStorage.removeItem(HISTORY_STORAGE_KEY);
                    } catch {
                      // Ignore
                    }
                  }}
                  className="text-xs text-[#9B3B4E] hover:underline"
                >
                  Clear Log
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-[#6E5863] py-4 text-center bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl">
                Downloaded, printed, or emailed certificates appear here so you can reload,
                translate, or avoid reusing serial numbers.
              </p>
            ) : (
              <div className="divide-y divide-[#E6D9D5] border border-[#E6D9D5] rounded-xl overflow-hidden">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="px-4 py-2.5 bg-white hover:bg-[#FAF7F5] flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Award className="w-3.5 h-3.5 text-[#B88B4A] shrink-0" />
                        <span className="font-mono font-semibold text-[#5E2347] tabular-nums">
                          {item.draft.serialNumber}
                        </span>
                        <span className="text-[#23141D] font-medium truncate">
                          {item.draft.dollTitle}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6E5863] pl-5.5 truncate">
                        {CERTIFICATE_DESIGNS[item.draft.designId || 'royal-crest']?.name} ·{' '}
                        {CERTIFICATE_LANGUAGES[item.draft.language || 'en']?.label} ·{' '}
                        {item.draft.orientation || 'landscape'} ·{' '}
                        {item.draft.leaveCollectorBlank
                          ? 'Collector blank'
                          : item.draft.collectorName}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setDraft({
                            ...item.draft,
                            studioName: studioName || item.draft.studioName,
                            orientation: item.draft.orientation || 'landscape',
                            designId: item.draft.designId || 'royal-crest',
                            language: item.draft.language || 'en',
                          });
                          onNotify(`Loaded Certificate ${item.draft.serialNumber} into editor`);
                        }}
                        className="px-2.5 py-1 rounded-md border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#F4ECE9] font-medium"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => removeHistoryItem(item.id)}
                        aria-label={`Remove certificate ${item.draft.serialNumber} from log`}
                        className="p-1.5 rounded-md border border-[#E6D9D5] bg-white text-[#9B3B4E] hover:bg-[#FAF3F5]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* In-Site Fullscreen Inspection Overlay */}
      {fullscreenOpen && previewDataUrl && (
        <div
          className="fixed inset-0 z-50 bg-[#1B1017]/95 backdrop-blur-sm flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label={`Full Screen Certificate Preview ${draft.serialNumber}`}
        >
          <div className="border-b border-white/10 bg-[#23141D]/95 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Award className="w-5 h-5 text-[#E7C896] shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold text-white truncate">
                  {draft.dollTitle}
                </p>
                <p className="text-[11px] font-mono text-[#E7C896]">
                  {CERTIFICATE_LANGUAGES[draft.language].serialPrefix} {draft.serialNumber} ·{' '}
                  {dimsLabel}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Certificate Language"
                value={draft.language}
                onChange={(e) => handleLanguageChange(e.target.value as CertificateLanguage)}
                className="px-2.5 py-1.5 rounded-lg bg-[#381128] border border-white/20 text-xs text-white focus:outline-none"
              >
                {(Object.keys(CERTIFICATE_LANGUAGES) as CertificateLanguage[]).map((code) => (
                  <option key={code} value={code}>
                    {CERTIFICATE_LANGUAGES[code].label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    orientation: prev.orientation === 'landscape' ? 'portrait' : 'landscape',
                  }))
                }
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white inline-flex items-center gap-1.5"
              >
                {draft.orientation === 'landscape' ? (
                  <RectangleVertical className="w-3.5 h-3.5 text-[#E7C896]" />
                ) : (
                  <RectangleHorizontal className="w-3.5 h-3.5 text-[#E7C896]" />
                )}
                {draft.orientation === 'landscape' ? 'Switch Portrait' : 'Switch Landscape'}
              </button>

              <button
                type="button"
                onClick={() => handleDownloadImage('png')}
                className="px-3 py-1.5 rounded-lg bg-[#5E2347] hover:bg-[#7A335F] text-xs font-medium text-white inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[#E7C896]" />
                PNG
              </button>

              <button
                type="button"
                onClick={() => handleDownloadImage('jpeg')}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white inline-flex items-center gap-1.5"
              >
                <FileImage className="w-3.5 h-3.5 text-[#E7C896]" />
                JPG
              </button>

              <button
                type="button"
                onClick={handlePrintCertificate}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5 text-[#E7C896]" />
                Print
              </button>

              {onEmailCertificate && (
                <button
                  type="button"
                  onClick={() => {
                    setFullscreenOpen(false);
                    handleTriggerEmail();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#B88B4A] hover:bg-[#9E7334] text-xs font-medium text-[#1F1319] inline-flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Email Certificate
                </button>
              )}

              <button
                type="button"
                onClick={() => setFullscreenOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-white/25 text-xs font-medium text-white hover:bg-white/10 inline-flex items-center gap-1"
              >
                <X className="w-4 h-4" />
                Close (Esc)
              </button>
            </div>
          </div>

          <div
            className="flex-1 overflow-auto p-4 sm:p-8 flex items-center justify-center"
            onClick={(e) => {
              if (e.target === e.currentTarget) setFullscreenOpen(false);
            }}
          >
            <img
              src={previewDataUrl}
              alt={`Full screen Certificate ${draft.serialNumber}`}
              className="max-h-[calc(100vh-6.5rem)] max-w-full w-auto h-auto rounded-lg shadow-2xl border border-white/15 bg-white object-contain"
            />
          </div>
        </div>
      )}

      {/* Print-Only Sheet (Hidden on screen, revealed via @media print) */}
      {previewDataUrl && (
        <div className="coa-print-sheet" aria-hidden="true">
          <img
            src={previewDataUrl}
            alt={`Certificate of Authenticity ${draft.serialNumber}`}
            referrerPolicy="no-referrer"
          />
        </div>
      )}
    </div>
  );
};
