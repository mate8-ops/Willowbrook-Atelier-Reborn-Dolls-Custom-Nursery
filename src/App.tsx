import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EmailAuthProvider,
  User,
  createUserWithEmailAndPassword,
  linkWithCredential,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Clock,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  Menu,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './firebase';
import {
  AdoptionRecord,
  CartItem,
  ContactSettings,
  CustomDollSpecs,
  DispatchedEmail,
  EmailDesignSettings,
  EmailEventType,
  GeneratedReviewDraft,
  NewsletterSubscriber,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  PurchaseReceiptData,
  Review,
  ReviewTargetType,
  SearchedProductCandidate,
  SyncedUserCart,
  UserProfile,
  WatermarkSettings,
} from './types';
import { LEGACY_SEED_IDS, SEED_DOLLS, STUDIO_ASSETS } from './data/seedDolls';
import { SEED_REVIEWS } from './data/seedReviews';
import { SEED_ADOPTION_HISTORY } from './data/seedAdoptionHistory';
import {
  DEFAULT_EMAIL_DESIGN,
  EmailTemplatePayload,
  buildBrandedEmailHtml,
} from './utils/emailTemplates';
import { formatCurrency } from './utils/imageHelpers';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ResilientImage } from './components/ResilientImage';
import {
  DEFAULT_WATERMARK_SETTINGS,
  WATERMARK_CACHE_KEY,
  WatermarkConfig,
  WatermarkOverlay,
  normalizeWatermarkSettings,
} from './components/WatermarkOverlay';
import { ProductDetailPage } from './components/ProductDetailPage';
import { CustomOrderStudio } from './components/CustomOrderStudio';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthPage } from './components/AuthPage';
import { CartCheckoutPage } from './components/CartCheckoutPage';
import { CollectorAccountPage } from './components/CollectorAccountPage';
import { AdoptionRegistryPage } from './components/AdoptionRegistryPage';
import { PurchaseReceiptModal } from './components/PurchaseReceiptModal';
import { buildReceiptFromOrder } from './utils/receiptHelpers';
import {
  DEFAULT_CONTACT_SETTINGS,
  InfoPage,
  InfoPageId,
  NavigationTarget,
} from './components/InfoPages';
import { ReviewsSection, StarRatingRow } from './components/ReviewsSection';

type AppPage =
  | 'home'
  | 'store'
  | 'product'
  | 'custom-order'
  | 'adopted-history'
  | 'orders'
  | 'cart'
  | 'auth'
  | 'admin'
  | InfoPageId;

interface PendingProfileDraft {
  displayName: string;
  phone: string;
  shippingAddress: string;
}

const FILTER_TABS: ('All Dolls' | ProductCategory)[] = [
  'All Dolls',
  'Toddler Dolls',
  'Newborn & Infant',
  'Full-Body Silicone',
  'Limited Editions',
  'Play-Grade Vinyl',
  'Clothing & Accessories',
];

const INFO_PAGE_IDS: InfoPageId[] = [
  'contact',
  'privacy',
  'terms',
  'cookies',
  'refund',
  'shipping',
  'about',
  'craftsmanship',
  'care-guide',
  'sizing-guide',
  'faq',
];

const EASE_EDITORIAL: [number, number, number, number] = [0.16, 1, 0.3, 1];
const DRAFT_STORAGE_KEY = 'willowbrook_pending_reg';
const CATALOG_CACHE_KEY = 'willowbrook_catalog_cache_v11';
const BRAND_SETTINGS_CACHE_KEY = 'willowbrook_brand_settings_v1';
const LEGACY_SEED_ID_SET = new Set<string>(LEGACY_SEED_IDS);
const REMOVED_IMAGE_SUFFIX_RE = /doll-tennis-shoes-(?:pink|white)-white-2\.jpg$/i;
const WATERMARKED_ADOPTION_RE =
  /\/(?:ml-|art-|pack3_|pack4_)|wishes-dreams|puppy-pal|big-boy|swaddlers-rose|reaching-for-stars|lelou|alena|kairi|chrissy|bambi|jayla|andi|lily-heirloom|cuddle-/i;

function readCachedContactSettings(): ContactSettings {
  try {
    const raw = localStorage.getItem(BRAND_SETTINGS_CACHE_KEY);
    if (!raw) return DEFAULT_CONTACT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ContactSettings>;
    return {
      studioName: parsed.studioName?.trim() || DEFAULT_CONTACT_SETTINGS.studioName,
      email: parsed.email?.trim() || DEFAULT_CONTACT_SETTINGS.email,
      phone: parsed.phone !== undefined ? parsed.phone : DEFAULT_CONTACT_SETTINGS.phone,
      address: parsed.address?.trim() || DEFAULT_CONTACT_SETTINGS.address,
      hours: parsed.hours?.trim() || DEFAULT_CONTACT_SETTINGS.hours,
      responseNotice:
        parsed.responseNotice?.trim() || DEFAULT_CONTACT_SETTINGS.responseNotice,
      supportHighlight:
        parsed.supportHighlight !== undefined
          ? parsed.supportHighlight
          : DEFAULT_CONTACT_SETTINGS.supportHighlight,
    };
  } catch {
    return DEFAULT_CONTACT_SETTINGS;
  }
}

function writeCachedContactSettings(settings: ContactSettings): void {
  try {
    localStorage.setItem(BRAND_SETTINGS_CACHE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage unavailability
  }
}

function readCachedWatermarkSettings(): WatermarkConfig {
  try {
    const raw = localStorage.getItem(WATERMARK_CACHE_KEY);
    if (!raw) return DEFAULT_WATERMARK_SETTINGS;
    return normalizeWatermarkSettings(JSON.parse(raw) as Partial<WatermarkConfig>);
  } catch {
    return DEFAULT_WATERMARK_SETTINGS;
  }
}

function writeCachedWatermarkSettings(settings: WatermarkConfig): void {
  try {
    localStorage.setItem(WATERMARK_CACHE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage unavailability
  }
}

const BAG_STORAGE_KEY = 'willowbrook_bag_v1';
const GUEST_ORDERS_STORAGE_KEY = 'willowbrook_guest_orders_v1';
const ADMIN_SIGNATURE_CACHE_KEY = 'wb_admin_handwritten_signature_v1';
const RECEIPT_SIGNATURES_CACHE_KEY = 'wb_admin_receipt_signatures_v1';

interface SavedReceiptSignatureEntry {
  signatureDataUrl: string;
  signedByLabel: string;
}

function readCachedAdminSignature(): string {
  try {
    return localStorage.getItem(ADMIN_SIGNATURE_CACHE_KEY) || '';
  } catch {
    return '';
  }
}

function writeCachedAdminSignature(dataUrl: string): void {
  try {
    if (dataUrl) {
      localStorage.setItem(ADMIN_SIGNATURE_CACHE_KEY, dataUrl);
    } else {
      localStorage.removeItem(ADMIN_SIGNATURE_CACHE_KEY);
    }
  } catch {
    // Ignore storage unavailability
  }
}

function readCachedReceiptSignatures(): Record<string, SavedReceiptSignatureEntry> {
  try {
    const raw = localStorage.getItem(RECEIPT_SIGNATURES_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, SavedReceiptSignatureEntry>) : {};
  } catch {
    return {};
  }
}

function writeCachedReceiptSignatures(map: Record<string, SavedReceiptSignatureEntry>): void {
  try {
    localStorage.setItem(RECEIPT_SIGNATURES_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage unavailability
  }
}

function readCachedCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function writeCachedCart(items: CartItem[]): void {
  try {
    localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage unavailability
  }
}

function readGuestOrders(): Order[] {
  try {
    const raw = localStorage.getItem(GUEST_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Order[]) : [];
  } catch {
    return [];
  }
}

function writeGuestOrders(items: Order[]): void {
  try {
    localStorage.setItem(GUEST_ORDERS_STORAGE_KEY, JSON.stringify(items.slice(0, 25)));
  } catch {
    // Ignore storage unavailability
  }
}

function isInfoPage(page: AppPage): page is InfoPageId {
  return (INFO_PAGE_IDS as string[]).includes(page);
}

function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password should be at least 6 characters.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method -> Email/Password).';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a moment before trying again.';
  }
  if (code === 'auth/requires-recent-login') {
    return 'Please sign out and sign back in cleanly before changing your password.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in popup was closed before completing.';
  }
  return err instanceof Error ? err.message : 'Authentication request failed.';
}

function readDraftForEmail(email: string | null): PendingProfileDraft | null {
  if (!email) return null;
  try {
    const raw = localStorage.getItem(`${DRAFT_STORAGE_KEY}:${email.toLowerCase()}`);
    if (!raw) return null;
    return JSON.parse(raw) as PendingProfileDraft;
  } catch {
    return null;
  }
}

function clearDraftForEmail(email: string | null) {
  if (!email) return;
  try {
    localStorage.removeItem(`${DRAFT_STORAGE_KEY}:${email.toLowerCase()}`);
  } catch {
    // Ignore storage unavailability
  }
}

function MainApp() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [googleSignInEnabled, setGoogleSignInEnabled] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [carts, setCarts] = useState<SyncedUserCart[]>([]);
  const [adoptionRecords, setAdoptionRecords] = useState<AdoptionRecord[]>([]);
  const [emailDesign, setEmailDesign] = useState<
    Omit<EmailDesignSettings, 'updatedBy' | 'updatedAt'>
  >(DEFAULT_EMAIL_DESIGN);
  const [dispatchedEmails, setDispatchedEmails] = useState<DispatchedEmail[]>([]);
  const [newsletterSubscribers, setNewsletterSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [activeReceipt, setActiveReceipt] = useState<PurchaseReceiptData | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterName, setNewsletterName] = useState('');
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const [newsletterStatusMsg, setNewsletterStatusMsg] = useState<string | null>(null);
  const [contactSettings, setContactSettings] = useState<ContactSettings>(() =>
    readCachedContactSettings()
  );
  const [watermarkSettings, setWatermarkSettings] = useState<WatermarkConfig>(() =>
    readCachedWatermarkSettings()
  );
  const [adminSignatureDataUrl, setAdminSignatureDataUrl] = useState<string>(() =>
    readCachedAdminSignature()
  );
  const [receiptSignatures, setReceiptSignatures] = useState<
    Record<string, SavedReceiptSignatureEntry>
  >(() => readCachedReceiptSignatures());

  const [activePage, setActivePage] = useState<AppPage>('home');
  const [returnPage, setReturnPage] = useState<AppPage>('home');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');

  const [activeCategory, setActiveCategory] = useState<'All Dolls' | ProductCategory>('All Dolls');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'sold'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'size-desc'>(
    'featured'
  );
  const [productViewMode, setProductViewMode] = useState<'grid' | 'list'>('grid');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null);
  const [customPreselect, setCustomPreselect] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => readCachedCart());
  const [guestOrders, setGuestOrders] = useState<Order[]>(() => readGuestOrders());
  const [storeMenuOpen, setStoreMenuOpen] = useState(false);

  useEffect(() => {
    writeCachedCart(cart);
  }, [cart]);

  const handleAdminSignatureChange = useCallback((dataUrl: string) => {
    setAdminSignatureDataUrl(dataUrl);
    writeCachedAdminSignature(dataUrl);
  }, []);

  const handleSaveReceiptSignature = useCallback(
    (receiptNumber: string, signatureDataUrl: string, signedByLabel: string) => {
      setReceiptSignatures((prev) => {
        const next = {
          ...prev,
          [receiptNumber]: { signatureDataUrl, signedByLabel },
        };
        writeCachedReceiptSignatures(next);
        return next;
      });
      setActiveReceipt((prev) =>
        prev && prev.receiptNumber === receiptNumber
          ? {
              ...prev,
              signatureDataUrl: signatureDataUrl || undefined,
              signedByLabel,
            }
          : prev
      );
      if (signatureDataUrl && !adminSignatureDataUrl) {
        setAdminSignatureDataUrl(signatureDataUrl);
        writeCachedAdminSignature(signatureDataUrl);
      }
    },
    [adminSignatureDataUrl]
  );

  const pendingRegRef = useRef<Record<string, PendingProfileDraft>>({});
  const handledQueryProductRef = useRef(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const emailedCartIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!storeMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setStoreMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setStoreMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [storeMenuOpen]);

  const navigateTo = useCallback((page: AppPage) => {
    if (page !== 'product') {
      setSelectedProduct(null);
    }
    setStoreMenuOpen(false);
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleInfoNavigation = useCallback(
    (target: NavigationTarget) => {
      navigateTo(target);
    },
    [navigateTo]
  );

  const openAuthPage = useCallback(
    (mode: 'login' | 'register' = 'login', nextReturnPage?: AppPage) => {
      setStoreMenuOpen(false);
      setAuthInitialMode(mode);
      if (nextReturnPage) {
        setReturnPage(nextReturnPage);
      } else if (activePage !== 'auth') {
        setReturnPage(activePage);
      }
      setActivePage('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activePage]
  );

  const syncVerifiedUserSession = useCallback(async (user: User) => {
    if (!user.emailVerified) {
      setUserProfile(null);
      setIsAdmin(false);
      setOrders([]);
      setUsers([]);
      return;
    }

    const isOwner =
      (user.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    let adminFlag = isOwner;
    if (!adminFlag) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        adminFlag = adminSnap.exists();
      } catch {
        adminFlag = false;
      }
    }
    setIsAdmin(adminFlag);

    const emailKey = (user.email || '').toLowerCase();
    const draft = pendingRegRef.current[emailKey] || readDraftForEmail(user.email);

    const userRef = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const newProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'> = {
          uid: user.uid,
          email: user.email || '',
          displayName: draft?.displayName || user.displayName || 'Collector',
          photoURL: user.photoURL || '',
          role: isOwner ? 'admin' : 'customer',
          phone: draft?.phone || '',
          shippingAddress: draft?.shippingAddress || '',
          notes: '',
          ordersCount: 0,
          totalSpent: 0,
        };
        await setDoc(userRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setUserProfile(newProfile);
        delete pendingRegRef.current[emailKey];
        clearDraftForEmail(user.email);
      } else {
        const existing = snap.data() as UserProfile;
        setUserProfile(existing);
        clearDraftForEmail(user.email);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
    }

    if (adminFlag) {
      try {
        const prodSnap = await getDocs(collection(db, 'products'));
        const existingDocs = new Map(prodSnap.docs.map((d) => [d.id, d.data() as Partial<Product>]));
        const legacyToDelete = LEGACY_SEED_IDS.filter((id) => existingDocs.has(id));
        const missingSeeds = SEED_DOLLS.filter((d) => !existingDocs.has(d.id));

        if (legacyToDelete.length > 0) {
          await Promise.all(
            legacyToDelete.map((id) => deleteDoc(doc(db, 'products', id)))
          );
        }

        // Clean stale video-overlay thumbnails on existing shoe products if present
        const staleImageSeedUpdates = SEED_DOLLS.filter((seed) => {
          const existing = existingDocs.get(seed.id);
          if (!existing || !Array.isArray(existing.images)) return false;
          return existing.images.some((img) => REMOVED_IMAGE_SUFFIX_RE.test(String(img)));
        });
        if (staleImageSeedUpdates.length > 0) {
          await Promise.all(
            staleImageSeedUpdates.map((seed) =>
              setDoc(
                doc(db, 'products', seed.id),
                {
                  images: seed.images,
                  updatedAt: serverTimestamp(),
                },
                { merge: true }
              )
            )
          );
        }

        if (prodSnap.empty || missingSeeds.length > 0) {
          const toSeed = prodSnap.empty ? SEED_DOLLS : missingSeeds;
          for (let i = 0; i < toSeed.length; i += 10) {
            const batch = toSeed.slice(i, i + 10);
            await Promise.all(
              batch.map((doll) =>
                setDoc(doc(db, 'products', doll.id), {
                  ...doll,
                  active: doll.active !== false,
                  createdBy: user.uid,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                })
              )
            );
          }
        }

        const priceOrStockSyncs = SEED_DOLLS.filter((seed) => {
          const existing = existingDocs.get(seed.id) as Record<string, unknown> | undefined;
          if (!existing) return false;
          const needsStockBoost = Number(existing.stock ?? 0) < seed.stock;
          const hasLegacyDiscount =
            existing.compareAtPrice !== undefined ||
            existing.discountPercent !== undefined ||
            Number(existing.price ?? 0) !== seed.price;
          return needsStockBoost || hasLegacyDiscount;
        });
        if (priceOrStockSyncs.length > 0) {
          for (let i = 0; i < priceOrStockSyncs.length; i += 10) {
            const batch = priceOrStockSyncs.slice(i, i + 10);
            await Promise.all(
              batch.map((seed) => {
                const existing = existingDocs.get(seed.id);
                const nextStock = Math.max(Number(existing?.stock ?? 0), seed.stock);
                return setDoc(
                  doc(db, 'products', seed.id),
                  {
                    stock: nextStock,
                    price: seed.price,
                    compareAtPrice: deleteField(),
                    discountPercent: deleteField(),
                    updatedAt: serverTimestamp(),
                  },
                  { merge: true }
                );
              })
            );
          }
        }

        // Remove any legacy discounts collection rules so zero storewide discounts remain
        const discSnap = await getDocs(collection(db, 'discounts'));
        if (!discSnap.empty) {
          await Promise.all(discSnap.docs.map((d) => deleteDoc(doc(db, 'discounts', d.id))));
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'products');
      }

      // Purge watermarked/outdated adoption records & sync dedicated adopted sample galleries
      try {
        const histSnap = await getDocs(collection(db, 'adoptionHistory'));
        const existingHist = new Map(
          histSnap.docs.map((d) => [d.id, d.data() as Partial<AdoptionRecord>])
        );
        const seedHistMap = new Map(SEED_ADOPTION_HISTORY.map((h) => [h.id, h]));

        const staleHistDeletes = histSnap.docs
          .filter((d) => {
            const data = d.data() as Partial<AdoptionRecord>;
            const img = String(data.image || '');
            if (WATERMARKED_ADOPTION_RE.test(img)) return true;
            if (d.id.startsWith('adopt-hist-') && !seedHistMap.has(d.id)) return true;
            return false;
          })
          .map((d) => deleteDoc(doc(db, 'adoptionHistory', d.id)));
        if (staleHistDeletes.length > 0) {
          await Promise.all(staleHistDeletes);
        }

        const histToSync = SEED_ADOPTION_HISTORY.filter((h) => {
          const cur = existingHist.get(h.id);
          if (!cur) return true;
          const img = String(cur.image || '');
          const curSamples = Array.isArray(cur.sampleImages) ? cur.sampleImages : [];
          return (
            WATERMARKED_ADOPTION_RE.test(img) ||
            img !== h.image ||
            cur.dollTitle !== h.dollTitle ||
            cur.productId !== h.productId ||
            cur.price !== h.price ||
            curSamples.length !== (h.sampleImages?.length || 0)
          );
        });
        for (let i = 0; i < histToSync.length; i += 8) {
          const chunk = histToSync.slice(i, i + 8);
          await Promise.all(
            chunk.map((rec) => {
              const alreadyExists = existingHist.has(rec.id);
              const basePayload = {
                ...(rec.productId ? { productId: rec.productId } : {}),
                ...(typeof rec.price === 'number' ? { price: rec.price } : {}),
                dollTitle: rec.dollTitle,
                sculptName: rec.sculptName,
                artist: rec.artist,
                category: rec.category,
                editionType: rec.editionType,
                collectorName: rec.collectorName,
                country: rec.country,
                coaNumber: rec.coaNumber,
                image: rec.image,
                sampleImages: rec.sampleImages || [rec.image],
                adoptedAtIso: rec.adoptedAtIso,
                adoptedAtLabel: rec.adoptedAtLabel,
                storyNote: rec.storyNote,
              };
              return setDoc(
                doc(db, 'adoptionHistory', rec.id),
                alreadyExists
                  ? basePayload
                  : {
                      ...basePayload,
                      createdBy: user.uid,
                      createdAt: serverTimestamp(),
                    },
                { merge: true }
              );
            })
          );
        }
      } catch {
        // Non-fatal history sync
      }

      // Seed missing initial store & product reviews & re-link reviews pointing to removed legacy IDs
      try {
        const revSnap = await getDocs(collection(db, 'reviews'));
        const existingRevs = new Map(
          revSnap.docs.map((d) => [d.id, d.data() as Partial<Review>])
        );
        const revsToSync = SEED_REVIEWS.filter((r) => {
          const cur = existingRevs.get(r.id);
          if (!cur) return true;
          return Boolean(cur.productId && LEGACY_SEED_ID_SET.has(cur.productId));
        });
        for (let i = 0; i < revsToSync.length; i += 10) {
          const chunk = revsToSync.slice(i, i + 10);
          await Promise.all(
            chunk.map((r) =>
              setDoc(
                doc(db, 'reviews', r.id),
                {
                  targetType: r.targetType,
                  productId: r.productId,
                  productTitle: r.productTitle,
                  reviewerName: r.reviewerName,
                  country: r.country || 'United States',
                  rating: r.rating,
                  sentiment: r.sentiment,
                  topic: r.topic,
                  title: r.title,
                  comment: r.comment,
                  source: r.source,
                  verifiedPurchase: r.verifiedPurchase,
                  status: r.status,
                  createdBy: user.uid,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                },
                { merge: true }
              )
            )
          );
        }
      } catch {
        // Non-fatal review sync
      }
    }
  }, []);

  // 1. Auth & User Profile Bootstrap (Firestore user/order reads only after emailVerified == true)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (!user) {
        setUserProfile(null);
        setIsAdmin(false);
        setOrders([]);
        setUsers([]);
        setAuthReady(true);
        return;
      }

      await syncVerifiedUserSession(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, [syncVerifiedUserSession]);

  // 2. Public Auth Settings Listener (/settings/auth) -> googleSignInEnabled defaults to false
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'auth'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { googleSignInEnabled?: boolean };
          setGoogleSignInEnabled(Boolean(data.googleSignInEnabled));
        } else {
          setGoogleSignInEnabled(false);
        }
      },
      () => {
        setGoogleSignInEnabled(false);
      }
    );
    return () => unsub();
  }, []);

  // 2b. Public Contact Info & Website Name Listener (/settings/contact)
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'contact'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<ContactSettings>;
          const nextSettings: ContactSettings = {
            studioName: data.studioName?.trim() || DEFAULT_CONTACT_SETTINGS.studioName,
            email: data.email || DEFAULT_CONTACT_SETTINGS.email,
            phone: data.phone !== undefined ? data.phone : DEFAULT_CONTACT_SETTINGS.phone,
            address: data.address || DEFAULT_CONTACT_SETTINGS.address,
            hours: data.hours || DEFAULT_CONTACT_SETTINGS.hours,
            responseNotice: data.responseNotice || DEFAULT_CONTACT_SETTINGS.responseNotice,
            supportHighlight:
              data.supportHighlight !== undefined
                ? data.supportHighlight
                : DEFAULT_CONTACT_SETTINGS.supportHighlight,
          };
          setContactSettings(nextSettings);
          writeCachedContactSettings(nextSettings);
        } else {
          setContactSettings(DEFAULT_CONTACT_SETTINGS);
          writeCachedContactSettings(DEFAULT_CONTACT_SETTINGS);
        }
      },
      () => {
        setContactSettings(DEFAULT_CONTACT_SETTINGS);
      }
    );
    return () => unsub();
  }, []);

  // Keep browser tab <title> and OpenGraph title synced with live website name
  useEffect(() => {
    const siteName = contactSettings.studioName?.trim() || DEFAULT_CONTACT_SETTINGS.studioName;
    let nextTitle = `${siteName} — Reborn Dolls & Custom Nursery`;
    if (activePage === 'product' && selectedProduct) {
      nextTitle = `${selectedProduct.title} — ${siteName}`;
    } else if (activePage === 'store') {
      nextTitle = `Store — ${siteName}`;
    } else if (activePage === 'admin') {
      nextTitle = `${siteName} Administration`;
    } else if (activePage === 'custom-order') {
      nextTitle = `Custom Order Studio — ${siteName}`;
    } else if (activePage === 'adopted-history') {
      nextTitle = `Adoption Registry — ${siteName}`;
    }
    document.title = nextTitle;
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', `${siteName} — Reborn Dolls & Custom Nursery`);
    }
  }, [contactSettings.studioName, activePage, selectedProduct]);

  // 2c. Public Email Design Settings Listener (/settings/emailDesign)
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'emailDesign'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<EmailDesignSettings>;
          setEmailDesign({
            brandTagline: data.brandTagline || DEFAULT_EMAIL_DESIGN.brandTagline,
            greetingPrefix: data.greetingPrefix || DEFAULT_EMAIL_DESIGN.greetingPrefix,
            signatureLine: data.signatureLine || DEFAULT_EMAIL_DESIGN.signatureLine,
            footerNotice: data.footerNotice || DEFAULT_EMAIL_DESIGN.footerNotice,
            noreplyName:
              data.noreplyName !== undefined
                ? data.noreplyName
                : DEFAULT_EMAIL_DESIGN.noreplyName,
            noreplyEmail:
              data.noreplyEmail !== undefined
                ? data.noreplyEmail
                : DEFAULT_EMAIL_DESIGN.noreplyEmail,
            replyToEmail:
              data.replyToEmail !== undefined
                ? data.replyToEmail
                : DEFAULT_EMAIL_DESIGN.replyToEmail,
            autoSendCartAdd:
              data.autoSendCartAdd !== undefined
                ? Boolean(data.autoSendCartAdd)
                : DEFAULT_EMAIL_DESIGN.autoSendCartAdd,
            autoSendCustomDoll:
              data.autoSendCustomDoll !== undefined
                ? Boolean(data.autoSendCustomDoll)
                : DEFAULT_EMAIL_DESIGN.autoSendCustomDoll,
            autoSendAdoptDoll:
              data.autoSendAdoptDoll !== undefined
                ? Boolean(data.autoSendAdoptDoll)
                : DEFAULT_EMAIL_DESIGN.autoSendAdoptDoll,
            autoSendAccessories:
              data.autoSendAccessories !== undefined
                ? Boolean(data.autoSendAccessories)
                : DEFAULT_EMAIL_DESIGN.autoSendAccessories,
            autoSendDiscount:
              data.autoSendDiscount !== undefined
                ? Boolean(data.autoSendDiscount)
                : DEFAULT_EMAIL_DESIGN.autoSendDiscount,
          });
        } else {
          setEmailDesign(DEFAULT_EMAIL_DESIGN);
        }
      },
      () => {
        setEmailDesign(DEFAULT_EMAIL_DESIGN);
      }
    );
    return () => unsub();
  }, []);

  // 2c-ii. Public Store Watermark Settings Listener (/settings/watermark)
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'watermark'),
      (snap) => {
        if (snap.exists()) {
          const next = normalizeWatermarkSettings(snap.data() as Partial<WatermarkSettings>);
          setWatermarkSettings(next);
          writeCachedWatermarkSettings(next);
        } else {
          setWatermarkSettings(DEFAULT_WATERMARK_SETTINGS);
          writeCachedWatermarkSettings(DEFAULT_WATERMARK_SETTINGS);
        }
      },
      () => {
        setWatermarkSettings(DEFAULT_WATERMARK_SETTINGS);
      }
    );
    return () => unsub();
  }, []);

  // 2d. Public Adoption History Listener
  useEffect(() => {
    const unsubHistory = onSnapshot(
      collection(db, 'adoptionHistory'),
      (snap) => {
        const list: AdoptionRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AdoptionRecord, 'id'>),
        }));
        setAdoptionRecords(list);
      },
      () => {
        setAdoptionRecords([]);
      }
    );

    return () => {
      unsubHistory();
    };
  }, []);

  // 3. Public Catalog Listener (/products — remains accessible even when signed out or after app close)
  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('title', 'asc'));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const items: Product[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Product, 'id'>),
        }));
        setProducts(items);
        setProductsLoaded(true);
        if (items.length > 0) {
          try {
            localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(items));
          } catch {
            // Ignore quota errors
          }
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'products');
      }
    );
    return () => unsub();
  }, []);

  // 3b. Reviews Listener (Admins see all; visitors & collectors see published reviews; client-sorted to avoid composite indexes)
  useEffect(() => {
    if (!authReady) return;
    const reviewsQuery = isAdmin
      ? collection(db, 'reviews')
      : query(collection(db, 'reviews'), where('status', '==', 'published'));

    const unsub = onSnapshot(
      reviewsQuery,
      (snapshot) => {
        const list: Review[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Review, 'id'>),
        }));
        list.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() || 0;
          const tb = b.createdAt?.toMillis?.() || 0;
          return tb - ta;
        });
        setReviews(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'reviews');
      }
    );
    return () => unsub();
  }, [authReady, isAdmin]);

  // 4. Verified Authenticated Orders, Users, Carts & Emails Listeners
  useEffect(() => {
    if (!authReady || !currentUser || !currentUser.emailVerified) {
      setDispatchedEmails([]);
      setCarts([]);
      return;
    }

    const ordersQuery = isAdmin
      ? query(collection(db, 'orders'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'orders'), where('userId', '==', currentUser.uid));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const list: Order[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Order, 'id'>),
        }));
        list.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() || 0;
          const tb = b.createdAt?.toMillis?.() || 0;
          return tb - ta;
        });
        setOrders(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      }
    );

    const emailsQuery = isAdmin
      ? collection(db, 'emails')
      : query(collection(db, 'emails'), where('userId', '==', currentUser.uid));

    const unsubEmails = onSnapshot(
      emailsQuery,
      (snapshot) => {
        const list: DispatchedEmail[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DispatchedEmail, 'id'>),
        }));
        list.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() || 0;
          const tb = b.createdAt?.toMillis?.() || 0;
          return tb - ta;
        });
        setDispatchedEmails(list);
      },
      () => {
        setDispatchedEmails([]);
      }
    );

    let unsubUsers = () => {};
    let unsubCarts = () => {};
    let unsubSubscribers = () => {};
    if (isAdmin) {
      const usersQuery = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
      unsubUsers = onSnapshot(
        usersQuery,
        (snapshot) => {
          const list: UserProfile[] = snapshot.docs.map((d) => d.data() as UserProfile);
          setUsers(list);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'users');
        }
      );

      unsubCarts = onSnapshot(
        collection(db, 'carts'),
        (snapshot) => {
          const list: SyncedUserCart[] = snapshot.docs
            .map((d) => d.data() as SyncedUserCart)
            .filter((c) => c.itemCount > 0);
          setCarts(list);
        },
        () => {
          setCarts([]);
        }
      );

      unsubSubscribers = onSnapshot(
        query(collection(db, 'newsletterSubscribers'), orderBy('createdAt', 'desc')),
        (snapshot) => {
          const list: NewsletterSubscriber[] = snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<NewsletterSubscriber, 'id'>),
          }));
          setNewsletterSubscribers(list);
        },
        () => {
          setNewsletterSubscribers([]);
        }
      );
    } else {
      setNewsletterSubscribers([]);
    }

    return () => {
      unsubOrders();
      unsubEmails();
      unsubUsers();
      unsubCarts();
      unsubSubscribers();
    };
  }, [authReady, currentUser, isAdmin]);

  // 4b. Sync current verified user's cart to /carts/{uid} so Admin can view active carts & apply targeted cart discounts
  useEffect(() => {
    if (!authReady || !currentUser || !currentUser.emailVerified) return;
    const cartRef = doc(db, 'carts', currentUser.uid);
    if (cart.length === 0) {
      deleteDoc(cartRef).catch(() => {});
      return;
    }
    const itemCount = cart.reduce((s, item) => s + item.quantity, 0);
    const subtotal = Number(
      cart.reduce((s, item) => s + item.product.price * item.quantity, 0).toFixed(2)
    );
    const itemTitles = cart.map((c) => c.product.title).slice(0, 50);
    setDoc(cartRef, {
      userId: currentUser.uid,
      userEmail: currentUser.email || 'collector@willowbrooknursery.com',
      userName: userProfile?.displayName || currentUser.displayName || 'Collector',
      itemCount,
      subtotal,
      itemTitles,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }, [authReady, currentUser, userProfile?.displayName, cart]);

  // Auth Actions
  const handleLoginEmail = async (email: string, password: string) => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      if (cred.user.emailVerified) {
        await syncVerifiedUserSession(cred.user);
      }
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  };

  const handleRegisterEmail = async (payload: {
    displayName: string;
    email: string;
    password: string;
    phone: string;
    shippingAddress: string;
  }) => {
    const emailKey = payload.email.toLowerCase();
    const draft: PendingProfileDraft = {
      displayName: payload.displayName,
      phone: payload.phone,
      shippingAddress: payload.shippingAddress,
    };
    pendingRegRef.current[emailKey] = draft;
    try {
      localStorage.setItem(`${DRAFT_STORAGE_KEY}:${emailKey}`, JSON.stringify(draft));
    } catch {
      // Ignore storage failures
    }

    try {
      const cred = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
      await updateProfile(cred.user, { displayName: payload.displayName });
      await sendEmailVerification(cred.user);
      setCurrentUser({ ...cred.user } as User);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  };

  const handleResetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) throw new Error('No active session.');
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  };

  const handleRefreshVerification = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const freshUser = auth.currentUser;
    if (freshUser.emailVerified) {
      setCurrentUser({ ...freshUser } as User);
      await syncVerifiedUserSession(freshUser);
      return true;
    }
    return false;
  };

  const handleGoogleSignIn = async () => {
    if (!googleSignInEnabled) {
      throw new Error('Google Sign-In is currently disabled by the studio administrator.');
    }
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user.emailVerified) {
        await syncVerifiedUserSession(cred.user);
      }
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  };

  const handleSignOut = async () => {
    setStoreMenuOpen(false);
    await signOut(auth);
    setOrders([]);
    setUsers([]);
    setUserProfile(null);
    setIsAdmin(false);
    if (activePage === 'admin') {
      navigateTo('home');
    }
  };

  const handleToggleGoogleSignIn = async (enabled: boolean) => {
    if (!currentUser || !isAdmin) return;
    try {
      await setDoc(doc(db, 'settings', 'auth'), {
        googleSignInEnabled: enabled,
        updatedBy: currentUser.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/auth');
    }
  };

  const handleSaveContactSettings = async (
    settings: Omit<ContactSettings, 'updatedBy' | 'updatedAt'>
  ) => {
    if (!currentUser || !isAdmin) return;
    try {
      await setDoc(doc(db, 'settings', 'contact'), {
        ...settings,
        updatedBy: currentUser.uid,
        updatedAt: serverTimestamp(),
      });
      setContactSettings(settings);
      writeCachedContactSettings(settings);
      try {
        const token = await currentUser.getIdToken();
        await fetch('/api/admin/brand', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ studioName: settings.studioName }),
        });
      } catch {
        // Non-blocking server brand cache sync
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/contact');
    }
  };

  const handleChangeAdminPassword = async (currentPassword: string, newPassword: string) => {
    const activeUser = auth.currentUser;
    if (!activeUser || !isAdmin || !activeUser.email) {
      throw new Error('Verified administrator session is required.');
    }
    const hasPassword = activeUser.providerData.some((p) => p.providerId === 'password');
    try {
      if (hasPassword) {
        if (!currentPassword) {
          throw new Error('Enter your current password to confirm the change.');
        }
        const credential = EmailAuthProvider.credential(activeUser.email, currentPassword);
        await reauthenticateWithCredential(activeUser, credential);
        await updatePassword(activeUser, newPassword);
      } else {
        const credential = EmailAuthProvider.credential(activeUser.email, newPassword);
        await linkWithCredential(activeUser, credential);
      }
      setCurrentUser({ ...activeUser } as User);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  };

  const handleSubmitCustomerReview = async (payload: {
    targetType: ReviewTargetType;
    productId: string;
    productTitle: string;
    country: string;
    rating: number;
    topic: string;
    title: string;
    comment: string;
  }) => {
    if (!currentUser || !currentUser.emailVerified) {
      throw new Error('Verified email account required to publish a review.');
    }
    const safeCountry =
      !payload.country || payload.country.trim().toLowerCase() === 'nigeria'
        ? 'United States'
        : payload.country.trim();
    const reviewId = `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const hasVerifiedOrder = orders.some((o) => {
      if (o.status === 'Cancelled' || o.userId !== currentUser.uid) return false;
      if (payload.targetType === 'store') return true;
      return o.items.some((item) => item.productId === payload.productId);
    });

    try {
      await setDoc(doc(db, 'reviews', reviewId), {
        targetType: payload.targetType,
        productId: payload.productId,
        productTitle: payload.productTitle,
        reviewerName: userProfile?.displayName || currentUser.displayName || 'Collector',
        country: safeCountry,
        rating: payload.rating,
        sentiment: payload.rating >= 3 ? 'positive' : 'negative',
        topic: payload.topic,
        title: payload.title,
        comment: payload.comment,
        source: 'customer',
        verifiedPurchase: hasVerifiedOrder,
        status: 'published',
        createdBy: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reviews/${reviewId}`);
    }
  };

  const handlePublishGeneratedReviews = async (drafts: GeneratedReviewDraft[]) => {
    if (!currentUser || !isAdmin) return;
    try {
      await Promise.all(
        drafts.map((d, idx) => {
          const revId = `genrev-${Date.now().toString(36)}-${idx}-${Math.random()
            .toString(36)
            .slice(2, 6)}`;
          const safeCountry =
            !d.country || d.country.trim().toLowerCase() === 'nigeria'
              ? 'United States'
              : d.country.trim();
          return setDoc(doc(db, 'reviews', revId), {
            targetType: d.targetType,
            productId: d.productId,
            productTitle: d.productTitle,
            reviewerName: d.reviewerName.trim() || 'Collector',
            country: safeCountry,
            rating: d.rating,
            sentiment: d.rating <= 2 ? 'negative' : 'positive',
            topic: d.topic.trim() || 'Product Quality & Realism',
            title: d.title.trim(),
            comment: d.comment.trim(),
            source: 'admin-generated',
            verifiedPurchase: Boolean(d.verifiedPurchase),
            status: 'published',
            createdBy: currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        })
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'reviews');
    }
  };

  const handleSyncDefaultReviews = async () => {
    if (!currentUser || !isAdmin) return;
    try {
      for (let i = 0; i < SEED_REVIEWS.length; i += 10) {
        const chunk = SEED_REVIEWS.slice(i, i + 10);
        await Promise.all(
          chunk.map((r) =>
            setDoc(doc(db, 'reviews', r.id), {
              targetType: r.targetType,
              productId: r.productId,
              productTitle: r.productTitle,
              reviewerName: r.reviewerName,
              country: r.country || 'United States',
              rating: r.rating,
              sentiment: r.sentiment,
              topic: r.topic,
              title: r.title,
              comment: r.comment,
              source: r.source,
              verifiedPurchase: r.verifiedPurchase,
              status: r.status,
              createdBy: currentUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          )
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'reviews');
    }
  };

  const handleUpdateReviewAdmin = async (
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
  ) => {
    if (!currentUser || !isAdmin) return;
    try {
      const ref = doc(db, 'reviews', reviewId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        const seedMatch = SEED_REVIEWS.find((r) => r.id === reviewId);
        if (seedMatch) {
          await setDoc(ref, {
            targetType: seedMatch.targetType,
            productId: seedMatch.productId,
            productTitle: seedMatch.productTitle,
            reviewerName: updates.reviewerName ?? seedMatch.reviewerName,
            country: updates.country ?? seedMatch.country ?? 'United States',
            rating: updates.rating ?? seedMatch.rating,
            sentiment: updates.sentiment ?? seedMatch.sentiment,
            topic: updates.topic ?? seedMatch.topic,
            title: updates.title ?? seedMatch.title,
            comment: updates.comment ?? seedMatch.comment,
            source: seedMatch.source,
            verifiedPurchase: updates.verifiedPurchase ?? seedMatch.verifiedPurchase,
            status: updates.status ?? seedMatch.status,
            createdBy: currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return;
        }
      }
      await updateDoc(ref, {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reviews/${reviewId}`);
    }
  };

  const handleDeleteReviewAdmin = async (reviewId: string) => {
    if (!currentUser || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'reviews', reviewId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewId}`);
    }
  };

  // Merge Firestore reviews with seeded default reviews (Firestore overrides by ID, ignoring stale legacy product links)
  const mergedReviews = useMemo(() => {
    const map = new Map<string, Review>();
    for (const r of SEED_REVIEWS) {
      map.set(r.id, r);
    }
    for (const r of reviews) {
      if (r.targetType === 'product' && r.productId && LEGACY_SEED_ID_SET.has(r.productId)) {
        continue;
      }
      map.set(r.id, r);
    }
    const list = Array.from(map.values()).filter(
      (r) => (r.country || '').trim().toLowerCase() !== 'nigeria'
    );
    list.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() || 0;
      const tb = b.createdAt?.toMillis?.() || 0;
      if (ta !== tb) return tb - ta;
      return a.id.localeCompare(b.id);
    });
    return list;
  }, [reviews]);

  const publishedReviews = useMemo(
    () => mergedReviews.filter((r) => r.status === 'published'),
    [mergedReviews]
  );

  // Merge Firestore adoption history with seeded provenance archive (strictly clean & watermark-free)
  const mergedAdoptionHistory = useMemo(() => {
    const seedById = new Map(SEED_ADOPTION_HISTORY.map((rec) => [rec.id, rec]));
    const storeDollImgSet = new Set(SEED_DOLLS.flatMap((d) => d.images));
    const map = new Map<string, AdoptionRecord>();
    for (const rec of SEED_ADOPTION_HISTORY) {
      map.set(rec.id, rec);
    }
    for (const rec of adoptionRecords) {
      const img = String(rec.image || '');
      if (WATERMARKED_ADOPTION_RE.test(img)) {
        const cleanSeed = seedById.get(rec.id);
        if (cleanSeed) map.set(rec.id, cleanSeed);
        continue;
      }
      const cleanSeed = seedById.get(rec.id);
      if (cleanSeed && storeDollImgSet.has(img)) {
        map.set(rec.id, cleanSeed);
        continue;
      }
      if (rec.id.startsWith('adopt-hist-') && !cleanSeed) {
        continue;
      }
      const rawSamples = Array.isArray(rec.sampleImages)
        ? rec.sampleImages.filter((s) => s && !WATERMARKED_ADOPTION_RE.test(String(s)))
        : [];
      map.set(rec.id, {
        ...rec,
        productId: rec.productId || cleanSeed?.productId,
        price: typeof rec.price === 'number' ? rec.price : cleanSeed?.price,
        sampleImages:
          rawSamples.length > 0
            ? rawSamples
            : cleanSeed?.sampleImages || (img ? [img] : []),
      });
    }
    return Array.from(map.values()).sort(
      (a, b) => (Date.parse(b.adoptedAtIso) || 0) - (Date.parse(a.adoptedAtIso) || 0)
    );
  }, [adoptionRecords]);

  const productRatingsMap = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const r of publishedReviews) {
      if (r.targetType !== 'product' || !r.productId) continue;
      const cur = map.get(r.productId) || { sum: 0, count: 0 };
      cur.sum += r.rating;
      cur.count += 1;
      map.set(r.productId, cur);
    }
    return map;
  }, [publishedReviews]);

  // Catalog & Derived Lists (reads live Firestore /products; filters out legacy IDs & stale thumbnails; regular prices only)
  const catalogProducts = useMemo(() => {
    const seedMap = new Map(SEED_DOLLS.map((d) => [d.id, d]));
    const sanitizeProducts = (rawList: Product[]) => {
      const filtered = rawList
        .filter((p) => !LEGACY_SEED_ID_SET.has(p.id))
        .map((p) => {
          const cleanImgs = Array.isArray(p.images)
            ? p.images.filter((img) => !REMOVED_IMAGE_SUFFIX_RE.test(String(img)))
            : [];
          const seedFallback = seedMap.get(p.id);
          const rawRec = p as unknown as Record<string, unknown>;
          const restoredPrice = seedFallback
            ? seedFallback.price
            : typeof rawRec.compareAtPrice === 'number' && rawRec.compareAtPrice > p.price
            ? Number(rawRec.compareAtPrice)
            : p.price;

          const cleanProduct: Product = {
            ...p,
            price: restoredPrice,
            images:
              cleanImgs.length > 0
                ? cleanImgs
                : seedFallback
                ? seedFallback.images
                : p.images,
            stock: seedFallback ? Math.max(Number(p.stock || 0), seedFallback.stock) : p.stock,
          };
          delete (cleanProduct as unknown as Record<string, unknown>).compareAtPrice;
          delete (cleanProduct as unknown as Record<string, unknown>).discountPercent;
          return cleanProduct;
        });

      const presentIds = new Set(filtered.map((p) => p.id));
      const newCleanLux = SEED_DOLLS.filter(
        (d) =>
          (d.id.startsWith('lux-') ||
            d.id.startsWith('col-') ||
            d.id.startsWith('sold-') ||
            d.id.startsWith('baby-')) &&
          !presentIds.has(d.id)
      );
      return newCleanLux.length > 0 ? [...filtered, ...newCleanLux] : filtered;
    };

    if (products.length > 0) return sanitizeProducts(products);
    if (!productsLoaded) {
      try {
        const cached = localStorage.getItem(CATALOG_CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached) as Product[];
          if (Array.isArray(parsed) && parsed.length > 0) return sanitizeProducts(parsed);
        }
      } catch {
        // Fallback to built-in catalog
      }
    }
    return SEED_DOLLS;
  }, [products, productsLoaded]);

  // Public storefront hides disabled dolls (`active === false`) while keeping them accessible in AdminDashboard
  const publicCatalogProducts = useMemo(
    () => catalogProducts.filter((p) => p.active !== false),
    [catalogProducts]
  );

  const availableCount = useMemo(
    () => publicCatalogProducts.filter((p) => p.stock > 0).length,
    [publicCatalogProducts]
  );

  const soldCount = useMemo(
    () => publicCatalogProducts.filter((p) => p.stock <= 0).length,
    [publicCatalogProducts]
  );

  const homeFeaturedProducts = useMemo(() => {
    const featuredInStock = publicCatalogProducts.filter((p) => p.featured && p.stock > 0);
    const otherInStock = publicCatalogProducts.filter((p) => !p.featured && p.stock > 0);
    const featuredSold = publicCatalogProducts.filter((p) => p.featured && p.stock <= 0);
    return [...featuredInStock, ...otherInStock, ...featuredSold].slice(0, 6);
  }, [publicCatalogProducts]);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = publicCatalogProducts.filter((p) => {
      if (activeCategory !== 'All Dolls' && p.category !== activeCategory) return false;
      if (availabilityFilter === 'available' && p.stock <= 0) return false;
      if (availabilityFilter === 'sold' && p.stock > 0) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.sculptName.toLowerCase().includes(q) ||
        p.sculptor.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'size-desc') return b.sizeInches - a.sizeInches;
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.title.localeCompare(b.title);
    });
  }, [publicCatalogProducts, activeCategory, availabilityFilter, searchQuery, sortBy]);

  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return [];
    const others = publicCatalogProducts.filter((p) => p.id !== selectedProduct.id);
    const sameCategory = others.filter((p) => p.category === selectedProduct.category);
    const remaining = others.filter((p) => p.category !== selectedProduct.category);
    return [...sameCategory, ...remaining].slice(0, 4);
  }, [publicCatalogProducts, selectedProduct]);

  // Automatic Branded Email Dispatch & Archive Helper
  const dispatchBrandedEmail = useCallback(
    async (opts: {
      userId: string;
      recipientEmail: string;
      recipientName: string;
      payload: EmailTemplatePayload;
    }) => {
      if (!auth.currentUser || !opts.recipientEmail) return;
      const siteOrigin = typeof window !== 'undefined' ? window.location.origin : '';
      const built = buildBrandedEmailHtml({
        siteOrigin,
        ...opts.payload,
        design: emailDesign,
        studioName: contactSettings.studioName,
        contactEmail: contactSettings.email,
      });

      let deliveryProvider = 'studio-archive';
      try {
        const token = await auth.currentUser.getIdToken();
        const res = await fetch('/api/emails/send', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            recipientEmail: opts.recipientEmail,
            subject: built.subject,
            htmlBody: built.htmlBody,
            fromName: emailDesign.noreplyName || contactSettings.studioName,
            fromEmail: emailDesign.noreplyEmail || '',
            replyTo: emailDesign.replyToEmail || contactSettings.email,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          deliveryProvider = data.provider || 'studio-archive';
        }
      } catch {
        // Fallback silently to Firestore archive even if SMTP/Resend isn't configured
      }

      const emailId = `em-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const nowLabel = new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
      await setDoc(doc(db, 'emails', emailId), {
        userId: opts.userId,
        recipientEmail: opts.recipientEmail.slice(0, 160),
        recipientName: (opts.recipientName || 'Collector').slice(0, 120),
        eventType: opts.payload.eventType,
        subject: built.subject.slice(0, 180),
        previewText: built.previewText.slice(0, 240),
        htmlBody: built.htmlBody.slice(0, 39500),
        deliveryProvider,
        createdAtLabel: nowLabel,
        createdAt: serverTimestamp(),
      });
    },
    [
      emailDesign,
      contactSettings.studioName,
      contactSettings.email,
    ]
  );

  // Cart Actions
  const addToCart = (product: Product, quantity = 1) => {
    const safeQty = Math.max(1, quantity);
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      const maxStock = Math.max(1, product.stock);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: Math.min(i.quantity + safeQty, maxStock) }
            : i
        );
      }
      return [...prev, { product, quantity: Math.min(safeQty, maxStock) }];
    });

    if (
      currentUser &&
      currentUser.emailVerified &&
      currentUser.email &&
      emailDesign.autoSendCartAdd &&
      !emailedCartIdsRef.current.has(product.id)
    ) {
      emailedCartIdsRef.current.add(product.id);
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const rawCartImg = String(product.images?.[0] || '').trim();
      const cartEmailImg =
        rawCartImg.startsWith('data:image/') && rawCartImg.length > 2500
          ? `${origin}/api/public/product-image/${encodeURIComponent(product.id)}`
          : rawCartImg;
      dispatchBrandedEmail({
        userId: currentUser.uid,
        recipientEmail: currentUser.email,
        recipientName: userProfile?.displayName || currentUser.displayName || 'Collector',
        payload: {
          eventType: 'cart-add',
          recipientName: userProfile?.displayName || currentUser.displayName || 'Collector',
          itemTitle: product.title,
          itemPrice: formatCurrency(product.price),
          itemSubtitle: `${product.sizeInches}" · ${product.material}`,
          itemImageUrl: cartEmailImg,
          productLinkUrl: origin ? `${origin}/?product=${encodeURIComponent(product.id)}` : undefined,
        },
      }).catch(() => {});
    }
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const extractSafeCountryFromAddress = (address: string): string => {
    const parts = address
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const tail = parts.length > 0 ? parts[parts.length - 1] : 'United States';
    if (!tail || tail.toLowerCase() === 'nigeria') return 'United States';
    return tail.slice(0, 75);
  };

  // Order Submission (Standard Cart — Guest or Signed-In Collector)
  const handleSubmitCartOrder = async (details: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
  }): Promise<Order> => {
    const itemsSnapshot = [...cart];
    if (itemsSnapshot.length === 0) {
      throw new Error('Your adoption bag is empty.');
    }
    const subtotal = itemsSnapshot.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
    const shippingCost = subtotal >= 500 || subtotal === 0 ? 0 : 28;
    const totalAmount = Number((subtotal + shippingCost).toFixed(2));
    const orderId = `ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const orderNumber = `WB-${Math.floor(1000 + Math.random() * 9000)}`;
    const actorId = currentUser ? currentUser.uid : 'guest';
    const buyerEmail = (details.customerEmail || currentUser?.email || '').trim().slice(0, 160);

    const orderPayload: Omit<Order, 'id' | 'createdAt' | 'updatedAt'> = {
      orderNumber,
      userId: actorId,
      customerName: details.customerName,
      customerEmail: buyerEmail,
      customerPhone: details.customerPhone,
      shippingAddress: details.shippingAddress,
      orderType: 'standard',
      status: 'Pending Review',
      items: itemsSnapshot.map((c) => ({
        productId: c.product.id,
        title: c.product.title,
        sculptName: c.product.sculptName,
        price: c.product.price,
        quantity: c.quantity,
        image: c.product.images[0] || '',
        isCustom: false,
      })),
      subtotal,
      shippingCost,
      totalAmount,
      trackingNumber: '',
      adminNotes: '',
    };

    try {
      await setDoc(doc(db, 'orders', orderId), {
        ...orderPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const now = new Date();
      const adoptedAtIso = now.toISOString();
      const adoptedAtLabel = now.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
      });
      const shortNameParts = details.customerName.trim().split(/\s+/);
      const collectorPublicName =
        shortNameParts.length > 1
          ? `${shortNameParts[0]} ${shortNameParts[1][0]}.`
          : shortNameParts[0] || 'Collector';
      const country = extractSafeCountryFromAddress(details.shippingAddress);

      const dollCartItems = itemsSnapshot.filter(
        (c) => c.product.category !== 'Clothing & Accessories'
      );
      const accessoryCartItems = itemsSnapshot.filter(
        (c) => c.product.category === 'Clothing & Accessories'
      );

      // Record timestamped Adoption History entries for dolls
      await Promise.all(
        dollCartItems.map((c, idx) => {
          const histId = `adp-${Date.now().toString(36)}-${idx}-${Math.random()
            .toString(36)
            .slice(2, 5)}`;
          return setDoc(doc(db, 'adoptionHistory', histId), {
            productId: c.product.id,
            price: c.product.price,
            dollTitle: c.product.title.slice(0, 140),
            sculptName: c.product.sculptName.slice(0, 100),
            artist: c.product.sculptor.slice(0, 80),
            category: c.product.category,
            editionType: c.product.editionType,
            collectorName: collectorPublicName,
            country,
            coaNumber: `COA-${orderNumber}-${idx + 1}`,
            image: c.product.images[0] || '',
            sampleImages: c.product.images.slice(0, 6),
            adoptedAtIso,
            adoptedAtLabel,
            storyNote: `Adopted via ${orderNumber} · ${c.product.material} (${c.product.sizeInches}").`,
            createdBy: actorId,
            createdAt: serverTimestamp(),
          });
        })
      ).catch(() => {});

      // Dispatch automatic branded confirmation email(s) for verified accounts
      if (currentUser && currentUser.emailVerified && currentUser.email) {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const mapCartShowcase = (items: typeof itemsSnapshot) =>
          items.map((i) => {
            const rawImg = String(i.product.images?.[0] || '').trim();
            const imageUrl =
              rawImg.startsWith('data:image/') && rawImg.length > 2500
                ? `${origin}/api/public/product-image/${encodeURIComponent(i.product.id)}`
                : rawImg;
            return {
              id: i.product.id,
              title: `${i.quantity}× ${i.product.title}`,
              subtitle: `${i.product.sizeInches}" · ${i.product.material}`,
              price: formatCurrency(i.product.price * i.quantity),
              imageUrl,
              url: origin ? `${origin}/?product=${encodeURIComponent(i.product.id)}` : undefined,
            };
          });

        if (dollCartItems.length > 0 && emailDesign.autoSendAdoptDoll) {
          dispatchBrandedEmail({
            userId: currentUser.uid,
            recipientEmail: currentUser.email,
            recipientName: details.customerName,
            payload: {
              eventType: 'adopt-doll',
              recipientName: details.customerName,
              orderNumber,
              totalAmount: formatCurrency(totalAmount),
              shippingAddress: details.shippingAddress,
              itemLines: dollCartItems.map(
                (i) => `${i.quantity}× ${i.product.title} (${formatCurrency(i.product.price)})`
              ),
              itemProducts: mapCartShowcase(dollCartItems),
            },
          }).catch(() => {});
        }
        if (accessoryCartItems.length > 0 && emailDesign.autoSendAccessories) {
          dispatchBrandedEmail({
            userId: currentUser.uid,
            recipientEmail: currentUser.email,
            recipientName: details.customerName,
            payload: {
              eventType: 'accessories-purchase',
              recipientName: details.customerName,
              orderNumber,
              totalAmount: formatCurrency(totalAmount),
              shippingAddress: details.shippingAddress,
              itemLines: accessoryCartItems.map(
                (i) => `${i.quantity}× ${i.product.title} (${formatCurrency(i.product.price)})`
              ),
              itemProducts: mapCartShowcase(accessoryCartItems),
            },
          }).catch(() => {});
        }
      }

      const savedOrder: Order = { id: orderId, ...orderPayload };
      if (!currentUser || !currentUser.emailVerified) {
        setGuestOrders((prev) => {
          const next = [savedOrder, ...prev].slice(0, 25);
          writeGuestOrders(next);
          return next;
        });
      }

      setCart([]);
      return savedOrder;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
    }
  };

  // Order Submission (Custom Doll Commission — Guest or Signed-In Collector)
  const handleSubmitCustomOrder = async (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    customSpecs: CustomDollSpecs;
    estimatedPrice: number;
    previewImage: string;
  }): Promise<Order> => {
    const orderId = `cust-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const orderNumber = `WBC-${Math.floor(1000 + Math.random() * 9000)}`;
    const actorId = currentUser ? currentUser.uid : 'guest';
    const buyerEmail = (payload.customerEmail || currentUser?.email || '').trim().slice(0, 160);

    const orderPayload: Omit<Order, 'id' | 'createdAt' | 'updatedAt'> = {
      orderNumber,
      userId: actorId,
      customerName: payload.customerName,
      customerEmail: buyerEmail,
      customerPhone: payload.customerPhone,
      shippingAddress: payload.shippingAddress,
      orderType: 'custom',
      status: 'Pending Review',
      items: [
        {
          productId: 'custom-commission',
          title: `Custom ${payload.customSpecs.baseSculpt}`,
          sculptName: payload.customSpecs.baseSculpt,
          price: payload.estimatedPrice,
          quantity: 1,
          image: payload.previewImage,
          isCustom: true,
        },
      ],
      customSpecs: payload.customSpecs,
      subtotal: payload.estimatedPrice,
      shippingCost: 0,
      totalAmount: payload.estimatedPrice,
      trackingNumber: '',
      adminNotes: '',
    };

    try {
      await setDoc(doc(db, 'orders', orderId), {
        ...orderPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const now = new Date();
      const adoptedAtIso = now.toISOString();
      const adoptedAtLabel = now.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
      });
      const shortNameParts = payload.customerName.trim().split(/\s+/);
      const collectorPublicName =
        shortNameParts.length > 1
          ? `${shortNameParts[0]} ${shortNameParts[1][0]}.`
          : shortNameParts[0] || 'Collector';

      await setDoc(doc(db, 'adoptionHistory', `adp-cust-${Date.now().toString(36)}`), {
        productId: 'custom-commission',
        price: payload.estimatedPrice,
        dollTitle: `Bespoke ${payload.customSpecs.baseSculpt}`.slice(0, 140),
        sculptName: payload.customSpecs.baseSculpt.slice(0, 100),
        artist: `${contactSettings.studioName} Custom Bench`.slice(0, 80),
        category: 'Custom Commission',
        editionType: 'Bespoke Commission',
        collectorName: collectorPublicName,
        country: extractSafeCountryFromAddress(payload.shippingAddress),
        coaNumber: `COA-${orderNumber}`,
        image:
          payload.previewImage || '/src/assets/images/adopted_sample_eloise_1797114000722.jpg',
        sampleImages: payload.previewImage
          ? [payload.previewImage]
          : [
              '/src/assets/images/adopted_sample_eloise_1797114000722.jpg',
              '/src/assets/images/adopted_samples/eloise-detail-1.jpg',
              '/src/assets/images/adopted_samples/eloise-detail-2.jpg',
            ],
        adoptedAtIso,
        adoptedAtLabel,
        storyNote: `Custom commission: ${payload.customSpecs.sizeInches}" ${payload.customSpecs.material}, ${payload.customSpecs.hairColor} mohair.`,
        createdBy: actorId,
        createdAt: serverTimestamp(),
      }).catch(() => {});

      if (currentUser && currentUser.emailVerified && currentUser.email && emailDesign.autoSendCustomDoll) {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const rawPreview = String(payload.previewImage || '').trim();
        const customImg =
          rawPreview && !rawPreview.startsWith('data:image/')
            ? rawPreview
            : customPreselect?.images?.[0] && !customPreselect.images[0].startsWith('data:image/')
            ? customPreselect.images[0]
            : customPreselect?.id
            ? `${origin}/api/public/product-image/${encodeURIComponent(customPreselect.id)}`
            : '/src/assets/images/adopted_sample_eloise_1797114000722.jpg';
        dispatchBrandedEmail({
          userId: currentUser.uid,
          recipientEmail: currentUser.email,
          recipientName: payload.customerName,
          payload: {
            eventType: 'custom-doll',
            recipientName: payload.customerName,
            orderNumber,
            totalAmount: formatCurrency(payload.estimatedPrice),
            itemTitle: `Custom ${payload.customSpecs.baseSculpt}`,
            itemImageUrl: customImg,
            productLinkUrl:
              customPreselect?.id && origin
                ? `${origin}/?product=${encodeURIComponent(customPreselect.id)}`
                : undefined,
            customSpecsSummary: [
              `${payload.customSpecs.baseSculpt} · ${payload.customSpecs.sizeInches}" · ${payload.customSpecs.weightLbs} lbs`,
              `${payload.customSpecs.material} · ${payload.customSpecs.skinTone}`,
              `${payload.customSpecs.hairColor} (${payload.customSpecs.hairStyle}) · ${payload.customSpecs.eyeColor}`,
              `Certificate Name: ${payload.customSpecs.birthCertificateName}`,
            ],
          },
        }).catch(() => {});
      }

      const savedOrder: Order = { id: orderId, ...orderPayload };
      if (!currentUser || !currentUser.emailVerified) {
        setGuestOrders((prev) => {
          const next = [savedOrder, ...prev].slice(0, 25);
          writeGuestOrders(next);
          return next;
        });
      }

      return savedOrder;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
    }
  };

  const handleCancelMyOrder = async (orderId: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleUpdateMyProfile = async (updates: {
    displayName: string;
    phone: string;
    shippingAddress: string;
  }) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        displayName: updates.displayName,
        phone: updates.phone,
        shippingAddress: updates.shippingAddress,
        updatedAt: serverTimestamp(),
      });
      setUserProfile((prev) => (prev ? { ...prev, ...updates } : prev));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  };

  // Admin Product Mutations
  const ensureSeedDollsPersisted = async () => {
    if (!currentUser) return;
    const snap = await getDocs(collection(db, 'products'));
    if (snap.empty) {
      for (let i = 0; i < SEED_DOLLS.length; i += 10) {
        const batch = SEED_DOLLS.slice(i, i + 10);
        await Promise.all(
          batch.map((doll) =>
            setDoc(doc(db, 'products', doll.id), {
              ...doll,
              createdBy: currentUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          )
        );
      }
    }
  };

  const handleCreateProduct = async (
    data: Omit<Product, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!currentUser) return;
    const slug = data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    const id = `${slug || 'doll'}-${Date.now().toString(36)}`;
    const writeData: Record<string, unknown> = {
      ...data,
      createdBy: currentUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    delete writeData.compareAtPrice;
    delete writeData.discountPercent;
    try {
      await ensureSeedDollsPersisted();
      await setDoc(doc(db, 'products', id), writeData);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `products/${id}`);
    }
  };

  const handleUpdateProduct = async (
    productId: string,
    data: Omit<Product, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!currentUser) return;
    try {
      await ensureSeedDollsPersisted();
      const existingSnap = await getDoc(doc(db, 'products', productId));
      if (!existingSnap.exists()) {
        const createData: Record<string, unknown> = {
          ...data,
          createdBy: currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        delete createData.compareAtPrice;
        delete createData.discountPercent;
        await setDoc(doc(db, 'products', productId), createData);
      } else {
        const updateData: Record<string, unknown> = {
          ...data,
          compareAtPrice: deleteField(),
          discountPercent: deleteField(),
          updatedAt: serverTimestamp(),
        };
        await updateDoc(doc(db, 'products', productId), updateData);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${productId}`);
    }
  };

  const handleDuplicateProduct = async (product: Product) => {
    if (!currentUser) return;
    const baseSlug = product.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    const newId = `${baseSlug}-copy-${Date.now().toString(36)}`;
    const copyTitle = `${product.title} (Copy)`.slice(0, 120);
    try {
      await ensureSeedDollsPersisted();
      await setDoc(doc(db, 'products', newId), {
        title: copyTitle,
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
        images: [...product.images],
        stock: product.stock,
        editionType: product.editionType,
        featured: product.featured,
        includeCertificate: product.includeCertificate,
        createdBy: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `products/${newId}`);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteDoc(doc(db, 'products', productId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
    }
  };

  const handleRestoreSeedCatalog = async () => {
    if (!currentUser) return;
    try {
      const prodSnap = await getDocs(collection(db, 'products'));
      const existingIds = new Set(prodSnap.docs.map((d) => d.id));
      await Promise.all(
        LEGACY_SEED_IDS.filter((id) => existingIds.has(id)).map((id) =>
          deleteDoc(doc(db, 'products', id))
        )
      );
      for (let i = 0; i < SEED_DOLLS.length; i += 10) {
        const batch = SEED_DOLLS.slice(i, i + 10);
        await Promise.all(
          batch.map((doll) =>
            setDoc(doc(db, 'products', doll.id), {
              ...doll,
              compareAtPrice: deleteField(),
              discountPercent: deleteField(),
              createdBy: currentUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          )
        );
      }
      const discSnap = await getDocs(collection(db, 'discounts'));
      if (!discSnap.empty) {
        await Promise.all(discSnap.docs.map((d) => deleteDoc(doc(db, 'discounts', d.id))));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
  };

  const handleGetIdToken = useCallback(async (): Promise<string> => {
    if (!auth.currentUser) return '';
    return auth.currentUser.getIdToken();
  }, []);

  const handleApproveSearchedProducts = async (candidates: SearchedProductCandidate[]) => {
    if (!currentUser || !isAdmin) {
      throw new Error('Verified administrator session required to publish products.');
    }
    const batchSuffix = Date.now().toString(36);

    const clampStr = (v: string, minLen: number, maxLen: number, fallback: string) => {
      const cleaned = v.trim();
      if (cleaned.length < minLen) return fallback.slice(0, maxLen);
      return cleaned.slice(0, maxLen);
    };

    try {
      await ensureSeedDollsPersisted();

      for (let i = 0; i < candidates.length; i += 1) {
        const cand = candidates[i];
        // Store permanent validated HTTPS CDN URLs or bundled local asset URLs directly in Firestore
        // so images continue loading after sign-out, server restarts, or across deployments.
        let finalImages = cand.images
          .filter(
            (u) =>
              typeof u === 'string' &&
              u.length > 0 &&
              u.length <= 250000 &&
              (u.startsWith('https://') || u.startsWith('/src/assets/'))
          )
          .slice(0, 10);

        if (finalImages.length === 0) {
          finalImages = [STUDIO_ASSETS.alanna1];
        }

        const slug =
          cand.sourceHandle
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, '-')
            .replace(/^-|-$/g, '')
            .slice(0, 48) || 'doll';
        const prodId = `web-${slug}-${batchSuffix}-${i}`;

        const safeSize = Math.min(60, Math.max(1, Number(cand.sizeInches) || 20));
        const safeWeight = Math.min(50, Math.max(0.1, Number(cand.weightLbs) || 3.2));
        const safePrice = Math.min(50000, Math.max(1, Number(cand.price) || 69.99));
        const safeStock = Math.min(10000, Math.max(0, Math.round(Number(cand.stock) || 3)));

        await setDoc(doc(db, 'products', prodId), {
          title: clampStr(cand.title, 2, 120, 'Imported Reborn Doll'),
          sculptName: clampStr(cand.sculptName, 2, 100, `${safeSize}" Sculpt`),
          sculptor: clampStr(cand.sculptor, 2, 80, 'Willowbrook Nursery Artist'),
          category: cand.category,
          price: Number(safePrice.toFixed(2)),
          sizeInches: safeSize,
          weightLbs: safeWeight,
          material: clampStr(cand.material, 2, 120, 'GentleTouch Vinyl & Cloth Body'),
          hairType: clampStr(cand.hairType, 2, 120, 'Hand-Rooted Mohair'),
          eyeColor: clampStr(cand.eyeColor, 2, 80, 'Lifelike Brown'),
          skinTone: clampStr(cand.skinTone, 2, 80, 'Fair Rosy Mottled'),
          description: clampStr(
            cand.description,
            10,
            2500,
            'Hand-finished reborn collector doll with signed Certificate of Authenticity.'
          ),
          images: finalImages,
          stock: safeStock,
          editionType: cand.editionType,
          featured: Boolean(cand.featured),
          includeCertificate: Boolean(cand.includeCertificate),
          createdBy: currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
  };

  const handleUpdateOrderAdmin = async (
    orderId: string,
    updates: { status: OrderStatus; trackingNumber: string; adminNotes: string }
  ) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status: updates.status,
        trackingNumber: updates.trackingNumber,
        adminNotes: updates.adminNotes,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleDeleteOrderAdmin = async (orderId: string) => {
    try {
      await deleteDoc(doc(db, 'orders', orderId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `orders/${orderId}`);
    }
  };

  const handleToggleProductActive = async (productId: string, nextActive: boolean) => {
    if (!currentUser || !isAdmin) return;
    try {
      await ensureSeedDollsPersisted();
      const ref = doc(db, 'products', productId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        const seedDoll = SEED_DOLLS.find((d) => d.id === productId);
        if (seedDoll) {
          await setDoc(ref, {
            ...seedDoll,
            active: nextActive,
            createdBy: currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return;
        }
      }
      await updateDoc(ref, {
        active: nextActive,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${productId}`);
    }
  };

  const handleToggleUserApiAccess = async (user: UserProfile, enabled: boolean) => {
    if (!currentUser || !isAdmin) return;
    const token = await handleGetIdToken();
    const res = await fetch('/api/admin/partner-access', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ targetUid: user.uid, enabled }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data?.error || 'Could not update partner feed state on server.');
    }
    await updateDoc(doc(db, 'users', user.uid), {
      apiAccessEnabled: enabled,
      ...(enabled ? {} : { apiKeyPrefix: '' }),
      updatedAt: serverTimestamp(),
    });
  };

  const handleSaveEmailDesign = async (
    design: Omit<EmailDesignSettings, 'updatedBy' | 'updatedAt'>
  ) => {
    if (!currentUser || !isAdmin) return;
    try {
      await setDoc(doc(db, 'settings', 'emailDesign'), {
        ...design,
        updatedBy: currentUser.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/emailDesign');
    }
  };

  const handleSendBulkAdminEmail = async (payload: {
    eventType: EmailEventType;
    recipients: Array<{ email: string; name: string; userId: string }>;
    subject: string;
    previewText: string;
    htmlBody: string;
    fromName: string;
    fromEmail: string;
    replyTo?: string;
    attachments?: Array<{ filename: string; contentBase64: string }>;
  }): Promise<{ sentCount: number; provider: string; senderAddress: string }> => {
    if (!currentUser || !isAdmin) {
      throw new Error('Only signed-in admins can dispatch nursery emails.');
    }
    const token = await handleGetIdToken();
    const res = await fetch('/api/admin/emails/bulk', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipients: payload.recipients,
        subject: payload.subject,
        htmlBody: payload.htmlBody,
        fromName: payload.fromName,
        fromEmail: payload.fromEmail,
        replyTo: payload.replyTo,
        attachments: payload.attachments,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Could not send emails right now.');
    }

    const nowLabel = new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
    const results: Array<{
      email: string;
      name: string;
      userId: string;
      provider: string;
      senderUsed: string;
    }> = Array.isArray(data.results) ? data.results : [];

    await Promise.all(
      results.map((r, idx) => {
        const emailId = `em-${Date.now().toString(36)}-${idx}-${Math.random()
          .toString(36)
          .slice(2, 6)}`;
        const safeUserId =
          r.userId && /^[a-zA-Z0-9_-]{1,128}$/.test(r.userId) ? r.userId : 'external';
        return setDoc(doc(db, 'emails', emailId), {
          userId: safeUserId,
          recipientEmail: r.email.slice(0, 160),
          recipientName: (r.name || 'Collector').slice(0, 120),
          eventType: payload.eventType,
          subject: payload.subject.slice(0, 180),
          previewText: (payload.previewText || payload.subject).slice(0, 240),
          htmlBody: payload.htmlBody.slice(0, 39500),
          deliveryProvider: (r.provider || data.provider || 'Website Noreply').slice(0, 60),
          createdAtLabel: nowLabel,
          createdAt: serverTimestamp(),
        });
      })
    );

    return {
      sentCount: Number(data.sentCount || results.length),
      provider: String(data.provider || 'Website Noreply'),
      senderAddress: String(data.senderAddress || `${payload.fromName} <${payload.fromEmail}>`),
    };
  };

  const handleSubscribeNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newsletterEmail.trim().toLowerCase();
    const cleanName = newsletterName.trim() || 'Nursery Subscriber';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setNewsletterStatusMsg('Please enter a valid email address to subscribe.');
      return;
    }
    setNewsletterSubmitting(true);
    setNewsletterStatusMsg(null);
    try {
      const subId = `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const nowLabel = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      await setDoc(doc(db, 'newsletterSubscribers', subId), {
        email: cleanEmail.slice(0, 160),
        name: cleanName.slice(0, 120),
        status: 'subscribed',
        source: 'website-footer',
        createdAtLabel: nowLabel,
        createdAt: serverTimestamp(),
      });
      setNewsletterEmail('');
      setNewsletterName('');
      setNewsletterStatusMsg(
        `Subscribed! ${contactSettings.studioName} will send new nursery arrivals & newsletter editions to ${cleanEmail}.`
      );
    } catch {
      setNewsletterStatusMsg('Could not complete subscription right now. Please try again.');
    } finally {
      setNewsletterSubmitting(false);
    }
  };

  const handleToggleNewsletterSubscriber = async (subscriber: NewsletterSubscriber) => {
    if (!currentUser || !isAdmin) return;
    try {
      await updateDoc(doc(db, 'newsletterSubscribers', subscriber.id), {
        status: subscriber.status === 'subscribed' ? 'unsubscribed' : 'subscribed',
      });
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `newsletterSubscribers/${subscriber.id}`
      );
    }
  };

  const handleDeleteNewsletterSubscriber = async (subscriberId: string) => {
    if (!currentUser || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'newsletterSubscribers', subscriberId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `newsletterSubscribers/${subscriberId}`);
    }
  };

  const handleSaveWatermarkSettings = async (settings: WatermarkConfig) => {
    if (!currentUser || !isAdmin) return;
    const normalized = normalizeWatermarkSettings(settings);
    try {
      await setDoc(doc(db, 'settings', 'watermark'), {
        ...normalized,
        updatedBy: currentUser.uid,
        updatedAt: serverTimestamp(),
      });
      setWatermarkSettings(normalized);
      writeCachedWatermarkSettings(normalized);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/watermark');
    }
  };

  const handleUpdateUserAdmin = async (
    userId: string,
    updates: { role?: 'customer' | 'admin'; notes?: string }
  ) => {
    if (!currentUser) return;
    try {
      const targetUser = users.find((u) => u.uid === userId);
      const patch: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (updates.notes !== undefined) patch.notes = updates.notes;
      if (updates.role !== undefined) {
        patch.role = updates.role;
        if (updates.role === 'admin') {
          await setDoc(doc(db, 'admins', userId), {
            uid: userId,
            email: targetUser?.email || '',
            grantedBy: currentUser.uid,
            createdAt: serverTimestamp(),
          });
        } else {
          await deleteDoc(doc(db, 'admins', userId));
        }
      }
      await updateDoc(doc(db, 'users', userId), patch);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const isBootstrappedOwner =
    Boolean(currentUser?.emailVerified) &&
    (currentUser?.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  const openProductPage = useCallback((product: Product) => {
    setSelectedProduct(product);
    setActivePage('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (handledQueryProductRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const productParam = params.get('product');
    if (!productParam) {
      handledQueryProductRef.current = true;
      return;
    }
    const found =
      publicCatalogProducts.find((p) => p.id === productParam) ||
      catalogProducts.find((p) => p.id === productParam);
    if (found) {
      handledQueryProductRef.current = true;
      openProductPage(found);
    }
  }, [publicCatalogProducts, catalogProducts, openProductPage]);

  const renderViewModeToggle = () => (
    <div
      role="group"
      aria-label="Product display layout"
      className="inline-flex items-center gap-1 p-1 bg-[#F4ECE9] border border-[#E6D9D5] rounded-lg shrink-0"
    >
      <button
        type="button"
        onClick={() => setProductViewMode('grid')}
        aria-pressed={productViewMode === 'grid'}
        title="Grid view"
        className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
          productViewMode === 'grid'
            ? 'bg-white text-[#5E2347] shadow-xs'
            : 'text-[#5A4651] hover:text-[#23141D]'
        }`}
      >
        <LayoutGrid className="w-3.5 h-3.5" />
        <span>Grid</span>
      </button>
      <button
        type="button"
        onClick={() => setProductViewMode('list')}
        aria-pressed={productViewMode === 'list'}
        title="List view"
        className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
          productViewMode === 'list'
            ? 'bg-white text-[#5E2347] shadow-xs'
            : 'text-[#5A4651] hover:text-[#23141D]'
        }`}
      >
        <List className="w-3.5 h-3.5" />
        <span>List</span>
      </button>
    </div>
  );

  const renderDollCard = (product: Product, index: number) => {
    const isHovered = hoveredProductId === product.id;
    const displayImg =
      isHovered && product.images.length > 1 ? product.images[1] : product.images[0];
    const pr = productRatingsMap.get(product.id);

    if (productViewMode === 'list') {
      return (
        <motion.article
          key={`${product.id}-list`}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{
            duration: 0.32,
            delay: Math.min((index % 4) * 0.04, 0.12),
            ease: EASE_EDITORIAL,
          }}
          onMouseEnter={() => setHoveredProductId(product.id)}
          onMouseLeave={() => setHoveredProductId(null)}
          className="card-shine group bg-white border border-[#E6D9D5] rounded-2xl overflow-hidden flex flex-row items-stretch hover:border-[#B88B4A]/70 min-w-0"
        >
          <button
            type="button"
            onClick={() => openProductPage(product)}
            onContextMenu={(e) => {
              if (watermarkSettings.enabled) e.preventDefault();
            }}
            aria-label={`Inspect ${product.title}`}
            className="relative w-28 sm:w-52 md:w-64 shrink-0 bg-[#F4ECE9] overflow-hidden text-left"
          >
            <ResilientImage
              src={displayImg}
              alt={product.title}
              fallbackLabel={product.title}
              className="w-full h-full min-h-[124px] sm:min-h-[180px] object-cover transition-transform duration-500 group-hover:scale-[1.03] select-none"
            />
            {product.stock <= 0 && (
              <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#23141D]/85 text-[#FAF7F5] text-[10px] font-medium tracking-wide pointer-events-none">
                Sold · Adopted
              </span>
            )}
            <WatermarkOverlay
              settings={watermarkSettings}
              studioName={contactSettings.studioName}
              compact
            />
          </button>

          <div className="p-3.5 sm:p-5 lg:p-6 flex-1 flex flex-col justify-between gap-3 min-w-0">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-[#6E5863]">
                <span className="text-[#9E7334] font-medium">{product.sculptor}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{product.sizeInches}&quot;</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{product.weightLbs} lbs</span>
                <span className="hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="hidden sm:inline">{product.category}</span>
              </div>

              <button
                type="button"
                onClick={() => openProductPage(product)}
                className="mt-1 text-left block w-full"
              >
                <h3 className="font-display text-lg sm:text-2xl font-semibold text-[#23141D] group-hover:text-[#5E2347] transition-colors leading-snug">
                  {product.title}
                </h3>
              </button>

              <p className="text-[11px] sm:text-xs text-[#5A4651] mt-1 line-clamp-1 sm:line-clamp-2">
                {product.material} · {product.hairType}
              </p>

              <p className="hidden sm:line-clamp-2 text-xs text-[#6E5863] mt-1.5 leading-relaxed">
                {product.description}
              </p>

              {pr && pr.count > 0 && (
                <div className="flex items-center gap-1.5 mt-2 text-[11px] text-[#5A4651]">
                  <StarRatingRow rating={pr.sum / pr.count} size="sm" />
                  <span className="font-medium text-[#23141D] tabular-nums">
                    {(pr.sum / pr.count).toFixed(1)}
                  </span>
                  <span>({pr.count})</span>
                </div>
              )}
            </div>

            <div className="pt-2.5 sm:pt-3 border-t border-[#E6D9D5] flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-sm sm:text-base font-semibold text-[#5E2347] tabular-nums">
                  {formatCurrency(product.price)}
                </span>
                <span
                  className={`text-[11px] ${
                    product.stock > 0 ? 'text-[#6E5863]' : 'text-[#8C3D4E] font-medium'
                  }`}
                >
                  {product.stock > 0 ? `${product.stock} left` : 'Sold · Adopted Out'}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openProductPage(product)}
                  className="hidden sm:inline-flex px-3 py-1.5 rounded-md text-xs font-medium border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#F4ECE9] transition-colors whitespace-nowrap"
                >
                  Inspect Doll
                </button>
                {product.stock > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(product, 1);
                      navigateTo('cart');
                    }}
                    className="btn-shine px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium bg-[#FAF7F5] border border-[#E6D9D5] text-[#23141D] hover:bg-[#5E2347] hover:text-white hover:border-[#5E2347] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    Adopt
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openProductPage(product)}
                    className="px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium bg-[#F4ECE9] border border-[#E6D9D5] text-[#5E2347] hover:bg-[#5E2347] hover:text-white hover:border-[#5E2347] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    Sold Archive
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.article>
      );
    }

    return (
      <motion.article
        key={`${product.id}-grid`}
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{
          duration: 0.36,
          delay: Math.min((index % 3) * 0.05, 0.12),
          ease: EASE_EDITORIAL,
        }}
        onMouseEnter={() => setHoveredProductId(product.id)}
        onMouseLeave={() => setHoveredProductId(null)}
        className="card-shine group bg-white border border-[#E6D9D5] rounded-2xl overflow-hidden flex flex-col hover:border-[#B88B4A]/70 min-w-0"
      >
        <button
          type="button"
          onClick={() => openProductPage(product)}
          onContextMenu={(e) => {
            if (watermarkSettings.enabled) e.preventDefault();
          }}
          aria-label={`Inspect ${product.title}`}
          className="relative aspect-[4/3] w-full bg-[#F4ECE9] overflow-hidden text-left"
        >
          <ResilientImage
            src={displayImg}
            alt={product.title}
            fallbackLabel={product.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] select-none"
          />
          {product.stock <= 0 && (
            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#23141D]/85 text-[#FAF7F5] text-[10px] font-medium tracking-wide pointer-events-none">
              Sold · Adopted
            </span>
          )}
          <WatermarkOverlay
            settings={watermarkSettings}
            studioName={contactSettings.studioName}
            compact
          />
        </button>

        <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3.5 min-w-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs text-[#6E5863]">
              <span className="text-[#9E7334] font-medium truncate max-w-full">
                {product.sculptor}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{product.sizeInches}&quot;</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{product.weightLbs} lbs</span>
            </div>

            <button
              type="button"
              onClick={() => openProductPage(product)}
              className="mt-1 sm:mt-1.5 text-left block w-full"
            >
              <h3 className="font-display text-base sm:text-xl md:text-2xl font-semibold text-[#23141D] group-hover:text-[#5E2347] transition-colors leading-snug line-clamp-2">
                {product.title}
              </h3>
            </button>

            <p className="text-[11px] sm:text-xs text-[#5A4651] mt-1 line-clamp-2">
              {product.material} · {product.hairType}
            </p>
            {pr && pr.count > 0 && (
              <div className="flex items-center gap-1.5 mt-1.5 sm:mt-2 text-[11px] text-[#5A4651]">
                <StarRatingRow rating={pr.sum / pr.count} size="sm" />
                <span className="font-medium text-[#23141D] tabular-nums">
                  {(pr.sum / pr.count).toFixed(1)}
                </span>
                <span>({pr.count})</span>
              </div>
            )}
          </div>

          <div className="pt-2.5 sm:pt-3 border-t border-[#E6D9D5] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
            <div className="min-w-0 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span className="text-sm sm:text-base font-semibold text-[#5E2347] tabular-nums">
                {formatCurrency(product.price)}
              </span>
              <span
                className={`text-[11px] ${
                  product.stock > 0 ? 'text-[#6E5863]' : 'text-[#8C3D4E] font-medium'
                }`}
              >
                {product.stock > 0 ? `${product.stock} left` : 'Sold · Adopted Out'}
              </span>
            </div>

            {product.stock > 0 ? (
              <button
                type="button"
                onClick={() => {
                  addToCart(product, 1);
                  navigateTo('cart');
                }}
                className="btn-shine px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-md text-[11px] sm:text-xs font-medium bg-[#FAF7F5] border border-[#E6D9D5] text-[#23141D] hover:bg-[#5E2347] hover:text-white hover:border-[#5E2347] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3 h-3" />
                Adopt
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openProductPage(product)}
                className="px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-md text-[11px] sm:text-xs font-medium bg-[#F4ECE9] border border-[#E6D9D5] text-[#5E2347] hover:bg-[#5E2347] hover:text-white hover:border-[#5E2347] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                View Archive
              </button>
            )}
          </div>
        </div>
      </motion.article>
    );
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#FAF7F5] text-[#23141D] flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar with Store & Services Menu Button */}
      <header
        ref={menuRef}
        className="sticky top-0 z-40 w-full bg-[#FAF7F5]/95 backdrop-blur-md border-b border-[#E6D9D5]"
      >
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6 min-w-0">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('home');
            }}
            className="font-display text-lg sm:text-2xl font-semibold tracking-tight text-[#23141D] hover:text-[#5E2347] transition-colors truncate min-w-0"
          >
            {contactSettings.studioName}
          </a>

          {/* Zone 2: Concise Desktop Links */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-6 text-xs lg:text-sm text-[#5A4651]"
          >
            <button
              type="button"
              data-active={activePage === 'store'}
              onClick={() => navigateTo('store')}
              className={`nav-link-underline transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'store'
                  ? 'text-[#5E2347] font-medium'
                  : 'hover:text-[#5E2347]'
              }`}
            >
              Store
            </button>
            <button
              type="button"
              data-active={activePage === 'custom-order'}
              onClick={() => navigateTo('custom-order')}
              className={`nav-link-underline transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'custom-order'
                  ? 'text-[#5E2347] font-medium'
                  : 'hover:text-[#5E2347]'
              }`}
            >
              Custom Order
            </button>
            <button
              type="button"
              data-active={activePage === 'adopted-history'}
              onClick={() => navigateTo('adopted-history')}
              className={`nav-link-underline transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'adopted-history'
                  ? 'text-[#5E2347] font-medium'
                  : 'hover:text-[#5E2347]'
              }`}
            >
              Adopted History
            </button>
            <button
              type="button"
              data-active={activePage === 'orders'}
              onClick={() => navigateTo('orders')}
              className={`nav-link-underline transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'orders' ? 'text-[#5E2347] font-medium' : 'hover:text-[#5E2347]'
              }`}
            >
              My Orders
            </button>
            <button
              type="button"
              data-active={activePage === 'contact'}
              onClick={() => navigateTo('contact')}
              className={`nav-link-underline transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'contact' ? 'text-[#5E2347] font-medium' : 'hover:text-[#5E2347]'
              }`}
            >
              Contact
            </button>
            {isAdmin && (
              <button
                type="button"
                data-active={activePage === 'admin'}
                onClick={() => navigateTo(activePage === 'admin' ? 'home' : 'admin')}
                className={`nav-link-underline transition-colors whitespace-nowrap shrink-0 font-medium ${
                  activePage === 'admin'
                    ? 'text-[#5E2347]'
                    : 'text-[#23141D] hover:text-[#5E2347]'
                }`}
              >
                Admin Studio
              </button>
            )}
          </nav>

          {/* Zone 3: Website Menu Button (Store & Services) + Adoption Bag */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setStoreMenuOpen((prev) => !prev)}
              aria-expanded={storeMenuOpen}
              aria-controls="store-services-menu"
              aria-label="Open Store and Services menu"
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md text-[11px] sm:text-xs font-medium border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                storeMenuOpen
                  ? 'bg-[#FAF3F5] border-[#5E2347] text-[#5E2347]'
                  : 'bg-white border-[#E6D9D5] text-[#23141D] hover:border-[#B88B4A] hover:text-[#5E2347]'
              }`}
            >
              {storeMenuOpen ? (
                <X className="w-3.5 h-3.5" />
              ) : (
                <Menu className="w-3.5 h-3.5" />
              )}
              <span>Menu</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('cart')}
              className="btn-shine px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-md text-[11px] sm:text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs"
            >
              <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#E7C896]" />
              <span className="sm:hidden">Bag ({cartCount})</span>
              <span className="hidden sm:inline">Adoption Bag ({cartCount})</span>
            </button>
          </div>

          {/* Store & Services Website Menu Panel */}
          <AnimatePresence>
            {storeMenuOpen && (
              <motion.div
                id="store-services-menu"
                role="region"
                aria-label="Store and Services menu"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.18, ease: EASE_EDITORIAL }}
                className="absolute right-4 sm:right-6 lg:right-10 top-full mt-2 w-[min(92vw,310px)] bg-white border border-[#E6D9D5] rounded-2xl shadow-lg p-3 z-50"
              >
                <div className="px-3 pt-1 pb-2 border-b border-[#E6D9D5]">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-[#9E7334]">
                    Store &amp; Services
                  </p>
                </div>

                <ul className="py-1.5 space-y-0.5 text-sm">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateTo('store')}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center justify-between ${
                        activePage === 'store'
                          ? 'bg-[#FAF3F5] text-[#5E2347] font-medium'
                          : 'text-[#23141D] hover:bg-[#FAF7F5] hover:text-[#5E2347]'
                      }`}
                    >
                      <span>Store (All {publicCatalogProducts.length} Items)</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#9E7334]" />
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateTo('custom-order')}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                        activePage === 'custom-order'
                          ? 'bg-[#FAF3F5] text-[#5E2347] font-medium'
                          : 'text-[#23141D] hover:bg-[#FAF7F5] hover:text-[#5E2347]'
                      }`}
                    >
                      Custom Order Studio
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateTo('adopted-history')}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                        activePage === 'adopted-history'
                          ? 'bg-[#FAF3F5] text-[#5E2347] font-medium'
                          : 'text-[#23141D] hover:bg-[#FAF7F5] hover:text-[#5E2347]'
                      }`}
                    >
                      Adopted Dolls History
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateTo('orders')}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                        activePage === 'orders'
                          ? 'bg-[#FAF3F5] text-[#5E2347] font-medium'
                          : 'text-[#23141D] hover:bg-[#FAF7F5] hover:text-[#5E2347]'
                      }`}
                    >
                      Order Tracking &amp; Profile
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateTo('cart')}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center justify-between ${
                        activePage === 'cart'
                          ? 'bg-[#FAF3F5] text-[#5E2347] font-medium'
                          : 'text-[#23141D] hover:bg-[#FAF7F5] hover:text-[#5E2347]'
                      }`}
                    >
                      <span>Adoption Bag</span>
                      <span className="text-xs font-medium text-[#5E2347] tabular-nums">
                        ({cartCount})
                      </span>
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateTo('contact')}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                        activePage === 'contact'
                          ? 'bg-[#FAF3F5] text-[#5E2347] font-medium'
                          : 'text-[#23141D] hover:bg-[#FAF7F5] hover:text-[#5E2347]'
                      }`}
                    >
                      Contact Us
                    </button>
                  </li>
                  {isAdmin && (
                    <li>
                      <button
                        type="button"
                        onClick={() => navigateTo(activePage === 'admin' ? 'home' : 'admin')}
                        className={`w-full text-left px-3 py-2 rounded-lg font-medium transition-colors ${
                          activePage === 'admin'
                            ? 'bg-[#FAF3F5] text-[#5E2347]'
                            : 'text-[#5E2347] hover:bg-[#FAF7F5]'
                        }`}
                      >
                        Admin Studio
                      </button>
                    </li>
                  )}
                </ul>

                <div className="pt-2 border-t border-[#E6D9D5]">
                  {currentUser ? (
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-[#5A4651] hover:bg-[#FAF7F5] hover:text-[#5E2347] transition-colors"
                    >
                      Sign Out ({userProfile?.displayName || currentUser.email})
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openAuthPage('login')}
                      className="btn-shine w-full px-3 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] text-center"
                    >
                      Sign In / Create Account
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Verification Reminder Strip for Unverified Email Accounts */}
      {currentUser && !currentUser.emailVerified && activePage !== 'auth' && (
        <div className="bg-[#FAF3F5] border-b border-[#E6D9D5] px-4 py-2 text-center text-xs text-[#5E2347] flex flex-wrap items-center justify-center gap-2">
          <span>Please verify {currentUser.email} to unlock orders and saved addresses.</span>
          <button
            type="button"
            onClick={() => openAuthPage('login')}
            className="underline font-medium hover:text-[#471835]"
          >
            Verify Email
          </button>
        </div>
      )}

      {/* PAGE ROUTER: Dedicated Frontpage, Dedicated Store Page, Custom Studio, Legal & Contact Pages */}
      {activePage === 'admin' && isAdmin ? (
        <main className="flex-1 min-w-0">
          <AdminDashboard
            products={catalogProducts}
            orders={orders}
            users={users}
            reviews={mergedReviews}
            carts={carts}
            emailDesign={emailDesign}
            dispatchedEmails={dispatchedEmails}
            contactSettings={contactSettings}
            isBootstrappedOwner={isBootstrappedOwner}
            adminEmail={currentUser?.email || ''}
            hasPasswordProvider={Boolean(
              currentUser?.providerData?.some((p) => p.providerId === 'password')
            )}
            onChangeAdminPassword={handleChangeAdminPassword}
            onCreateProduct={handleCreateProduct}
            onUpdateProduct={handleUpdateProduct}
            onToggleProductActive={handleToggleProductActive}
            onDuplicateProduct={handleDuplicateProduct}
            onDeleteProduct={handleDeleteProduct}
            onRestoreSeedCatalog={handleRestoreSeedCatalog}
            onUpdateOrder={handleUpdateOrderAdmin}
            onDeleteOrder={handleDeleteOrderAdmin}
            onUpdateUserAdmin={handleUpdateUserAdmin}
            onToggleUserApiAccess={handleToggleUserApiAccess}
            googleSignInEnabled={googleSignInEnabled}
            onToggleGoogleSignIn={handleToggleGoogleSignIn}
            onSaveContactSettings={handleSaveContactSettings}
            onPublishGeneratedReviews={handlePublishGeneratedReviews}
            onSyncDefaultReviews={handleSyncDefaultReviews}
            onUpdateReviewAdmin={handleUpdateReviewAdmin}
            onDeleteReviewAdmin={handleDeleteReviewAdmin}
            onApproveSearchedProducts={handleApproveSearchedProducts}
            onSaveEmailDesign={handleSaveEmailDesign}
            adoptionHistory={mergedAdoptionHistory}
            newsletterSubscribers={newsletterSubscribers}
            onOpenReceipt={(ord) => {
              const cleanOrderNum = ord.orderNumber || `WB-${ord.id.slice(0, 6).toUpperCase()}`;
              const receiptNum = `RCP-${cleanOrderNum}`;
              const savedSig = receiptSignatures[receiptNum];
              const sigDataUrl =
                savedSig !== undefined ? savedSig.signatureDataUrl : adminSignatureDataUrl;
              const sigLabel =
                savedSig?.signedByLabel ||
                (sigDataUrl ? `${contactSettings.studioName} Authorized Representative` : undefined);
              setActiveReceipt(
                buildReceiptFromOrder(
                  ord,
                  catalogProducts,
                  undefined,
                  contactSettings.studioName,
                  sigDataUrl || undefined,
                  sigLabel
                )
              );
            }}
            onSendBulkAdminEmail={handleSendBulkAdminEmail}
            onDeleteNewsletterSubscriber={handleDeleteNewsletterSubscriber}
            onToggleNewsletterSubscriber={handleToggleNewsletterSubscriber}
            watermarkSettings={watermarkSettings}
            onSaveWatermarkSettings={handleSaveWatermarkSettings}
            adminSignatureDataUrl={adminSignatureDataUrl}
            onAdminSignatureChange={handleAdminSignatureChange}
            getIdToken={handleGetIdToken}
            onExitAdmin={() => navigateTo('home')}
          />
        </main>
      ) : activePage === 'adopted-history' ? (
        <main className="flex-1 min-w-0">
          <AdoptionRegistryPage
            records={mergedAdoptionHistory}
            products={publicCatalogProducts}
            onOpenProduct={openProductPage}
            onBack={() => navigateTo('home')}
            onExploreStore={() => navigateTo('store')}
            onOpenCustomStudio={() => navigateTo('custom-order')}
          />
        </main>
      ) : activePage === 'auth' ? (
        <main className="flex-1 min-w-0">
          <AuthPage
            currentUser={currentUser}
            isAdmin={isAdmin}
            googleSignInEnabled={googleSignInEnabled}
            initialMode={authInitialMode}
            onBack={() => navigateTo('home')}
            onOpenAdmin={() => navigateTo('admin')}
            onLoginEmail={handleLoginEmail}
            onRegisterEmail={handleRegisterEmail}
            onResetPassword={handleResetPassword}
            onResendVerification={handleResendVerification}
            onRefreshVerification={handleRefreshVerification}
            onGoogleSignIn={handleGoogleSignIn}
            onSignOut={handleSignOut}
            onDone={() => navigateTo(returnPage === 'auth' ? 'home' : returnPage)}
          />
        </main>
      ) : activePage === 'cart' ? (
        <main className="flex-1 min-w-0">
          <CartCheckoutPage
            items={cart}
            activeDiscount={null}
            onBack={() => navigateTo('store')}
            onUpdateQty={updateCartQty}
            onRemoveItem={removeFromCart}
            currentUser={currentUser}
            defaultAddress={userProfile?.shippingAddress || ''}
            defaultPhone={userProfile?.phone || ''}
            onGoToAuth={(m) => openAuthPage(m || 'login', 'cart')}
            onSubmitOrder={handleSubmitCartOrder}
            onViewMyOrders={() => navigateTo('orders')}
            onViewReceipt={(ord) => {
              const cleanOrderNum = ord.orderNumber || `WB-${ord.id.slice(0, 6).toUpperCase()}`;
              const receiptNum = `RCP-${cleanOrderNum}`;
              const savedSig = receiptSignatures[receiptNum];
              const sigDataUrl =
                savedSig !== undefined ? savedSig.signatureDataUrl : adminSignatureDataUrl;
              const sigLabel =
                savedSig?.signedByLabel ||
                (sigDataUrl ? `${contactSettings.studioName} Authorized Representative` : undefined);
              setActiveReceipt(
                buildReceiptFromOrder(
                  ord,
                  catalogProducts,
                  undefined,
                  contactSettings.studioName,
                  sigDataUrl || undefined,
                  sigLabel
                )
              );
            }}
          />
        </main>
      ) : activePage === 'orders' ? (
        <main className="flex-1 min-w-0">
          <CollectorAccountPage
            currentUser={currentUser}
            userProfile={userProfile}
            orders={orders}
            guestOrders={guestOrders}
            dispatchedEmails={dispatchedEmails}
            getIdToken={handleGetIdToken}
            onBack={() => navigateTo('home')}
            onGoToAuth={(m) => openAuthPage(m || 'login', 'orders')}
            onCancelOrder={handleCancelMyOrder}
            onUpdateProfile={handleUpdateMyProfile}
            onViewReceipt={(ord) => {
              const cleanOrderNum = ord.orderNumber || `WB-${ord.id.slice(0, 6).toUpperCase()}`;
              const receiptNum = `RCP-${cleanOrderNum}`;
              const savedSig = receiptSignatures[receiptNum];
              const sigDataUrl =
                savedSig !== undefined ? savedSig.signatureDataUrl : adminSignatureDataUrl;
              const sigLabel =
                savedSig?.signedByLabel ||
                (sigDataUrl ? `${contactSettings.studioName} Authorized Representative` : undefined);
              setActiveReceipt(
                buildReceiptFromOrder(
                  ord,
                  catalogProducts,
                  undefined,
                  contactSettings.studioName,
                  sigDataUrl || undefined,
                  sigLabel
                )
              );
            }}
            onOpenProduct={(productId) => {
              const found =
                publicCatalogProducts.find((p) => p.id === productId) ||
                catalogProducts.find((p) => p.id === productId);
              if (found) openProductPage(found);
            }}
          />
        </main>
      ) : activePage === 'custom-order' ? (
        <main className="flex-1 min-w-0">
          <CustomOrderStudio
            preselectedProduct={customPreselect}
            currentUser={currentUser}
            defaultAddress={userProfile?.shippingAddress || ''}
            defaultPhone={userProfile?.phone || ''}
            onBack={() => navigateTo('home')}
            onGoToAuth={(m) => openAuthPage(m || 'login', 'custom-order')}
            onViewMyOrders={() => navigateTo('orders')}
            onSubmitCustomOrder={handleSubmitCustomOrder}
            onViewReceipt={(ord) => {
              const cleanOrderNum = ord.orderNumber || `WB-${ord.id.slice(0, 6).toUpperCase()}`;
              const receiptNum = `RCP-${cleanOrderNum}`;
              const savedSig = receiptSignatures[receiptNum];
              const sigDataUrl =
                savedSig !== undefined ? savedSig.signatureDataUrl : adminSignatureDataUrl;
              const sigLabel =
                savedSig?.signedByLabel ||
                (sigDataUrl ? `${contactSettings.studioName} Authorized Representative` : undefined);
              setActiveReceipt(
                buildReceiptFromOrder(
                  ord,
                  catalogProducts,
                  undefined,
                  contactSettings.studioName,
                  sigDataUrl || undefined,
                  sigLabel
                )
              );
            }}
          />
        </main>
      ) : activePage === 'product' && selectedProduct ? (
        <main className="flex-1 min-w-0">
          <ProductDetailPage
            product={selectedProduct}
            relatedProducts={relatedProducts}
            reviews={publishedReviews}
            studioName={contactSettings.studioName}
            watermarkSettings={watermarkSettings}
            currentUser={currentUser}
            onGoToAuth={(m) => openAuthPage(m || 'login', 'product')}
            onSubmitReview={handleSubmitCustomerReview}
            onBack={() => navigateTo('store')}
            onSelectProduct={(prod) => openProductPage(prod)}
            onAddToCart={(prod, qty) => addToCart(prod, qty)}
            onCustomizeFromSculpt={(prod) => {
              setCustomPreselect(prod);
              navigateTo('custom-order');
            }}
            onOpenGuide={(guide) => navigateTo(guide)}
          />
        </main>
      ) : isInfoPage(activePage) ? (
        <main className="flex-1 min-w-0">
          <InfoPage
            page={activePage}
            contactSettings={contactSettings}
            onBack={() => navigateTo('home')}
            onNavigate={handleInfoNavigation}
          />
        </main>
      ) : activePage === 'store' ? (
        /* DEDICATED STORE PAGE: ALL PRODUCTS APPEAR HERE */
        <main className="flex-1 min-w-0">
          <div className="bg-white/85 border-b border-[#E6D9D5]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E2347] hover:text-[#471835] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Frontpage
              </button>
              <div className="flex items-center gap-4 text-xs text-[#5A4651]">
                <span>{visibleProducts.length} Dolls in Store</span>
                <button
                  type="button"
                  onClick={() => navigateTo('custom-order')}
                  className="font-medium text-[#5E2347] hover:underline"
                >
                  Commission Custom Doll
                </button>
              </div>
            </div>
          </div>

          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
              className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8"
            >
              <div>
                <p className="text-xs font-medium tracking-widest uppercase text-[#9E7334] mb-1.5">
                  {contactSettings.studioName} Store · {publicCatalogProducts.length} Editions
                </p>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#23141D] balance-text">
                  All ready-to-adopt reborn dolls &amp; accessories
                </h1>
                <p className="mt-2 text-sm text-[#5A4651] max-w-xl">
                  Browse every finished newborn, toddler, heirloom silicone doll, and tailored
                  wardrobe accessory currently ready to travel home. Need clothing size or bathing
                  tips? Read our{' '}
                  <button
                    type="button"
                    onClick={() => navigateTo('sizing-guide')}
                    className="font-medium text-[#5E2347] hover:underline underline-offset-2"
                  >
                    Sizing &amp; Fit Chart
                  </button>{' '}
                  or{' '}
                  <button
                    type="button"
                    onClick={() => navigateTo('care-guide')}
                    className="font-medium text-[#5E2347] hover:underline underline-offset-2"
                  >
                    Doll Care Guide
                  </button>
                  .
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
                <div className="relative flex-1 min-w-[180px] sm:flex-none sm:w-56">
                  <Search className="w-4 h-4 text-[#6E5863] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search sculpt or artist..."
                    aria-label="Search store catalog"
                    className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                </div>
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as 'featured' | 'price-asc' | 'price-desc' | 'size-desc'
                    )
                  }
                  aria-label="Sort reborn dolls"
                  className="flex-1 min-w-[150px] sm:flex-none sm:w-auto px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                >
                  <option value="featured">Featured Editions</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="size-desc">Size: Tallest First</option>
                </select>
                {renderViewModeToggle()}
              </div>
            </motion.div>

            {/* Clean Wrapping Availability & Category Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'all', label: `All Editions (${publicCatalogProducts.length})` },
                    { id: 'available', label: `Ready to Adopt (${availableCount})` },
                    { id: 'sold', label: `Sold Archive (${soldCount})` },
                  ] as const
                ).map((opt) => {
                  const isActive = availabilityFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAvailabilityFilter(opt.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                        isActive
                          ? 'bg-[#5E2347] text-white border-[#5E2347]'
                          : 'bg-white text-[#5A4651] border-[#E6D9D5] hover:border-[#5E2347]/50 hover:text-[#23141D]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => navigateTo('adopted-history')}
                className="text-xs font-medium text-[#5E2347] hover:underline underline-offset-2"
              >
                Browse Adopted Baby Histories ({mergedAdoptionHistory.length}) →
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[#E6D9D5] mb-8 pb-1">
              {FILTER_TABS.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`relative pb-2.5 text-xs sm:text-sm whitespace-nowrap transition-colors ${
                      active
                        ? 'font-medium text-[#5E2347]'
                        : 'text-[#5A4651] hover:text-[#23141D]'
                    }`}
                  >
                    {cat}
                    {active && (
                      <motion.span
                        layoutId="store-tab-indicator"
                        transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
                        className="absolute inset-x-0 bottom-0 h-0.5 bg-[#5E2347]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {visibleProducts.length === 0 ? (
              <div className="bg-white border border-[#E6D9D5] rounded-2xl py-14 px-6 text-center space-y-3">
                <p className="font-display text-2xl text-[#23141D]">
                  No dolls match this filter
                </p>
                <p className="text-sm text-[#5A4651]">
                  Clear your search or switch to All Dolls to browse the complete nursery.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('All Dolls');
                    setAvailabilityFilter('all');
                  }}
                  className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835]"
                >
                  Show All {publicCatalogProducts.length} Dolls
                </button>
              </div>
            ) : productViewMode === 'list' ? (
              <div className="flex flex-col gap-4">
                {visibleProducts.map((p, idx) => renderDollCard(p, idx))}
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
                {visibleProducts.map((p, idx) => renderDollCard(p, idx))}
              </div>
            )}
          </section>

          <ReviewsSection
            mode="store"
            studioName={contactSettings.studioName}
            reviews={publishedReviews}
            currentUser={currentUser}
            onGoToAuth={(m) => openAuthPage(m || 'login', 'store')}
            onSubmitReview={handleSubmitCustomerReview}
          />
        </main>
      ) : (
        /* DEDICATED FRONTPAGE */
        <main className="flex-1 min-w-0">
          {/* 1. Luminous Asymmetric Editorial Hero */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 lg:py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
                className="lg:col-span-5 min-w-0 flex flex-col justify-between bg-gradient-to-br from-white via-[#FCF5F7] to-[#F3E9E6] border border-[#E6D9D5] rounded-2xl p-6 sm:p-8 lg:p-10 shadow-xs"
              >
                <div className="space-y-4">
                  <p className="text-xs font-medium tracking-widest uppercase text-[#9E7334]">
                    Heirloom Reborn Doll Nursery
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#23141D] leading-[1.08] balance-text">
                    Lifelike reborn toddlers, weighted to feel real.
                  </h1>
                  <p className="text-sm sm:text-[15px] text-[#4A3842] leading-relaxed max-w-md">
                    Built for doll collectors, thoughtful family keepsakes, and therapeutic comfort
                    — hand-painted in translucent layers, rooted with fine mohair, and weighted for
                    natural newborn and toddler poise.{' '}
                    <button
                      type="button"
                      onClick={() => navigateTo('about')}
                      className="font-medium text-[#5E2347] hover:underline underline-offset-2"
                    >
                      Read our nursery story
                    </button>
                    .
                  </p>
                </div>

                <div className="pt-6 mt-6 border-t border-[#E6D9D5] flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigateTo('store')}
                    className="btn-shine px-4 py-2 rounded-lg text-xs sm:text-sm font-medium bg-[#5E2347] text-white hover:bg-[#471835] inline-flex items-center gap-1.5 whitespace-nowrap shadow-xs"
                  >
                    Visit the Store
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#E7C896]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('custom-order')}
                    className="btn-shine px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium border border-[#E6D9D5] bg-white text-[#5E2347] hover:bg-[#FAF3F5] transition-colors whitespace-nowrap"
                  >
                    Commission Custom Doll
                  </button>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 1.015 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
                className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#E6D9D5] bg-[#F4ECE9] min-h-[260px] sm:min-h-[340px] lg:min-h-[450px] shadow-xs"
              >
                <ResilientImage
                  src={STUDIO_ASSETS.heroAtelier}
                  alt="Reborn toddler doll seated beside a woven Moses basket in soft studio morning light"
                  className="w-full h-full object-cover"
                />
              </motion.div>
            </div>

            {/* 4-Column Craftsmanship Strip with Gentle Sheen */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
              className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
            >
              {[
                {
                  label: '01. Sculpted Realism',
                  text: 'Ping Lau, Pat Moulton & Jan Wright kits',
                },
                {
                  label: '02. True Child Heft',
                  text: 'Weighted vinyl & solid platinum silicone',
                },
                {
                  label: '03. Bespoke Commissions',
                  text: 'Custom complexion, mohair, eyes & outfit',
                },
                {
                  label: '04. Global Delivery',
                  text: 'Insured courier shipping & signed COA',
                },
              ].map((pillar) => (
                <div
                  key={pillar.label}
                  className="card-shine bg-white border border-[#E6D9D5] rounded-xl p-4 sm:p-5 space-y-1"
                >
                  <p className="text-xs font-medium text-[#9E7334]">{pillar.label}</p>
                  <p className="text-sm font-medium text-[#23141D]">{pillar.text}</p>
                </div>
              ))}
            </motion.div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A4651]">
              <p>
                Curious how multi-layer vinyl veining, glass beads, and hand-rooted mohair come
                together?
              </p>
              <button
                type="button"
                onClick={() => navigateTo('craftsmanship')}
                className="font-medium text-[#5E2347] hover:underline underline-offset-2 inline-flex items-center gap-1"
              >
                Explore the Craftsmanship Process
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>

          {/* 2. Featured Nursery Preview -> Links Directly to Dedicated Store Page */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
              className="flex flex-wrap items-end justify-between gap-4 mb-8"
            >
              <div>
                <p className="text-xs font-medium tracking-widest uppercase text-[#9E7334] mb-1.5">
                  Featured Nursery Editions
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#23141D] balance-text">
                  Signature ready-to-adopt dolls
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {renderViewModeToggle()}
                <button
                  type="button"
                  onClick={() => navigateTo('store')}
                  className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] inline-flex items-center gap-1.5 whitespace-nowrap shadow-xs"
                >
                  Open Full Store ({publicCatalogProducts.length} Items)
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#E7C896]" />
                </button>
              </div>
            </motion.div>

            {productViewMode === 'list' ? (
              <div className="flex flex-col gap-4">
                {homeFeaturedProducts.map((p, idx) => renderDollCard(p, idx))}
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
                {homeFeaturedProducts.map((p, idx) => renderDollCard(p, idx))}
              </div>
            )}
          </section>

          {/* 3. Bespoke Commission & Studio Concierge Banner */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pb-14">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.42, ease: EASE_EDITORIAL }}
              className="card-shine bg-gradient-to-br from-white via-[#FCF5F7] to-[#F3E9E6] border border-[#E6D9D5] rounded-2xl p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
            >
              <div className="space-y-2 max-w-xl">
                <p className="text-xs font-medium uppercase tracking-widest text-[#9E7334]">
                  Bespoke Nursery Commission &amp; Collector Care
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#23141D]">
                  Design a custom reborn child or speak with our studio concierge
                </h2>
                <p className="text-sm text-[#4A3842] leading-relaxed">
                  Select sculpt kit, length, glass-bead weight, mottled complexion, hand-rooted
                  mohair, and heirloom attire—or read our{' '}
                  <button
                    type="button"
                    onClick={() => navigateTo('faq')}
                    className="font-medium text-[#5E2347] hover:underline underline-offset-2"
                  >
                    Collector &amp; Therapy FAQ
                  </button>{' '}
                  for guidance before adopting.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo('custom-order')}
                  className="btn-shine px-4 py-2 rounded-lg text-xs sm:text-sm font-medium bg-[#5E2347] text-white hover:bg-[#471835] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#E7C896]" />
                  Open Custom Studio
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('contact')}
                  className="btn-shine px-4 py-2 rounded-lg text-xs sm:text-sm font-medium border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#FAF3F5] transition-colors whitespace-nowrap"
                >
                  Contact Us
                </button>
              </div>
            </motion.div>
          </section>

          {/* 4. Live Store & Collector Star Reviews */}
          <ReviewsSection
            mode="store"
            studioName={contactSettings.studioName}
            reviews={publishedReviews}
            currentUser={currentUser}
            onGoToAuth={(m) => openAuthPage(m || 'login', 'home')}
            onSubmitReview={handleSubmitCustomerReview}
          />
        </main>
      )}

      {/* Clean Editorial Footer with Live Admin-Editable Contact Info & Legal Policies */}
      <footer className="bg-[#F4ECE9] border-t border-[#E6D9D5] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10">
            {/* Column 1: Brand & Live Contact Us Info */}
            <div className="md:col-span-5 space-y-3.5 min-w-0">
              <div>
                <p className="font-display text-2xl font-semibold text-[#23141D]">
                  {contactSettings.studioName}
                </p>
                <p className="text-xs text-[#4A3842] mt-1 leading-relaxed max-w-md">
                  Heirloom reborn baby &amp; toddler dolls hand-finished for collectors, families,
                  and therapeutic keepsakes with insured worldwide delivery.
                </p>
              </div>

              <div className="space-y-1.5 text-xs text-[#4A3842] pt-1">
                <p className="flex items-start gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#5E2347] shrink-0 mt-0.5" />
                  <a
                    href={`mailto:${contactSettings.email}`}
                    className="hover:text-[#5E2347] underline underline-offset-2 break-all"
                  >
                    {contactSettings.email}
                  </a>
                </p>
                <p className="flex items-start gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#5E2347] shrink-0 mt-0.5" />
                  <span className="tabular-nums">{contactSettings.phone}</span>
                </p>
                <p className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#5E2347] shrink-0 mt-0.5" />
                  <span>{contactSettings.hours}</span>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#5E2347] shrink-0 mt-0.5" />
                  <span>{contactSettings.address}</span>
                </p>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => navigateTo('contact')}
                  className="btn-shine px-3.5 py-1.5 rounded-md text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] inline-flex items-center gap-1.5"
                >
                  Contact Us
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#E7C896]" />
                </button>
              </div>
            </div>

            {/* Column 2: Legal & Policies */}
            <div className="md:col-span-4 space-y-3 min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#23141D]">
                Legal
              </p>
              <ul className="space-y-2 text-xs text-[#4A3842]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('privacy')}
                    className="hover:text-[#5E2347] hover:underline underline-offset-2 text-left"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('terms')}
                    className="hover:text-[#5E2347] hover:underline underline-offset-2 text-left"
                  >
                    Terms &amp; Conditions
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('cookies')}
                    className="hover:text-[#5E2347] hover:underline underline-offset-2 text-left"
                  >
                    Cookie Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('refund')}
                    className="hover:text-[#5E2347] hover:underline underline-offset-2 text-left"
                  >
                    Refund, Return &amp; Cancellation Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('shipping')}
                    className="hover:text-[#5E2347] hover:underline underline-offset-2 text-left"
                  >
                    Shipping Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('contact')}
                    className="hover:text-[#5E2347] hover:underline underline-offset-2 text-left"
                  >
                    Contact Us
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Nursery Craftsmanship Note */}
            <div className="md:col-span-3 space-y-3 min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#23141D]">
                Provenance &amp; Craft
              </p>
              <p className="text-xs text-[#4A3842] leading-relaxed">
                Every baby leaves our studio with translucent heat-set complexion work, hand-rooted
                mohair, and a numbered Certificate of Authenticity. Learn more about{' '}
                <button
                  type="button"
                  onClick={() => navigateTo('about')}
                  className="font-medium text-[#5E2347] hover:underline underline-offset-2"
                >
                  our nursery story
                </button>{' '}
                or{' '}
                <button
                  type="button"
                  onClick={() => navigateTo('care-guide')}
                  className="font-medium text-[#5E2347] hover:underline underline-offset-2"
                >
                  doll care tips
                </button>
                .
              </p>
            </div>
          </div>

          {/* Public Nursery Newsletter Subscription */}
          <div className="bg-white border border-[#E6D9D5] rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-xl space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5E2347]">
                Nursery Newsletter
              </p>
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#23141D]">
                New Baby Arrivals &amp; Studio Editions
              </h3>
              <p className="text-xs text-[#4A3842] leading-relaxed">
                Receive direct notifications from {contactSettings.studioName} when new newborn and
                toddler dolls open for adoption, plus collector care notes.
              </p>
            </div>
            <form
              onSubmit={handleSubscribeNewsletter}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto lg:min-w-[440px]"
            >
              <input
                type="text"
                value={newsletterName}
                onChange={(e) => setNewsletterName(e.target.value)}
                placeholder="Your name (optional)"
                maxLength={120}
                className="px-3.5 py-2.5 rounded-lg border border-[#E6D9D5] bg-[#FDF9F8] text-xs text-[#23141D] focus:outline-none focus:ring-2 focus:ring-[#5E2347]/20 sm:w-40"
              />
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@example.com"
                maxLength={160}
                className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#E6D9D5] bg-[#FDF9F8] text-xs text-[#23141D] focus:outline-none focus:ring-2 focus:ring-[#5E2347]/20"
              />
              <button
                type="submit"
                disabled={newsletterSubmitting}
                className="btn-shine px-4 py-2.5 rounded-lg bg-[#5E2347] text-white text-xs font-medium hover:bg-[#471835] disabled:opacity-60 whitespace-nowrap"
              >
                {newsletterSubmitting ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
          </div>
          {newsletterStatusMsg && (
            <p className="text-xs text-[#5E2347] font-medium -mt-6">{newsletterStatusMsg}</p>
          )}

          <div className="pt-6 border-t border-[#E6D9D5] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#5A4651]">
            <span>© {new Date().getFullYear()} {contactSettings.studioName}. All rights reserved.</span>
            <span>Signed Certificates of Authenticity · Insured Worldwide Nursery Courier</span>
          </div>
        </div>
      </footer>

      <PurchaseReceiptModal
        receipt={activeReceipt}
        studioName={contactSettings.studioName}
        canSign={isAdmin}
        defaultStoreSignature={adminSignatureDataUrl}
        onSaveSignature={handleSaveReceiptSignature}
        onClose={() => setActiveReceipt(null)}
        onOpenProduct={(productId) => {
          const found =
            publicCatalogProducts.find((p) => p.id === productId) ||
            catalogProducts.find((p) => p.id === productId);
          if (found) {
            setActiveReceipt(null);
            openProductPage(found);
          }
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <MainApp />
      </MotionConfig>
    </ErrorBoundary>
  );
}
