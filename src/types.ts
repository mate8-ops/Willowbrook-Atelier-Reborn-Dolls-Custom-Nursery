import { Timestamp } from 'firebase/firestore';

export type ProductCategory =
  | 'Toddler Dolls'
  | 'Newborn & Infant'
  | 'Full-Body Silicone'
  | 'Limited Editions'
  | 'Play-Grade Vinyl'
  | 'Clothing & Accessories';

export type EditionType =
  | 'Artist Edition'
  | 'Limited Run'
  | 'Collector Masterpiece'
  | 'Open Edition';

export interface Product {
  id: string;
  title: string;
  sculptName: string;
  sculptor: string;
  category: ProductCategory;
  price: number;
  sizeInches: number;
  weightLbs: number;
  material: string;
  hairType: string;
  eyeColor: string;
  skinTone: string;
  description: string;
  images: string[];
  stock: number;
  editionType: EditionType;
  featured: boolean;
  includeCertificate: boolean;
  active?: boolean;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type UserRole = 'customer' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  phone: string;
  shippingAddress: string;
  notes: string;
  ordersCount: number;
  totalSpent: number;
  apiAccessEnabled?: boolean;
  apiKeyPrefix?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type OrderStatus =
  | 'Pending Review'
  | 'Confirmed'
  | 'Sculpting & Painting'
  | 'Rooting & Weighting'
  | 'Quality Check'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItem {
  productId: string;
  title: string;
  sculptName: string;
  price: number;
  quantity: number;
  image: string;
  isCustom: boolean;
}

export interface CustomDollSpecs {
  baseSculpt: string;
  sizeInches: number;
  weightLbs: number;
  material: string;
  skinTone: string;
  hairColor: string;
  hairStyle: string;
  eyeColor: string;
  expression: string;
  outfitStyle: string;
  birthCertificateName: string;
  magneticPacifier: boolean;
  artistNotes: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  orderType: 'standard' | 'custom';
  status: OrderStatus;
  items: OrderItem[];
  customSpecs?: CustomDollSpecs;
  subtotal: number;
  discountApplied?: number;
  discountCode?: string;
  shippingCost: number;
  totalAmount: number;
  trackingNumber: string;
  adminNotes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface ContactSettings {
  studioName: string;
  email: string;
  phone: string;
  address: string;
  hours: string;
  responseNotice: string;
  supportHighlight: string;
  updatedBy?: string;
  updatedAt?: Timestamp;
}

export type ReviewTargetType = 'product' | 'store';
export type ReviewSentiment = 'positive' | 'negative';
export type ReviewSource = 'customer' | 'admin-generated';
export type ReviewStatus = 'published' | 'hidden';

export interface Review {
  id: string;
  targetType: ReviewTargetType;
  productId: string;
  productTitle: string;
  reviewerName: string;
  country?: string;
  rating: number;
  sentiment: ReviewSentiment;
  topic: string;
  title: string;
  comment: string;
  source: ReviewSource;
  verifiedPurchase: boolean;
  status: ReviewStatus;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface GeneratedReviewDraft {
  draftId: string;
  selected: boolean;
  targetType: ReviewTargetType;
  productId: string;
  productTitle: string;
  reviewerName: string;
  country: string;
  rating: number;
  sentiment: ReviewSentiment;
  topic: string;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
}

export interface SearchedProductCandidate {
  candidateId: string;
  selected: boolean;
  sourceHandle: string;
  title: string;
  sculptName: string;
  sculptor: string;
  category: ProductCategory;
  price: number;
  sizeInches: number;
  weightLbs: number;
  material: string;
  hairType: string;
  eyeColor: string;
  skinTone: string;
  description: string;
  images: string[];
  stock: number;
  editionType: EditionType;
  featured: boolean;
  includeCertificate: boolean;
}

export interface AdoptionRecord {
  id: string;
  productId?: string;
  price?: number;
  dollTitle: string;
  sculptName: string;
  artist: string;
  category: ProductCategory | 'Custom Commission';
  editionType: EditionType | 'Bespoke Commission';
  collectorName: string;
  country: string;
  coaNumber: string;
  image: string;
  sampleImages?: string[];
  adoptedAtIso: string;
  adoptedAtLabel: string;
  storyNote: string;
  createdBy: string;
  createdAt?: Timestamp;
}

export type DiscountScope = 'general' | 'cart-users' | 'selected-users' | 'all-users';
export type DiscountType = 'percent' | 'fixed';

export interface DiscountRule {
  id: string;
  title: string;
  code: string;
  scope: DiscountScope;
  discountType: DiscountType;
  value: number;
  minSubtotal: number;
  targetUserIds: string[];
  active: boolean;
  description: string;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SyncedUserCart {
  userId: string;
  userEmail: string;
  userName: string;
  itemCount: number;
  subtotal: number;
  itemTitles: string[];
  updatedAt?: Timestamp;
}

export type EmailEventType =
  | 'cart-add'
  | 'custom-doll'
  | 'adopt-doll'
  | 'accessories-purchase'
  | 'discount'
  | 'certificate-receipt'
  | 'external-message'
  | 'newsletter';

export interface EmailDesignSettings {
  brandTagline: string;
  greetingPrefix: string;
  signatureLine: string;
  footerNotice: string;
  noreplyEmail?: string;
  noreplyName?: string;
  replyToEmail?: string;
  autoSendCartAdd: boolean;
  autoSendCustomDoll: boolean;
  autoSendAdoptDoll: boolean;
  autoSendAccessories: boolean;
  autoSendDiscount: boolean;
  updatedBy?: string;
  updatedAt?: Timestamp;
}

export interface DispatchedEmail {
  id: string;
  userId: string;
  recipientEmail: string;
  recipientName: string;
  eventType: EmailEventType;
  subject: string;
  previewText: string;
  htmlBody: string;
  deliveryProvider: string;
  createdAtLabel: string;
  createdAt?: Timestamp;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  name: string;
  status: 'subscribed' | 'unsubscribed';
  source: string;
  createdAtLabel: string;
  createdAt?: Timestamp;
}

export interface PurchaseReceiptItem {
  productId: string;
  title: string;
  sculptName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  image: string;
  storeLinked: boolean;
  isCustom?: boolean;
}

export interface PurchaseReceiptData {
  receiptNumber: string;
  orderNumber: string;
  issuedAtLabel: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress: string;
  status: string;
  orderType: 'standard' | 'custom' | 'store-product';
  items: PurchaseReceiptItem[];
  subtotal: number;
  discountApplied: number;
  discountCode?: string;
  shippingCost: number;
  totalAmount: number;
  certificateNumber?: string;
  notes?: string;
  signatureDataUrl?: string;
  signedByLabel?: string;
}

export interface IntegrationSettings {
  webhookEnabled: boolean;
  webhookSecretPrefix: string;
  webhookUrlMasked: string;
  webhookUrlFull?: string;
  outboundWebhookUrl: string;
  lastTriggeredAt?: string;
}

export type WatermarkStyle =
  | 'diagonal-tiled'
  | 'center-stamp'
  | 'corner-badge'
  | 'bottom-ribbon'
  | 'crosshatch-seal';

export type WatermarkPosition =
  | 'center'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left';

export type WatermarkTone = 'light' | 'dark' | 'plum' | 'gold';

export type WatermarkSize = 'sm' | 'md' | 'lg';

export interface WatermarkSettings {
  enabled: boolean;
  text: string;
  subtext: string;
  style: WatermarkStyle;
  position: WatermarkPosition;
  tone: WatermarkTone;
  size: WatermarkSize;
  opacity: number;
  rotation: number;
  updatedBy?: string;
  updatedAt?: Timestamp;
}

