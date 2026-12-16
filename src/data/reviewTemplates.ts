import { GeneratedReviewDraft, Product, ReviewSentiment, ReviewTargetType } from '../types';

export const REVIEW_TOPICS = [
  'Product Quality & Realism',
  'Delivery & Packaging',
  'Fast Refund & Cancellation',
  'Mohair & Weighted Feel',
  'Customer Support',
  'Custom Commission Craftsmanship',
  'Sizing & Value',
] as const;

export const REVIEW_COUNTRIES = [
  'United States',
  'United Kingdom',
  'Canada',
  'Australia',
  'Germany',
  'France',
  'Switzerland',
  'Netherlands',
  'Italy',
  'Spain',
  'Japan',
  'South Korea',
  'Sweden',
  'Norway',
  'Denmark',
  'Ireland',
  'New Zealand',
  'Austria',
  'Belgium',
  'Portugal',
  'Finland',
  'Singapore',
  'Poland',
  'Brazil',
] as const;

const REVIEWER_NAMES = [
  'Vivian Mercer',
  'Gemma Whitfield',
  'Naomi Hayashi',
  'Sabrina Richter',
  'Lorraine Novak',
  'Jacqueline Cho',
  'Talia Zimmerman',
  'Estelle Marchand',
  'Annika Holmstrom',
  'Serena Castellano',
  'Bettina Vogel',
  'Mallory Sutton',
  'Brianna Callahan',
  'Paloma Serrano',
  'Noor Al-Mansoor',
  'Celine Girard',
  'Katrina Jensen',
  'Sylvie Tremblay',
  'Darlene Frazier',
  'Hana Novakova',
  'Rory MacLeod',
  'Alina Kovalev',
  'Marissa Delgado',
  'Gretchen Bauer',
  'Fiona McIntyre',
  'Priscilla Kwan',
  'Adrienne Laurent',
  'Lorelei Hartmann',
  'Carmen Esquivel',
  'Delilah Harper',
  'Jillian Prescott',
  'Yolanda Ramirez',
  'Bianca Lombardi',
  'Maureen OShea',
  'Nadine Fournier',
  'Wendy Halvorsen',
];

interface TemplateEntry {
  title: string;
  comment: string;
}

function pickRandomNames(count: number, excludeNames: string[] = []): string[] {
  const excludedLower = new Set(excludeNames.map((n) => n.trim().toLowerCase()).filter(Boolean));
  const freshPool = REVIEWER_NAMES.filter((name) => !excludedLower.has(name.toLowerCase()));
  const pool = freshPool.length >= count ? [...freshPool] : [...freshPool, ...REVIEWER_NAMES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const result: string[] = [];
  const used = new Set<string>();
  for (let i = 0; i < pool.length && result.length < count; i++) {
    const candidate = pool[i];
    if (!used.has(candidate.toLowerCase())) {
      used.add(candidate.toLowerCase());
      result.push(candidate);
    }
  }
  let suffix = 2;
  while (result.length < count) {
    const base = REVIEWER_NAMES[result.length % REVIEWER_NAMES.length];
    const uniqueName = `${base} ${String.fromCharCode(64 + suffix)}.`;
    if (!used.has(uniqueName.toLowerCase()) && !excludedLower.has(uniqueName.toLowerCase())) {
      used.add(uniqueName.toLowerCase());
      result.push(uniqueName);
    }
    suffix += 1;
  }
  return result;
}

function buildPositiveTemplates(
  targetLabel: string,
  isStore: boolean,
  topic: string
): TemplateEntry[] {
  const t = topic.toLowerCase();

  if (t.includes('refund') || t.includes('cancel')) {
    return [
      {
        title: 'Prompt refund with zero hassle',
        comment: `I ordered ${isStore ? 'from Willowbrook Nursery' : targetLabel} by mistake before confirming my twin choice and cancelled while it was still pending review. The refund cleared quickly and support sent a kind confirmation email right away.`,
      },
      {
        title: 'Smooth cancellation and return handling',
        comment: `Needed to adjust an order after a family travel change. Their team honored the refund policy without friction, confirmed receipt as soon as the parcel arrived back, and credited my balance promptly.`,
      },
      {
        title: 'Transparent and fast refund process',
        comment: `Rare to find an art doll studio that handles cancellations cleanly. Everything stated in the refund policy was honored to the letter and communication stayed polite throughout.`,
      },
      {
        title: 'Zero stress when exchanging for another sculpt',
        comment: `Returned an unopened outfit gift box and re-ordered ${isStore ? 'a different newborn doll' : targetLabel}. Refund was issued within days and the exchange process felt genuinely attentive.`,
      },
    ];
  }

  if (t.includes('delivery') || t.includes('shipping') || t.includes('pack')) {
    return [
      {
        title: 'Arrived double-boxed and spotless',
        comment: `My parcel for ${isStore ? 'Willowbrook Nursery' : targetLabel} arrived two days ahead of schedule in protective double-walled wrapping. The hair set stayed neat, the swaddle smelled fresh, and tracking updated at every hub.`,
      },
      {
        title: 'Careful international shipping',
        comment: `Delivered overseas with clear tracking and signature confirmation. ${isStore ? 'Every doll in the parcel' : targetLabel} was cushioned securely inside foam wrap with the signed certificate sealed flat on top.`,
      },
      {
        title: 'Fast courier dispatch and thoughtful unboxing',
        comment: `Ordered on Tuesday afternoon and had courier tracking before Friday. Unboxing felt like opening a real heirloom nursery gift rather than standard shipping cartons.`,
      },
      {
        title: 'Complimentary insured shipping arrived safely',
        comment: `Exceeded expectations on transit speed. Zero crushed corners, soft linen wraps around the limbs, and reliable signature handoff right at our porch.`,
      },
    ];
  }

  if (t.includes('support') || t.includes('service') || t.includes('contact')) {
    return [
      {
        title: 'Warm artist guidance before adopting',
        comment: `Emailed the studio desk before finalizing ${isStore ? 'my first collector doll' : targetLabel} and received thoughtful photos comparing vinyl vs silicone softness the very same day.`,
      },
      {
        title: 'Attentive and reassuring concierge team',
        comment: `Every email about sizing real newborn clothes and mohair brushing was answered clearly. You can tell real reborn artists stand behind every reply.`,
      },
      {
        title: 'Helpful tracking updates and sizing advice',
        comment: `Checked with support regarding worldwide address formatting and gift notes. They handled everything graciously and followed up after delivery.`,
      },
    ];
  }

  if (t.includes('mohair') || t.includes('weight') || t.includes('custom')) {
    return [
      {
        title: 'Natural head poise and silky mohair',
        comment: `Holding ${isStore ? 'a Willowbrook baby' : targetLabel} feels remarkably authentic—the glass beads settle naturally in the bottom and limbs while the hand-rooted mohair curls effortlessly after misting.`,
      },
      {
        title: 'Translucent paint depth looks extraordinary in daylight',
        comment: `The fine mottling, delicate creases, and tipped fingernails on ${isStore ? 'my nursery addition' : targetLabel} look even softer in person than in studio photos. Truly museum-level reborn work.`,
      },
      {
        title: 'Custom specs matched every single note',
        comment: `Requested warm honey mottling, chestnut mohair, and extra glass-bead weight. Every detail on ${isStore ? 'our custom commission' : targetLabel} arrived true to the studio estimate.`,
      },
    ];
  }

  return [
    {
      title: isStore ? 'Heirloom studio with true lifelike poise' : `${targetLabel} looks remarkably lifelike`,
      comment: isStore
        ? 'Every detail across Willowbrook Nursery—from honest photography to signed certificates and balanced weighting—makes this my trusted nursery for collector dolls.'
        : `${targetLabel} exceeded every hope. The skin mottling, realistic weight distribution, and gentle expression bring immediate warmth to our nursery shelf.`,
    },
    {
      title: isStore ? 'Consistent quality across multiple adoptions' : `Stunning sculpting and finishing on ${targetLabel}`,
      comment: isStore
        ? 'This is my second adoption through the store and both dolls arrived beautifully weighted, softly rooted, and accompanied by numbered provenance.'
        : `You can see hours of careful brush work on ${targetLabel}. Limbs pose naturally in real baby outfits and the magnetic pacifier fits seamlessly.`,
    },
    {
      title: isStore ? 'Clear, welcoming site and authentic sculpts' : 'Worth every penny for collectors',
      comment: isStore
        ? 'Loved browsing the full store catalog, comparing weights and lengths side by side, and tracking the order cleanly from checkout to arrival.'
        : `${targetLabel} sits so naturally in the crook of your arm. Friends visiting our home genuinely thought a real sleeping infant was in the basket.`,
    },
    {
      title: isStore ? 'A joyful addition for our family keepsake collection' : 'Delicate features and velvety matte finish',
      comment: isStore
        ? 'Clean ordering, helpful sizing guidance, and zero plastic shine on the matte heat-set painting. Easily a 5-star boutique experience.'
        : `Zero vinyl glossiness on ${targetLabel}—just soft matte warmth, tiny capillaries, and well-proportioned weight that holds real infant knitwear well.`,
    },
  ];
}

function buildNegativeTemplates(
  targetLabel: string,
  isStore: boolean,
  topic: string
): TemplateEntry[] {
  const t = topic.toLowerCase();

  if (t.includes('refund') || t.includes('cancel')) {
    return [
      {
        title: 'Refund took longer than expected to post',
        comment: `Support approved my cancellation for ${isStore ? 'my store order' : targetLabel}, though my bank took an extra week to reflect the credit. Appreciate that they replied, just wish the payout cleared faster.`,
      },
      {
        title: 'Return box inspection delayed my exchange',
        comment: `Had to wait several business days after tracking showed delivered before the refund status updated. The return instructions were clear, but turnaround felt slow.`,
      },
      {
        title: 'Strict deposit cutoff once painting begins',
        comment: `Tried modifying a custom order after painting had already started and learned custom commissions lock once artist layers begin. Make sure you double-check specs early.`,
      },
    ];
  }

  if (t.includes('delivery') || t.includes('shipping') || t.includes('pack')) {
    return [
      {
        title: 'Courier held the parcel at customs for 4 days',
        comment: `${isStore ? 'My doll' : targetLabel} arrived safely and well cushioned, but international customs clearance added four extra days beyond the initial transit estimate.`,
      },
      {
        title: 'Signature requirement meant a trip to depot',
        comment: `Because insured parcels require an adult signature, I missed the afternoon delivery for ${isStore ? 'the package' : targetLabel} and had to pick it up at the local courier hub.`,
      },
      {
        title: 'Outer carton had a scuffed corner in transit',
        comment: `The inner nursery box and ${isStore ? 'doll' : targetLabel} stayed completely unharmed thanks to the foam padding, though the carrier bruised the outer brown shipping box.`,
      },
    ];
  }

  if (t.includes('support') || t.includes('service')) {
    return [
      {
        title: 'Waited two days for weekend email reply',
        comment: `Sent an inquiry late Saturday regarding ${isStore ? 'upcoming restocks' : targetLabel} and did not hear back until Monday afternoon since the studio closes on Sunday.`,
      },
      {
        title: 'Needed clearer progress photos mid-commission',
        comment: `Final result was faithful, though I wished more frequent email updates arrived during the rooting week without having to check in first.`,
      },
    ];
  }

  return [
    {
      title: isStore ? 'Popular editions sell out very quickly' : `${targetLabel} slightly heavier than expected`,
      comment: isStore
        ? 'Two limited editions in my wishlist were adopted before I finished comparing outfits. Hope the nursery adds more stock per release.'
        : `The realism on ${targetLabel} is undeniable, though at full weight it feels heavier on the wrist than I anticipated for long holding sessions.`,
    },
    {
      title: isStore ? 'Wait time on custom orders felt long' : 'Mohair needs gentle daily misting',
      comment: isStore
        ? 'Ready-to-adopt dolls ship fast, but custom studio slots took almost seven weeks during holiday demand.'
        : `Paint detail on ${targetLabel} is lovely, though the fine angora mohair frizzes easily unless brushed gently with conditioner mist.`,
    },
    {
      title: isStore ? 'Expected extra spare outfit in standard box' : 'Pacifier magnet slightly subtle',
      comment: isStore
        ? 'The included homecoming outfit fits neatly, though adding an extra spare sleeper inside the standard box would make unboxing even better.'
        : `On ${targetLabel}, the magnetic pacifier stays put when still, but slips off easily if tilted against a knit blanket.`,
    },
  ];
}

export function generateBatchReviews(params: {
  targetType: ReviewTargetType;
  selectedProduct: Product | null;
  allProducts: Product[];
  sentiment: ReviewSentiment;
  topic: string;
  count: number;
  excludeNames?: string[];
}): GeneratedReviewDraft[] {
  const {
    targetType,
    selectedProduct,
    allProducts,
    sentiment,
    topic,
    count,
    excludeNames = [],
  } = params;
  const safeCount = Math.max(1, Math.min(12, count));
  const names = pickRandomNames(safeCount, excludeNames);
  const cleanTopic = topic.trim() || 'Product Quality & Realism';

  const drafts: GeneratedReviewDraft[] = [];

  for (let i = 0; i < safeCount; i++) {
    let productId = '';
    let productTitle = 'Willowbrook Nursery Store';

    if (targetType === 'product') {
      const targetProd =
        selectedProduct ||
        (allProducts.length > 0 ? allProducts[i % allProducts.length] : null);
      if (targetProd) {
        productId = targetProd.id;
        productTitle = targetProd.title;
      }
    }

    const isStore = targetType === 'store';
    const templates =
      sentiment === 'positive'
        ? buildPositiveTemplates(productTitle, isStore, cleanTopic)
        : buildNegativeTemplates(productTitle, isStore, cleanTopic);

    const tpl = templates[i % templates.length];
    const rating =
      sentiment === 'positive'
        ? i % 4 === 3
          ? 4
          : 5
        : i % 2 === 0
        ? 2
        : 1;

    const country = REVIEW_COUNTRIES[(i + Math.floor(Math.random() * REVIEW_COUNTRIES.length)) % REVIEW_COUNTRIES.length];

    drafts.push({
      draftId: `gen-${Date.now().toString(36)}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      selected: true,
      targetType,
      productId,
      productTitle,
      reviewerName: names[i],
      country,
      rating,
      sentiment,
      topic: cleanTopic,
      title: tpl.title,
      comment: tpl.comment,
      verifiedPurchase: sentiment === 'positive' ? i % 3 !== 2 : i % 2 === 0,
    });
  }

  return drafts;
}
