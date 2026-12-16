import React, { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  ArrowLeft,
  ArrowRight,
  Users,
  ShoppingBag,
  Package,
  RefreshCw,
  Shield,
  Star,
  Sparkles,
  Mail,
  Check,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  Webhook,
  Code2,
  Send,
  Power,
  Stamp,
  Award,
  Receipt,
  Newspaper,
} from 'lucide-react';
import {
  AdoptionRecord,
  ContactSettings,
  DispatchedEmail,
  EditionType,
  EmailDesignSettings,
  EmailEventType,
  GeneratedReviewDraft,
  IntegrationSettings,
  NewsletterSubscriber,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  Review,
  ReviewSentiment,
  ReviewTargetType,
  SearchedProductCandidate,
  SyncedUserCart,
  UserProfile,
  WatermarkPosition,
  WatermarkSize,
  WatermarkStyle,
  WatermarkTone,
} from '../types';
import { compressImageFile, formatCurrency } from '../utils/imageHelpers';
import { STUDIO_ASSETS } from '../data/seedDolls';
import {
  REVIEW_COUNTRIES,
  REVIEW_TOPICS,
  generateBatchReviews,
} from '../data/reviewTemplates';
import { DEFAULT_EMAIL_DESIGN, buildBrandedEmailHtml } from '../utils/emailTemplates';
import {
  buildReceiptFromOrder,
  buildReceiptFromProduct,
  buildReceiptSummaryHtml,
} from '../utils/receiptHelpers';
import { ResilientImage } from './ResilientImage';
import { StarRatingRow } from './ReviewsSection';
import {
  DEFAULT_WATERMARK_SETTINGS,
  WatermarkConfig,
  WatermarkOverlay,
  normalizeWatermarkSettings,
} from './WatermarkOverlay';
import {
  CERTIFICATE_LANGUAGES,
  CertificateLanguage,
  CertificateStudio,
  EmailCertificatePayload,
  deriveStoreCertificatePrefix,
  formatLocalizedCertificateDate,
  renderCertificateToDataUrl,
} from './CertificateStudio';

interface AdminDashboardProps {
  products: Product[];
  orders: Order[];
  users: UserProfile[];
  reviews: Review[];
  carts: SyncedUserCart[];
  emailDesign: Omit<EmailDesignSettings, 'updatedBy' | 'updatedAt'>;
  dispatchedEmails: DispatchedEmail[];
  contactSettings: ContactSettings;
  isBootstrappedOwner: boolean;
  adminEmail: string;
  hasPasswordProvider: boolean;
  onChangeAdminPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onCreateProduct: (
    data: Omit<Product, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateProduct: (
    productId: string,
    data: Omit<Product, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onToggleProductActive: (productId: string, nextActive: boolean) => Promise<void>;
  onDuplicateProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onRestoreSeedCatalog: () => Promise<void>;
  onUpdateOrder: (
    orderId: string,
    updates: { status: OrderStatus; trackingNumber: string; adminNotes: string }
  ) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onUpdateUserAdmin: (
    userId: string,
    updates: { role?: 'customer' | 'admin'; notes?: string }
  ) => Promise<void>;
  onToggleUserApiAccess: (user: UserProfile, enabled: boolean) => Promise<void>;
  googleSignInEnabled: boolean;
  onToggleGoogleSignIn: (enabled: boolean) => Promise<void>;
  onSaveContactSettings: (
    settings: Omit<ContactSettings, 'updatedBy' | 'updatedAt'>
  ) => Promise<void>;
  onPublishGeneratedReviews: (drafts: GeneratedReviewDraft[]) => Promise<void>;
  onSyncDefaultReviews: () => Promise<void>;
  onUpdateReviewAdmin: (
    reviewId: string,
    updates: Partial<
      Pick<
        Review,
        | 'reviewerName'
        | 'country'
        | 'rating'
        | 'topic'
        | 'title'
        | 'comment'
        | 'status'
        | 'sentiment'
        | 'verifiedPurchase'
      >
    >
  ) => Promise<void>;
  onDeleteReviewAdmin: (reviewId: string) => Promise<void>;
  onApproveSearchedProducts: (candidates: SearchedProductCandidate[]) => Promise<void>;
  onSaveEmailDesign: (
    design: Omit<EmailDesignSettings, 'updatedBy' | 'updatedAt'>
  ) => Promise<void>;
  adoptionHistory: AdoptionRecord[];
  newsletterSubscribers: NewsletterSubscriber[];
  onOpenReceipt: (order: Order) => void;
  onSendBulkAdminEmail: (payload: {
    eventType: EmailEventType;
    recipients: Array<{ email: string; name: string; userId: string }>;
    subject: string;
    previewText: string;
    htmlBody: string;
    fromName: string;
    fromEmail: string;
    replyTo?: string;
    attachments?: Array<{ filename: string; contentBase64: string }>;
  }) => Promise<{ sentCount: number; provider: string; senderAddress: string }>;
  onDeleteNewsletterSubscriber: (subscriberId: string) => Promise<void>;
  onToggleNewsletterSubscriber: (subscriber: NewsletterSubscriber) => Promise<void>;
  watermarkSettings: WatermarkConfig;
  onSaveWatermarkSettings: (settings: WatermarkConfig) => Promise<void>;
  adminSignatureDataUrl?: string;
  onAdminSignatureChange?: (dataUrl: string) => void;
  getIdToken: () => Promise<string>;
  onExitAdmin: () => void;
}

const CATEGORIES: ProductCategory[] = [
  'Toddler Dolls',
  'Newborn & Infant',
  'Full-Body Silicone',
  'Limited Editions',
  'Play-Grade Vinyl',
  'Clothing & Accessories',
];

const EDITIONS: EditionType[] = [
  'Artist Edition',
  'Limited Run',
  'Collector Masterpiece',
  'Open Edition',
];

const ORDER_STATUSES: OrderStatus[] = [
  'Pending Review',
  'Confirmed',
  'Sculpting & Painting',
  'Rooting & Weighting',
  'Quality Check',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const EMPTY_FORM: Omit<Product, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'> = {
  title: '',
  sculptName: '',
  sculptor: '',
  category: 'Toddler Dolls',
  price: 495,
  sizeInches: 26,
  weightLbs: 6.5,
  material: 'Silicone-Vinyl & Doe Suede Body',
  hairType: 'Micro-Rooted Mohair',
  eyeColor: 'German Lauscha Blue-Gray Glass',
  skinTone: 'Fair Rosy Mottled',
  description: '',
  images: [STUDIO_ASSETS.alanna1],
  stock: 5,
  editionType: 'Artist Edition',
  featured: false,
  includeCertificate: true,
  active: true,
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  products,
  orders,
  users,
  reviews,
  carts,
  emailDesign,
  dispatchedEmails,
  contactSettings,
  isBootstrappedOwner,
  adminEmail,
  hasPasswordProvider,
  onChangeAdminPassword,
  onCreateProduct,
  onUpdateProduct,
  onToggleProductActive,
  onDuplicateProduct,
  onDeleteProduct,
  onRestoreSeedCatalog,
  onUpdateOrder,
  onDeleteOrder,
  onUpdateUserAdmin,
  onToggleUserApiAccess,
  googleSignInEnabled,
  onToggleGoogleSignIn,
  onSaveContactSettings,
  onPublishGeneratedReviews,
  onSyncDefaultReviews,
  onUpdateReviewAdmin,
  onDeleteReviewAdmin,
  onApproveSearchedProducts,
  onSaveEmailDesign,
  adoptionHistory,
  newsletterSubscribers,
  onOpenReceipt,
  onSendBulkAdminEmail,
  onDeleteNewsletterSubscriber,
  onToggleNewsletterSubscriber,
  watermarkSettings,
  onSaveWatermarkSettings,
  adminSignatureDataUrl,
  onAdminSignatureChange,
  getIdToken,
  onExitAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<
    | 'products'
    | 'orders'
    | 'users'
    | 'carts'
    | 'reviews'
    | 'emails'
    | 'integrations'
    | 'watermark'
    | 'certificates'
    | 'contact'
    | 'settings'
  >('products');
  const [prefillCertificateOrder, setPrefillCertificateOrder] = useState<Order | null>(null);
  const [togglingGoogleAuth, setTogglingGoogleAuth] = useState(false);
  const [adminCurrentPassword, setAdminCurrentPassword] = useState('');
  const [adminNewPassword, setAdminNewPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [showAdminPasswords, setShowAdminPasswords] = useState(false);
  const [savingAdminPassword, setSavingAdminPassword] = useState(false);
  const [adminPwdError, setAdminPwdError] = useState('');
  const [adminPwdSuccess, setAdminPwdSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [orderTypeFilter, setOrderTypeFilter] = useState<'all' | 'standard' | 'custom'>('all');

  // Product Editor Modal State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  // Order Inspector State
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderStatusDraft, setOrderStatusDraft] = useState<OrderStatus>('Pending Review');
  const [orderTrackingDraft, setOrderTrackingDraft] = useState('');
  const [orderNotesDraft, setOrderNotesDraft] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  // User Inspector State
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [userNotesDraft, setUserNotesDraft] = useState('');
  const [savingUser, setSavingUser] = useState(false);
  const [togglingApiUid, setTogglingApiUid] = useState<string | null>(null);

  // Contact Settings Editor State
  const [contactDraft, setContactDraft] = useState<Omit<ContactSettings, 'updatedBy' | 'updatedAt'>>({
    studioName: contactSettings.studioName,
    email: contactSettings.email,
    phone: contactSettings.phone,
    address: contactSettings.address,
    hours: contactSettings.hours,
    responseNotice: contactSettings.responseNotice,
    supportHighlight: contactSettings.supportHighlight,
  });
  const [savingContact, setSavingContact] = useState(false);

  useEffect(() => {
    setContactDraft({
      studioName: contactSettings.studioName,
      email: contactSettings.email,
      phone: contactSettings.phone,
      address: contactSettings.address,
      hours: contactSettings.hours,
      responseNotice: contactSettings.responseNotice,
      supportHighlight: contactSettings.supportHighlight,
    });
  }, [contactSettings]);

  // Batch Review Generator & Pop-Up Modal State
  const [genTargetType, setGenTargetType] = useState<ReviewTargetType>('store');
  const [genProductId, setGenProductId] = useState<string>('mix');
  const [genSentiment, setGenSentiment] = useState<ReviewSentiment>('positive');
  const [genTopic, setGenTopic] = useState<string>(REVIEW_TOPICS[0]);
  const [genCount, setGenCount] = useState<number>(5);
  const [draftModalOpen, setDraftModalOpen] = useState(false);
  const [generatedDrafts, setGeneratedDrafts] = useState<GeneratedReviewDraft[]>([]);
  const [publishingDrafts, setPublishingDrafts] = useState(false);
  const [syncingReviews, setSyncingReviews] = useState(false);

  // Existing Reviews Filter & Edit Modal State
  const [reviewFilter, setReviewFilter] = useState<'all' | 'store' | 'product' | 'positive' | 'negative'>('all');
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [editRevName, setEditRevName] = useState('');
  const [editRevCountry, setEditRevCountry] = useState('United States');
  const [editRevRating, setEditRevRating] = useState(5);
  const [editRevTopic, setEditRevTopic] = useState('');
  const [editRevTitle, setEditRevTitle] = useState('');
  const [editRevComment, setEditRevComment] = useState('');
  const [savingReviewEdit, setSavingReviewEdit] = useState(false);

  // Branded Email Studio, Composer & Outbox State
  const [emailDesignDraft, setEmailDesignDraft] = useState<
    Omit<EmailDesignSettings, 'updatedBy' | 'updatedAt'>
  >({
    ...DEFAULT_EMAIL_DESIGN,
    ...(emailDesign || {}),
  });
  const [savingEmailDesign, setSavingEmailDesign] = useState(false);
  const [previewEventType, setPreviewEventType] = useState<EmailEventType>('adopt-doll');
  const [inspectedOutboxEmail, setInspectedOutboxEmail] = useState<DispatchedEmail | null>(null);

  // Admin Multi-Recipient Email, COA/Receipt & Newsletter Composer State
  const [composerMode, setComposerMode] = useState<
    'certificate-receipt' | 'external-message' | 'newsletter'
  >('certificate-receipt');
  const [selectedRecipientUids, setSelectedRecipientUids] = useState<string[]>([]);
  const [userRecipientSearch, setUserRecipientSearch] = useState('');
  const [includeNewsletterSubs, setIncludeNewsletterSubs] = useState(false);
  const [externalEmailsInput, setExternalEmailsInput] = useState('');
  const [composerOrderId, setComposerOrderId] = useState('');
  const [composerProductIds, setComposerProductIds] = useState<string[]>(() =>
    products[0] ? [products[0].id] : []
  );
  const [composerIncludeCoa, setComposerIncludeCoa] = useState(true);
  const [composerCoaLanguage, setComposerCoaLanguage] = useState<CertificateLanguage>('en');
  const [composerIncludeReceipt, setComposerIncludeReceipt] = useState(true);
  const [composerSubject, setComposerSubject] = useState('');
  const [composerMessage, setComposerMessage] = useState('');
  const [composerNewsletterHeadline, setComposerNewsletterHeadline] = useState(
    'New Nursery Arrivals & Limited Editions Now Open'
  );
  const [composerHandedOffCoa, setComposerHandedOffCoa] =
    useState<EmailCertificatePayload | null>(null);
  const [sendingBulkEmail, setSendingBulkEmail] = useState(false);
  const [bulkSendFeedback, setBulkSendFeedback] = useState('');

  useEffect(() => {
    setEmailDesignDraft({
      ...DEFAULT_EMAIL_DESIGN,
      ...(emailDesign || {}),
    });
  }, [emailDesign]);

  // Store Watermark Studio State
  const [watermarkDraft, setWatermarkDraft] = useState<WatermarkConfig>(() => {
    const normalized = normalizeWatermarkSettings(watermarkSettings);
    return {
      ...normalized,
      text: normalized.text.trim() || contactSettings.studioName,
    };
  });
  const [savingWatermark, setSavingWatermark] = useState(false);

  useEffect(() => {
    const normalized = normalizeWatermarkSettings(watermarkSettings);
    setWatermarkDraft({
      ...normalized,
      text: normalized.text.trim() || contactSettings.studioName,
    });
  }, [watermarkSettings, contactSettings.studioName]);

  // Integrations / Webhook State
  const [integrationInfo, setIntegrationInfo] = useState<IntegrationSettings | null>(null);
  const [outboundUrlDraft, setOutboundUrlDraft] = useState('');
  const [loadingIntegrations, setLoadingIntegrations] = useState(false);
  const [savingIntegrations, setSavingIntegrations] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [webhookTestMsg, setWebhookTestMsg] = useState('');

  // Auto Product Search & Approval Pop-Up Modal State
  const [autoSearchCount, setAutoSearchCount] = useState<number>(6);
  const [autoSearchQuery, setAutoSearchQuery] = useState<string>('');
  const [autoSearchCategory, setAutoSearchCategory] = useState<'All' | ProductCategory>('All');
  const [searchingWebProducts, setSearchingWebProducts] = useState<boolean>(false);
  const [searchModalOpen, setSearchModalOpen] = useState<boolean>(false);
  const [searchedCandidates, setSearchedCandidates] = useState<SearchedProductCandidate[]>([]);
  const [searchFeedSource, setSearchFeedSource] = useState<'live-web' | 'offline-fallback'>('live-web');
  const [approvingSearched, setApprovingSearched] = useState<boolean>(false);
  const [syncingCatalog, setSyncingCatalog] = useState<boolean>(false);

  const notify = (msg: string) => {
    setActionMsg(msg);
    setTimeout(() => setActionMsg(''), 3500);
  };

  useEffect(() => {
    if (activeTab !== 'integrations') return;
    let cancelled = false;
    (async () => {
      setLoadingIntegrations(true);
      try {
        const token = await getIdToken();
        const res = await fetch('/api/admin/integrations', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = (await res.json()) as IntegrationSettings;
        if (!cancelled) {
          setIntegrationInfo(data);
          setOutboundUrlDraft(data.outboundWebhookUrl || '');
        }
      } catch {
        // Ignore network transient
      } finally {
        if (!cancelled) setLoadingIntegrations(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, getIdToken]);

  const handleUpdateIntegrations = async (patch: {
    webhookEnabled?: boolean;
    rotateSecret?: boolean;
    outboundWebhookUrl?: string;
    testOutbound?: boolean;
  }) => {
    setSavingIntegrations(true);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/admin/integrations', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not update webhook settings.');
      }
      setIntegrationInfo(data);
      setOutboundUrlDraft(data.outboundWebhookUrl || '');
      if (patch.testOutbound) {
        notify(
          data.testOutboundResult?.ok
            ? `Outbound webhook delivered (${data.testOutboundResult.status})`
            : `Outbound test status: ${data.testOutboundResult?.error || 'failed'}`
        );
      } else if (patch.rotateSecret) {
        notify('Webhook secret token rotated cleanly');
      } else if (patch.webhookEnabled !== undefined) {
        notify(patch.webhookEnabled ? 'Website Product Webhook enabled' : 'Website Product Webhook disabled');
      } else {
        notify('Outbound webhook URL saved');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Webhook update failed.');
    } finally {
      setSavingIntegrations(false);
    }
  };

  const siteOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  const parsedExternalEmails = useMemo(() => {
    const tokens = externalEmailsInput
      .split(/[\s,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
    return Array.from(new Set(tokens));
  }, [externalEmailsInput]);

  const activeSubscribers = useMemo(
    () => newsletterSubscribers.filter((s) => s.status === 'subscribed'),
    [newsletterSubscribers]
  );

  const combinedComposerRecipients = useMemo(() => {
    const byEmail = new Map<string, { email: string; name: string; userId: string }>();
    selectedRecipientUids.forEach((uid) => {
      const u = users.find((x) => x.uid === uid);
      if (u?.email) {
        byEmail.set(u.email.toLowerCase(), {
          email: u.email.toLowerCase(),
          name: u.displayName || 'Collector',
          userId: u.uid,
        });
      }
    });
    if (includeNewsletterSubs) {
      activeSubscribers.forEach((sub) => {
        const key = sub.email.toLowerCase();
        if (!byEmail.has(key)) {
          byEmail.set(key, {
            email: key,
            name: sub.name || 'Subscriber',
            userId: 'newsletter',
          });
        }
      });
    }
    parsedExternalEmails.forEach((email) => {
      if (!byEmail.has(email)) {
        const matchedUser = users.find((u) => u.email.toLowerCase() === email);
        byEmail.set(email, {
          email,
          name: matchedUser?.displayName || email.split('@')[0] || 'Collector',
          userId: matchedUser?.uid || 'external',
        });
      }
    });
    return Array.from(byEmail.values());
  }, [selectedRecipientUids, users, includeNewsletterSubs, activeSubscribers, parsedExternalEmails]);

  const composerSelectedProducts = useMemo(
    () => products.filter((p) => composerProductIds.includes(p.id)),
    [products, composerProductIds]
  );

  const composerSelectedOrder = useMemo(
    () => orders.find((o) => o.id === composerOrderId) || null,
    [orders, composerOrderId]
  );

  const composerEmailPreview = useMemo(() => {
    const primaryProduct = composerSelectedProducts[0] || products[0];
    const leadRecipient = combinedComposerRecipients[0]?.name || 'Collector';
    const cleanOrigin = siteOrigin.replace(/\/$/, '');
    const toEmailProductImage = (p?: Product | null): string => {
      const raw = String(p?.images?.[0] || '').trim();
      if (!raw) return '';
      if (raw.startsWith('data:image/') && raw.length > 2500 && p?.id) {
        return `${cleanOrigin}/api/public/product-image/${encodeURIComponent(p.id)}`;
      }
      return raw;
    };

    let receiptHtmlBlock = '';
    if (composerIncludeReceipt && (composerSelectedOrder || primaryProduct)) {
      const signerLabel = adminSignatureDataUrl
        ? `${contactSettings.studioName} Authorized Representative`
        : undefined;
      const receiptData = composerSelectedOrder
        ? buildReceiptFromOrder(
            composerSelectedOrder,
            products,
            composerHandedOffCoa?.serialNumber,
            contactSettings.studioName,
            adminSignatureDataUrl || undefined,
            signerLabel
          )
        : buildReceiptFromProduct(primaryProduct, {
            customerName: leadRecipient,
            customerEmail: combinedComposerRecipients[0]?.email || contactSettings.email,
            certificateNumber: composerHandedOffCoa?.serialNumber,
            studioName: contactSettings.studioName,
            signatureDataUrl: adminSignatureDataUrl || undefined,
            signedByLabel: signerLabel,
          });
      receiptHtmlBlock = buildReceiptSummaryHtml(receiptData, siteOrigin);
    }

    const productLinkUrl =
      primaryProduct && cleanOrigin
        ? `${cleanOrigin}/?product=${encodeURIComponent(primaryProduct.id)}`
        : undefined;

    if (composerMode === 'newsletter') {
      const featured = (composerSelectedProducts.length > 0
        ? composerSelectedProducts
        : products.slice(0, 4)
      )
        .slice(0, 6)
        .map((p) => ({
          id: p.id,
          title: p.title,
          price: formatCurrency(p.price),
          subtitle: `${p.sizeInches}" · ${p.category}`,
          url: `${cleanOrigin}/?product=${encodeURIComponent(p.id)}`,
          imageUrl: toEmailProductImage(p),
        }));
      return buildBrandedEmailHtml({
        eventType: 'newsletter',
        recipientName: leadRecipient,
        design: emailDesignDraft,
        studioName: contactSettings.studioName,
        contactEmail: contactSettings.email,
        siteOrigin: cleanOrigin,
        customSubject: composerSubject.trim() || composerNewsletterHeadline.trim(),
        newsletterHeadline: composerNewsletterHeadline,
        newsletterSummary: composerMessage,
        featuredDolls: featured,
      });
    }

    if (composerMode === 'external-message') {
      const featured = composerSelectedProducts.slice(0, 6).map((p) => ({
        id: p.id,
        title: p.title,
        price: formatCurrency(p.price),
        subtitle: `${p.sizeInches}" · ${p.weightLbs} lbs · ${p.category}`,
        url: `${cleanOrigin}/?product=${encodeURIComponent(p.id)}`,
        imageUrl: toEmailProductImage(p),
      }));
      return buildBrandedEmailHtml({
        eventType: 'external-message',
        recipientName: leadRecipient,
        design: emailDesignDraft,
        studioName: contactSettings.studioName,
        contactEmail: contactSettings.email,
        siteOrigin: cleanOrigin,
        customSubject: composerSubject,
        customMessage: composerMessage,
        itemTitle: primaryProduct?.title,
        itemSubtitle: primaryProduct
          ? `${primaryProduct.sizeInches}" · ${primaryProduct.weightLbs} lbs · ${primaryProduct.editionType}`
          : undefined,
        itemPrice: primaryProduct ? formatCurrency(primaryProduct.price) : undefined,
        itemImageUrl: toEmailProductImage(primaryProduct),
        featuredDolls: featured,
        certificateSerial: composerHandedOffCoa?.serialNumber,
        receiptHtmlBlock,
        productLinkUrl,
      });
    }

    // certificate-receipt
    return buildBrandedEmailHtml({
      eventType: 'certificate-receipt',
      recipientName: leadRecipient,
      design: emailDesignDraft,
      studioName: contactSettings.studioName,
      contactEmail: contactSettings.email,
      siteOrigin: cleanOrigin,
      itemTitle:
        composerHandedOffCoa?.dollTitle ||
        composerSelectedOrder?.items?.[0]?.title ||
        primaryProduct?.title ||
        'Reborn Collector Doll',
      itemPrice: primaryProduct
        ? formatCurrency(primaryProduct.price)
        : composerSelectedOrder
        ? formatCurrency(composerSelectedOrder.totalAmount)
        : undefined,
      itemSubtitle:
        composerHandedOffCoa?.sizeWeight ||
        (primaryProduct
          ? `${primaryProduct.sizeInches}" · ${primaryProduct.weightLbs} lbs · ${primaryProduct.editionType}`
          : undefined),
      itemImageUrl: toEmailProductImage(primaryProduct),
      orderNumber: composerSelectedOrder?.orderNumber || composerHandedOffCoa?.orderNumber,
      certificateSerial:
        composerHandedOffCoa?.serialNumber ||
        `${deriveStoreCertificatePrefix(contactSettings.studioName)}-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      customSubject: composerSubject,
      customMessage: composerMessage,
      receiptHtmlBlock,
      productLinkUrl,
    });
  }, [
    composerMode,
    composerSelectedProducts,
    composerSelectedOrder,
    composerIncludeReceipt,
    composerHandedOffCoa,
    composerSubject,
    composerMessage,
    composerNewsletterHeadline,
    combinedComposerRecipients,
    products,
    emailDesignDraft,
    contactSettings,
    siteOrigin,
    adminSignatureDataUrl,
  ]);

  const previewEmailTemplate = useMemo(() => {
    const cleanOrigin = siteOrigin.replace(/\/$/, '');
    const sampleDolls = products.slice(0, 2).map((p) => {
      const raw = String(p.images?.[0] || '').trim();
      const imageUrl =
        raw.startsWith('data:image/') && raw.length > 2500
          ? `${cleanOrigin}/api/public/product-image/${encodeURIComponent(p.id)}`
          : raw;
      return {
        id: p.id,
        title: p.title,
        subtitle: `${p.sizeInches}" · ${p.material}`,
        price: formatCurrency(p.price),
        imageUrl,
        url: cleanOrigin ? `${cleanOrigin}/?product=${encodeURIComponent(p.id)}` : undefined,
      };
    });
    const leadSample = sampleDolls[0];

    return buildBrandedEmailHtml({
      eventType: previewEventType,
      recipientName: 'Clara Bennett',
      design: emailDesignDraft,
      studioName: contactSettings.studioName,
      contactEmail: contactSettings.email,
      siteOrigin: cleanOrigin,
      itemTitle: leadSample?.title || 'Lelou Masterwork Reborn — Artist Edition',
      itemPrice: leadSample?.price || '$3,850.00',
      itemSubtitle: leadSample?.subtitle || '21" · Solid Platinum Silicone',
      itemImageUrl: leadSample?.imageUrl,
      itemProducts: sampleDolls,
      productLinkUrl: leadSample?.url,
      orderNumber: 'WB-4829',
      totalAmount: '$3,272.50',
      shippingAddress: 'Portland, OR, United States',
      itemLines: sampleDolls.map((d) => `1× ${d.title} (${d.price})`),
      customSpecsSummary: [
        'Lavinia Toddler Kit · 26" · 6.5 lbs',
        'Fair Rosy Mottled · Micro-Rooted Chestnut Mohair',
      ],
    });
  }, [previewEventType, emailDesignDraft, contactSettings, products, siteOrigin]);

  // Compute real per-user order stats from orders list
  const userOrderStats = useMemo(() => {
    const map = new Map<string, { count: number; spent: number }>();
    for (const o of orders) {
      if (o.status === 'Cancelled') continue;
      const cur = map.get(o.userId) || { count: 0, spent: 0 };
      cur.count += 1;
      cur.spent += o.totalAmount;
      map.set(o.userId, cur);
    }
    return map;
  }, [orders]);

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + o.totalAmount, 0),
    [orders]
  );

  const filteredProducts = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.sculptName.toLowerCase().includes(q) ||
        p.sculptor.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, searchTerm]);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) return false;
      if (orderTypeFilter !== 'all' && o.orderType !== orderTypeFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q)
      );
    });
  }, [orders, orderStatusFilter, orderTypeFilter, searchTerm]);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.shippingAddress.toLowerCase().includes(q)
    );
  }, [users, searchTerm]);

  const filteredReviews = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return reviews.filter((r) => {
      if (reviewFilter === 'store' && r.targetType !== 'store') return false;
      if (reviewFilter === 'product' && r.targetType !== 'product') return false;
      if (reviewFilter === 'positive' && r.rating < 4) return false;
      if (reviewFilter === 'negative' && r.rating > 2) return false;
      if (!q) return true;
      return (
        r.reviewerName.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q) ||
        r.productTitle.toLowerCase().includes(q) ||
        r.topic.toLowerCase().includes(q)
      );
    });
  }, [reviews, reviewFilter, searchTerm]);

  const handleGenerateReviewsPopup = () => {
    const pickedProduct =
      genTargetType === 'product' && genProductId !== 'mix'
        ? products.find((p) => p.id === genProductId) || null
        : null;
    const existingAllNames = Array.from(
      new Set([
        ...reviews.map((r) => r.reviewerName),
        ...adoptionHistory.map((h) => h.collectorName),
      ])
    );
    const drafts = generateBatchReviews({
      targetType: genTargetType,
      selectedProduct: pickedProduct,
      allProducts: products,
      sentiment: genSentiment,
      topic: genTopic,
      count: genCount,
      excludeNames: existingAllNames,
    });
    setGeneratedDrafts(drafts);
    setDraftModalOpen(true);
  };

  const selectedDraftCount = useMemo(
    () => generatedDrafts.filter((d) => d.selected).length,
    [generatedDrafts]
  );
  const allDraftsSelected =
    generatedDrafts.length > 0 && selectedDraftCount === generatedDrafts.length;

  const toggleAllDrafts = () => {
    const nextVal = !allDraftsSelected;
    setGeneratedDrafts((prev) => prev.map((d) => ({ ...d, selected: nextVal })));
  };

  const handlePublishSelectedDrafts = async () => {
    const toPublish = generatedDrafts.filter((d) => d.selected);
    if (toPublish.length === 0) {
      notify('Select at least one generated review to publish.');
      return;
    }
    setPublishingDrafts(true);
    try {
      await onPublishGeneratedReviews(toPublish);
      setDraftModalOpen(false);
      setGeneratedDrafts([]);
      notify(`Published ${toPublish.length} review${toPublish.length === 1 ? '' : 's'} live to the store`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to publish generated reviews.');
    } finally {
      setPublishingDrafts(false);
    }
  };

  const selectedSearchCount = useMemo(
    () => searchedCandidates.filter((c) => c.selected).length,
    [searchedCandidates]
  );
  const allSearchedSelected =
    searchedCandidates.length > 0 && selectedSearchCount === searchedCandidates.length;

  const handleAutoSearchProducts = async () => {
    const safeCount = Math.min(40, Math.max(1, Math.round(Number(autoSearchCount) || 6)));
    setAutoSearchCount(safeCount);
    setSearchingWebProducts(true);
    try {
      const idToken = await getIdToken();
      if (!idToken) {
        throw new Error('Verified administrator session token is unavailable.');
      }

      const resp = await fetch('/api/search-reborn-products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          query: autoSearchQuery.trim(),
          category: autoSearchCategory,
          count: safeCount,
          excludeTitles: products.map((p) => p.title),
          excludeHandles: products.map((p) => p.id.replace(/^pg-/, '')),
        }),
      });

      const payload = (await resp.json()) as {
        results?: SearchedProductCandidate[];
        source?: 'live-web' | 'offline-fallback';
        error?: string;
      };

      if (!resp.ok) {
        throw new Error(payload.error || 'Auto-search request failed.');
      }

      const items = Array.isArray(payload.results) ? payload.results : [];
      if (items.length === 0) {
        notify('No new dolls matched that keyword filter — try clearing the keyword.');
        return;
      }

      setSearchedCandidates(items);
      setSearchFeedSource(payload.source || 'live-web');
      setSearchModalOpen(true);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to auto-search reborn products.');
    } finally {
      setSearchingWebProducts(false);
    }
  };

  const handleApproveSearchedSubmit = async () => {
    const approved = searchedCandidates.filter((c) => c.selected);
    if (approved.length === 0) {
      notify('Select at least one doll to add to the storefront.');
      return;
    }
    setApprovingSearched(true);
    try {
      await onApproveSearchedProducts(approved);
      setSearchModalOpen(false);
      setSearchedCandidates([]);
      notify(`Approved and added ${approved.length} doll${approved.length === 1 ? '' : 's'} to live store`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to publish approved products.');
    } finally {
      setApprovingSearched(false);
    }
  };

  const handleSyncCatalogClick = async () => {
    setSyncingCatalog(true);
    try {
      await onRestoreSeedCatalog();
      notify('Default nursery doll catalog synced live');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to sync catalog.');
    } finally {
      setSyncingCatalog(false);
    }
  };

  const handleSaveContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingContact(true);
    try {
      await onSaveContactSettings({
        studioName: contactDraft.studioName.trim(),
        email: contactDraft.email.trim(),
        phone: contactDraft.phone.trim(),
        address: contactDraft.address.trim(),
        hours: contactDraft.hours.trim(),
        responseNotice: contactDraft.responseNotice.trim(),
        supportHighlight: contactDraft.supportHighlight.trim(),
      });
      notify('Contact Us information updated live across the website');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update Contact Us settings.');
    } finally {
      setSavingContact(false);
    }
  };

  const handleSaveWatermarkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingWatermark(true);
    try {
      const trimmedText = watermarkDraft.text.trim();
      const storedText =
        !trimmedText || trimmedText === contactSettings.studioName.trim()
          ? ''
          : trimmedText;
      await onSaveWatermarkSettings({
        ...watermarkDraft,
        text: storedText,
      });
      notify(
        watermarkDraft.enabled
          ? 'Store image watermark updated live across all product photos'
          : 'Store image watermark disabled across all product photos'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update watermark settings.');
    } finally {
      setSavingWatermark(false);
    }
  };

  const handleChangeAdminPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminPwdError('');
    setAdminPwdSuccess('');

    if (hasPasswordProvider && !adminCurrentPassword) {
      setAdminPwdError('Enter your current password to verify the change.');
      return;
    }
    if (adminNewPassword.length < 6) {
      setAdminPwdError('New password must be at least 6 characters.');
      return;
    }
    if (adminNewPassword !== adminConfirmPassword) {
      setAdminPwdError('New passwords do not match.');
      return;
    }

    setSavingAdminPassword(true);
    try {
      await onChangeAdminPassword(adminCurrentPassword, adminNewPassword);
      setAdminCurrentPassword('');
      setAdminNewPassword('');
      setAdminConfirmPassword('');
      setAdminPwdSuccess('Administrator password updated successfully.');
      notify('Admin password updated');
    } catch (err) {
      setAdminPwdError(err instanceof Error ? err.message : 'Unable to update admin password.');
    } finally {
      setSavingAdminPassword(false);
    }
  };

  const openEditReviewModal = (rev: Review) => {
    setEditingReview(rev);
    setEditRevName(rev.reviewerName);
    setEditRevCountry(rev.country || 'United States');
    setEditRevRating(rev.rating);
    setEditRevTopic(rev.topic);
    setEditRevTitle(rev.title);
    setEditRevComment(rev.comment);
  };

  const handleSaveEditedReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReview) return;
    setSavingReviewEdit(true);
    try {
      await onUpdateReviewAdmin(editingReview.id, {
        reviewerName: editRevName.trim(),
        country: editRevCountry.trim() || 'United States',
        rating: editRevRating,
        sentiment: editRevRating <= 2 ? 'negative' : 'positive',
        topic: editRevTopic.trim(),
        title: editRevTitle.trim(),
        comment: editRevComment.trim(),
      });
      notify(`Updated review by ${editRevName.trim()}`);
      setEditingReview(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update review.');
    } finally {
      setSavingReviewEdit(false);
    }
  };

  const openCreateEditor = () => {
    setEditingProductId(null);
    setFormData(EMPTY_FORM);
    setNewImageUrl('');
    setEditorOpen(true);
  };

  const openEditEditor = (product: Product) => {
    setEditingProductId(product.id);
    setFormData({
      title: product.title,
      sculptName: product.sculptName,
      sculptor: product.sculptor,
      category: product.category,
      price: product.price,
      sizeInches: product.sizeInches,
      weightLbs: product.weightLbs,
      material: product.material,
      hairType: product.hairType,
      eyeColor: product.eyeColor,
      skinTone: product.skinTone,
      description: product.description,
      images: product.images.length > 0 ? [...product.images] : [STUDIO_ASSETS.alanna1],
      stock: product.stock,
      editionType: product.editionType,
      featured: product.featured,
      includeCertificate: product.includeCertificate,
      active: product.active !== false,
    });
    setNewImageUrl('');
    setEditorOpen(true);
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingImg(true);
    try {
      const remainingSlots = 10 - formData.images.length;
      const picked = Array.from(files).slice(0, remainingSlots);
      const compressed: string[] = [];
      for (const file of picked) {
        const uri = await compressImageFile(file);
        compressed.push(uri);
      }
      setFormData((prev) => ({
        ...prev,
        images: [...prev.images, ...compressed].slice(0, 10),
      }));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to process uploaded photo.');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (formData.images.length >= 10) {
      notify('Maximum 10 gallery photos per doll.');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      images: [...prev.images, trimmed],
    }));
    setNewImageUrl('');
  };

  const moveImage = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= formData.images.length) return;
    const copy = [...formData.images];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setFormData((prev) => ({ ...prev, images: copy }));
  };

  const removeImage = (idx: number) => {
    if (formData.images.length <= 1) {
      notify('Each doll must keep at least 1 gallery photo.');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.images.length === 0) {
      notify('Add at least one product image before saving.');
      return;
    }
    setSavingProduct(true);
    try {
      const cleanPayload: Omit<Product, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'> = {
        ...formData,
      };

      if (editingProductId) {
        await onUpdateProduct(editingProductId, cleanPayload);
        notify(`Updated "${formData.title}"`);
      } else {
        await onCreateProduct(cleanPayload);
        notify(`Published "${formData.title}" to storefront`);
      }
      setEditorOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDuplicate = async (product: Product) => {
    try {
      await onDuplicateProduct(product);
      notify(`Duplicated "${product.title}"`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Duplicate failed.');
    }
  };

  const openOrderDetail = (order: Order) => {
    setSelectedOrder(order);
    setOrderStatusDraft(order.status);
    setOrderTrackingDraft(order.trackingNumber);
    setOrderNotesDraft(order.adminNotes);
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSavingOrder(true);
    try {
      await onUpdateOrder(selectedOrder.id, {
        status: orderStatusDraft,
        trackingNumber: orderTrackingDraft.trim(),
        adminNotes: orderNotesDraft.trim(),
      });
      notify(`Updated order ${selectedOrder.orderNumber}`);
      setSelectedOrder(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Order update failed.');
    } finally {
      setSavingOrder(false);
    }
  };

  const openUserDetail = (u: UserProfile) => {
    setSelectedUser(u);
    setUserNotesDraft(u.notes || '');
  };

  const handleSaveUser = async (roleOverride?: 'customer' | 'admin') => {
    if (!selectedUser) return;
    setSavingUser(true);
    try {
      await onUpdateUserAdmin(selectedUser.uid, {
        notes: userNotesDraft.trim(),
        role: roleOverride,
      });
      setSelectedUser((prev) =>
        prev
          ? { ...prev, notes: userNotesDraft.trim(), role: roleOverride || prev.role }
          : null
      );
      notify(`Updated account for ${selectedUser.displayName}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update user.');
    } finally {
      setSavingUser(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F5] text-[#23141D]">
      {/* Admin Subheader */}
      <div className="bg-white border-b border-[#E6D9D5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E5863] hover:text-[#5E2347] mb-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to Storefront
            </button>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#23141D]">
              {contactSettings.studioName} Administration
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {actionMsg && (
              <span className="text-xs font-medium text-[#5E2347] bg-[#F4ECE9] px-2.5 py-1 rounded-md border border-[#E6D9D5]">
                {actionMsg}
              </span>
            )}
            <button
              type="button"
              disabled={syncingCatalog}
              onClick={handleSyncCatalogClick}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#F4ECE9] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#B88B4A] ${syncingCatalog ? 'animate-spin' : ''}`} />
              {syncingCatalog ? 'Syncing...' : 'Sync Default Catalog'}
            </button>
            <button
              type="button"
              onClick={openCreateEditor}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] inline-flex items-center gap-1.5 whitespace-nowrap shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 text-[#E7C896]" />
              New Reborn Doll
            </button>
          </div>
        </div>

        {/* Summary Strip & Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pb-0 flex flex-wrap items-end justify-between gap-4 sm:gap-6">
          <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-1">
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'products'
                  ? 'border-[#5E2347] text-[#5E2347]'
                  : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
              }`}
            >
              <Package className="w-4 h-4" />
              Dolls ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'orders'
                  ? 'border-[#5E2347] text-[#5E2347]'
                  : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              Orders ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'users'
                  ? 'border-[#5E2347] text-[#5E2347]'
                  : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
              }`}
            >
              <Users className="w-4 h-4" />
              Users ({users.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('carts')}
              className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'carts'
                  ? 'border-[#5E2347] text-[#5E2347]'
                  : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              Active Carts ({carts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'reviews'
                  ? 'border-[#5E2347] text-[#5E2347]'
                  : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
              }`}
            >
              <Star className="w-4 h-4" />
              Reviews ({reviews.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('emails')}
              className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'emails'
                  ? 'border-[#5E2347] text-[#5E2347]'
                  : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
              }`}
            >
              <Mail className="w-4 h-4" />
              Email Studio ({dispatchedEmails.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('integrations')}
              className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'integrations'
                  ? 'border-[#5E2347] text-[#5E2347]'
                  : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
              }`}
            >
              <Webhook className="w-4 h-4" />
              Store Feed &amp; Webhook
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('watermark')}
              className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'watermark'
                  ? 'border-[#5E2347] text-[#5E2347]'
                  : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
              }`}
            >
              <Stamp className="w-4 h-4" />
              Watermark
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('certificates')}
              className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'certificates'
                  ? 'border-[#5E2347] text-[#5E2347]'
                  : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
              }`}
            >
              <Award className="w-4 h-4" />
              Certificates
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('contact')}
              className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'contact'
                  ? 'border-[#5E2347] text-[#5E2347]'
                  : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
              }`}
            >
              Website &amp; Contact
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'border-[#5E2347] text-[#5E2347]'
                  : 'border-transparent text-[#6E5863] hover:text-[#23141D]'
              }`}
            >
              <Shield className="w-4 h-4" />
              Auth &amp; Security
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 pb-3 text-xs text-[#6E5863]">
            <span>
              Revenue:{' '}
              <strong className="text-[#23141D] font-mono tabular-nums">
                {formatCurrency(totalRevenue)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Pending Review:{' '}
              <strong className="text-[#5E2347] font-mono tabular-nums">
                {orders.filter((o) => o.status === 'Pending Review').length}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Main Admin Workspace */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-6">
        {/* Search & Filter Toolbar */}
        {['products', 'orders', 'users', 'reviews'].includes(activeTab) && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-[#6E5863] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  activeTab === 'products'
                    ? 'Search dolls, sculpts, artists...'
                    : activeTab === 'orders'
                    ? 'Search order #, customer, email...'
                    : activeTab === 'reviews'
                    ? 'Search reviewer name, doll, or comment...'
                    : 'Search collector name, email, address...'
                }
                className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
              />
            </div>

          {activeTab === 'orders' && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#F4ECE9] rounded-lg border border-[#E6D9D5]">
                {(['all', 'standard', 'custom'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setOrderTypeFilter(t)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      orderTypeFilter === t
                        ? 'bg-white text-[#5E2347] shadow-xs'
                        : 'text-[#6E5863] hover:text-[#23141D]'
                    }`}
                  >
                    {t === 'all' ? 'All Types' : t === 'standard' ? 'Standard' : 'Custom Orders'}
                  </button>
                ))}
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
              >
                <option value="All">All Statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          )}
          </div>
        )}

        {/* TAB 1: PRODUCTS */}
        {activeTab === 'products' && (
          <div className="space-y-5">
            {/* Auto Search Products Bar */}
            <div className="bg-white border border-[#E6D9D5] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A] mb-0.5">
                    Online Reborn Catalog Discovery
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#23141D]">
                    Auto Search Reborn Dolls &amp; Approve Before Publishing
                  </h2>
                  <p className="text-xs text-[#6E5863] mt-0.5">
                    Enter how many dolls to bring up, optionally filter by sculpt or material, then inspect photos and approve items in a pop-up before they appear on the live storefront.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-2 border-t border-[#E6D9D5]">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#23141D] mb-1">
                    Amount (1–40)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={autoSearchCount}
                    onChange={(e) => setAutoSearchCount(Number(e.target.value))}
                    aria-label="Number of products to search"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg tabular-nums focus:outline-none focus:border-[#5E2347]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-[#23141D] mb-1">
                    Keyword / Sculpt / Material (Optional)
                  </label>
                  <input
                    type="text"
                    value={autoSearchQuery}
                    onChange={(e) => setAutoSearchQuery(e.target.value)}
                    placeholder="e.g. silicone, toddler, Ping Lau, sleeping..."
                    className="w-full px-3.5 py-2 text-sm bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-[#23141D] mb-1">
                    Category Focus
                  </label>
                  <select
                    value={autoSearchCategory}
                    onChange={(e) =>
                      setAutoSearchCategory(e.target.value as 'All' | ProductCategory)
                    }
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  >
                    <option value="All">All Doll Categories</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="button"
                    disabled={searchingWebProducts}
                    onClick={handleAutoSearchProducts}
                    className="btn-shine w-full px-4 py-2 rounded-lg text-xs sm:text-sm font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60 inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-xs"
                  >
                    {searchingWebProducts ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#E7C896]" />
                        Searching...
                      </>
                    ) : (
                      <>
                        <Globe className="w-4 h-4 text-[#E7C896]" />
                        Auto Search Products
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

          <div className="bg-white border border-[#E6D9D5] rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6D9D5] bg-[#FAF7F5] text-[11px] font-medium uppercase tracking-wider text-[#6E5863]">
                    <th className="py-3.5 px-5">Doll &amp; Sculpt</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Specs</th>
                    <th className="py-3.5 px-4">Gallery</th>
                    <th className="py-3.5 px-4">Stock</th>
                    <th className="py-3.5 px-4">Price</th>
                    <th className="py-3.5 px-4">Visibility</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6D9D5] text-sm">
                  {filteredProducts.map((p) => {
                    const isProdActive = p.active !== false;
                    return (
                    <tr
                      key={p.id}
                      className={`hover:bg-[#FAF7F5]/80 transition-colors ${
                        !isProdActive ? 'opacity-65 bg-[#FAF7F5]/60' : ''
                      }`}
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3.5">
                          <div className="w-14 h-12 rounded-md overflow-hidden bg-[#F4ECE9] border border-[#E6D9D5] shrink-0">
                            <ResilientImage
                              src={p.images[0]}
                              alt={p.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#23141D] truncate max-w-[220px]">
                              {p.title}
                            </p>
                            <p className="text-xs text-[#6E5863] truncate max-w-[220px]">
                              {p.sculptName} · {p.sculptor}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4A3842] whitespace-nowrap">
                        {p.category}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6E5863] tabular-nums whitespace-nowrap">
                        {p.sizeInches}&quot; · {p.weightLbs} lbs
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => openEditEditor(p)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E2347] hover:underline whitespace-nowrap"
                        >
                          <ImagePlus className="w-3.5 h-3.5" />
                          {p.images.length} photo{p.images.length === 1 ? '' : 's'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums">
                        {p.stock}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#5E2347] tabular-nums whitespace-nowrap">
                        <div>{formatCurrency(p.price)}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={async () => {
                            await onToggleProductActive(p.id, !isProdActive);
                            notify(
                              !isProdActive
                                ? `"${p.title}" enabled in Store`
                                : `"${p.title}" disabled from Storefront`
                            );
                          }}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium border inline-flex items-center gap-1 transition-colors ${
                            isProdActive
                              ? 'bg-[#FAF3F5] text-[#5E2347] border-[#5E2347]/30 hover:bg-[#F4ECE9]'
                              : 'bg-white text-[#6E5863] border-[#E6D9D5] hover:text-[#23141D]'
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          {isProdActive ? 'Enabled' : 'Disabled'}
                        </button>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDuplicate(p)}
                            title="Duplicate this doll"
                            className="px-2.5 py-1.5 rounded-md text-xs font-medium border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#F4ECE9] inline-flex items-center gap-1"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            Duplicate
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditEditor(p)}
                            title="Edit doll & add photos"
                            className="p-1.5 rounded-md border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#F4ECE9]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(p.id)}
                            title="Delete doll"
                            className="p-1.5 rounded-md border border-[#E6D9D5] bg-white text-[#9B3B4E] hover:bg-[#F4ECE9]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                  })}
                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-sm text-[#6E5863]">
                        No dolls match your filter. Click &ldquo;New Reborn Doll&rdquo; or &ldquo;Sync Default Catalog&rdquo;.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          </div>
        )}

        {/* TAB 2: ORDERS */}
        {activeTab === 'orders' && (
          <div className="bg-white border border-[#E6D9D5] rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6D9D5] bg-[#FAF7F5] text-[11px] font-medium uppercase tracking-wider text-[#6E5863]">
                    <th className="py-3.5 px-5">Order #</th>
                    <th className="py-3.5 px-4">Collector</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-4">Items / Sculpt</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Total</th>
                    <th className="py-3.5 px-5 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6D9D5] text-sm">
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#FAF7F5]/80 transition-colors">
                      <td className="py-3.5 px-5 font-mono text-xs font-medium text-[#23141D] whitespace-nowrap">
                        {o.orderNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-[#23141D]">{o.customerName}</p>
                        <p className="text-xs text-[#6E5863]">{o.customerEmail}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4A3842] whitespace-nowrap">
                        {o.orderType === 'custom' ? 'Custom Commission' : 'Standard Order'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4A3842] max-w-[240px] truncate">
                        {o.customSpecs
                          ? `${o.customSpecs.baseSculpt} (${o.customSpecs.sizeInches}", ${o.customSpecs.skinTone})`
                          : o.items.map((i) => `${i.quantity}x ${i.title}`).join(', ')}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-[#5E2347] whitespace-nowrap">
                        {o.status}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#5E2347] tabular-nums whitespace-nowrap">
                        {formatCurrency(o.totalAmount)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(o)}
                            title="View & download store-linked Purchase Receipt"
                            className="px-2.5 py-1.5 rounded-md text-xs font-medium border border-[#E6D9D5] bg-white text-[#5E2347] hover:bg-[#FAF3F5] inline-flex items-center gap-1"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            Receipt
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPrefillCertificateOrder(o);
                              setActiveTab('certificates');
                            }}
                            title="Generate numbered Certificate of Authenticity for this order"
                            className="px-2.5 py-1.5 rounded-md text-xs font-medium border border-[#E6D9D5] bg-[#FAF3F5] text-[#5E2347] hover:bg-[#F4ECE9] inline-flex items-center gap-1"
                          >
                            <Award className="w-3.5 h-3.5" />
                            COA
                          </button>
                          <button
                            type="button"
                            onClick={() => openOrderDetail(o)}
                            className="px-3 py-1.5 rounded-md text-xs font-medium border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#F4ECE9]"
                          >
                            Inspect &amp; Update
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteOrder(o.id)}
                            title="Delete order"
                            className="p-1.5 rounded-md border border-[#E6D9D5] bg-white text-[#9B3B4E] hover:bg-[#F4ECE9]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-sm text-[#6E5863]">
                        No orders found matching these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: USERS */}
        {activeTab === 'users' && (
          <div className="bg-white border border-[#E6D9D5] rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6D9D5] bg-[#FAF7F5] text-[11px] font-medium uppercase tracking-wider text-[#6E5863]">
                    <th className="py-3.5 px-5">User / Collector</th>
                    <th className="py-3.5 px-4">Role</th>
                    <th className="py-3.5 px-4">Phone &amp; Address</th>
                    <th className="py-3.5 px-4">Orders</th>
                    <th className="py-3.5 px-4">Lifetime Spend</th>
                    <th className="py-3.5 px-4">Partner Feed</th>
                    <th className="py-3.5 px-5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6D9D5] text-sm">
                  {filteredUsers.map((u) => {
                    const stats = userOrderStats.get(u.uid) || {
                      count: u.ordersCount || 0,
                      spent: u.totalSpent || 0,
                    };
                    const apiOn = u.apiAccessEnabled === true;
                    return (
                      <tr key={u.uid} className="hover:bg-[#FAF7F5]/80 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full overflow-hidden bg-[#F4ECE9] border border-[#E6D9D5] shrink-0">
                              <ResilientImage
                                src={u.photoURL}
                                alt={u.displayName}
                                fallbackLabel={u.displayName.slice(0, 2)}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-[#23141D] truncate">{u.displayName}</p>
                              <p className="text-xs text-[#6E5863] truncate">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-[#5E2347] capitalize">
                          {u.role}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#6E5863] max-w-[200px] truncate">
                          {u.phone || '—'} · {u.shippingAddress || 'No address saved'}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono tabular-nums">
                          {stats.count}
                        </td>
                        <td className="py-3.5 px-4 text-sm font-semibold text-[#5E2347] tabular-nums">
                          {formatCurrency(stats.spent)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={togglingApiUid === u.uid}
                            onClick={async () => {
                              setTogglingApiUid(u.uid);
                              try {
                                await onToggleUserApiAccess(u, !apiOn);
                                notify(
                                  !apiOn
                                    ? `Partner storefront feed enabled for ${u.displayName}`
                                    : `Partner storefront feed disabled for ${u.displayName}`
                                );
                              } catch (err) {
                                notify(
                                  err instanceof Error ? err.message : 'Unable to toggle partner storefront access.'
                                );
                              } finally {
                                setTogglingApiUid(null);
                              }
                            }}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors inline-flex items-center gap-1 disabled:opacity-60 ${
                              apiOn
                                ? 'bg-[#FAF3F5] text-[#5E2347] border-[#5E2347]/35 hover:bg-[#F4ECE9]'
                                : 'bg-white text-[#6E5863] border-[#E6D9D5] hover:text-[#23141D]'
                            }`}
                          >
                            <Code2 className="w-3 h-3" />
                            {togglingApiUid === u.uid
                              ? 'Updating...'
                              : apiOn
                              ? 'Enabled'
                              : 'Disabled'}
                          </button>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openUserDetail(u)}
                            className="px-3 py-1.5 rounded-md text-xs font-medium border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#F4ECE9]"
                          >
                            View Profile
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-sm text-[#6E5863]">
                        No registered users found yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3B: COLLECTOR CARTS WATCH */}
        {activeTab === 'carts' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A] mb-0.5">
                  Live Cart Watch
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                  Collectors Currently Holding Cart Items ({carts.length})
                </h2>
              </div>
              {carts.length === 0 ? (
                <p className="text-xs text-[#6E5863] py-6 text-center bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl">
                  No active signed-in collector carts recorded yet. Verified users who add dolls to
                  their Adoption Bag appear here automatically.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {carts.map((c) => (
                    <div
                      key={c.userId}
                      className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-3.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#23141D]">
                          {c.userName} ({c.userEmail})
                        </span>
                        <span className="font-semibold text-[#5E2347] tabular-nums">
                          {formatCurrency(c.subtotal)} · {c.itemCount} item(s)
                        </span>
                      </div>
                      <p className="text-[#5A4651] truncate">{c.itemTitles.join(', ')}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: AUTHENTICATION SETTINGS & ADMIN ACCOUNT SECURITY */}
        {activeTab === 'settings' && (
          <div className="max-w-2xl space-y-6">
            <div className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-7 space-y-5 shadow-xs">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A] mb-1">
                  Administrator Account (Visible Only After Sign-In)
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                  Admin Credentials &amp; Password Update
                </h2>
                <p className="text-xs text-[#6E5863] mt-1 leading-relaxed">
                  Signed in as <strong className="text-[#23141D]">{adminEmail}</strong>
                  {isBootstrappedOwner ? ' · Studio Owner' : ' · Studio Administrator'}. Use the
                  form below to {hasPasswordProvider ? 'change' : 'set'} your password for Email
                  &amp; Password sign-in on the main Sign In page.
                </p>
              </div>

              <form
                onSubmit={handleChangeAdminPasswordSubmit}
                className="border-t border-[#E6D9D5] pt-4 space-y-3.5"
              >
                {hasPasswordProvider && (
                  <div>
                    <label className="block text-xs font-medium text-[#23141D] mb-1">
                      Current Password
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#8C6D79] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showAdminPasswords ? 'text' : 'password'}
                        required
                        value={adminCurrentPassword}
                        onChange={(e) => setAdminCurrentPassword(e.target.value)}
                        autoComplete="current-password"
                        placeholder="Enter current admin password"
                        className="w-full pl-9 pr-10 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPasswords((s) => !s)}
                        aria-label={showAdminPasswords ? 'Hide passwords' : 'Show passwords'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E5863] hover:text-[#23141D] p-1"
                      >
                        {showAdminPasswords ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#23141D] mb-1">
                      New Password
                    </label>
                    <input
                      type={showAdminPasswords ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={adminNewPassword}
                      onChange={(e) => setAdminNewPassword(e.target.value)}
                      autoComplete="new-password"
                      placeholder="Minimum 6 characters"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#23141D] mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type={showAdminPasswords ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={adminConfirmPassword}
                      onChange={(e) => setAdminConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      placeholder="Re-enter new password"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                    />
                  </div>
                </div>

                {!hasPasswordProvider && (
                  <div className="flex items-center justify-between text-xs text-[#6E5863]">
                    <span>Your session can link a password credential directly below.</span>
                    <button
                      type="button"
                      onClick={() => setShowAdminPasswords((s) => !s)}
                      className="text-[#5E2347] font-medium hover:underline"
                    >
                      {showAdminPasswords ? 'Hide passwords' : 'Show passwords'}
                    </button>
                  </div>
                )}

                {adminPwdError && (
                  <p className="text-xs text-[#9B3B4E] bg-[#FAF3F5] border border-[#9B3B4E]/30 rounded-lg p-2.5">
                    {adminPwdError}
                  </p>
                )}
                {adminPwdSuccess && (
                  <p className="text-xs text-[#5E2347] bg-[#FAF3F5] border border-[#E6D9D5] rounded-lg p-2.5">
                    {adminPwdSuccess}
                  </p>
                )}

                <div className="pt-1 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingAdminPassword}
                    className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60 inline-flex items-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#E7C896]" />
                    {savingAdminPassword
                      ? 'Updating Password...'
                      : hasPasswordProvider
                      ? 'Change Admin Password'
                      : 'Set Admin Password'}
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-7 space-y-5 shadow-xs">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A] mb-1">
                  Storefront Authentication Policy
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                  Sign-In Providers &amp; Access Controls
                </h2>
                <p className="text-xs text-[#6E5863] mt-1 leading-relaxed">
                  Collectors register and sign in with their email address and password. You can
                  choose whether Google Sign-In appears as an optional login option on the Sign In
                  page.
                </p>
              </div>

              <div className="border-t border-[#E6D9D5] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#23141D]">
                    Email &amp; Password Authentication
                  </p>
                  <p className="text-xs text-[#6E5863]">
                    Primary collector login, password reset, and email verification.
                  </p>
                </div>
                <span className="text-xs font-medium text-[#5E2347] bg-[#FAF3F5] border border-[#E6D9D5] px-3 py-1 rounded-md self-start sm:self-center">
                  Always Active
                </span>
              </div>

              <div className="border-t border-[#E6D9D5] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[#23141D]">Google Sign-In Option</p>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                        googleSignInEnabled
                          ? 'bg-[#FAF3F5] text-[#5E2347] border-[#5E2347]/30'
                          : 'bg-[#FAF7F5] text-[#6E5863] border-[#E6D9D5]'
                      }`}
                    >
                      {googleSignInEnabled ? 'Enabled' : 'Disabled (Default)'}
                    </span>
                  </div>
                  <p className="text-xs text-[#6E5863] leading-relaxed">
                    When disabled, only Email &amp; Password sign-in and account registration are
                    shown to shoppers.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={togglingGoogleAuth}
                  onClick={async () => {
                    setTogglingGoogleAuth(true);
                    try {
                      const next = !googleSignInEnabled;
                      await onToggleGoogleSignIn(next);
                      notify(
                        next
                          ? 'Google Sign-In enabled on Sign In page'
                          : 'Google Sign-In disabled for storefront users'
                      );
                    } catch (err) {
                      notify(
                        err instanceof Error ? err.message : 'Unable to update auth setting.'
                      );
                    } finally {
                      setTogglingGoogleAuth(false);
                    }
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${
                    googleSignInEnabled
                      ? 'border border-[#E6D9D5] bg-white text-[#9B3B4E] hover:bg-[#FAF3F5]'
                      : 'bg-[#5E2347] text-white hover:bg-[#471835]'
                  }`}
                >
                  {togglingGoogleAuth
                    ? 'Saving...'
                    : googleSignInEnabled
                    ? 'Disable Google Sign-In'
                    : 'Enable Google Sign-In'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: REVIEWS & GENERATOR */}
        {activeTab === 'reviews' && (
          <div className="space-y-6">
            {/* Batch Review Generator Panel */}
            <div className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-7 space-y-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A] mb-1">
                    Collector Review Studio
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                    Generate Store &amp; Product Reviews
                  </h2>
                  <p className="text-xs text-[#6E5863] mt-1">
                    Pick whether reviews are for the store or specific dolls, select positive or
                    negative tone and topic, then click Generate to inspect, edit reviewer names,
                    remove drafts, and publish live.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-[#E6D9D5]">
                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                    Review Target
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F4ECE9] rounded-lg border border-[#E6D9D5]">
                    <button
                      type="button"
                      onClick={() => setGenTargetType('store')}
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                        genTargetType === 'store'
                          ? 'bg-white text-[#5E2347] shadow-xs'
                          : 'text-[#5A4651] hover:text-[#23141D]'
                      }`}
                    >
                      Store Review
                    </button>
                    <button
                      type="button"
                      onClick={() => setGenTargetType('product')}
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                        genTargetType === 'product'
                          ? 'bg-white text-[#5E2347] shadow-xs'
                          : 'text-[#5A4651] hover:text-[#23141D]'
                      }`}
                    >
                      Product Review
                    </button>
                  </div>
                </div>

                {genTargetType === 'product' && (
                  <div>
                    <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                      Target Doll
                    </label>
                    <select
                      value={genProductId}
                      onChange={(e) => setGenProductId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                    >
                      <option value="mix">Mix Across All Dolls</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                    Sentiment &amp; Stars
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F4ECE9] rounded-lg border border-[#E6D9D5]">
                    <button
                      type="button"
                      onClick={() => setGenSentiment('positive')}
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                        genSentiment === 'positive'
                          ? 'bg-white text-[#5E2347] shadow-xs'
                          : 'text-[#5A4651] hover:text-[#23141D]'
                      }`}
                    >
                      Positive (4–5★)
                    </button>
                    <button
                      type="button"
                      onClick={() => setGenSentiment('negative')}
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                        genSentiment === 'negative'
                          ? 'bg-white text-[#9B3B4E] shadow-xs'
                          : 'text-[#5A4651] hover:text-[#23141D]'
                      }`}
                    >
                      Negative (1–2★)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                    Number to Generate
                  </label>
                  <select
                    value={genCount}
                    onChange={(e) => setGenCount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  >
                    {[3, 5, 8, 10].map((n) => (
                      <option key={n} value={n}>
                        {n} Reviews
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-[#23141D]">
                  Select Suggested Focus or Write Your Own Focus Topic
                </label>
                <div className="flex flex-wrap gap-2">
                  {REVIEW_TOPICS.map((topicOption) => (
                    <button
                      key={topicOption}
                      type="button"
                      onClick={() => setGenTopic(topicOption)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        genTopic === topicOption
                          ? 'bg-[#5E2347] text-white border-[#5E2347]'
                          : 'bg-[#FAF7F5] text-[#4A3842] border-[#E6D9D5] hover:bg-[#F4ECE9]'
                      }`}
                    >
                      {topicOption}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  maxLength={80}
                  placeholder="Or enter a custom focus (e.g. Fast Refund, Vinyl Softness, Holiday Shipping...)"
                  className="w-full sm:max-w-md px-3.5 py-2 text-xs bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleGenerateReviewsPopup}
                  className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] inline-flex items-center gap-1.5 shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#E7C896]" />
                  Generate {genCount} Reviews Pop-Up
                </button>
                <button
                  type="button"
                  disabled={syncingReviews}
                  onClick={async () => {
                    setSyncingReviews(true);
                    try {
                      await onSyncDefaultReviews();
                      notify('Synced 30 positive store reviews, 4 one-star store reviews & product reviews');
                    } finally {
                      setSyncingReviews(false);
                    }
                  }}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white text-[#5E2347] hover:bg-[#FAF3F5] inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingReviews ? 'animate-spin' : ''}`} />
                  {syncingReviews ? 'Syncing Reviews...' : 'Sync Default 48 Reviews'}
                </button>
                <span className="text-xs text-[#6E5863]">
                  Drafts open in a review popup first — nothing goes live until you approve.
                </span>
              </div>
            </div>

            {/* Live Reviews List */}
            <div className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6D9D5] pb-3">
                <h3 className="font-display text-2xl font-semibold text-[#23141D]">
                  Live &amp; Hidden Website Reviews ({filteredReviews.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'store', label: 'Store' },
                      { id: 'product', label: 'Dolls' },
                      { id: 'positive', label: 'Positive' },
                      { id: 'negative', label: 'Negative' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setReviewFilter(f.id)}
                      className={`px-3 py-1 rounded-md text-xs font-medium border ${
                        reviewFilter === f.id
                          ? 'bg-[#5E2347] text-white border-[#5E2347]'
                          : 'bg-[#FAF7F5] text-[#5A4651] border-[#E6D9D5] hover:bg-[#F4ECE9]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredReviews.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#6E5863]">
                  No reviews match your current filter. Use the generator above or invite customers
                  to leave star ratings.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className={`border rounded-xl p-4 space-y-2.5 ${
                        rev.status === 'hidden'
                          ? 'bg-[#FAF7F5] border-[#E6D9D5] opacity-75'
                          : 'bg-white border-[#E6D9D5]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <StarRatingRow rating={rev.rating} size="sm" />
                          <span className="text-[11px] font-medium text-[#9E7334]">
                            {rev.topic}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                            rev.status === 'published'
                              ? 'bg-[#FAF3F5] text-[#5E2347] border-[#5E2347]/25'
                              : 'bg-[#F4ECE9] text-[#6E5863] border-[#E6D9D5]'
                          }`}
                        >
                          {rev.status === 'published' ? 'Live' : 'Hidden'}
                        </span>
                      </div>

                      <div>
                        <p className="font-semibold text-sm text-[#23141D]">{rev.title}</p>
                        <p className="text-xs text-[#4A3842] mt-1 leading-relaxed">{rev.comment}</p>
                      </div>

                      <div className="pt-2 border-t border-[#E6D9D5] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="text-[#6E5863]">
                          <strong className="text-[#23141D]">{rev.reviewerName}</strong>
                          {rev.country ? ` · ${rev.country}` : ''} ·{' '}
                          {rev.targetType === 'store' ? 'Store Review' : rev.productTitle}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditReviewModal(rev)}
                            title="Edit reviewer name or comment"
                            className="px-2.5 py-1 rounded-md border border-[#E6D9D5] bg-white hover:bg-[#F4ECE9] inline-flex items-center gap-1"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateReviewAdmin(rev.id, {
                                status: rev.status === 'published' ? 'hidden' : 'published',
                              })
                            }
                            className="px-2.5 py-1 rounded-md border border-[#E6D9D5] bg-white hover:bg-[#F4ECE9] inline-flex items-center gap-1"
                          >
                            {rev.status === 'published' ? (
                              <>
                                <EyeOff className="w-3 h-3" />
                                Hide
                              </>
                            ) : (
                              <>
                                <Eye className="w-3 h-3" />
                                Go Live
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteReviewAdmin(rev.id)}
                            title="Delete review"
                            className="p-1.5 rounded-md border border-[#E6D9D5] bg-white text-[#9B3B4E] hover:bg-[#FAF3F5]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5B: EMAIL STUDIO, NOREPLY SETUP, COMPOSER & OUTBOX */}
        {activeTab === 'emails' && (
          <div className="space-y-6">
            {/* Multi-Recipient Email, COA & Receipt, External Message & Newsletter Composer */}
            <div className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6D9D5] pb-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A] mb-0.5">
                    Website Dispatch Studio · Sending as{' '}
                    <span className="font-mono text-[#5E2347]">
                      {emailDesignDraft.noreplyName || contactSettings.studioName} &lt;
                      {emailDesignDraft.noreplyEmail || 'noreply@willowbrooknursery.com'}&gt;
                    </span>
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                    Send Products, Certificates, Receipts, Custom Emails &amp; Newsletters
                  </h2>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['certificate-receipt', 'Doll, COA & Receipt'],
                      ['external-message', 'Custom / External Email'],
                      ['newsletter', 'Newsletter Campaign'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setComposerMode(mode)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        composerMode === mode
                          ? 'bg-[#5E2347] text-white border-[#5E2347]'
                          : 'bg-[#FAF7F5] text-[#4A3842] border-[#E6D9D5] hover:bg-[#F4ECE9]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 6 Cols: Audience & Content */}
                <div className="lg:col-span-6 space-y-4">
                  {/* Recipients Selection */}
                  <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#23141D]">
                        Recipients ({combinedComposerRecipients.length} selected)
                      </span>
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setSelectedRecipientUids(users.map((u) => u.uid))}
                          className="font-medium text-[#5E2347] hover:underline"
                        >
                          Select All Users ({users.length})
                        </button>
                        <span className="text-[#8C6D79]">·</span>
                        <button
                          type="button"
                          onClick={() => setSelectedRecipientUids([])}
                          className="text-[#6E5863] hover:underline"
                        >
                          Clear Users
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={userRecipientSearch}
                      onChange={(e) => setUserRecipientSearch(e.target.value)}
                      placeholder="Filter registered users by name or email..."
                      className="w-full px-3 py-1.5 text-xs bg-white border border-[#E6D9D5] rounded-lg"
                    />

                    <div className="max-h-36 overflow-y-auto border border-[#E6D9D5] rounded-lg bg-white divide-y divide-[#E6D9D5]">
                      {users
                        .filter((u) => {
                          const q = userRecipientSearch.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            u.email.toLowerCase().includes(q) ||
                            (u.displayName || '').toLowerCase().includes(q)
                          );
                        })
                        .map((u) => {
                          const checked = selectedRecipientUids.includes(u.uid);
                          return (
                            <label
                              key={u.uid}
                              className="px-3 py-1.5 flex items-center gap-2 text-xs cursor-pointer hover:bg-[#FAF7F5]"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  setSelectedRecipientUids((prev) =>
                                    e.target.checked
                                      ? [...prev, u.uid]
                                      : prev.filter((id) => id !== u.uid)
                                  );
                                }}
                                className="w-3.5 h-3.5 accent-[#5E2347]"
                              />
                              <span className="font-medium text-[#23141D] truncate">
                                {u.displayName}
                              </span>
                              <span className="text-[#6E5863] truncate ml-auto">{u.email}</span>
                            </label>
                          );
                        })}
                      {users.length === 0 && (
                        <p className="text-xs text-[#6E5863] p-3 text-center">
                          No registered users yet.
                        </p>
                      )}
                    </div>

                    <label className="flex items-center gap-2 text-xs text-[#23141D] cursor-pointer pt-0.5">
                      <input
                        type="checkbox"
                        checked={includeNewsletterSubs}
                        onChange={(e) => setIncludeNewsletterSubs(e.target.checked)}
                        className="w-4 h-4 accent-[#5E2347]"
                      />
                      <span className="font-medium">
                        Include Active Newsletter Subscribers ({activeSubscribers.length})
                      </span>
                    </label>

                    <div>
                      <label className="block text-[11px] font-medium text-[#23141D] mb-1">
                        External Email Addresses (comma, semicolon, or line separated)
                      </label>
                      <textarea
                        rows={2}
                        value={externalEmailsInput}
                        onChange={(e) => setExternalEmailsInput(e.target.value)}
                        placeholder="collector@example.com, friend@domain.org"
                        className="w-full px-3 py-2 text-xs bg-white border border-[#E6D9D5] rounded-lg font-mono"
                      />
                      {parsedExternalEmails.length > 0 && (
                        <p className="text-[11px] text-[#5E2347] mt-1">
                          Parsed {parsedExternalEmails.length} external email address(es).
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Mode-Specific Content Controls */}
                  {composerMode === 'certificate-receipt' && (
                    <div className="space-y-3 border border-[#E6D9D5] rounded-xl p-4 bg-white">
                      {composerHandedOffCoa && (
                        <div className="bg-[#FAF3F5] border border-[#B88B4A] rounded-lg p-3 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#5E2347] truncate">
                              Attached from Certificate Studio: {composerHandedOffCoa.serialNumber}
                            </p>
                            <p className="text-[#6E5863] truncate">
                              {composerHandedOffCoa.dollTitle} (
                              {CERTIFICATE_LANGUAGES[composerHandedOffCoa.language].label} ·{' '}
                              {composerHandedOffCoa.orientation})
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setComposerHandedOffCoa(null)}
                            className="text-[11px] text-[#9B3B4E] hover:underline shrink-0"
                          >
                            Clear
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium mb-1">
                            Store Product / Doll
                          </label>
                          <select
                            value={composerProductIds[0] || ''}
                            onChange={(e) =>
                              setComposerProductIds(e.target.value ? [e.target.value] : [])
                            }
                            className="w-full px-3 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg"
                          >
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title} ({formatCurrency(p.price)})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium mb-1">
                            Optional Order Link
                          </label>
                          <select
                            value={composerOrderId}
                            onChange={(e) => {
                              setComposerOrderId(e.target.value);
                              const ord = orders.find((x) => x.id === e.target.value);
                              if (ord) {
                                if (ord.customerEmail && !parsedExternalEmails.includes(ord.customerEmail.toLowerCase())) {
                                  const matchedUser = users.find(
                                    (u) => u.email.toLowerCase() === ord.customerEmail.toLowerCase()
                                  );
                                  if (matchedUser) {
                                    setSelectedRecipientUids((prev) =>
                                      prev.includes(matchedUser.uid) ? prev : [...prev, matchedUser.uid]
                                    );
                                  } else {
                                    setExternalEmailsInput((prev) =>
                                      prev.trim() ? `${prev.trim()}, ${ord.customerEmail}` : ord.customerEmail
                                    );
                                  }
                                }
                                if (ord.items[0]?.productId) {
                                  setComposerProductIds([ord.items[0].productId]);
                                }
                              }
                            }}
                            className="w-full px-3 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg"
                          >
                            <option value="">Direct store product receipt</option>
                            {orders.map((o) => (
                              <option key={o.id} value={o.id}>
                                {o.orderNumber} — {o.customerName}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={composerIncludeCoa}
                            onChange={(e) => setComposerIncludeCoa(e.target.checked)}
                            className="w-4 h-4 accent-[#5E2347]"
                          />
                          <span>Attach Certificate of Authenticity (PNG)</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={composerIncludeReceipt}
                            onChange={(e) => setComposerIncludeReceipt(e.target.checked)}
                            className="w-4 h-4 accent-[#5E2347]"
                          />
                          <span>Include Linked Purchase Receipt</span>
                        </label>
                      </div>

                      {composerIncludeCoa && !composerHandedOffCoa && (
                        <div>
                          <label className="block text-xs font-medium mb-1">
                            Auto-Generated Certificate Language
                          </label>
                          <select
                            value={composerCoaLanguage}
                            onChange={(e) =>
                              setComposerCoaLanguage(e.target.value as CertificateLanguage)
                            }
                            className="w-full px-3 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg"
                          >
                            {(Object.keys(CERTIFICATE_LANGUAGES) as CertificateLanguage[]).map(
                              (code) => (
                                <option key={code} value={code}>
                                  {CERTIFICATE_LANGUAGES[code].label}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                      )}
                    </div>
                  )}

                  {composerMode === 'newsletter' && (
                    <div className="space-y-3 border border-[#E6D9D5] rounded-xl p-4 bg-white">
                      <div>
                        <label className="block text-xs font-medium mb-1">
                          Newsletter Headline
                        </label>
                        <input
                          type="text"
                          value={composerNewsletterHeadline}
                          onChange={(e) => setComposerNewsletterHeadline(e.target.value)}
                          className="w-full px-3 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium mb-1">
                          Featured Dolls Linked to Storefront ({composerProductIds.length} selected)
                        </label>
                        <div className="max-h-44 overflow-y-auto border border-[#E6D9D5] rounded-lg divide-y divide-[#E6D9D5]">
                          {products.slice(0, 36).map((p) => {
                            const checked = composerProductIds.includes(p.id);
                            return (
                              <label
                                key={p.id}
                                className="px-3 py-1.5 flex items-center gap-2.5 text-xs cursor-pointer hover:bg-[#FAF7F5]"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) =>
                                    setComposerProductIds((prev) =>
                                      e.target.checked
                                        ? [...prev, p.id].slice(0, 8)
                                        : prev.filter((id) => id !== p.id)
                                    )
                                  }
                                  className="w-3.5 h-3.5 accent-[#5E2347]"
                                />
                                {p.images?.[0] && (
                                  <img
                                    src={p.images[0]}
                                    alt={p.title}
                                    className="w-8 h-9 rounded object-cover border border-[#E6D9D5] shrink-0"
                                  />
                                )}
                                <span className="truncate font-medium text-[#23141D]">{p.title}</span>
                                <span className="ml-auto tabular-nums text-[#5E2347] shrink-0">
                                  {formatCurrency(p.price)}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {composerMode === 'external-message' && (
                    <div className="space-y-2 border border-[#E6D9D5] rounded-xl p-4 bg-white">
                      <label className="block text-xs font-medium">
                        Showcase Store Products with Photos ({composerProductIds.length} selected)
                      </label>
                      <div className="max-h-36 overflow-y-auto border border-[#E6D9D5] rounded-lg divide-y divide-[#E6D9D5]">
                        {products.slice(0, 36).map((p) => {
                          const checked = composerProductIds.includes(p.id);
                          return (
                            <label
                              key={p.id}
                              className="px-3 py-1.5 flex items-center gap-2.5 text-xs cursor-pointer hover:bg-[#FAF7F5]"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setComposerProductIds((prev) =>
                                    e.target.checked
                                      ? [...prev, p.id].slice(0, 6)
                                      : prev.filter((id) => id !== p.id)
                                  )
                                }
                                className="w-3.5 h-3.5 accent-[#5E2347]"
                              />
                              {p.images?.[0] && (
                                <img
                                  src={p.images[0]}
                                  alt={p.title}
                                  className="w-7 h-8 rounded object-cover border border-[#E6D9D5] shrink-0"
                                />
                              )}
                              <span className="truncate font-medium text-[#23141D]">{p.title}</span>
                              <span className="ml-auto tabular-nums text-[#5E2347] shrink-0">
                                {formatCurrency(p.price)}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Shared Subject & Body Message */}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        Email Subject Line (Optional override)
                      </label>
                      <input
                        type="text"
                        value={composerSubject}
                        onChange={(e) => setComposerSubject(e.target.value)}
                        placeholder={composerEmailPreview.subject}
                        className="w-full px-3 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        {composerMode === 'newsletter'
                          ? 'Newsletter Editorial Note'
                          : 'Message Content'}
                      </label>
                      <textarea
                        rows={4}
                        value={composerMessage}
                        onChange={(e) => setComposerMessage(e.target.value)}
                        placeholder={
                          composerMode === 'external-message'
                            ? 'Write a custom update, nursery concierge note, or adoption announcement...'
                            : composerMode === 'newsletter'
                            ? 'Share new studio castings, holiday gift sets, and available silicone newborns...'
                            : 'Optional personal note to include alongside the attached Certificate & Receipt...'
                        }
                        className="w-full px-3 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg"
                      />
                    </div>

                    {composerMode === 'external-message' && (
                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={composerIncludeReceipt}
                            onChange={(e) => setComposerIncludeReceipt(e.target.checked)}
                            className="w-4 h-4 accent-[#5E2347]"
                          />
                          <span>Include Selected Product Receipt</span>
                        </label>
                      </div>
                    )}
                  </div>

                  {bulkSendFeedback && (
                    <p className="text-xs font-medium text-[#5E2347] bg-[#FAF3F5] border border-[#B88B4A] rounded-lg p-3">
                      {bulkSendFeedback}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={sendingBulkEmail || combinedComposerRecipients.length === 0}
                    onClick={async () => {
                      setSendingBulkEmail(true);
                      setBulkSendFeedback('');
                      try {
                        const attachments: Array<{ filename: string; contentBase64: string }> = [];
                        const primaryProd = composerSelectedProducts[0] || products[0];

                        if (composerMode === 'certificate-receipt' && composerIncludeCoa) {
                          if (composerHandedOffCoa?.pngBase64) {
                            attachments.push({
                              filename: `certificate-${composerHandedOffCoa.serialNumber.replace(/[^a-zA-Z0-9_-]/g, '-')}-${composerHandedOffCoa.language}.png`,
                              contentBase64: composerHandedOffCoa.pngBase64,
                            });
                          } else if (primaryProd) {
                            const serial = `${deriveStoreCertificatePrefix(contactSettings.studioName)}-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
                            const rendered = await renderCertificateToDataUrl({
                              studioName: contactSettings.studioName,
                              serialNumber: serial,
                              dollTitle: primaryProd.title,
                              sculptor: primaryProd.sculptor,
                              specsLine: `${primaryProd.sizeInches} Inches · ${primaryProd.weightLbs} lbs`,
                              collectorName: combinedComposerRecipients[0]?.name || 'Collector',
                              leaveCollectorBlank: combinedComposerRecipients.length > 1,
                              adoptionDate: formatLocalizedCertificateDate(
                                new Date(),
                                composerCoaLanguage
                              ),
                              leaveDateBlank: false,
                              artistSignature: 'Clara Westbrook',
                              artistRole: CERTIFICATE_LANGUAGES[composerCoaLanguage].defaultRole,
                              palette: 'plum-gold',
                              paperMode: 'parchment',
                              orientation: 'landscape',
                              designId: 'royal-crest',
                              language: composerCoaLanguage,
                              handwrittenSignatureDataUrl: adminSignatureDataUrl || undefined,
                            });
                            if (rendered.pngBase64) {
                              attachments.push({
                                filename: `certificate-${serial}-${composerCoaLanguage}.png`,
                                contentBase64: rendered.pngBase64,
                              });
                            }
                          }
                        }

                        const res = await onSendBulkAdminEmail({
                          eventType: composerMode,
                          recipients: combinedComposerRecipients,
                          subject: composerEmailPreview.subject,
                          previewText: composerEmailPreview.previewText,
                          htmlBody: composerEmailPreview.htmlBody,
                          fromName:
                            emailDesignDraft.noreplyName?.trim() || contactSettings.studioName,
                          fromEmail:
                            emailDesignDraft.noreplyEmail?.trim() ||
                            'noreply@willowbrooknursery.com',
                          replyTo: emailDesignDraft.replyToEmail?.trim() || contactSettings.email,
                          attachments,
                        });
                        const msg = `Dispatched to ${res.sentCount} recipient(s) via ${res.provider} (${res.senderAddress})`;
                        setBulkSendFeedback(msg);
                        notify(msg);
                      } catch (err) {
                        setBulkSendFeedback(
                          err instanceof Error ? err.message : 'Could not send email campaign.'
                        );
                      } finally {
                        setSendingBulkEmail(false);
                      }
                    }}
                    className="btn-shine w-full py-2.5 px-4 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5 text-[#E7C896]" />
                    {sendingBulkEmail
                      ? 'Dispatching Emails...'
                      : `Send to ${combinedComposerRecipients.length} Recipient${
                          combinedComposerRecipients.length === 1 ? '' : 's'
                        }`}
                  </button>
                </div>

                {/* Right 6 Cols: Live Campaign Preview */}
                <div className="lg:col-span-6 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#6E5863]">
                    <span className="font-semibold text-[#23141D]">
                      Live Campaign Email Preview
                    </span>
                    <span className="font-mono text-[11px] truncate max-w-[260px]">
                      {composerEmailPreview.subject}
                    </span>
                  </div>
                  <iframe
                    title="Admin Campaign Email Preview"
                    sandbox="allow-same-origin"
                    srcDoc={composerEmailPreview.htmlBody}
                    className="w-full h-[520px] rounded-xl border border-[#E6D9D5] bg-[#FAF7F5]"
                  />
                </div>
              </div>
            </div>

            {/* Newsletter Subscribers Directory */}
            <div className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Newspaper className="w-4 h-4 text-[#B88B4A]" />
                  <h3 className="font-display text-2xl font-semibold text-[#23141D]">
                    Newsletter Subscribers ({newsletterSubscribers.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setComposerMode('newsletter');
                    setIncludeNewsletterSubs(true);
                    notify(`Selected ${activeSubscribers.length} newsletter subscriber(s)`);
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835]"
                >
                  Compose Newsletter for Subscribers
                </button>
              </div>

              {newsletterSubscribers.length === 0 ? (
                <p className="text-xs text-[#6E5863] py-6 text-center bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl">
                  No newsletter subscribers yet. Visitors can sign up from the website footer form
                  anytime.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E6D9D5] bg-[#FAF7F5] text-[11px] uppercase tracking-wider text-[#6E5863]">
                        <th className="py-2.5 px-4">Subscriber</th>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4">Source</th>
                        <th className="py-2.5 px-4">Joined</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6D9D5]">
                      {newsletterSubscribers.map((sub) => (
                        <tr key={sub.id} className="hover:bg-[#FAF7F5]/70">
                          <td className="py-2.5 px-4">
                            <p className="font-medium text-[#23141D]">{sub.name}</p>
                            <p className="text-[#6E5863] font-mono">{sub.email}</p>
                          </td>
                          <td className="py-2.5 px-4 font-medium text-[#5E2347]">{sub.status}</td>
                          <td className="py-2.5 px-4 text-[#6E5863]">{sub.source}</td>
                          <td className="py-2.5 px-4 text-[#6E5863]">{sub.createdAtLabel}</td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onToggleNewsletterSubscriber(sub)}
                                className="px-2.5 py-1 rounded border border-[#E6D9D5] bg-white hover:bg-[#F4ECE9]"
                              >
                                {sub.status === 'subscribed' ? 'Unsubscribe' : 'Resubscribe'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteNewsletterSubscriber(sub.id)}
                                title="Delete subscriber"
                                className="p-1.5 rounded border border-[#E6D9D5] bg-white text-[#9B3B4E] hover:bg-[#FAF3F5]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Branded Design, Noreply Sender Setup & Auto-Send Triggers */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSavingEmailDesign(true);
                  try {
                    await onSaveEmailDesign(emailDesignDraft);
                    notify('Website noreply email setup & branded template rules saved');
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Unable to save email settings.');
                  } finally {
                    setSavingEmailDesign(false);
                  }
                }}
                className="lg:col-span-5 bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
              >
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A] mb-0.5">
                    Website Noreply Sender &amp; Styling
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                    Noreply Setup &amp; Email Style
                  </h2>
                </div>

                <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-3.5 space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5E2347]">
                    Outgoing Website Noreply Setup
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium mb-1">Sender Display Name</label>
                      <input
                        type="text"
                        value={emailDesignDraft.noreplyName || ''}
                        onChange={(e) =>
                          setEmailDesignDraft({ ...emailDesignDraft, noreplyName: e.target.value })
                        }
                        placeholder={contactSettings.studioName}
                        className="w-full px-3 py-1.5 text-xs bg-white border border-[#E6D9D5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium mb-1">Noreply Email</label>
                      <input
                        type="email"
                        value={emailDesignDraft.noreplyEmail || ''}
                        onChange={(e) =>
                          setEmailDesignDraft({ ...emailDesignDraft, noreplyEmail: e.target.value })
                        }
                        placeholder="noreply@willowbrooknursery.com"
                        className="w-full px-3 py-1.5 text-xs bg-white border border-[#E6D9D5] rounded-lg font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium mb-1">
                      Optional Reply-To Address
                    </label>
                    <input
                      type="email"
                      value={emailDesignDraft.replyToEmail || ''}
                      onChange={(e) =>
                        setEmailDesignDraft({ ...emailDesignDraft, replyToEmail: e.target.value })
                      }
                      placeholder={contactSettings.email}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-[#E6D9D5] rounded-lg font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Brand Header Tagline</label>
                  <input
                    type="text"
                    value={emailDesignDraft.brandTagline}
                    onChange={(e) =>
                      setEmailDesignDraft({ ...emailDesignDraft, brandTagline: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Greeting Prefix</label>
                  <input
                    type="text"
                    value={emailDesignDraft.greetingPrefix}
                    onChange={(e) =>
                      setEmailDesignDraft({ ...emailDesignDraft, greetingPrefix: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Studio Signature Line</label>
                  <input
                    type="text"
                    value={emailDesignDraft.signatureLine}
                    onChange={(e) =>
                      setEmailDesignDraft({ ...emailDesignDraft, signatureLine: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Footer Promise Notice</label>
                  <textarea
                    rows={2}
                    value={emailDesignDraft.footerNotice}
                    onChange={(e) =>
                      setEmailDesignDraft({ ...emailDesignDraft, footerNotice: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg"
                  />
                </div>

                <div className="pt-2 border-t border-[#E6D9D5] space-y-2 text-xs">
                  <p className="font-semibold text-[#23141D]">Automatic Dispatch Triggers</p>
                  {(
                    [
                      ['autoSendCartAdd', 'Auto-email when user adds product to cart'],
                      ['autoSendCustomDoll', 'Auto-email when user customizes a doll'],
                      ['autoSendAdoptDoll', 'Auto-email when user adopts a doll'],
                      ['autoSendAccessories', 'Auto-email on Clothing & Accessories order'],
                    ] as const
                  ).map(([field, label]) => (
                    <label key={field} className="flex items-center gap-2 cursor-pointer text-[#4A3842]">
                      <input
                        type="checkbox"
                        checked={Boolean(emailDesignDraft[field])}
                        onChange={(e) =>
                          setEmailDesignDraft({
                            ...emailDesignDraft,
                            [field]: e.target.checked,
                          })
                        }
                        className="w-4 h-4 accent-[#5E2347]"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={savingEmailDesign}
                  className="btn-shine w-full py-2.5 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60"
                >
                  {savingEmailDesign ? 'Saving Email Setup...' : 'Save Noreply & Branded Style'}
                </button>
              </form>

              {/* Live Branded Email Preview */}
              <div className="lg:col-span-7 bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A]">
                      Admin Live Preview
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-[#23141D]">
                      Automatic Trigger Email Preview
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['cart-add', 'Add to Cart'],
                        ['custom-doll', 'Custom Doll'],
                        ['adopt-doll', 'Adopt Doll'],
                        ['accessories-purchase', 'Accessories'],
                      ] as const
                    ).map(([evt, label]) => (
                      <button
                        key={evt}
                        type="button"
                        onClick={() => setPreviewEventType(evt)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                          previewEventType === evt
                            ? 'bg-[#5E2347] text-white border-[#5E2347]'
                            : 'bg-[#FAF7F5] text-[#5A4651] border-[#E6D9D5] hover:bg-[#F4ECE9]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[#6E5863]">
                  <strong>Subject:</strong> {previewEmailTemplate.subject}
                </p>
                <iframe
                  title="Admin Branded Email Preview"
                  sandbox="allow-same-origin"
                  srcDoc={previewEmailTemplate.htmlBody}
                  className="w-full h-[540px] rounded-xl border border-[#E6D9D5] bg-[#FAF7F5]"
                />
              </div>
            </div>

            {/* Sent Emails Outbox Log */}
            <div className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
              <h3 className="font-display text-2xl font-semibold text-[#23141D]">
                Dispatched Collector Emails Archive ({dispatchedEmails.length})
              </h3>
              {dispatchedEmails.length === 0 ? (
                <p className="text-xs text-[#6E5863] py-6 text-center">
                  No automatic emails have been logged yet. Actions like adding to cart, adopting,
                  or commissioning custom dolls will populate this archive immediately.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E6D9D5] bg-[#FAF7F5] text-[11px] uppercase tracking-wider text-[#6E5863]">
                        <th className="py-3 px-4">Recipient</th>
                        <th className="py-3 px-4">Trigger</th>
                        <th className="py-3 px-4">Subject</th>
                        <th className="py-3 px-4">Delivery</th>
                        <th className="py-3 px-4">Sent At</th>
                        <th className="py-3 px-4 text-right">Preview</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6D9D5]">
                      {dispatchedEmails.slice(0, 60).map((em) => (
                        <tr key={em.id} className="hover:bg-[#FAF7F5]/80">
                          <td className="py-3 px-4">
                            <p className="font-medium text-[#23141D]">{em.recipientName}</p>
                            <p className="text-[#6E5863]">{em.recipientEmail}</p>
                          </td>
                          <td className="py-3 px-4 font-mono text-[#5E2347]">{em.eventType}</td>
                          <td className="py-3 px-4 text-[#23141D] max-w-[240px] truncate">
                            {em.subject}
                          </td>
                          <td className="py-3 px-4 text-[#6E5863]">{em.deliveryProvider}</td>
                          <td className="py-3 px-4 text-[#6E5863] whitespace-nowrap">
                            {em.createdAtLabel}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setInspectedOutboxEmail(em)}
                              className="px-2.5 py-1 rounded border border-[#E6D9D5] bg-white hover:bg-[#F4ECE9]"
                            >
                              View HTML
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5C: WEBSITE WEBHOOK & RESELLER API CONTROLS */}
        {activeTab === 'integrations' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-7 space-y-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6D9D5] pb-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A] mb-1">
                    External Website Storefront Connector
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                    Website Product Webhook (Fetch Store Dolls Remotely)
                  </h2>
                  <p className="text-xs text-[#6E5863] mt-1 max-w-2xl">
                    Copy your website webhook URL below to connect partner boutiques or external
                    websites so they can pull your live ready-to-adopt doll catalog. Toggle it
                    disabled anytime to immediately reject external fetches.
                  </p>
                </div>

                {integrationInfo && (
                  <button
                    type="button"
                    disabled={savingIntegrations}
                    onClick={() =>
                      handleUpdateIntegrations({
                        webhookEnabled: !integrationInfo.webhookEnabled,
                      })
                    }
                    className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 ${
                      integrationInfo.webhookEnabled
                        ? 'border border-[#E6D9D5] bg-white text-[#9B3B4E] hover:bg-[#FAF3F5]'
                        : 'bg-[#5E2347] text-white hover:bg-[#471835]'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {integrationInfo.webhookEnabled ? 'Disable Webhook' : 'Enable Webhook'}
                  </button>
                )}
              </div>

              {loadingIntegrations && !integrationInfo ? (
                <p className="text-xs text-[#6E5863]">Loading webhook configuration...</p>
              ) : (
                integrationInfo && (
                  <div className="space-y-4">
                    <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#23141D]">
                          Status:{' '}
                          <span
                            className={
                              integrationInfo.webhookEnabled ? 'text-[#5E2347]' : 'text-[#9B3B4E]'
                            }
                          >
                            {integrationInfo.webhookEnabled ? 'Active (Live Feed)' : 'Disabled (403 Blocked)'}
                          </span>
                        </span>
                        <button
                          type="button"
                          disabled={savingIntegrations}
                          onClick={() => handleUpdateIntegrations({ rotateSecret: true })}
                          className="text-xs font-medium text-[#5E2347] hover:underline inline-flex items-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Rotate Secret Token
                        </button>
                      </div>

                      {(() => {
                        const rawWebhook =
                          integrationInfo.webhookUrlFull || integrationInfo.webhookUrlMasked || '';
                        const resolvedWebhookUrl =
                          rawWebhook.startsWith('http://') || rawWebhook.startsWith('https://')
                            ? rawWebhook
                            : `${typeof window !== 'undefined' ? window.location.origin : ''}${rawWebhook}`;
                        const isPrivateDevPreview = resolvedWebhookUrl.includes('ais-dev-');

                        return (
                          <>
                            <div className="flex flex-wrap items-center gap-2">
                              <code className="flex-1 min-w-0 font-mono text-xs bg-white border border-[#E6D9D5] rounded-lg px-3 py-2 text-[#23141D] break-all">
                                {resolvedWebhookUrl}
                              </code>
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(resolvedWebhookUrl);
                                    setCopiedWebhook(true);
                                    setTimeout(() => setCopiedWebhook(false), 1800);
                                  } catch {
                                    // Ignore clipboard errors
                                  }
                                }}
                                className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white inline-flex items-center gap-1.5"
                              >
                                {copiedWebhook ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                                {copiedWebhook ? 'Copied' : 'Copy Webhook URL'}
                              </button>
                              <button
                                type="button"
                                disabled={testingWebhook}
                                onClick={async () => {
                                  setTestingWebhook(true);
                                  setWebhookTestMsg('');
                                  try {
                                    const tokenMatch = resolvedWebhookUrl.match(/[?&]token=([^&]+)/);
                                    const localTestUrl = tokenMatch
                                      ? `/api/webhook/products?token=${encodeURIComponent(tokenMatch[1])}`
                                      : resolvedWebhookUrl;
                                    const resp = await fetch(localTestUrl);
                                    const data = await resp.json();
                                    if (!resp.ok) {
                                      throw new Error(data?.error || `HTTP ${resp.status}`);
                                    }
                                    setWebhookTestMsg(
                                      `Live feed verified: ${Number(data.count || 0)} products ready with current catalog pricing.`
                                    );
                                  } catch (err) {
                                    setWebhookTestMsg(
                                      `Feed check failed: ${err instanceof Error ? err.message : 'Unable to reach webhook'}`
                                    );
                                  } finally {
                                    setTestingWebhook(false);
                                  }
                                }}
                                className="px-3.5 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#F4ECE9] disabled:opacity-60"
                              >
                                {testingWebhook ? 'Testing...' : 'Test Webhook Feed'}
                              </button>
                            </div>

                            {webhookTestMsg && (
                              <p className="text-xs font-medium text-[#5E2347]">{webhookTestMsg}</p>
                            )}

                            {isPrivateDevPreview && (
                              <p className="text-xs text-[#7D4B16] bg-[#FDF6EC] border border-[#E6D3B3] rounded-lg px-3 py-2 leading-relaxed">
                                Note: You are currently viewing the private developer preview (
                                <code>ais-dev-...</code>). External apps like Lovable cannot reach{' '}
                                <code>ais-dev-</code> URLs because they require your Google sign-in
                                cookie. Click <strong>Share / Deploy</strong> in AI Studio first and
                                copy the Webhook URL from your live <strong>Shared / Deployed</strong>{' '}
                                app URL.
                              </p>
                            )}
                          </>
                        );
                      })()}
                    </div>

                    <div className="border-t border-[#E6D9D5] pt-4 space-y-2.5">
                      <label className="block text-xs font-semibold text-[#23141D]">
                        Optional Outbound Webhook Destination (HTTPS)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="url"
                          value={outboundUrlDraft}
                          onChange={(e) => setOutboundUrlDraft(e.target.value)}
                          placeholder="https://partner-boutique.example.com/hooks/willowbrook"
                          className="flex-1 min-w-[240px] px-3.5 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg"
                        />
                        <button
                          type="button"
                          disabled={savingIntegrations}
                          onClick={() =>
                            handleUpdateIntegrations({ outboundWebhookUrl: outboundUrlDraft.trim() })
                          }
                          className="px-3.5 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white hover:bg-[#F4ECE9]"
                        >
                          Save URL
                        </button>
                        <button
                          type="button"
                          disabled={savingIntegrations || !outboundUrlDraft.trim()}
                          onClick={() => handleUpdateIntegrations({ testOutbound: true })}
                          className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-50"
                        >
                          Test Push Catalog
                        </button>
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>

            <div className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
              <div className="space-y-1">
                <h3 className="font-display text-xl font-semibold text-[#23141D]">
                  Individual User Partner Storefront Access
                </h3>
                <p className="text-xs text-[#6E5863]">
                  Currently{' '}
                  <strong>{users.filter((u) => u.apiAccessEnabled === true).length}</strong> user(s)
                  enabled for partner catalog feeds. All other users remain disabled and see nothing
                  about partner feeds inside their profile.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('users')}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835]"
              >
                Manage Individual Users
              </button>
            </div>
          </div>
        )}

        {/* TAB 6: CONTACT US INFO EDITOR */}
        {activeTab === 'contact' && (
          <div className="max-w-3xl">
            <form
              onSubmit={handleSaveContactSubmit}
              className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-7 space-y-5 shadow-xs"
            >
              <div>
                <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A] mb-1">
                  Website Identity &amp; Live Storefront Details
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                  Website Name, Contact Us &amp; Footer
                </h2>
                <p className="text-xs text-[#6E5863] mt-1 leading-relaxed">
                  Changes saved here automatically update your website name across the header,
                  browser tab, storefront pages, reviews, emails, Contact Us, and footer for every
                  visitor.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E6D9D5]">
                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1">
                    Website / Brand Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={contactDraft.studioName}
                    onChange={(e) =>
                      setContactDraft({ ...contactDraft, studioName: e.target.value })
                    }
                    placeholder="e.g. Willowbrook Nursery"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                  <p className="text-[11px] text-[#6E5863] mt-1">
                    Updates the top header wordmark, page titles, certificates, receipts, footer, and emails immediately.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1">
                    Concierge Email
                  </label>
                  <input
                    type="email"
                    required
                    value={contactDraft.email}
                    onChange={(e) => setContactDraft({ ...contactDraft, email: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    required
                    value={contactDraft.phone}
                    onChange={(e) => setContactDraft({ ...contactDraft, phone: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1">
                    Studio Hours
                  </label>
                  <input
                    type="text"
                    required
                    value={contactDraft.hours}
                    onChange={(e) => setContactDraft({ ...contactDraft, hours: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#23141D] mb-1">
                  Studio Address
                </label>
                <input
                  type="text"
                  required
                  value={contactDraft.address}
                  onChange={(e) => setContactDraft({ ...contactDraft, address: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#23141D] mb-1">
                  Contact Page Highlight Banner
                </label>
                <input
                  type="text"
                  required
                  maxLength={300}
                  value={contactDraft.supportHighlight}
                  onChange={(e) =>
                    setContactDraft({ ...contactDraft, supportHighlight: e.target.value })
                  }
                  placeholder="e.g. Same-business-day replies for ready-to-adopt dolls and custom sculpt slots."
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#23141D] mb-1">
                  Support Notice &amp; Instructions
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={1000}
                  value={contactDraft.responseNotice}
                  onChange={(e) =>
                    setContactDraft({ ...contactDraft, responseNotice: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingContact}
                  className="btn-shine px-5 py-2 rounded-lg text-xs sm:text-sm font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60"
                >
                  {savingContact ? 'Saving Website Settings...' : 'Save Website Name & Contact Live'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 7: STORE IMAGE WATERMARK STUDIO */}
        {activeTab === 'watermark' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSaveWatermarkSubmit}
              className="lg:col-span-7 bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-7 space-y-6 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6D9D5] pb-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A] mb-1">
                    Store Photo Protection &amp; Branding
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                    Store Image Watermark Controls
                  </h2>
                  <p className="text-xs text-[#6E5863] mt-1 leading-relaxed">
                    Turn product watermarks on or off and customize how your nursery mark appears
                    across store doll cards, detail galleries, and fullscreen previews.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={watermarkDraft.enabled}
                  onClick={() =>
                    setWatermarkDraft((prev) => ({ ...prev, enabled: !prev.enabled }))
                  }
                  className={`px-3.5 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-2 transition-colors shrink-0 ${
                    watermarkDraft.enabled
                      ? 'bg-[#5E2347] border-[#5E2347] text-white'
                      : 'bg-[#FAF7F5] border-[#E6D9D5] text-[#5A4651] hover:text-[#23141D]'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  {watermarkDraft.enabled ? 'Watermark Enabled' : 'Watermark Disabled'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-medium text-[#23141D]">
                      Watermark Name
                    </label>
                    {watermarkDraft.text.trim() !== contactSettings.studioName.trim() && (
                      <button
                        type="button"
                        onClick={() =>
                          setWatermarkDraft((prev) => ({
                            ...prev,
                            text: contactSettings.studioName,
                          }))
                        }
                        className="text-[11px] font-medium text-[#5E2347] hover:underline"
                      >
                        Use Current Name
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    maxLength={60}
                    value={watermarkDraft.text}
                    onChange={(e) =>
                      setWatermarkDraft((prev) => ({ ...prev, text: e.target.value }))
                    }
                    placeholder={contactSettings.studioName}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                  <p className="text-[11px] text-[#6E5863] mt-1">
                    {!watermarkDraft.text.trim() ||
                    watermarkDraft.text.trim() === contactSettings.studioName.trim()
                      ? `Using current website name (${contactSettings.studioName}) as default watermark. Type any custom name above to change it.`
                      : `Custom watermark name active. Clear or click "Use Current Name" to restore ${contactSettings.studioName}.`}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1">
                    Secondary Line (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={watermarkDraft.subtext}
                    onChange={(e) =>
                      setWatermarkDraft((prev) => ({ ...prev, subtext: e.target.value }))
                    }
                    placeholder="e.g. Protected Nursery Photo"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                </div>
              </div>

              {/* Watermark Layout Style */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#23141D]">
                  Watermark Appearance Style
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        id: 'diagonal-tiled',
                        title: 'Diagonal Tiled',
                        desc: 'Repeating pattern across entire photo',
                      },
                      {
                        id: 'center-stamp',
                        title: 'Center Stamp',
                        desc: 'Framed nursery seal in photo center',
                      },
                      {
                        id: 'corner-badge',
                        title: 'Corner Badge',
                        desc: 'Neat crest anchored to a corner',
                      },
                      {
                        id: 'bottom-ribbon',
                        title: 'Edge Ribbon',
                        desc: 'Clean translucent band across photo',
                      },
                      {
                        id: 'crosshatch-seal',
                        title: 'Mesh + Corner Seal',
                        desc: 'Soft background pattern plus badge',
                      },
                    ] as { id: WatermarkStyle; title: string; desc: string }[]
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setWatermarkDraft((prev) => ({ ...prev, style: item.id }))
                      }
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        watermarkDraft.style === item.id
                          ? 'border-[#5E2347] bg-[#FAF3F5] ring-1 ring-[#5E2347]'
                          : 'border-[#E6D9D5] bg-white hover:bg-[#FAF7F5]'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#23141D]">{item.title}</p>
                      <p className="text-[11px] text-[#6E5863] mt-0.5 leading-snug">
                        {item.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Placement, Color Tone & Size */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E6D9D5]">
                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                    Placement
                  </label>
                  <select
                    value={watermarkDraft.position}
                    disabled={
                      watermarkDraft.style === 'diagonal-tiled' ||
                      watermarkDraft.style === 'center-stamp'
                    }
                    onChange={(e) =>
                      setWatermarkDraft((prev) => ({
                        ...prev,
                        position: e.target.value as WatermarkPosition,
                      }))
                    }
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347] disabled:opacity-50"
                  >
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                    <option value="center">Center</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                    Color Tone
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'light', label: 'Ivory', dot: 'bg-white border-[#D6C7C2]' },
                        { id: 'dark', label: 'Espresso', dot: 'bg-[#1E1118] border-[#1E1118]' },
                        { id: 'plum', label: 'Plum', dot: 'bg-[#5E2347] border-[#5E2347]' },
                        { id: 'gold', label: 'Gold', dot: 'bg-[#E7C896] border-[#B88B4A]' },
                      ] as { id: WatermarkTone; label: string; dot: string }[]
                    ).map((toneOpt) => (
                      <button
                        key={toneOpt.id}
                        type="button"
                        onClick={() =>
                          setWatermarkDraft((prev) => ({ ...prev, tone: toneOpt.id }))
                        }
                        className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 ${
                          watermarkDraft.tone === toneOpt.id
                            ? 'border-[#5E2347] bg-[#FAF3F5] text-[#5E2347]'
                            : 'border-[#E6D9D5] bg-white text-[#5A4651]'
                        }`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full border ${toneOpt.dot}`} />
                        {toneOpt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                    Text Scale
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'sm', label: 'Small' },
                        { id: 'md', label: 'Medium' },
                        { id: 'lg', label: 'Large' },
                      ] as { id: WatermarkSize; label: string }[]
                    ).map((sz) => (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() =>
                          setWatermarkDraft((prev) => ({ ...prev, size: sz.id }))
                        }
                        className={`py-1.5 rounded-lg border text-[11px] font-medium ${
                          watermarkDraft.size === sz.id
                            ? 'border-[#5E2347] bg-[#5E2347] text-white'
                            : 'border-[#E6D9D5] bg-white text-[#5A4651] hover:text-[#23141D]'
                        }`}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Opacity & Tilt Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[#E6D9D5]">
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-[#23141D] mb-1.5">
                    <span>Watermark Opacity</span>
                    <span className="font-mono tabular-nums text-[#5E2347]">
                      {Math.round(watermarkDraft.opacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.08}
                    max={0.75}
                    step={0.02}
                    value={watermarkDraft.opacity}
                    onChange={(e) =>
                      setWatermarkDraft((prev) => ({
                        ...prev,
                        opacity: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[#5E2347]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-[#23141D] mb-1.5">
                    <span>Rotation Angle</span>
                    <span className="font-mono tabular-nums text-[#5E2347]">
                      {watermarkDraft.rotation}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    step={1}
                    disabled={
                      watermarkDraft.style === 'corner-badge' ||
                      watermarkDraft.style === 'bottom-ribbon'
                    }
                    value={watermarkDraft.rotation}
                    onChange={(e) =>
                      setWatermarkDraft((prev) => ({
                        ...prev,
                        rotation: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[#5E2347] disabled:opacity-40"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#E6D9D5] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setWatermarkDraft({
                      ...DEFAULT_WATERMARK_SETTINGS,
                      text: contactSettings.studioName,
                    })
                  }
                  className="px-3.5 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white text-[#5A4651] hover:text-[#23141D] hover:bg-[#FAF7F5]"
                >
                  Reset to Default
                </button>
                <button
                  type="submit"
                  disabled={savingWatermark}
                  className="btn-shine px-5 py-2 rounded-lg text-xs sm:text-sm font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60"
                >
                  {savingWatermark ? 'Applying Watermark...' : 'Save Watermark Settings Live'}
                </button>
              </div>
            </form>

            {/* Live Store Photo Preview Panel */}
            <div className="lg:col-span-5 bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs lg:sticky lg:top-24">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A]">
                    Live Store Photo Preview
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#23141D]">
                    {watermarkDraft.enabled ? 'Protected Store View' : 'Unwatermarked View'}
                  </h3>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border ${
                    watermarkDraft.enabled
                      ? 'bg-[#FAF3F5] border-[#E6D9D5] text-[#5E2347]'
                      : 'bg-[#FAF7F5] border-[#E6D9D5] text-[#6E5863]'
                  }`}
                >
                  {watermarkDraft.enabled ? 'Active' : 'Off'}
                </span>
              </div>

              <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F4ECE9] border border-[#E6D9D5]">
                <ResilientImage
                  src={products[0]?.images?.[0] || STUDIO_ASSETS.alanna1}
                  alt="Store product watermark preview"
                  className="w-full h-full object-cover select-none"
                />
                <WatermarkOverlay
                  settings={watermarkDraft}
                  studioName={contactSettings.studioName}
                />
              </div>

              <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-3.5 text-xs text-[#5A4651] space-y-1">
                <p className="font-medium text-[#23141D]">Where this applies:</p>
                <p>
                  Shown on store catalog cards, featured nursery editions, full doll galleries,
                  related editions, and zoomed lightbox previews.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 8: NUMBERED CERTIFICATE OF AUTHENTICITY STUDIO */}
        {activeTab === 'certificates' && (
          <CertificateStudio
            studioName={contactSettings.studioName}
            products={products}
            orders={orders}
            prefillOrder={prefillCertificateOrder}
            onClearPrefillOrder={() => setPrefillCertificateOrder(null)}
            onNotify={notify}
            adminSignatureDataUrl={adminSignatureDataUrl}
            onAdminSignatureChange={onAdminSignatureChange}
            onEmailCertificate={(payload) => {
              setComposerMode('certificate-receipt');
              setComposerHandedOffCoa(payload);
              setComposerIncludeCoa(true);
              setComposerIncludeReceipt(true);
              setComposerCoaLanguage(payload.language);
              if (payload.productId) {
                setComposerProductIds([payload.productId]);
              }
              if (payload.orderNumber) {
                const ord = orders.find((o) => o.orderNumber === payload.orderNumber);
                if (ord) setComposerOrderId(ord.id);
              }
              if (payload.recipientEmail) {
                const emailLower = payload.recipientEmail.toLowerCase();
                const matchedUser = users.find((u) => u.email.toLowerCase() === emailLower);
                if (matchedUser) {
                  setSelectedRecipientUids([matchedUser.uid]);
                } else {
                  setExternalEmailsInput(payload.recipientEmail);
                }
              }
              setActiveTab('emails');
              notify(
                `Certificate ${payload.serialNumber} attached to Email Studio — choose recipients and click Send.`
              );
            }}
          />
        )}
      </div>

      {/* PRODUCT CREATE / EDIT / MULTI-IMAGE MODAL */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="w-full max-w-4xl bg-[#FAF7F5] border border-[#E6D9D5] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-white border-b border-[#E6D9D5] flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                {editingProductId ? 'Edit Doll & Gallery Photos' : 'Add New Reborn Doll'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="w-9 h-9 rounded-lg border border-[#E6D9D5] flex items-center justify-center hover:bg-[#F4ECE9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 overflow-y-auto space-y-6">
              {/* Multi-Image Gallery Manager */}
              <div className="bg-white border border-[#E6D9D5] rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#23141D]">
                      Product Photo Gallery ({formData.images.length}/10)
                    </h3>
                    <p className="text-xs text-[#6E5863]">
                      First image is the storefront cover. Upload files from your computer, paste
                      image URLs, or pick studio assets.
                    </p>
                  </div>
                  <label className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] cursor-pointer inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-[#E7C896]" />
                    {uploadingImg ? 'Processing...' : 'Upload Photos'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleUploadFiles}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Image Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {formData.images.map((img, idx) => (
                    <div
                      key={`${img.slice(0, 20)}-${idx}`}
                      className="relative group border border-[#E6D9D5] rounded-lg overflow-hidden bg-[#F4ECE9] aspect-[4/3]"
                    >
                      <ResilientImage
                        src={img}
                        alt={`Product photo ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-black/70 text-white px-2 py-1 flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveImage(idx, -1)}
                            aria-label="Move photo left"
                            className="disabled:opacity-30 hover:text-[#E7C896]"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === formData.images.length - 1}
                            onClick={() => moveImage(idx, 1)}
                            aria-label="Move photo right"
                            className="disabled:opacity-30 hover:text-[#E7C896]"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-[10px]">{idx === 0 ? 'Cover' : `#${idx + 1}`}</span>
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          aria-label="Remove photo"
                          className="text-red-300 hover:text-red-100"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add via URL or Studio Preset */}
                <div className="flex flex-wrap gap-2 pt-2">
                  <input
                    type="url"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="Paste image URL (https://...)"
                    className="flex-1 min-w-[220px] px-3.5 py-2 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white hover:bg-[#F4ECE9]"
                  >
                    Add URL
                  </button>
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value && formData.images.length < 10) {
                        setFormData((prev) => ({
                          ...prev,
                          images: [...prev.images, e.target.value],
                        }));
                      }
                    }}
                    className="px-3 py-2 text-xs bg-white border border-[#E6D9D5] rounded-lg"
                  >
                    <option value="">+ Add Real Doll Photo...</option>
                    <option value={STUDIO_ASSETS.alanna1}>Alanna Toddler (Front)</option>
                    <option value={STUDIO_ASSETS.alanna2}>Alanna Toddler (Detail)</option>
                    <option value={STUDIO_ASSETS.rosie1}>Rosie Full Silicone</option>
                    <option value={STUDIO_ASSETS.crabby1}>Crabby Cakes Toddler</option>
                    <option value={STUDIO_ASSETS.zelda1}>Zelda Painted Whispers</option>
                    <option value={STUDIO_ASSETS.charlotte1}>Charlotte Toddler</option>
                    <option value={STUDIO_ASSETS.swan1}>Swan Princess Toddler</option>
                    <option value={STUDIO_ASSETS.mariana1}>Mariana Curly Reborn</option>
                    <option value={STUDIO_ASSETS.nadia1}>Nadia Curly Infant</option>
                    <option value={STUDIO_ASSETS.piper1}>Baby Piper Mohair</option>
                    <option value={STUDIO_ASSETS.pumpkin1}>Pumpkin Spice Nice</option>
                    <option value={STUDIO_ASSETS.nora1}>Baby Nora</option>
                    <option value={STUDIO_ASSETS.sleeper1}>Smiling Sleeper</option>
                    <option value={STUDIO_ASSETS.daisy1}>Daisy Dreamer</option>
                    <option value={STUDIO_ASSETS.sleepyStar1}>My Sleepy Star</option>
                    <option value={STUDIO_ASSETS.koda1}>Koda Bear</option>
                    <option value={STUDIO_ASSETS.frog1}>Frog Prince</option>
                    <option value={STUDIO_ASSETS.summer1}>Summer Strawberry</option>
                    <option value={STUDIO_ASSETS.rexie1}>Rexie Toddler</option>
                    <option value={STUDIO_ASSETS.kenzo1}>Kenzo Toddler</option>
                    <option value={STUDIO_ASSETS.danny1}>Dapper Danny</option>
                  </select>
                </div>
              </div>

              {/* Core Doll Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Display Title</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Sculpt Kit Name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={formData.sculptName}
                    onChange={(e) => setFormData({ ...formData, sculptName: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Sculptor / Studio</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={formData.sculptor}
                    onChange={(e) => setFormData({ ...formData, sculptor: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value as ProductCategory })
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:col-span-2">
                  <div>
                    <label className="block text-xs font-medium mb-1">Price (USD)</label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={50000}
                      step="0.01"
                      value={formData.price}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          price: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Size (Inches)</label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={60}
                      step={0.5}
                      value={formData.sizeInches}
                      onChange={(e) =>
                        setFormData({ ...formData, sizeInches: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Weight (lbs)</label>
                    <input
                      type="number"
                      required
                      min={0.1}
                      max={50}
                      step={0.1}
                      value={formData.weightLbs}
                      onChange={(e) =>
                        setFormData({ ...formData, weightLbs: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Material &amp; Body</label>
                  <input
                    type="text"
                    required
                    value={formData.material}
                    onChange={(e) => setFormData({ ...formData, material: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Hair Finishing</label>
                  <input
                    type="text"
                    required
                    value={formData.hairType}
                    onChange={(e) => setFormData({ ...formData, hairType: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Eye Color</label>
                  <input
                    type="text"
                    required
                    value={formData.eyeColor}
                    onChange={(e) => setFormData({ ...formData, eyeColor: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Skin Tone</label>
                  <input
                    type="text"
                    required
                    value={formData.skinTone}
                    onChange={(e) => setFormData({ ...formData, skinTone: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Edition Type</label>
                  <select
                    value={formData.editionType}
                    onChange={(e) =>
                      setFormData({ ...formData, editionType: e.target.value as EditionType })
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg"
                  >
                    {EDITIONS.map((ed) => (
                      <option key={ed} value={ed}>
                        {ed}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Stock Available</label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={10000}
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Editorial Description</label>
                <textarea
                  required
                  minLength={10}
                  maxLength={2500}
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={formData.featured}
                    onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                    className="w-4 h-4 accent-[#5E2347]"
                  />
                  Feature on Storefront
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={formData.includeCertificate}
                    onChange={(e) =>
                      setFormData({ ...formData, includeCertificate: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#5E2347]"
                  />
                  Includes Signed COA
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={formData.active !== false}
                    onChange={(e) =>
                      setFormData({ ...formData, active: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#5E2347]"
                  />
                  Active (Visible on Storefront)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E6D9D5]">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium border border-[#E6D9D5] bg-white hover:bg-[#F4ECE9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-5 py-2 rounded-lg text-sm font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60"
                >
                  {savingProduct ? 'Saving Doll...' : 'Save Doll Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ORDER INSPECTOR MODAL */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="w-full max-w-2xl bg-white border border-[#E6D9D5] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E6D9D5] flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold">
                  Order {selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-[#6E5863]">
                  {selectedOrder.customerName} · {selectedOrder.customerEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-9 h-9 rounded-lg border border-[#E6D9D5] flex items-center justify-center hover:bg-[#F4ECE9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOrder} className="p-6 overflow-y-auto space-y-5">
              <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg p-4 text-xs space-y-1.5">
                <p>
                  <strong>Delivery Address:</strong> {selectedOrder.shippingAddress}
                </p>
                <p>
                  <strong>Phone:</strong> {selectedOrder.customerPhone || 'Not provided'}
                </p>
                <p>
                  <strong>Order Total:</strong> {formatCurrency(selectedOrder.totalAmount)}
                </p>
              </div>

              {selectedOrder.customSpecs && (
                <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg p-4 text-xs space-y-1.5">
                  <p className="font-semibold text-[#23141D]">Custom Doll Specifications</p>
                  <p>Sculpt: {selectedOrder.customSpecs.baseSculpt}</p>
                  <p>
                    Size &amp; Weight: {selectedOrder.customSpecs.sizeInches}&quot; ·{' '}
                    {selectedOrder.customSpecs.weightLbs} lbs
                  </p>
                  <p>Material: {selectedOrder.customSpecs.material}</p>
                  <p>Skin Tone: {selectedOrder.customSpecs.skinTone}</p>
                  <p>
                    Hair: {selectedOrder.customSpecs.hairColor} ({selectedOrder.customSpecs.hairStyle})
                  </p>
                  <p>
                    Eyes &amp; Expression: {selectedOrder.customSpecs.eyeColor} ·{' '}
                    {selectedOrder.customSpecs.expression}
                  </p>
                  <p>Outfit: {selectedOrder.customSpecs.outfitStyle}</p>
                  <p>Certificate Name: {selectedOrder.customSpecs.birthCertificateName}</p>
                  <p>
                    Magnetic Pacifier: {selectedOrder.customSpecs.magneticPacifier ? 'Yes' : 'No'}
                  </p>
                  {selectedOrder.customSpecs.artistNotes && (
                    <p>Client Requests: {selectedOrder.customSpecs.artistNotes}</p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Fulfillment Status</label>
                  <select
                    value={orderStatusDraft}
                    onChange={(e) => setOrderStatusDraft(e.target.value as OrderStatus)}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Courier Tracking Number</label>
                  <input
                    type="text"
                    value={orderTrackingDraft}
                    onChange={(e) => setOrderTrackingDraft(e.target.value)}
                    placeholder="e.g. 1Z999AA10123456784"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Studio / Admin Notes</label>
                <textarea
                  rows={3}
                  value={orderNotesDraft}
                  onChange={(e) => setOrderNotesDraft(e.target.value)}
                  placeholder="Internal studio progress notes..."
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E6D9D5]">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenReceipt(selectedOrder);
                      setSelectedOrder(null);
                    }}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white text-[#5E2347] hover:bg-[#FAF3F5] inline-flex items-center gap-1.5"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    Purchase Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPrefillCertificateOrder(selectedOrder);
                      setSelectedOrder(null);
                      setActiveTab('certificates');
                    }}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium border border-[#5E2347]/40 bg-[#FAF3F5] text-[#5E2347] hover:bg-[#F4ECE9] inline-flex items-center gap-1.5"
                  >
                    <Award className="w-3.5 h-3.5" />
                    Generate Certificate
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="px-4 py-2 rounded-lg text-sm font-medium border border-[#E6D9D5] hover:bg-[#F4ECE9]"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={savingOrder}
                    className="px-5 py-2 rounded-lg text-sm font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60"
                  >
                    {savingOrder ? 'Saving...' : 'Update Order'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* USER INSPECTOR MODAL */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="w-full max-w-lg bg-white border border-[#E6D9D5] rounded-2xl shadow-2xl overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E6D9D5] flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold">{selectedUser.displayName}</h2>
                <p className="text-xs text-[#6E5863]">{selectedUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="w-9 h-9 rounded-lg border border-[#E6D9D5] flex items-center justify-center hover:bg-[#F4ECE9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg p-4 text-xs space-y-1.5">
                <p>
                  <strong>Role:</strong> <span className="capitalize">{selectedUser.role}</span>
                </p>
                <p>
                  <strong>Phone:</strong> {selectedUser.phone || 'Not provided'}
                </p>
                <p>
                  <strong>Shipping Address:</strong>{' '}
                  {selectedUser.shippingAddress || 'No address saved'}
                </p>
                <p>
                  <strong>Orders Placed:</strong>{' '}
                  {
                    orders.filter(
                      (o) => o.userId === selectedUser.uid && o.status !== 'Cancelled'
                    ).length
                  }
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Admin Notes on Collector</label>
                <textarea
                  rows={3}
                  value={userNotesDraft}
                  onChange={(e) => setUserNotesDraft(e.target.value)}
                  placeholder="Preferred sculpts, VIP notes, shipping instructions..."
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#E6D9D5]">
                <div>
                  <span className="text-xs font-medium text-[#23141D] block">Partner Storefront Feed</span>
                  <span className="text-[11px] text-[#6E5863]">
                    {selectedUser.apiAccessEnabled === true
                      ? 'Visible & enabled in collector profile'
                      : 'Disabled & completely hidden from user'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={togglingApiUid === selectedUser.uid}
                  onClick={async () => {
                    const nextVal = !(selectedUser.apiAccessEnabled === true);
                    setTogglingApiUid(selectedUser.uid);
                    try {
                      await onToggleUserApiAccess(selectedUser, nextVal);
                      setSelectedUser((prev) =>
                        prev ? { ...prev, apiAccessEnabled: nextVal } : null
                      );
                      notify(
                        nextVal
                          ? `Partner storefront feed enabled for ${selectedUser.displayName}`
                          : `Partner storefront feed disabled for ${selectedUser.displayName}`
                      );
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Unable to toggle partner feed.');
                    } finally {
                      setTogglingApiUid(null);
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium border border-[#E6D9D5] hover:bg-[#F4ECE9]"
                >
                  {selectedUser.apiAccessEnabled === true ? 'Disable Feed' : 'Enable Feed'}
                </button>
              </div>

              {isBootstrappedOwner && (
                <div className="flex items-center justify-between pt-2 border-t border-[#E6D9D5]">
                  <span className="text-xs text-[#6E5863]">Access Role</span>
                  <button
                    type="button"
                    disabled={savingUser}
                    onClick={() =>
                      handleSaveUser(selectedUser.role === 'admin' ? 'customer' : 'admin')
                    }
                    className="px-3.5 py-1.5 rounded-lg text-xs font-medium border border-[#E6D9D5] hover:bg-[#F4ECE9]"
                  >
                    {selectedUser.role === 'admin' ? 'Demote to Customer' : 'Grant Admin Access'}
                  </button>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  className="px-4 py-2 rounded-lg text-sm font-medium border border-[#E6D9D5] hover:bg-[#F4ECE9]"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={savingUser}
                  onClick={() => handleSaveUser()}
                  className="px-5 py-2 rounded-lg text-sm font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60"
                >
                  {savingUser ? 'Saving...' : 'Save Notes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GENERATED REVIEWS POP-UP MODAL */}
      {draftModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setDraftModalOpen(false)}
        >
          <div
            className="w-full max-w-4xl bg-[#FAF7F5] border border-[#E6D9D5] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-white border-b border-[#E6D9D5] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                  Review &amp; Edit Generated Reviews ({selectedDraftCount}/{generatedDrafts.length}{' '}
                  Selected)
                </h2>
                <p className="text-xs text-[#6E5863]">
                  Correct any reviewer name, adjust star ratings or wording, remove unwanted items,
                  then add selected reviews live to the website.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDraftModalOpen(false)}
                className="w-9 h-9 rounded-lg border border-[#E6D9D5] flex items-center justify-center hover:bg-[#F4ECE9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Bulk Toolbar */}
            <div className="px-6 py-3 bg-[#F4ECE9] border-b border-[#E6D9D5] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAllDrafts}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#E6D9D5] text-[#23141D] hover:bg-[#FAF7F5] inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5 text-[#5E2347]" />
                  {allDraftsSelected ? 'Deselect All' : 'Select All'}
                </button>
                <button
                  type="button"
                  onClick={() => setGeneratedDrafts((prev) => prev.filter((d) => d.selected))}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#E6D9D5] text-[#9B3B4E] hover:bg-[#FAF3F5]"
                >
                  Remove Unselected
                </button>
                <button
                  type="button"
                  onClick={handleGenerateReviewsPopup}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#E6D9D5] text-[#5E2347] hover:bg-[#FAF3F5] inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Regenerate Batch
                </button>
              </div>
              <span className="text-xs text-[#5A4651]">
                Target: <strong className="text-[#23141D] capitalize">{genTargetType}</strong> ·{' '}
                <strong className="text-[#23141D] capitalize">{genSentiment}</strong>
              </span>
            </div>

            {/* Draft Cards List */}
            <div className="p-6 overflow-y-auto space-y-4">
              {generatedDrafts.length === 0 ? (
                <div className="bg-white border border-[#E6D9D5] rounded-xl p-8 text-center text-sm text-[#6E5863]">
                  All generated drafts were removed. Click &ldquo;Regenerate Batch&rdquo; to create
                  more.
                </div>
              ) : (
                generatedDrafts.map((draft) => (
                  <div
                    key={draft.draftId}
                    className={`bg-white border rounded-xl p-4 space-y-3 transition-opacity ${
                      draft.selected ? 'border-[#5E2347]/40 shadow-xs' : 'border-[#E6D9D5] opacity-65'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 flex-wrap">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#23141D] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.selected}
                            onChange={(e) =>
                              setGeneratedDrafts((prev) =>
                                prev.map((d) =>
                                  d.draftId === draft.draftId
                                    ? { ...d, selected: e.target.checked }
                                    : d
                                )
                              )
                            }
                            className="w-4 h-4 accent-[#5E2347]"
                          />
                          Include
                        </label>

                        <span className="text-xs px-2 py-0.5 rounded-md bg-[#FAF3F5] border border-[#E6D9D5] text-[#5E2347]">
                          {draft.targetType === 'store' ? 'Store Review' : draft.productTitle}
                        </span>

                        <label className="inline-flex items-center gap-1.5 text-xs text-[#5A4651]">
                          <input
                            type="checkbox"
                            checked={draft.verifiedPurchase}
                            onChange={(e) =>
                              setGeneratedDrafts((prev) =>
                                prev.map((d) =>
                                  d.draftId === draft.draftId
                                    ? { ...d, verifiedPurchase: e.target.checked }
                                    : d
                                )
                              )
                            }
                            className="w-3.5 h-3.5 accent-[#5E2347]"
                          />
                          Verified Badge
                        </label>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              aria-label={`Set ${star} stars`}
                              onClick={() =>
                                setGeneratedDrafts((prev) =>
                                  prev.map((d) =>
                                    d.draftId === draft.draftId
                                      ? {
                                          ...d,
                                          rating: star,
                                          sentiment: star <= 2 ? 'negative' : 'positive',
                                        }
                                      : d
                                  )
                                )
                              }
                              className="p-0.5"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  star <= draft.rating
                                    ? 'fill-[#B88B4A] text-[#B88B4A]'
                                    : 'text-[#D6C5C1]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setGeneratedDrafts((prev) =>
                              prev.filter((d) => d.draftId !== draft.draftId)
                            )
                          }
                          title="Remove this generated review"
                          className="p-1.5 rounded-md border border-[#E6D9D5] text-[#9B3B4E] hover:bg-[#FAF3F5]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#6E5863] mb-1">
                          Reviewer Name
                        </label>
                        <input
                          type="text"
                          value={draft.reviewerName}
                          onChange={(e) =>
                            setGeneratedDrafts((prev) =>
                              prev.map((d) =>
                                d.draftId === draft.draftId
                                  ? { ...d, reviewerName: e.target.value }
                                  : d
                              )
                            )
                          }
                          className="w-full px-3 py-1.5 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#6E5863] mb-1">
                          Country
                        </label>
                        <select
                          value={draft.country}
                          onChange={(e) =>
                            setGeneratedDrafts((prev) =>
                              prev.map((d) =>
                                d.draftId === draft.draftId ? { ...d, country: e.target.value } : d
                              )
                            )
                          }
                          className="w-full px-3 py-1.5 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                        >
                          {REVIEW_COUNTRIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#6E5863] mb-1">
                          Topic Tag
                        </label>
                        <input
                          type="text"
                          value={draft.topic}
                          onChange={(e) =>
                            setGeneratedDrafts((prev) =>
                              prev.map((d) =>
                                d.draftId === draft.draftId ? { ...d, topic: e.target.value } : d
                              )
                            )
                          }
                          className="w-full px-3 py-1.5 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#6E5863] mb-1">
                          Headline
                        </label>
                        <input
                          type="text"
                          value={draft.title}
                          onChange={(e) =>
                            setGeneratedDrafts((prev) =>
                              prev.map((d) =>
                                d.draftId === draft.draftId ? { ...d, title: e.target.value } : d
                              )
                            )
                          }
                          className="w-full px-3 py-1.5 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#6E5863] mb-1">
                        Review Text
                      </label>
                      <textarea
                        rows={2}
                        value={draft.comment}
                        onChange={(e) =>
                          setGeneratedDrafts((prev) =>
                            prev.map((d) =>
                              d.draftId === draft.draftId ? { ...d, comment: e.target.value } : d
                            )
                          )
                        }
                        className="w-full px-3 py-1.5 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="px-6 py-4 bg-white border-t border-[#E6D9D5] flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDraftModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white hover:bg-[#F4ECE9]"
              >
                Close
              </button>
              <button
                type="button"
                disabled={publishingDrafts || selectedDraftCount === 0}
                onClick={handlePublishSelectedDrafts}
                className="btn-shine px-5 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-50"
              >
                {publishingDrafts
                  ? 'Publishing Live...'
                  : `Add ${selectedDraftCount} Selected Review${
                      selectedDraftCount === 1 ? '' : 's'
                    } Live`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT EXISTING LIVE REVIEW MODAL */}
      {editingReview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingReview(null)}
        >
          <div
            className="w-full max-w-lg bg-white border border-[#E6D9D5] rounded-2xl shadow-2xl overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E6D9D5] flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                Edit Published Review
              </h2>
              <button
                type="button"
                onClick={() => setEditingReview(null)}
                className="w-9 h-9 rounded-lg border border-[#E6D9D5] flex items-center justify-center hover:bg-[#F4ECE9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedReview} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Reviewer Name</label>
                  <input
                    type="text"
                    required
                    value={editRevName}
                    onChange={(e) => setEditRevName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E6D9D5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Country</label>
                  <select
                    value={editRevCountry}
                    onChange={(e) => setEditRevCountry(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E6D9D5] rounded-lg"
                  >
                    {REVIEW_COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Star Rating</label>
                  <select
                    value={editRevRating}
                    onChange={(e) => setEditRevRating(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-[#E6D9D5] rounded-lg"
                  >
                    {[5, 4, 3, 2, 1].map((s) => (
                      <option key={s} value={s}>
                        {s} Star{s === 1 ? '' : 's'}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Focus Topic</label>
                  <input
                    type="text"
                    required
                    value={editRevTopic}
                    onChange={(e) => setEditRevTopic(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E6D9D5] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Headline</label>
                <input
                  type="text"
                  required
                  value={editRevTitle}
                  onChange={(e) => setEditRevTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E6D9D5] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Review Text</label>
                <textarea
                  rows={3}
                  required
                  value={editRevComment}
                  onChange={(e) => setEditRevComment(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E6D9D5] rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-[#E6D9D5]">
                <button
                  type="button"
                  onClick={() => setEditingReview(null)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] hover:bg-[#F4ECE9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingReviewEdit}
                  className="px-5 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60"
                >
                  {savingReviewEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AUTO-SEARCHED PRODUCTS APPROVAL POP-UP MODAL */}
      {searchModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setSearchModalOpen(false)}
        >
          <div
            className="w-full max-w-5xl bg-[#FAF7F5] border border-[#E6D9D5] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-white border-b border-[#E6D9D5] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                  Approve Auto-Searched Reborn Dolls ({selectedSearchCount}/{searchedCandidates.length} Selected)
                </h2>
                <p className="text-xs text-[#6E5863]">
                  Review images, adjust titles, pricing, categories, or descriptions, and remove any items you do not want. Nothing is added to your store until you click Approve.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSearchModalOpen(false)}
                aria-label="Close product approval modal"
                className="w-9 h-9 rounded-lg border border-[#E6D9D5] flex items-center justify-center hover:bg-[#F4ECE9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-3 bg-[#F4ECE9] border-b border-[#E6D9D5] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextVal = !allSearchedSelected;
                    setSearchedCandidates((prev) =>
                      prev.map((c) => ({ ...c, selected: nextVal }))
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#E6D9D5] text-[#23141D] hover:bg-[#FAF7F5] inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5 text-[#5E2347]" />
                  {allSearchedSelected ? 'Deselect All' : 'Select All'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSearchedCandidates((prev) => prev.filter((c) => c.selected))
                  }
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#E6D9D5] text-[#9B3B4E] hover:bg-[#FAF3F5]"
                >
                  Remove Unselected
                </button>
                <button
                  type="button"
                  disabled={searchingWebProducts}
                  onClick={handleAutoSearchProducts}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#E6D9D5] text-[#5E2347] hover:bg-[#FAF3F5] inline-flex items-center gap-1 disabled:opacity-60"
                >
                  <RefreshCw className={`w-3 h-3 ${searchingWebProducts ? 'animate-spin' : ''}`} />
                  Refresh Results
                </button>
              </div>

              <span className="text-xs text-[#5A4651]">
                Feed:{' '}
                <strong className="text-[#23141D]">
                  {searchFeedSource === 'live-web' ? 'Live Online Doll Catalog' : 'Nursery Catalog Backup'}
                </strong>
              </span>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {searchedCandidates.length === 0 ? (
                <div className="bg-white border border-[#E6D9D5] rounded-xl p-10 text-center space-y-2">
                  <p className="text-sm text-[#6E5863]">
                    All searched products were removed from this review batch.
                  </p>
                  <button
                    type="button"
                    onClick={handleAutoSearchProducts}
                    className="px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835]"
                  >
                    Search Again
                  </button>
                </div>
              ) : (
                searchedCandidates.map((item) => (
                  <div
                    key={item.candidateId}
                    className={`bg-white border rounded-xl p-4 sm:p-5 space-y-4 transition-opacity ${
                      item.selected ? 'border-[#5E2347]/45 shadow-xs' : 'border-[#E6D9D5] opacity-65'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#23141D] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.selected}
                            onChange={(e) =>
                              setSearchedCandidates((prev) =>
                                prev.map((c) =>
                                  c.candidateId === item.candidateId
                                    ? { ...c, selected: e.target.checked }
                                    : c
                                )
                              )
                            }
                            className="w-4 h-4 accent-[#5E2347]"
                          />
                          Approve for Store
                        </label>
                        <span className="text-xs px-2 py-0.5 rounded-md bg-[#FAF3F5] border border-[#E6D9D5] text-[#5E2347] tabular-nums">
                          {item.sizeInches}&quot; · {item.weightLbs} lbs
                        </span>
                        <span className="text-xs text-[#6E5863]">{item.material}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setSearchedCandidates((prev) =>
                            prev.filter((c) => c.candidateId !== item.candidateId)
                          )
                        }
                        title="Remove from batch"
                        className="px-2.5 py-1 rounded-md text-xs font-medium border border-[#E6D9D5] text-[#9B3B4E] hover:bg-[#FAF3F5] inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                      {/* Thumbnail gallery */}
                      <div className="md:col-span-4 grid grid-cols-3 gap-2">
                        {item.images.map((imgUrl, i) => (
                          <div
                            key={`${item.candidateId}-img-${i}`}
                            className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#F4ECE9] border border-[#E6D9D5]"
                          >
                            <ResilientImage
                              src={imgUrl}
                              alt={`${item.title} photo ${i + 1}`}
                              className="w-full h-full object-cover"
                            />
                            {i === 0 && (
                              <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[10px] bg-black/65 text-white">
                                Cover
                              </span>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Editable product fields */}
                      <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-6">
                          <label className="block text-[11px] font-medium text-[#6E5863] mb-1">
                            Title
                          </label>
                          <input
                            type="text"
                            value={item.title}
                            maxLength={120}
                            onChange={(e) =>
                              setSearchedCandidates((prev) =>
                                prev.map((c) =>
                                  c.candidateId === item.candidateId
                                    ? { ...c, title: e.target.value }
                                    : c
                                )
                              )
                            }
                            className="w-full px-3 py-1.5 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium text-[#6E5863] mb-1">
                            Price (USD)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={50000}
                            step="0.01"
                            value={item.price}
                            onChange={(e) =>
                              setSearchedCandidates((prev) =>
                                prev.map((c) =>
                                  c.candidateId === item.candidateId
                                    ? { ...c, price: Number(e.target.value) }
                                    : c
                                )
                              )
                            }
                            className="w-full px-3 py-1.5 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg tabular-nums focus:outline-none focus:border-[#5E2347]"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium text-[#6E5863] mb-1">
                            Stock
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={1000}
                            value={item.stock}
                            onChange={(e) =>
                              setSearchedCandidates((prev) =>
                                prev.map((c) =>
                                  c.candidateId === item.candidateId
                                    ? { ...c, stock: Number(e.target.value) }
                                    : c
                                )
                              )
                            }
                            className="w-full px-3 py-1.5 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg tabular-nums focus:outline-none focus:border-[#5E2347]"
                          />
                        </div>

                        <div className="sm:col-span-6">
                          <label className="block text-[11px] font-medium text-[#6E5863] mb-1">
                            Sculptor / Artist
                          </label>
                          <input
                            type="text"
                            value={item.sculptor}
                            maxLength={80}
                            onChange={(e) =>
                              setSearchedCandidates((prev) =>
                                prev.map((c) =>
                                  c.candidateId === item.candidateId
                                    ? { ...c, sculptor: e.target.value }
                                    : c
                                )
                              )
                            }
                            className="w-full px-3 py-1.5 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                          />
                        </div>
                        <div className="sm:col-span-6">
                          <label className="block text-[11px] font-medium text-[#6E5863] mb-1">
                            Category
                          </label>
                          <select
                            value={item.category}
                            onChange={(e) =>
                              setSearchedCandidates((prev) =>
                                prev.map((c) =>
                                  c.candidateId === item.candidateId
                                    ? { ...c, category: e.target.value as ProductCategory }
                                    : c
                                )
                              )
                            }
                            className="w-full px-3 py-1.5 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                          >
                            {CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-12">
                          <label className="block text-[11px] font-medium text-[#6E5863] mb-1">
                            Description
                          </label>
                          <textarea
                            rows={2}
                            value={item.description}
                            maxLength={2400}
                            onChange={(e) =>
                              setSearchedCandidates((prev) =>
                                prev.map((c) =>
                                  c.candidateId === item.candidateId
                                    ? { ...c, description: e.target.value }
                                    : c
                                )
                              )
                            }
                            className="w-full px-3 py-1.5 text-xs bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="px-6 py-4 bg-white border-t border-[#E6D9D5] flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSearchModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white hover:bg-[#F4ECE9]"
              >
                Cancel (Do Not Add)
              </button>
              <button
                type="button"
                disabled={approvingSearched || selectedSearchCount === 0}
                onClick={handleApproveSearchedSubmit}
                className="btn-shine px-5 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {approvingSearched ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E7C896]" />
                    Caching Photos &amp; Publishing...
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#E7C896]" />
                    Approve &amp; Add {selectedSearchCount} Product{selectedSearchCount === 1 ? '' : 's'} to Store
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* OUTBOX EMAIL HTML INSPECTOR MODAL */}
      {inspectedOutboxEmail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setInspectedOutboxEmail(null)}
        >
          <div
            className="w-full max-w-3xl bg-white border border-[#E6D9D5] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E6D9D5] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-semibold text-[#23141D] truncate">
                  {inspectedOutboxEmail.subject}
                </h2>
                <p className="text-xs text-[#6E5863] truncate">
                  To: {inspectedOutboxEmail.recipientEmail} · {inspectedOutboxEmail.createdAtLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedOutboxEmail(null)}
                className="w-9 h-9 rounded-lg border border-[#E6D9D5] flex items-center justify-center hover:bg-[#F4ECE9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-[#FAF7F5]">
              <iframe
                title="Outbox Email Preview"
                sandbox="allow-same-origin"
                srcDoc={inspectedOutboxEmail.htmlBody}
                className="w-full h-[540px] rounded-xl border border-[#E6D9D5] bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
