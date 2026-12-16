import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';

interface FirebasePublicConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

type ProductCategory =
  | 'Toddler Dolls'
  | 'Newborn & Infant'
  | 'Full-Body Silicone'
  | 'Limited Editions'
  | 'Play-Grade Vinyl'
  | 'Clothing & Accessories';

type EditionType =
  | 'Artist Edition'
  | 'Limited Run'
  | 'Collector Masterpiece'
  | 'Open Edition';

interface SearchedProductCandidate {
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

interface ShopifyProductRaw {
  id: number;
  title?: string;
  handle?: string;
  body_html?: string;
  vendor?: string;
  product_type?: string;
  tags?: string[] | string;
  variants?: Array<{ price?: string }>;
  images?: Array<{ src?: string; alt?: string }>;
}

const PORT = Number(process.env.PORT || 3000);
const BOOTSTRAPPED_ADMIN_EMAIL = 'warav91money@gmail.com';
const ALLOWED_CATEGORIES: ProductCategory[] = [
  'Toddler Dolls',
  'Newborn & Infant',
  'Full-Body Silicone',
  'Limited Editions',
  'Play-Grade Vinyl',
  'Clothing & Accessories',
];
const ALLOWED_IMAGE_HOSTS = new Set([
  'cdn.shopify.com',
  'www.paradisegalleries.com',
  'paradisegalleries.com',
  'www.adora.com',
  'adora.com',
]);

const IMPORT_DIR = path.resolve(process.cwd(), 'public', 'assets', 'imported');
const CONFIG_PATH = path.resolve(process.cwd(), 'firebase-applet-config.json');
const INTEGRATIONS_PATH = path.resolve(process.cwd(), '.atelier-integrations.json');
const PARTNER_KEYS_PATH = path.resolve(process.cwd(), '.atelier-partner-keys.json');

interface StoredIntegrationState {
  webhookEnabled: boolean;
  webhookToken: string;
  outboundWebhookUrl: string;
  lastTriggeredAt?: string;
  studioName?: string;
}

interface PartnerKeyRecord {
  uid: string;
  email: string;
  displayName: string;
  enabled: boolean;
  keyPrefix: string;
  keyHash: string;
  updatedAt: string;
}

function loadFirebaseConfig(): FirebasePublicConfig {
  const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
  const parsed = JSON.parse(raw) as Partial<FirebasePublicConfig>;
  if (!parsed.projectId || !parsed.apiKey || !parsed.firestoreDatabaseId) {
    throw new Error('Missing Firebase public configuration fields in firebase-applet-config.json');
  }
  return {
    projectId: parsed.projectId,
    apiKey: parsed.apiKey,
    firestoreDatabaseId: parsed.firestoreDatabaseId,
  };
}

const firebaseConfig = loadFirebaseConfig();

function sha256Hex(val: string): string {
  return crypto.createHash('sha256').update(val).digest('hex');
}

function timingSafeMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  const da = Buffer.from(sha256Hex(a), 'hex');
  const db = Buffer.from(sha256Hex(b), 'hex');
  return crypto.timingSafeEqual(da, db);
}

function loadIntegrationsState(): StoredIntegrationState {
  try {
    if (fs.existsSync(INTEGRATIONS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(INTEGRATIONS_PATH, 'utf8')) as Partial<StoredIntegrationState>;
      if (parsed.webhookToken) {
        return {
          webhookEnabled: Boolean(parsed.webhookEnabled),
          webhookToken: String(parsed.webhookToken),
          outboundWebhookUrl: String(parsed.outboundWebhookUrl || ''),
          lastTriggeredAt: parsed.lastTriggeredAt,
          studioName:
            typeof parsed.studioName === 'string' && parsed.studioName.trim().length >= 2
              ? parsed.studioName.trim().slice(0, 100)
              : undefined,
        };
      }
    }
  } catch {
    // Re-create clean state
  }
  const initial: StoredIntegrationState = {
    webhookEnabled: true,
    webhookToken: `wbhk_${crypto.randomBytes(20).toString('hex')}`,
    outboundWebhookUrl: '',
  };
  fs.writeFileSync(INTEGRATIONS_PATH, JSON.stringify(initial, null, 2), { mode: 0o600 });
  return initial;
}

function saveIntegrationsState(state: StoredIntegrationState): void {
  fs.writeFileSync(INTEGRATIONS_PATH, JSON.stringify(state, null, 2), { mode: 0o600 });
}

const DEFAULT_STUDIO_NAME = 'Willowbrook Nursery';
let cachedStudioName: { value: string; fetchedAt: number } = {
  value: '',
  fetchedAt: 0,
};

function escapeHtmlMeta(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function applyStudioNameToHtml(html: string, studioName: string): string {
  const safeTitle = escapeHtmlMeta(`${studioName} — Reborn Dolls & Custom Nursery`);
  return html
    .replace(/<title>[^<]*<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    );
}

async function resolveLiveStudioName(): Promise<string> {
  const now = Date.now();
  if (cachedStudioName.value && now - cachedStudioName.fetchedAt < 20_000) {
    return cachedStudioName.value;
  }

  try {
    const contactUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseConfig.projectId
    )}/databases/${encodeURIComponent(
      firebaseConfig.firestoreDatabaseId
    )}/documents/settings/contact?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
    const resp = await fetch(contactUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(4000),
    });
    if (resp.ok) {
      const json = (await resp.json()) as { fields?: Record<string, Record<string, unknown>> };
      const fsStudioName = decodeFirestoreValue(json.fields?.studioName);
      if (typeof fsStudioName === 'string' && fsStudioName.trim().length >= 2) {
        const clean = fsStudioName.trim().slice(0, 100);
        cachedStudioName = { value: clean, fetchedAt: now };
        return clean;
      }
    }
  } catch {
    // Fall back to saved local integration state or default
  }

  const state = loadIntegrationsState();
  const fallback = state.studioName || DEFAULT_STUDIO_NAME;
  cachedStudioName = { value: fallback, fetchedAt: now };
  return fallback;
}

function loadPartnerKeys(): Record<string, PartnerKeyRecord> {
  try {
    if (fs.existsSync(PARTNER_KEYS_PATH)) {
      return JSON.parse(fs.readFileSync(PARTNER_KEYS_PATH, 'utf8')) as Record<string, PartnerKeyRecord>;
    }
  } catch {
    // Empty fallback
  }
  return {};
}

function savePartnerKeys(map: Record<string, PartnerKeyRecord>): void {
  fs.writeFileSync(PARTNER_KEYS_PATH, JSON.stringify(map, null, 2), { mode: 0o600 });
}

function isSafeExternalWebhookUrl(rawUrl: string): string | null {
  if (!rawUrl.trim()) return '';
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'https:') return null;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === '::1' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe80')
    ) {
      return null;
    }
    return u.toString();
  } catch {
    return null;
  }
}

function decodeFirestoreValue(field: Record<string, unknown> | undefined): unknown {
  if (!field) return undefined;
  if ('stringValue' in field) return String(field.stringValue);
  if ('booleanValue' in field) return Boolean(field.booleanValue);
  if ('integerValue' in field) return Number(field.integerValue);
  if ('doubleValue' in field) return Number(field.doubleValue);
  if ('arrayValue' in field) {
    const arr = (field.arrayValue as { values?: Array<Record<string, unknown>> })?.values || [];
    return arr.map((v) => decodeFirestoreValue(v));
  }
  if ('mapValue' in field) {
    const fields = (field.mapValue as { fields?: Record<string, Record<string, unknown>> })?.fields || {};
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

const SEED_FALLBACK_PATH = path.resolve(process.cwd(), 'src', 'data', 'seedCatalogFallback.json');

function loadSeedCatalogFallback(originHost?: string): Array<Record<string, unknown>> {
  try {
    if (!fs.existsSync(SEED_FALLBACK_PATH)) return [];
    const raw = JSON.parse(fs.readFileSync(SEED_FALLBACK_PATH, 'utf8')) as Array<Record<string, unknown>>;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((item) => item && item.active !== false)
      .map((item) => {
        const imgs = Array.isArray(item.images) ? item.images : [];
        const normalizedImages = imgs.map((img) =>
          typeof img === 'string' && img.startsWith('/') && originHost ? `${originHost}${img}` : img
        );
        const price = Number(item.price || 0);
        return {
          id: String(item.id || ''),
          title: String(item.title || ''),
          sculptName: String(item.sculptName || ''),
          sculptor: String(item.sculptor || ''),
          category: String(item.category || ''),
          price,
          sizeInches: Number(item.sizeInches || 0),
          weightLbs: Number(item.weightLbs || 0),
          material: String(item.material || ''),
          hairType: String(item.hairType || ''),
          eyeColor: String(item.eyeColor || ''),
          skinTone: String(item.skinTone || ''),
          description: String(item.description || ''),
          images: normalizedImages,
          stock: Number(item.stock || 0),
          editionType: String(item.editionType || ''),
          featured: Boolean(item.featured),
          includeCertificate: Boolean(item.includeCertificate),
        };
      });
  } catch {
    return [];
  }
}

async function fetchPublicCatalogFromFirestore(originHost?: string): Promise<Array<Record<string, unknown>>> {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(
    firebaseConfig.firestoreDatabaseId
  )}/documents:runQuery?key=${encodeURIComponent(firebaseConfig.apiKey)}`;

  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'products' }],
          limit: 500,
        },
      }),
      signal: AbortSignal.timeout(9000),
    });

    if (!resp.ok) {
      return loadSeedCatalogFallback(originHost);
    }

    const rows = (await resp.json()) as Array<{
      document?: { name: string; fields?: Record<string, Record<string, unknown>> };
    }>;
    const docs = Array.isArray(rows) ? rows.map((r) => r.document).filter(Boolean) : [];
    if (docs.length === 0) {
      return loadSeedCatalogFallback(originHost);
    }

    const items: Array<Record<string, unknown>> = [];

    for (const d of docs) {
      if (!d) continue;
      const id = d.name.split('/').pop() || '';
      const f = d.fields || {};
      const activeVal = decodeFirestoreValue(f.active);
      if (activeVal === false) continue;

      const rawImages = (decodeFirestoreValue(f.images) as string[]) || [];
      const normalizedImages = rawImages.map((img) =>
        typeof img === 'string' && img.startsWith('/') && originHost ? `${originHost}${img}` : img
      );

      const rawPrice = Number(decodeFirestoreValue(f.price) || 0);
      const rawCompareAt = Number(decodeFirestoreValue(f.compareAtPrice) || 0);
      const price = rawCompareAt > rawPrice && rawPrice > 0 ? rawCompareAt : rawPrice;

      items.push({
        id,
        title: decodeFirestoreValue(f.title) || '',
        sculptName: decodeFirestoreValue(f.sculptName) || '',
        sculptor: decodeFirestoreValue(f.sculptor) || '',
        category: decodeFirestoreValue(f.category) || '',
        price,
        sizeInches: Number(decodeFirestoreValue(f.sizeInches) || 0),
        weightLbs: Number(decodeFirestoreValue(f.weightLbs) || 0),
        material: decodeFirestoreValue(f.material) || '',
        hairType: decodeFirestoreValue(f.hairType) || '',
        eyeColor: decodeFirestoreValue(f.eyeColor) || '',
        skinTone: decodeFirestoreValue(f.skinTone) || '',
        description: decodeFirestoreValue(f.description) || '',
        images: normalizedImages,
        stock: Number(decodeFirestoreValue(f.stock) || 0),
        editionType: decodeFirestoreValue(f.editionType) || '',
        featured: Boolean(decodeFirestoreValue(f.featured)),
        includeCertificate: Boolean(decodeFirestoreValue(f.includeCertificate)),
      });
    }

    return items.length > 0 ? items : loadSeedCatalogFallback(originHost);
  } catch {
    return loadSeedCatalogFallback(originHost);
  }
}

const ACCESSORY_DETECT_RE =
  /car seat|carrier|outfit|clothes|clothing|socks|booties|shoes|sneakers|bib\b|diaper|bottle\b|pacifier|bassinet|crib|stroller|blanket|tote bag|backpack|hat\b|headband|romper|onesie|pajama|sleeper|cradle|pillow|accessory|accessories/i;

const NON_NURSERY_EXCLUDE_RE =
  /gift card|gift wrap|gift box|mystery box|shipping insurance|puppy plush|kitten/i;

const WATERMARK_IMAGE_RE =
  /watermark|logo|badge|banner|overlay|play[-_]?btn|play[-_]?button|play[-_]?icon|youtube|vimeo|video[-_]?thumb|lasting[-_]?memories|baby[-_]?nook|ardelean|maria[-_]?lynn|debra[-_]?jadick/i;

const WATERMARK_VENDOR_RE =
  /maria\s*lynn|lasting\s*memories|the\s*baby\s*nook|daniela\s*ardelean|debra\s*jadick/i;

const KNOWN_SCULPTORS = [
  'Ping Lau',
  'Jannie de Lange',
  'Pat Moulton',
  'Sherri Williams',
  'Charlene Smith',
  'Lauren Faith Jaimes',
  'Fiorenza Biancheri',
  'Jane Bradbury',
  'Michelle Fagan',
  'Elaine Bryant',
  'Mayra Garza',
  'Laura Tuzio-Ross',
  'Bonnie Brown',
  'Shy Mrofka',
  'Izzy Zhao',
  'Bonnie Sieben',
];

function stripHtmlToText(html: string): string {
  const withoutBlocks = html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ');
  const plain = withoutBlocks
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&mdash;|&ndash;/gi, '-')
    .replace(/\s+/g, ' ')
    .trim();
  return plain;
}

function clampString(val: string, minLen: number, maxLen: number, fallback: string): string {
  const cleaned = val.replace(/\s+/g, ' ').trim();
  if (cleaned.length < minLen) return fallback.slice(0, maxLen);
  return cleaned.slice(0, maxLen);
}

function normalizeHttpUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' || parsed.port !== '') return null;
    if (!ALLOWED_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    if (WATERMARK_IMAGE_RE.test(`${parsed.pathname} ${parsed.search}`)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function mapRawToCandidate(raw: ShopifyProductRaw, idx: number): SearchedProductCandidate | null {
  const title = (raw.title || '').trim();
  const handle = (raw.handle || '').trim();
  if (!title || !handle) return null;
  if (NON_NURSERY_EXCLUDE_RE.test(title)) return null;
  if (WATERMARK_VENDOR_RE.test(`${title} ${raw.vendor || ''} ${handle}`)) return null;

  const isAccessory =
    ACCESSORY_DETECT_RE.test(title) ||
    ACCESSORY_DETECT_RE.test(raw.product_type || '');

  const variantPrice = Number(raw.variants?.[0]?.price || 0);
  const minPrice = isAccessory ? 4 : 25;
  if (!Number.isFinite(variantPrice) || variantPrice < minPrice) return null;

  const validImages = (raw.images || [])
    .filter((img) => !img.alt || !WATERMARK_IMAGE_RE.test(img.alt))
    .map((img) => (img.src ? normalizeHttpUrl(img.src) : null))
    .filter((u): u is string => Boolean(u))
    .slice(0, 3);
  if (validImages.length === 0) return null;

  const tagsStr = Array.isArray(raw.tags) ? raw.tags.join(' ') : String(raw.tags || '');
  const plainDescRaw = stripHtmlToText(raw.body_html || '');
  const combined = `${title} ${tagsStr} ${plainDescRaw}`;

  // Size inference (1..60 inches)
  const sizeMatch = combined.match(/(\d{1,2}(?:\.\d)?)\s*(?:"|”-|\s*inch|\s*-inch)/i);
  const parsedSize = sizeMatch ? Number(sizeMatch[1]) : isAccessory ? 16 : 20;
  const sizeInches = isAccessory
    ? Math.min(60, Math.max(2, Number.isFinite(parsedSize) ? parsedSize : 16))
    : Math.min(60, Math.max(10, Number.isFinite(parsedSize) ? parsedSize : 20));

  // Weight inference (0.1..50 lbs)
  const weightMatch = combined.match(/(\d+(?:\.\d)?)\s*(?:lbs?|pounds?)/i);
  const parsedWeight = weightMatch
    ? Number(weightMatch[1])
    : isAccessory
    ? 0.4
    : Number((sizeInches * 0.16).toFixed(1));
  const weightLbs = isAccessory
    ? Math.min(50, Math.max(0.1, Number.isFinite(parsedWeight) ? parsedWeight : 0.4))
    : Math.min(50, Math.max(1.2, Number.isFinite(parsedWeight) ? parsedWeight : 3.2));

  // Sculptor / Maker inference
  const foundSculptor =
    KNOWN_SCULPTORS.find((name) => combined.toLowerCase().includes(name.toLowerCase())) ||
    (raw.vendor && raw.vendor.trim().length >= 2
      ? raw.vendor.trim().slice(0, 78)
      : 'Willowbrook Nursery Studio');

  // Category inference
  let category: ProductCategory = 'Newborn & Infant';
  if (isAccessory) {
    category = 'Clothing & Accessories';
  } else if (/full[- ]body silicone|platinum silicone|solid silicone/i.test(combined)) {
    category = 'Full-Body Silicone';
  } else if (/toddler/i.test(combined) || sizeInches >= 22) {
    category = 'Toddler Dolls';
  } else if (/limited edition|collector|twins|masterpiece|heirloom/i.test(combined)) {
    category = 'Limited Editions';
  } else if (/play doll|ages 3|play-grade/i.test(combined)) {
    category = 'Play-Grade Vinyl';
  }

  // Material
  let material = isAccessory
    ? 'Soft Nursery Textile & Accessory Craft'
    : 'GentleTouch Vinyl & Weighted Cloth Body';
  if (!isAccessory) {
    if (category === 'Full-Body Silicone') {
      material = 'Full-Body Weighted Platinum Silicone';
    } else if (/flextouch/i.test(combined)) {
      material = 'Silicone-Like FlexTouch Vinyl & Weighted Body';
    } else if (/softtouch/i.test(combined)) {
      material = 'SoftTouch Vinyl & Doe-Suede Body';
    }
  }

  // Hair inference
  let hairType = isAccessory ? 'Doll Wardrobe & Nursery Supply' : 'Hand-Rooted Soft Mohair';
  if (!isAccessory) {
    if (/hand[- ]painted hair|painted hair/i.test(combined)) {
      hairType = 'Hand-Painted Fine Newborn Hair';
    } else if (/curly/i.test(combined) && /brown|brunette/i.test(combined)) {
      hairType = 'Rooted Curly Brown Mohair';
    } else if (/blonde|golden/i.test(combined)) {
      hairType = 'Rooted Golden Blonde Hair';
    } else if (/black hair|black curls|dark curls/i.test(combined)) {
      hairType = 'Rooted Soft Black Curls';
    }
  }

  // Eye inference
  let eyeColor = isAccessory ? 'Fits 16"-22" Dolls' : 'Hand-Set Lifelike Hazel-Brown';
  if (!isAccessory) {
    if (/sleeping|closed eyes/i.test(combined)) {
      eyeColor = 'Sleeping / Closed';
    } else if (/blue eyes|sky blue|deep blue/i.test(combined)) {
      eyeColor = 'Bright Cerulean Blue';
    } else if (/green eyes|hazel/i.test(combined)) {
      eyeColor = 'Warm Hazel Green';
    } else if (/brown eyes|chestnut/i.test(combined)) {
      eyeColor = 'Warm Chestnut Brown';
    }
  }

  // Skin tone / Finish inference
  let skinTone = isAccessory ? 'Nursery Pastels & Solids' : 'Natural Hand-Blushed Complexion';
  if (!isAccessory) {
    if (/african american|deep espresso|rich dark|dark skin/i.test(combined)) {
      skinTone = 'Deep Espresso Hand-Painted';
    } else if (/medium|olive|tan/i.test(combined)) {
      skinTone = 'Medium Warm Sunlit';
    } else if (/fair|rosy|ivory/i.test(combined)) {
      skinTone = 'Fair Rosy Mottled';
    }
  }

  const editionType: EditionType =
    category === 'Full-Body Silicone'
      ? 'Collector Masterpiece'
      : category === 'Limited Editions'
      ? 'Limited Run'
      : category === 'Clothing & Accessories'
      ? 'Open Edition'
      : 'Artist Edition';

  const cleanDesc =
    plainDescRaw.length >= 20
      ? plainDescRaw.slice(0, 560)
      : `${title} from ${foundSculptor} tailored for reborn nurseries and realistic display.`;

  const safeTitle = clampString(title, 2, 118, `Reborn Doll #${idx + 1}`);
  const safeSculpt = clampString(
    isAccessory
      ? `Nursery Wardrobe Fit (${sizeInches}")`
      : `${safeTitle.split(' ').slice(0, 3).join(' ')} ${sizeInches}" Sculpt`,
    2,
    98,
    `${sizeInches}" Reborn Sculpt`
  );

  return {
    candidateId: `cand-${handle.slice(0, 48)}-${idx}`,
    selected: true,
    sourceHandle: handle,
    title: safeTitle,
    sculptName: safeSculpt,
    sculptor: clampString(foundSculptor, 2, 78, 'Willowbrook Nursery Artist'),
    category,
    price: Math.min(50000, Math.max(1, Number(variantPrice.toFixed(2)))),
    sizeInches,
    weightLbs,
    material: clampString(material, 2, 115, 'GentleTouch Vinyl & Cloth Body'),
    hairType: clampString(hairType, 2, 115, 'Hand-Rooted Mohair'),
    eyeColor: clampString(eyeColor, 2, 78, 'Lifelike Brown'),
    skinTone: clampString(skinTone, 2, 78, 'Fair Rosy Mottled'),
    description: clampString(cleanDesc, 10, 2400, 'Hand-crafted heirloom reborn piece.'),
    images: validImages,
    stock: 6,
    editionType,
    featured: false,
    includeCertificate: !isAccessory,
  };
}

const OFFLINE_FALLBACK_POOL: Omit<SearchedProductCandidate, 'candidateId' | 'selected'>[] = [
  {
    sourceHandle: 'offline-sweet-briar-infant',
    title: 'Sweet Briar Sleeping Newborn',
    sculptName: 'Briar 19" Peaceful Sculpt',
    sculptor: 'Jannie de Lange',
    category: 'Newborn & Infant',
    price: 74.99,
    sizeInches: 19,
    weightLbs: 3.1,
    material: 'GentleTouch Vinyl & Weighted Cloth Body',
    hairType: 'Hand-Painted Delicate Newborn Hair',
    eyeColor: 'Sleeping / Closed',
    skinTone: 'Fair Rosy Mottled',
    description:
      'Hand-finished 19-inch sleeping newborn with tranquil closed lashes, blushed cheeks, and a soft knit heirloom romper.',
    images: ['/src/assets/images/real/my-sleepy-star-realistic-newborn-doll-1.jpg'],
    stock: 4,
    editionType: 'Artist Edition',
    featured: false,
    includeCertificate: true,
  },
  {
    sourceHandle: 'offline-clover-meadow-toddler',
    title: 'Clover Meadow Spring Toddler',
    sculptName: 'Clover 24" Portrait Toddler',
    sculptor: 'Ping Lau',
    category: 'Toddler Dolls',
    price: 129.99,
    sizeInches: 24,
    weightLbs: 5.4,
    material: 'SoftTouch Vinyl & Doe-Suede Weighted Body',
    hairType: 'Rooted Chestnut Brown Curls',
    eyeColor: 'Warm Chestnut Brown',
    skinTone: 'Medium Warm Sunlit',
    description:
      'Expressive 24-inch reborn toddler crafted with realistic skin mottling, gentle toddler weight, and a cotton pinafore ensemble.',
    images: ['/src/assets/images/real/charlotte-1.jpg'],
    stock: 3,
    editionType: 'Limited Run',
    featured: false,
    includeCertificate: true,
  },
  {
    sourceHandle: 'offline-silicone-aurora-newborn',
    title: 'Aurora Full-Body Platinum Silicone',
    sculptName: 'Aurora 18" Solid Silicone',
    sculptor: 'Willowbrook Heritage Masterworks',
    category: 'Full-Body Silicone',
    price: 1690.0,
    sizeInches: 18,
    weightLbs: 7.4,
    material: 'Full-Body Weighted Platinum Silicone',
    hairType: 'Micro-Rooted Soft Mohair',
    eyeColor: 'Sleeping / Closed',
    skinTone: 'Fair Rosy Mottled',
    description:
      'Pour-cast solid platinum silicone newborn with seamless articulated limbs, gentle baby translucency, and hospital-grade softness.',
    images: ['/src/assets/images/luxury_silicone_aurora_1796394952570.jpg'],
    stock: 1,
    editionType: 'Collector Masterpiece',
    featured: false,
    includeCertificate: true,
  },
  {
    sourceHandle: 'offline-heirloom-knit-socks-set',
    title: 'Heirloom Knit Newborn Socks & Romper Outfit',
    sculptName: 'Wardrobe Fit (17"-20" Newborn)',
    sculptor: 'Adora Nursery',
    category: 'Clothing & Accessories',
    price: 24.99,
    sizeInches: 18,
    weightLbs: 0.3,
    material: 'Organic Combed Cotton & Ribbed Knit Socks',
    hairType: 'Doll Wardrobe Accessory',
    eyeColor: 'Fits 17"-20" Dolls',
    skinTone: 'Cream & Blush Rose',
    description:
      'Tailored newborn reborn doll outfit complete with soft ribbed ankle socks, knotted cap, and button-front knit sleeper.',
    images: ['/src/assets/images/real/baby-doll-clothes-adoption-fashion-simply-classic-1.jpg'],
    stock: 8,
    editionType: 'Open Edition',
    featured: false,
    includeCertificate: false,
  },
];

async function verifyAuthenticatedUser(req: Request): Promise<{
  uid: string;
  email: string;
  displayName: string;
  idToken: string;
  isAdmin: boolean;
}> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw { status: 401, message: 'Authentication bearer token required.' };
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 8192) {
    throw { status: 401, message: 'Invalid authentication token.' };
  }

  const lookupUrl = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
    firebaseConfig.apiKey
  )}`;
  const lookupResp = await fetch(lookupUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
    signal: AbortSignal.timeout(8000),
  });

  if (!lookupResp.ok) {
    throw { status: 401, message: 'Unable to verify Firebase session token.' };
  }

  const lookupJson = (await lookupResp.json()) as {
    users?: Array<{ localId?: string; email?: string; displayName?: string; emailVerified?: boolean }>;
  };
  const user = lookupJson.users?.[0];
  if (!user?.localId || user.emailVerified !== true) {
    throw { status: 403, message: 'Verified email account required.' };
  }

  const email = String(user.email || '').toLowerCase();
  let isAuthorizedAdmin = email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  if (!isAuthorizedAdmin) {
    const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseConfig.projectId
    )}/databases/${encodeURIComponent(
      firebaseConfig.firestoreDatabaseId
    )}/documents/admins/${encodeURIComponent(user.localId)}`;
    const adminResp = await fetch(adminDocUrl, {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` },
      signal: AbortSignal.timeout(8000),
    });
    isAuthorizedAdmin = adminResp.ok;
  }

  return {
    uid: user.localId,
    email,
    displayName: String(user.displayName || 'Collector'),
    idToken,
    isAdmin: isAuthorizedAdmin,
  };
}

async function verifyAdminRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const caller = await verifyAuthenticatedUser(req);
    if (!caller.isAdmin) {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }
    res.locals.adminUser = caller;
    next();
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string };
    if (e?.status) {
      res.status(e.status).json({ error: e.message || 'Authentication failed.' });
      return;
    }
    console.error('Admin verification failed:', err);
    res.status(500).json({ error: 'Authentication verification failed.' });
  }
}

async function verifyVerifiedUserRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const caller = await verifyAuthenticatedUser(req);
    res.locals.authUser = caller;
    next();
  } catch (err: unknown) {
    const e = err as { status?: number; message?: string };
    if (e?.status) {
      res.status(e.status).json({ error: e.message || 'Authentication failed.' });
      return;
    }
    console.error('User verification failed:', err);
    res.status(500).json({ error: 'Authentication verification failed.' });
  }
}

function resolveRequestOrigin(req: Request): string {
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`).split(',')[0].trim();
  return `${proto}://${host}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Admin Integration Settings (Website Webhook + Partner Reseller Access Sync)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/integrations', verifyAdminRequest, (req: Request, res: Response) => {
    const state = loadIntegrationsState();
    const origin = resolveRequestOrigin(req);
    const fullWebhookUrl = `${origin}/api/webhook/products?token=${state.webhookToken}`;
    const maskedUrl = `${origin}/api/webhook/products?token=${state.webhookToken.slice(0, 10)}...`;
    res.json({
      webhookEnabled: state.webhookEnabled,
      webhookSecretPrefix: state.webhookToken.slice(0, 10),
      webhookUrlMasked: maskedUrl,
      webhookUrlFull: fullWebhookUrl,
      outboundWebhookUrl: state.outboundWebhookUrl,
      lastTriggeredAt: state.lastTriggeredAt || '',
    });
  });

  app.post('/api/admin/integrations', verifyAdminRequest, async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        webhookEnabled?: unknown;
        rotateToken?: unknown;
        rotateSecret?: unknown;
        outboundWebhookUrl?: unknown;
        testOutbound?: unknown;
      };
      const state = loadIntegrationsState();

      if (typeof body.webhookEnabled === 'boolean') {
        state.webhookEnabled = body.webhookEnabled;
      }
      if (body.rotateToken === true || body.rotateSecret === true) {
        state.webhookToken = `wbhk_${crypto.randomBytes(20).toString('hex')}`;
      }
      if (typeof body.outboundWebhookUrl === 'string') {
        const cleaned = isSafeExternalWebhookUrl(body.outboundWebhookUrl);
        if (cleaned === null) {
          res.status(400).json({
            error: 'Outbound webhook URL must be a valid public HTTPS endpoint (no local/private IPs).',
          });
          return;
        }
        state.outboundWebhookUrl = cleaned;
      }

      if (body.testOutbound === true && state.outboundWebhookUrl) {
        const safeUrl = isSafeExternalWebhookUrl(state.outboundWebhookUrl);
        if (!safeUrl) {
          res.status(400).json({ error: 'Invalid outbound webhook URL.' });
          return;
        }
        const origin = resolveRequestOrigin(req);
        const [catalog, studioName] = await Promise.all([
          fetchPublicCatalogFromFirestore(origin),
          resolveLiveStudioName(),
        ]);
        const pushResp = await fetch(safeUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-atelier-webhook-signature': sha256Hex(`${state.webhookToken}:${catalog.length}`),
          },
          body: JSON.stringify({
            event: 'catalog.sync',
            studio: studioName,
            timestamp: new Date().toISOString(),
            count: catalog.length,
            products: catalog.slice(0, 50),
          }),
          signal: AbortSignal.timeout(8000),
        });
        if (!pushResp.ok) {
          res.status(502).json({
            error: `Outbound endpoint responded with HTTP ${pushResp.status}.`,
          });
          return;
        }
        state.lastTriggeredAt = new Date().toISOString();
      }

      saveIntegrationsState(state);
      const origin = resolveRequestOrigin(req);
      res.json({
        webhookEnabled: state.webhookEnabled,
        webhookSecretPrefix: state.webhookToken.slice(0, 10),
        webhookUrlMasked: `${origin}/api/webhook/products?token=${state.webhookToken.slice(0, 10)}...`,
        webhookUrlFull: `${origin}/api/webhook/products?token=${state.webhookToken}`,
        outboundWebhookUrl: state.outboundWebhookUrl,
        lastTriggeredAt: state.lastTriggeredAt || '',
      });
    } catch (err) {
      console.error('Integrations update failed:', err);
      res.status(500).json({ error: 'Unable to update webhook configuration.' });
    }
  });

  app.post('/api/admin/brand', verifyAdminRequest, (req: Request, res: Response) => {
    const body = (req.body || {}) as { studioName?: unknown };
    const studioName = typeof body.studioName === 'string' ? body.studioName.trim() : '';
    if (studioName.length < 2 || studioName.length > 100) {
      res.status(400).json({ error: 'Website name must be between 2 and 100 characters.' });
      return;
    }
    const state = loadIntegrationsState();
    state.studioName = studioName;
    saveIntegrationsState(state);
    cachedStudioName = { value: studioName, fetchedAt: Date.now() };
    res.json({ ok: true, studioName });
  });

  app.post('/api/admin/partner-access', verifyAdminRequest, (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      uid?: unknown;
      email?: unknown;
      displayName?: unknown;
      enabled?: unknown;
    };
    const uid = typeof body.uid === 'string' ? body.uid.trim() : '';
    const enabled = Boolean(body.enabled);
    if (!uid) {
      res.status(400).json({ error: 'Valid user UID is required.' });
      return;
    }
    const keys = loadPartnerKeys();
    const existing = keys[uid];
    keys[uid] = {
      uid,
      email: typeof body.email === 'string' ? body.email.trim() : existing?.email || '',
      displayName:
        typeof body.displayName === 'string' ? body.displayName.trim() : existing?.displayName || 'Partner',
      enabled,
      keyPrefix: enabled ? existing?.keyPrefix || '' : '',
      keyHash: enabled ? existing?.keyHash || '' : '',
      updatedAt: new Date().toISOString(),
    };
    savePartnerKeys(keys);
    res.json({ ok: true, uid, enabled });
  });

  // ---------------------------------------------------------------------------
  // Public Website Webhook Product Feed (Admin Enable/Disable + External CORS)
  // ---------------------------------------------------------------------------
  function applyExternalFeedCors(req: Request, res: Response): void {
    const rawOrigin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (!rawOrigin) return;
    try {
      const parsed = new URL(rawOrigin);
      const isHttps = parsed.protocol === 'https:';
      const isLocal =
        parsed.protocol === 'http:' &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
      if (isHttps || isLocal) {
        res.setHeader('Access-Control-Allow-Origin', parsed.origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Content-Type, Authorization, X-API-Key, X-Atelier-Webhook-Token'
        );
      }
    } catch {
      // Ignore invalid origin headers
    }
  }

  app.options('/api/webhook/products', (req: Request, res: Response) => {
    applyExternalFeedCors(req, res);
    res.status(204).end();
  });

  app.options('/api/v1/reseller/*', (req: Request, res: Response) => {
    applyExternalFeedCors(req, res);
    res.status(204).end();
  });

  app.get('/api/webhook/products', async (req: Request, res: Response) => {
    applyExternalFeedCors(req, res);
    const state = loadIntegrationsState();
    if (!state.webhookEnabled) {
      res.status(403).json({ error: 'Website product webhook is currently disabled by studio admin.' });
      return;
    }

    const headerAuth = String(req.headers.authorization || '');
    const suppliedToken =
      (typeof req.query.token === 'string' ? req.query.token.trim() : '') ||
      String(req.headers['x-atelier-webhook-token'] || '').trim() ||
      (headerAuth.startsWith('Bearer ') ? headerAuth.slice(7).trim() : '');

    if (!timingSafeMatch(suppliedToken, state.webhookToken)) {
      res.status(401).json({ error: 'Invalid or missing website webhook token.' });
      return;
    }

    const origin = resolveRequestOrigin(req);
    const [catalog, studioName] = await Promise.all([
      fetchPublicCatalogFromFirestore(origin),
      resolveLiveStudioName(),
    ]);
    state.lastTriggeredAt = new Date().toISOString();
    saveIntegrationsState(state);

    res.json({
      studio: studioName,
      generatedAt: state.lastTriggeredAt,
      count: catalog.length,
      products: catalog,
    });
  });

  // ---------------------------------------------------------------------------
  // Individual User Reseller API Service (Disabled by Default; Hidden When Off)
  // ---------------------------------------------------------------------------
  async function checkUserApiAllowedInFirestore(uid: string, idToken: string): Promise<boolean> {
    const userDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseConfig.projectId
    )}/databases/${encodeURIComponent(
      firebaseConfig.firestoreDatabaseId
    )}/documents/users/${encodeURIComponent(uid)}`;
    const resp = await fetch(userDocUrl, {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) return false;
    const json = (await resp.json()) as { fields?: Record<string, Record<string, unknown>> };
    return decodeFirestoreValue(json.fields?.apiAccessEnabled) === true;
  }

  app.get('/api/partner/status', verifyVerifiedUserRequest, async (req: Request, res: Response) => {
    const caller = res.locals.authUser as { uid: string; email: string; idToken: string };
    const allowedInDb = await checkUserApiAllowedInFirestore(caller.uid, caller.idToken);
    if (!allowedInDb) {
      res.json({ enabled: false });
      return;
    }
    const keys = loadPartnerKeys();
    const rec = keys[caller.uid];
    res.json({
      enabled: true,
      hasKey: Boolean(rec?.keyHash),
      keyPrefix: rec?.keyPrefix || '',
    });
  });

  app.post('/api/partner/key', verifyVerifiedUserRequest, async (req: Request, res: Response) => {
    const caller = res.locals.authUser as {
      uid: string;
      email: string;
      displayName: string;
      idToken: string;
    };
    const allowedInDb = await checkUserApiAllowedInFirestore(caller.uid, caller.idToken);
    if (!allowedInDb) {
      res.status(403).json({
        error: 'Reseller API access has not been enabled for your account.',
      });
      return;
    }

    const rawKey = `wb_live_${crypto.randomBytes(20).toString('hex')}`;
    const keyPrefix = `${rawKey.slice(0, 14)}...`;
    const keys = loadPartnerKeys();
    keys[caller.uid] = {
      uid: caller.uid,
      email: caller.email,
      displayName: caller.displayName,
      enabled: true,
      keyPrefix,
      keyHash: sha256Hex(rawKey),
      updatedAt: new Date().toISOString(),
    };
    savePartnerKeys(keys);

    res.json({
      enabled: true,
      apiKey: rawKey,
      keyPrefix,
    });
  });

  function authenticatePartnerKey(req: Request, res: Response, next: NextFunction): void {
    const authHeader = String(req.headers.authorization || '');
    const supplied =
      String(req.headers['x-api-key'] || '').trim() ||
      (authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');

    if (!supplied || !supplied.startsWith('wb_live_')) {
      res.status(401).json({ error: 'Valid Reseller API Bearer key required.' });
      return;
    }

    const suppliedHash = sha256Hex(supplied);
    const keys = loadPartnerKeys();
    const matched = Object.values(keys).find(
      (rec) => rec.enabled && rec.keyHash && crypto.timingSafeEqual(Buffer.from(rec.keyHash, 'hex'), Buffer.from(suppliedHash, 'hex'))
    );
    if (!matched) {
      res.status(403).json({ error: 'Reseller API key is invalid or currently disabled.' });
      return;
    }
    res.locals.partner = matched;
    next();
  }

  app.get('/api/v1/reseller/catalog', (req: Request, res: Response, next: NextFunction) => {
    applyExternalFeedCors(req, res);
    next();
  }, authenticatePartnerKey, async (req: Request, res: Response) => {
    const origin = resolveRequestOrigin(req);
    const [all, studioName] = await Promise.all([
      fetchPublicCatalogFromFirestore(origin),
      resolveLiveStudioName(),
    ]);
    const categoryQuery = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
    const filtered = categoryQuery
      ? all.filter((p) => String(p.category || '').toLowerCase() === categoryQuery)
      : all;
    res.json({
      service: `${studioName} Reseller API v1`,
      partner: (res.locals.partner as PartnerKeyRecord).displayName,
      currency: 'USD',
      count: filtered.length,
      products: filtered,
    });
  });

  app.post('/api/v1/reseller/orders', (req: Request, res: Response, next: NextFunction) => {
    applyExternalFeedCors(req, res);
    next();
  }, authenticatePartnerKey, async (req: Request, res: Response) => {
    const partner = res.locals.partner as PartnerKeyRecord;
    const body = (req.body || {}) as {
      externalOrderRef?: unknown;
      productId?: unknown;
      quantity?: unknown;
      customerName?: unknown;
      shippingAddress?: unknown;
    };
    const productId = typeof body.productId === 'string' ? body.productId.trim() : '';
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const shippingAddress = typeof body.shippingAddress === 'string' ? body.shippingAddress.trim() : '';
    const quantity = Math.max(1, Math.min(20, Math.round(Number(body.quantity) || 1)));

    if (!productId || !customerName || shippingAddress.length < 5) {
      res.status(400).json({
        error: 'Provide productId, customerName, and full shippingAddress (min 5 characters).',
      });
      return;
    }

    const catalog = await fetchPublicCatalogFromFirestore();
    const matchedProduct = catalog.find((p) => p.id === productId);
    if (!matchedProduct) {
      res.status(404).json({ error: 'Product not found or currently disabled in studio catalog.' });
      return;
    }

    const resellerOrderId = `WBR-${Date.now().toString(36).toUpperCase()}`;
    res.status(201).json({
      ok: true,
      resellerOrderId,
      externalOrderRef: typeof body.externalOrderRef === 'string' ? body.externalOrderRef.slice(0, 64) : '',
      partnerEmail: partner.email,
      productTitle: matchedProduct.title,
      quantity,
      unitPrice: matchedProduct.price,
      status: 'Queued for Studio Fulfillment',
      estimatedShipDays: 3,
    });
  });

  // ---------------------------------------------------------------------------
  // Branded Email & Bulk Newsletter Dispatch (Resend HTTPS + Noreply Setup + Outbox Archive)
  // ---------------------------------------------------------------------------
  async function resolveWebsiteNoreplyConfig(): Promise<{
    studioName: string;
    noreplyName: string;
    noreplyEmail: string;
    replyToEmail: string;
  }> {
    const studioName = await resolveLiveStudioName();
    let noreplyName = studioName.replace(/[<>"]/g, '').trim() || DEFAULT_STUDIO_NAME;
    let noreplyEmail = 'noreply@willowbrooknursery.com';
    let replyToEmail = '';

    try {
      const emailDesignDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        firebaseConfig.projectId
      )}/databases/${encodeURIComponent(
        firebaseConfig.firestoreDatabaseId
      )}/documents/settings/emailDesign`;
      const resp = await fetch(emailDesignDocUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(4000),
      });
      if (resp.ok) {
        const json = (await resp.json()) as {
          fields?: {
            noreplyName?: { stringValue?: string };
            noreplyEmail?: { stringValue?: string };
            replyToEmail?: { stringValue?: string };
          };
        };
        const cfgName = json.fields?.noreplyName?.stringValue?.replace(/[<>"]/g, '').trim();
        const cfgEmail = json.fields?.noreplyEmail?.stringValue?.trim().toLowerCase();
        const cfgReply = json.fields?.replyToEmail?.stringValue?.trim().toLowerCase();
        if (cfgName) noreplyName = cfgName;
        if (cfgEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cfgEmail)) noreplyEmail = cfgEmail;
        if (cfgReply && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cfgReply)) replyToEmail = cfgReply;
      }
    } catch {
      // Fallback safely
    }

    return { studioName, noreplyName, noreplyEmail, replyToEmail };
  }

  async function resolveProductPrimaryImage(productId: string): Promise<string | null> {
    const cleanId = String(productId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleanId) return null;
    try {
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        firebaseConfig.projectId
      )}/databases/${encodeURIComponent(
        firebaseConfig.firestoreDatabaseId
      )}/documents/products/${encodeURIComponent(cleanId)}?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`;
      const resp = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (resp.ok) {
        const docJson = (await resp.json()) as {
          fields?: { images?: Record<string, unknown> };
        };
        const imgs = decodeFirestoreValue(docJson.fields?.images);
        if (Array.isArray(imgs) && typeof imgs[0] === 'string' && imgs[0].trim()) {
          return imgs[0].trim();
        }
      }
    } catch {
      // Fallback to seed catalog
    }
    const seedList = loadSeedCatalogFallback();
    const matched = seedList.find((item) => item.id === cleanId);
    const seedImgs = matched && Array.isArray(matched.images) ? matched.images : [];
    return typeof seedImgs[0] === 'string' ? seedImgs[0].trim() : null;
  }

  function decodeDataUriImage(dataUri: string): {
    contentBase64: string;
    mimeType: string;
    ext: string;
  } | null {
    const m = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i.exec(
      dataUri.trim()
    );
    if (!m) return null;
    const mimeType = m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase();
    const ext =
      mimeType === 'image/png'
        ? 'png'
        : mimeType === 'image/webp'
        ? 'webp'
        : mimeType === 'image/gif'
        ? 'gif'
        : 'jpg';
    return { contentBase64: m[2], mimeType, ext };
  }

  async function resolveLocalEmailImageAsset(rawSrc: string): Promise<{
    contentBase64: string;
    mimeType: string;
    ext: string;
  } | null> {
    const trimmed = rawSrc.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith('data:image/')) {
      return decodeDataUriImage(trimmed);
    }

    let pathname = trimmed;
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      try {
        pathname = new URL(trimmed).pathname;
      } catch {
        return null;
      }
    }

    if (pathname.startsWith('/api/public/product-image/')) {
      const pid = decodeURIComponent(
        pathname.slice('/api/public/product-image/'.length).split('?')[0] || ''
      );
      const resolvedUrl = await resolveProductPrimaryImage(pid);
      if (!resolvedUrl || resolvedUrl.startsWith('/api/public/product-image/')) return null;
      return resolveLocalEmailImageAsset(resolvedUrl);
    }

    const readSafeImageFile = (baseDir: string, relPart: string) => {
      const cleanRel = decodeURIComponent(relPart.split('?')[0] || '').replace(/^\/+/, '');
      const fullPath = path.resolve(baseDir, cleanRel);
      if (!fullPath.startsWith(baseDir + path.sep) || !fs.existsSync(fullPath)) return null;
      const stat = fs.statSync(fullPath);
      if (!stat.isFile() || stat.size > 6_000_000) return null;
      const extLower = path.extname(fullPath).toLowerCase().replace('.', '');
      const mimeType =
        extLower === 'png'
          ? 'image/png'
          : extLower === 'webp'
          ? 'image/webp'
          : extLower === 'gif'
          ? 'image/gif'
          : 'image/jpeg';
      const contentBase64 = fs.readFileSync(fullPath).toString('base64');
      return { contentBase64, mimeType, ext: extLower || 'jpg' };
    };

    if (pathname.startsWith('/src/assets/')) {
      const assetsDir = path.resolve(process.cwd(), 'src', 'assets');
      return readSafeImageFile(assetsDir, pathname.slice('/src/assets/'.length));
    }

    if (pathname.startsWith('/assets/imported/')) {
      return readSafeImageFile(IMPORT_DIR, pathname.slice('/assets/imported/'.length));
    }

    return null;
  }

  async function embedInlineImagesForResend(htmlBody: string): Promise<{
    html: string;
    inlineAttachments: Array<{ filename: string; content: string; content_id: string }>;
  }> {
    const imgSrcMatches = Array.from(htmlBody.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi));
    if (imgSrcMatches.length === 0) {
      return { html: htmlBody, inlineAttachments: [] };
    }

    const srcToCid = new Map<string, string>();
    const inlineAttachments: Array<{ filename: string; content: string; content_id: string }> = [];
    let counter = 0;

    for (const match of imgSrcMatches) {
      const rawSrc = match[1].replace(/&amp;/g, '&');
      if (srcToCid.has(rawSrc) || inlineAttachments.length >= 10) continue;
      const asset = await resolveLocalEmailImageAsset(rawSrc);
      if (!asset) continue;
      counter += 1;
      const cid = `nursery-prod-${counter}`;
      srcToCid.set(rawSrc, cid);
      inlineAttachments.push({
        filename: `product-${counter}.${asset.ext}`,
        content: asset.contentBase64,
        content_id: cid,
      });
    }

    if (srcToCid.size === 0) {
      return { html: htmlBody, inlineAttachments: [] };
    }

    const replacedHtml = htmlBody.replace(
      /(<img\b[^>]*\bsrc=")([^"]+)(")/gi,
      (full, prefix, rawSrcAttr, suffix) => {
        const normalized = String(rawSrcAttr).replace(/&amp;/g, '&');
        const cid = srcToCid.get(normalized);
        return cid ? `${prefix}cid:${cid}${suffix}` : full;
      }
    );

    return { html: replacedHtml, inlineAttachments };
  }

  async function dispatchSingleEmailViaResend(params: {
    toEmail: string;
    subject: string;
    htmlBody: string;
    fromName: string;
    fromEmail: string;
    replyTo?: string;
    attachments?: Array<{ filename: string; content: string }>;
  }): Promise<{ provider: string; senderUsed: string }> {
    const resendKey = process.env.RESEND_API_KEY;
    const safeName = params.fromName.replace(/[<>"]/g, '').trim() || DEFAULT_STUDIO_NAME;
    const preferredFrom =
      process.env.RESEND_FROM_EMAIL || `${safeName} <${params.fromEmail}>`;

    if (!resendKey || !resendKey.startsWith('re_')) {
      return {
        provider: `Website Noreply Archive (${safeName} <${params.fromEmail}>)`,
        senderUsed: `${safeName} <${params.fromEmail}>`,
      };
    }

    const embedded = await embedInlineImagesForResend(params.htmlBody);
    const mergedAttachments: Array<{ filename: string; content: string; content_id?: string }> = [
      ...(params.attachments || []),
      ...embedded.inlineAttachments,
    ];

    const sendWithSender = async (fromAddr: string) =>
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [params.toEmail],
          subject: params.subject,
          html: embedded.html,
          ...(params.replyTo ? { reply_to: params.replyTo } : {}),
          ...(mergedAttachments.length > 0 ? { attachments: mergedAttachments } : {}),
        }),
        signal: AbortSignal.timeout(12000),
      });

    const firstAttempt = await sendWithSender(preferredFrom);
    if (firstAttempt.ok) {
      return { provider: 'Resend Live Delivery', senderUsed: preferredFrom };
    }

    // Fallback to onboarding@resend.dev if custom domain isn't verified on Resend yet
    const fallbackFrom = `${safeName} <onboarding@resend.dev>`;
    if (preferredFrom !== fallbackFrom) {
      const retryAttempt = await sendWithSender(fallbackFrom);
      if (retryAttempt.ok) {
        return { provider: 'Resend Live Delivery', senderUsed: fallbackFrom };
      }
    }

    return {
      provider: `Website Noreply Archive (${safeName} <${params.fromEmail}>)`,
      senderUsed: `${safeName} <${params.fromEmail}>`,
    };
  }

  app.post('/api/emails/send', verifyVerifiedUserRequest, async (req: Request, res: Response) => {
    try {
      const caller = res.locals.authUser as { uid: string; email: string; isAdmin: boolean };
      const body = (req.body || {}) as {
        recipientEmail?: unknown;
        subject?: unknown;
        htmlBody?: unknown;
        fromName?: unknown;
        fromEmail?: unknown;
        replyTo?: unknown;
      };
      const recipientEmail =
        typeof body.recipientEmail === 'string' ? body.recipientEmail.trim().toLowerCase() : '';
      const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 180) : '';
      const htmlBody = typeof body.htmlBody === 'string' ? body.htmlBody.slice(0, 40000) : '';

      if (!recipientEmail || !subject || htmlBody.length < 20) {
        res.status(400).json({ error: 'recipientEmail, subject, and rendered htmlBody are required.' });
        return;
      }

      if (!caller.isAdmin && recipientEmail !== caller.email.toLowerCase()) {
        res.status(403).json({ error: 'Collectors may only trigger studio emails to their own verified email.' });
        return;
      }

      const cfg = await resolveWebsiteNoreplyConfig();
      const fromName =
        typeof body.fromName === 'string' && body.fromName.trim()
          ? body.fromName.trim().slice(0, 80)
          : cfg.noreplyName;
      const fromEmail =
        typeof body.fromEmail === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.fromEmail.trim())
          ? body.fromEmail.trim().toLowerCase()
          : cfg.noreplyEmail;
      const replyTo =
        typeof body.replyTo === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.replyTo.trim())
          ? body.replyTo.trim().toLowerCase()
          : cfg.replyToEmail || undefined;

      const sent = await dispatchSingleEmailViaResend({
        toEmail: recipientEmail,
        subject,
        htmlBody,
        fromName,
        fromEmail,
        replyTo,
      });

      res.json({ ok: true, provider: sent.provider, senderAddress: sent.senderUsed });
    } catch (err) {
      console.error('Email dispatch error:', err);
      res.status(500).json({ error: 'Unable to dispatch studio email.' });
    }
  });

  app.post('/api/admin/emails/bulk', verifyAdminRequest, async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as {
        recipients?: unknown;
        subject?: unknown;
        htmlBody?: unknown;
        fromName?: unknown;
        fromEmail?: unknown;
        replyTo?: unknown;
        attachments?: unknown;
      };

      const rawRecipients = Array.isArray(body.recipients) ? body.recipients.slice(0, 100) : [];
      const recipients = rawRecipients
        .map((r) => {
          const obj = (r || {}) as { email?: unknown; name?: unknown; userId?: unknown };
          const email = typeof obj.email === 'string' ? obj.email.trim().toLowerCase() : '';
          const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 120) : 'Collector';
          const userId = typeof obj.userId === 'string' ? obj.userId.trim().slice(0, 128) : 'external';
          return { email, name, userId };
        })
        .filter((r) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email));

      const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 180) : '';
      const htmlBody = typeof body.htmlBody === 'string' ? body.htmlBody.slice(0, 40000) : '';

      if (recipients.length === 0 || !subject || htmlBody.length < 20) {
        res.status(400).json({
          error: 'Provide at least one valid recipient email, a subject, and message HTML.',
        });
        return;
      }

      const cleanAttachments: Array<{ filename: string; content: string }> = Array.isArray(
        body.attachments
      )
        ? body.attachments
            .slice(0, 3)
            .map((att) => {
              const a = (att || {}) as { filename?: unknown; contentBase64?: unknown };
              const filename =
                typeof a.filename === 'string'
                  ? a.filename.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 80)
                  : 'attachment.png';
              const content =
                typeof a.contentBase64 === 'string'
                  ? a.contentBase64.replace(/^data:[^;]+;base64,/, '').trim()
                  : '';
              return { filename, content };
            })
            .filter((a) => a.filename.length > 0 && a.content.length > 16 && a.content.length < 8_000_000)
        : [];

      const cfg = await resolveWebsiteNoreplyConfig();
      const fromName =
        typeof body.fromName === 'string' && body.fromName.trim()
          ? body.fromName.trim().slice(0, 80)
          : cfg.noreplyName;
      const fromEmail =
        typeof body.fromEmail === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.fromEmail.trim())
          ? body.fromEmail.trim().toLowerCase()
          : cfg.noreplyEmail;
      const replyTo =
        typeof body.replyTo === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.replyTo.trim())
          ? body.replyTo.trim().toLowerCase()
          : cfg.replyToEmail || undefined;

      const results: Array<{ email: string; name: string; userId: string; provider: string; senderUsed: string }> = [];
      for (const r of recipients) {
        const sent = await dispatchSingleEmailViaResend({
          toEmail: r.email,
          subject,
          htmlBody,
          fromName,
          fromEmail,
          replyTo,
          attachments: cleanAttachments,
        });
        results.push({
          email: r.email,
          name: r.name,
          userId: r.userId,
          provider: sent.provider,
          senderUsed: sent.senderUsed,
        });
      }

      res.json({
        ok: true,
        sentCount: results.length,
        provider: results[0]?.provider || 'Website Noreply Archive',
        senderAddress: results[0]?.senderUsed || `${fromName} <${fromEmail}>`,
        results,
      });
    } catch (err) {
      console.error('Bulk email dispatch error:', err);
      res.status(500).json({ error: 'Unable to dispatch emails right now.' });
    }
  });

  app.post(
    '/api/search-reborn-products',
    verifyAdminRequest,
    async (req: Request, res: Response) => {
      try {
        const body = (req.body || {}) as {
          query?: unknown;
          category?: unknown;
          count?: unknown;
          excludeHandles?: unknown;
          excludeTitles?: unknown;
        };

        const rawQuery = typeof body.query === 'string' ? body.query.trim().slice(0, 80) : '';
        const rawCategory =
          typeof body.category === 'string' ? body.category.trim() : 'All';
        const categoryFilter = ALLOWED_CATEGORIES.includes(rawCategory as ProductCategory)
          ? (rawCategory as ProductCategory)
          : 'All';

        const numericCount = Number(body.count);
        const requestedCount = Number.isFinite(numericCount)
          ? Math.min(40, Math.max(1, Math.round(numericCount)))
          : 6;

        const excludeHandles = new Set(
          Array.isArray(body.excludeHandles)
            ? body.excludeHandles
                .slice(0, 500)
                .map((h) => String(h || '').toLowerCase().trim())
                .filter(Boolean)
            : []
        );
        const excludeTitles = new Set(
          Array.isArray(body.excludeTitles)
            ? body.excludeTitles
                .slice(0, 500)
                .map((t) => String(t || '').toLowerCase().trim())
                .filter(Boolean)
            : []
        );

        let allCandidates: SearchedProductCandidate[] = [];
        let source: 'live-web' | 'offline-fallback' = 'live-web';

        try {
          const feedUrls = [
            'https://www.paradisegalleries.com/products.json?limit=250&page=1',
            'https://www.paradisegalleries.com/products.json?limit=250&page=2',
            'https://adora.com/products.json?limit=250&page=1',
          ];
          const settled = await Promise.allSettled(
            feedUrls.map((url) =>
              fetch(url, {
                headers: { Accept: 'application/json' },
                signal: AbortSignal.timeout(10000),
              })
            )
          );

          const combinedRaw: ShopifyProductRaw[] = [];
          for (const entry of settled) {
            if (entry.status !== 'fulfilled' || !entry.value.ok) continue;
            const json = (await entry.value.json()) as { products?: ShopifyProductRaw[] };
            if (Array.isArray(json.products)) {
              combinedRaw.push(...json.products);
            }
          }

          const seenHandles = new Set<string>();
          combinedRaw.forEach((raw, idx) => {
            const mapped = mapRawToCandidate(raw, idx);
            if (!mapped) return;
            const hKey = mapped.sourceHandle.toLowerCase();
            const tKey = mapped.title.toLowerCase();
            if (seenHandles.has(hKey)) return;
            if (excludeHandles.has(hKey) || excludeTitles.has(tKey)) return;
            seenHandles.add(hKey);
            allCandidates.push(mapped);
          });
        } catch (fetchErr) {
          console.warn('Live reborn feed fallback engaged:', fetchErr);
        }

        if (allCandidates.length === 0) {
          source = 'offline-fallback';
          allCandidates = OFFLINE_FALLBACK_POOL.map((item, idx) => ({
            ...item,
            candidateId: `fallback-${idx}-${Date.now().toString(36)}`,
            selected: true,
          })).filter((c) => !excludeTitles.has(c.title.toLowerCase()));
        }

        const qLower = rawQuery.toLowerCase();
        const filtered = allCandidates.filter((item) => {
          if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
          if (!qLower) return true;
          const haystack = `${item.title} ${item.sculptor} ${item.category} ${item.material} ${item.hairType} ${item.skinTone} ${item.description}`.toLowerCase();
          return haystack.includes(qLower);
        });

        const returned = filtered.slice(0, requestedCount);

        res.json({
          results: returned,
          totalMatched: filtered.length,
          requestedCount,
          source,
        });
      } catch (err) {
        console.error('Product search error:', err);
        res.status(500).json({ error: 'Unable to search reborn dolls right now.' });
      }
    }
  );

  app.post(
    '/api/cache-product-images',
    verifyAdminRequest,
    async (req: Request, res: Response) => {
      try {
        const body = (req.body || {}) as { handle?: unknown; imageUrls?: unknown };
        const rawHandle = typeof body.handle === 'string' ? body.handle : 'doll';
        const safeHandle =
          rawHandle
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, '-')
            .replace(/^-|-$/g, '')
            .slice(0, 60) || `doll-${Date.now().toString(36)}`;

        const inputUrls = Array.isArray(body.imageUrls) ? body.imageUrls.slice(0, 3) : [];
        fs.mkdirSync(IMPORT_DIR, { recursive: true });

        const cachedPaths: string[] = [];

        for (let i = 0; i < inputUrls.length; i += 1) {
          const item = inputUrls[i];
          if (typeof item !== 'string') continue;
          if (item.startsWith('/src/assets/') || item.startsWith('/assets/')) {
            cachedPaths.push(item);
            continue;
          }

          const safeHttpsUrl = normalizeHttpUrl(item);
          if (!safeHttpsUrl) continue;

          try {
            const imgResp = await fetch(safeHttpsUrl, {
              headers: { Accept: 'image/*' },
              signal: AbortSignal.timeout(10000),
            });
            if (!imgResp.ok) {
              cachedPaths.push(safeHttpsUrl);
              continue;
            }
            const contentType = (imgResp.headers.get('content-type') || '').toLowerCase();
            if (!contentType.startsWith('image/')) {
              cachedPaths.push(safeHttpsUrl);
              continue;
            }
            const buffer = Buffer.from(await imgResp.arrayBuffer());
            if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
              cachedPaths.push(safeHttpsUrl);
              continue;
            }

            const ext = contentType.includes('png')
              ? '.png'
              : contentType.includes('webp')
              ? '.webp'
              : '.jpg';
            const fileName = `${safeHandle}-${i + 1}${ext}`;
            const destPath = path.resolve(IMPORT_DIR, fileName);
            if (!destPath.startsWith(IMPORT_DIR + path.sep)) {
              continue;
            }
            fs.writeFileSync(destPath, buffer);
            cachedPaths.push(`/assets/imported/${fileName}`);
          } catch {
            cachedPaths.push(safeHttpsUrl);
          }
        }

        res.json({ images: cachedPaths });
      } catch (err) {
        console.error('Image cache error:', err);
        res.status(500).json({ error: 'Unable to cache product images.' });
      }
    }
  );

  app.get('/api/public/product-image/:productId', async (req: Request, res: Response) => {
    try {
      const pid = String(req.params.productId || '').replace(/[^a-zA-Z0-9_-]/g, '');
      const rawImg = await resolveProductPrimaryImage(pid);
      if (!rawImg) {
        res.status(404).end();
        return;
      }
      if (rawImg.startsWith('http://') || rawImg.startsWith('https://')) {
        res.redirect(302, rawImg);
        return;
      }
      const asset = await resolveLocalEmailImageAsset(rawImg);
      if (!asset) {
        res.status(404).end();
        return;
      }
      res
        .status(200)
        .set({
          'Content-Type': asset.mimeType,
          'Cache-Control': 'public, max-age=3600',
        })
        .send(Buffer.from(asset.contentBase64, 'base64'));
    } catch {
      res.status(404).end();
    }
  });

  fs.mkdirSync(IMPORT_DIR, { recursive: true });
  app.use('/assets/imported', express.static(IMPORT_DIR));

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req: Request, res: Response, next: NextFunction) => {
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(indexPath, 'utf8');
        const studioName = await resolveLiveStudioName();
        const brandedTemplate = applyStudioNameToHtml(template, studioName);
        const transformed = await vite.transformIndexHtml(req.originalUrl, brandedTemplate);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use('*', async (_req: Request, res: Response) => {
      const distIndex = fs.readFileSync(path.resolve(distDir, 'index.html'), 'utf8');
      const studioName = await resolveLiveStudioName();
      res.status(200).set({ 'Content-Type': 'text/html' }).end(applyStudioNameToHtml(distIndex, studioName));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
