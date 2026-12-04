import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ContactSettings } from '../types';

export type InfoPageId =
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'cookies'
  | 'refund'
  | 'shipping'
  | 'about'
  | 'craftsmanship'
  | 'care-guide'
  | 'sizing-guide'
  | 'faq';

export type NavigationTarget =
  | 'home'
  | 'store'
  | 'custom-order'
  | 'adopted-history'
  | 'orders'
  | 'cart'
  | 'auth'
  | InfoPageId;

interface InfoPageProps {
  page: InfoPageId;
  contactSettings: ContactSettings;
  onBack: () => void;
  onNavigate: (target: NavigationTarget) => void;
}

interface PolicySection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

interface NewGuideHighlight {
  target: NavigationTarget;
  label: string;
  description: string;
}

interface InfoDocument {
  id: InfoPageId;
  kicker: string;
  title: string;
  subtitle: string;
  effectiveDate: string;
  sections: PolicySection[];
  newPagesToExplore: NewGuideHighlight[];
}

const EASE_CALM: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
  studioName: 'Willowbrook Atelier',
  email: 'concierge@willowbrookatelier.com',
  phone: '+1 (503) 555-0194',
  address: '742 Hawthorne Terrace, Suite 2B, Portland, OR 97214, United States',
  hours: 'Monday – Saturday · 9:00 AM – 6:00 PM PST',
  responseNotice:
    'Whether you are choosing between soft gentle-touch vinyl and solid platinum silicone, formatting a worldwide address, or checking on a custom commission, our nursery team responds personally within one business day.',
  supportHighlight:
    'Private video previews of ready-to-adopt dolls and bespoke mohair swatches available on request.',
};

const NEW_NURSERY_CARDS: Record<
  'about' | 'craftsmanship' | 'care-guide' | 'sizing-guide' | 'faq',
  NewGuideHighlight
> = {
  about: {
    target: 'about',
    label: 'About Willowbrook Atelier',
    description:
      'Meet our lead reborn artists, licensed sculptor partnerships, and therapeutic nursery mission.',
  },
  craftsmanship: {
    target: 'craftsmanship',
    label: 'Painting, Rooting & Weighting',
    description:
      'Discover how Genesis Heat Set layers, capillaries, Lauscha glass eyes, and glass beads create lifelike poise.',
  },
  'care-guide': {
    target: 'care-guide',
    label: 'Doll Care & Silicone Guide',
    description:
      'Step-by-step instructions for brushing angora mohair, caring for matte vinyl, and dusting platinum silicone.',
  },
  'sizing-guide': {
    target: 'sizing-guide',
    label: 'Sizing & Clothing Fit Chart',
    description:
      'Exact clothing, shoe, and pacifier measurements from 14" newborns up to 28"+ toddler dolls.',
  },
  faq: {
    target: 'faq',
    label: 'Collector FAQ & Adoption Guide',
    description:
      'Answers on customs duties, vinyl vs silicone feel, turnaround times, and gift unboxing.',
  },
};

const INFO_DOCUMENTS: Record<Exclude<InfoPageId, 'contact'>, InfoDocument> = {
  privacy: {
    id: 'privacy',
    kicker: 'Legal & Collector Data Care',
    title: 'Privacy Policy',
    subtitle:
      'Comprehensive privacy standards governing Willowbrook Atelier collector accounts, worldwide delivery records, bespoke reborn commissions, and verified product/store reviews.',
    effectiveDate: 'Updated December 2026',
    sections: [
      {
        heading: '1. Scope & Personal Information We Collect',
        paragraphs: [
          'Willowbrook Atelier ("we", "our nursery", "the studio") operates an artisanal reborn baby and toddler doll boutique, custom doll commission desk, and collector review portal. Protecting the confidentiality of collectors, gift purchasers, and memory-care families worldwide is central to how our storefront is engineered.',
          'We strictly limit collected information to what is necessary to authenticate verified accounts, craft custom commissions to your chosen nursery specifications, ship insured parcels internationally, and display authentic collector reviews.',
        ],
        bullets: [
          'Account & verification records: Display name, verified email address, encrypted password credentials, and role designation managed through Firebase Authentication.',
          'Worldwide delivery details: Recipient full name, optional delivery telephone number, and street/city/country shipping address.',
          'Custom reborn order specifications: Selected base sculpt kit, target inches and weighted pounds, doe-suede vinyl or solid platinum silicone choice, mottled skin tone, hair color and micro-rooting method, Lauscha glass eye selection, birth certificate name, and artist painting notes.',
          'Product & store reviews: Your chosen display name, 1–5 star ratings, review focus topic, headline, and review commentary published publicly on the website when submitted by you.',
        ],
      },
      {
        heading: '2. Zero-API Location Autocomplete Privacy',
        paragraphs: [
          'Unlike e-commerce platforms that stream every keystroke from address fields to third-party mapping or advertising brokers, Willowbrook Atelier runs an offline, zero-API global locality suggestion dataset covering countries and cities worldwide directly inside your browser session.',
          'Only the final home or shipping address you explicitly save inside your Collector Profile or confirm during Checkout or Custom Commission submission is written to protected database records.',
        ],
      },
      {
        heading: '3. Strict Data Access Isolation & Email Verification',
        paragraphs: [
          'Before any profile update, adoption order, custom commission, or review submission is permitted, our system enforces verified email ownership. Your personal street address, phone number, and private order receipts are accessible strictly to your own authenticated account and authorized Willowbrook Atelier administrators preparing shipments and signed Certificates of Authenticity.',
          'We never sell, broker, lease, or disclose collector email lists, residential addresses, or private family gift notes to marketing networks.',
        ],
      },
      {
        heading: '4. Certificate of Authenticity & Commission Archiving',
        paragraphs: [
          'Each Limited Run and Artist Edition reborn doll ships with an individually numbered Certificate of Authenticity (COA). We retain minimal provenance logs linking the edition number, sculpt kit name, sculptor credit, and adoption date so collectors can confirm originality years later if an heirloom doll changes hands.',
        ],
      },
      {
        heading: '5. Your Rights: Inspection, Correction & Deletion',
        paragraphs: [
          'At any time, you may sign in and open Order Tracking & Profile to review or update your recipient name, telephone number, and saved global delivery address. If you wish to export your order history or request permanent deletion of your profile, write to our concierge email shown on Contact Us and we will complete verified erasure within 14 business days, retaining only records required by tax and international customs law.',
        ],
      },
    ],
    newPagesToExplore: [
      NEW_NURSERY_CARDS.about,
      NEW_NURSERY_CARDS['care-guide'],
      NEW_NURSERY_CARDS.faq,
    ],
  },

  terms: {
    id: 'terms',
    kicker: 'Legal & Collector Agreement',
    title: 'Terms & Conditions',
    subtitle:
      'Governing terms for adopting ready-to-ship reborn dolls, reserving bespoke nursery commissions, magnetic safety, sculptor copyrights, and collector rights at Willowbrook Atelier.',
    effectiveDate: 'Updated December 2026',
    sections: [
      {
        heading: '1. Handcrafted Artistic Character of Every Doll',
        paragraphs: [
          'Every reborn baby and toddler doll crafted or curated at Willowbrook Atelier is individually painted by hand in multi-layer translucent pigments, weighted with fine crushed glass beads and poly-fill, and finished with hand-rooted or hand-painted hair.',
          'Unlike mass-produced factory toys, no two handmade reborn dolls are chemically or visually identical. Subtle variations in micro-freckles, tiny capillaries, hair parting swirl, and facial shading are inherent signatures of authentic human studio artistry.',
        ],
      },
      {
        heading: '2. Intended Collector Age & Magnetic Pacifier Advisory',
        paragraphs: [
          'Except for items explicitly designated under our "Play-Grade Vinyl" category, heirloom reborn vinyl and solid platinum silicone editions are fine collectible sculptures recommended for adult collectors, memory-care companionship, and gentle supervised appreciation for ages 14+.',
        ],
        bullets: [
          'Pacemaker & medical device warning: Dolls equipped with internal neodymium mouth magnets for magnetic pacifiers or hair bows must be kept away from individuals with pacemakers, insulin pumps, or sensitive implantable medical devices.',
          'Silicone flexibility care: Full-body platinum silicone babies possess remarkable skin elasticity and should never be tugged forcefully by fingers, toes, or ears.',
        ],
      },
      {
        heading: '3. Ready-to-Adopt Inventory vs. Bespoke Custom Commissions',
        paragraphs: [
          'Ready-to-adopt dolls shown in the Store are physically finished in our Portland studio and stocked in limited quantities (typically 1 to 3 pieces per edition). Items placed in your Adoption Bag are not reserved until checkout completes.',
          'Custom Commissions entered through the Custom Order Studio specify bespoke length, weight, skin mottling, mohair grade, and homecoming wardrobe. Estimated turnaround is 4 to 8 weeks from confirmation due to multi-stage oven curing and strand-by-strand rooting.',
        ],
      },
      {
        heading: '4. Licensed Sculptor Kits & Studio Photography Rights',
        paragraphs: [
          'Willowbrook Atelier guarantees that every sculpt kit (including editions sculpted by Ping Lau, Pat Moulton, Jan Wright, Jannie de Lange, and Tina Kewy) is 100% genuine, artist-authorized vinyl or silicone—never unauthorized "recast" copies. All studio photography, editorial descriptions, and care guides remain intellectual property of Willowbrook Atelier.',
        ],
      },
      {
        heading: '5. User Reviews & Community Standards',
        paragraphs: [
          'Verified collectors may post honest 1–5 star product and store reviews reflecting their genuine experience with doll realism, courier speed, packaging, refunds, or customer care. We reserve the right to hide submissions containing profanity, spam links, or personal addresses belonging to third parties.',
        ],
      },
    ],
    newPagesToExplore: [
      NEW_NURSERY_CARDS.craftsmanship,
      NEW_NURSERY_CARDS['sizing-guide'],
      NEW_NURSERY_CARDS.about,
    ],
  },

  cookies: {
    id: 'cookies',
    kicker: 'Legal & Browser Preferences',
    title: 'Cookie Policy',
    subtitle:
      'Clear explanation of essential authentication cookies, local session continuity, and our commitment against invasive tracking across Willowbrook Atelier.',
    effectiveDate: 'Updated December 2026',
    sections: [
      {
        heading: '1. Why Willowbrook Atelier Uses Minimal Browser Storage',
        paragraphs: [
          'Our nursery storefront uses cookies and browser local storage strictly to deliver dependable account authentication, preserve your Adoption Bag while comparing doll measurements and sizing charts, and remember admin-controlled sign-in policies.',
          'We do not run programmatic ad-exchange trackers, social pixel retargeting, or invisible cross-site behavioral fingerprinting.',
        ],
      },
      {
        heading: '2. Categories of Active Storage & Tokens',
        paragraphs: [
          'Each storage key serves a concrete, transparent function in your shopping and commission experience:',
        ],
        bullets: [
          'Essential Authentication Session Tokens (Firebase Auth): Maintain your signed-in state securely across Store, Product Detail, Custom Order Studio, Reviews, and My Orders pages while confirming your email verification status.',
          'Temporary Registration Continuity Key: Briefly holds your typed name, phone number, and worldwide home address locally while you verify your new account email link, then removes itself automatically once your verified profile saves.',
          'Zero-API Offline Address Memory: Matches global countries and cities directly from bundled client-side tables—never reading location cookies or sending queries to external analytics servers.',
        ],
      },
      {
        heading: '3. Admin Authentication Controls & Google Sign-In',
        paragraphs: [
          'By default, Willowbrook Atelier signs in collectors with Email & Password. If the studio administrator enables optional Google Sign-In from Admin Studio, Google authentication uses standard OAuth popup session tokens strictly when you explicitly click "Continue with Google".',
        ],
      },
      {
        heading: '4. Disabling or Clearing Site Storage',
        paragraphs: [
          'You may block or clear cookies and site data at any time through Chrome, Safari, Firefox, or Edge privacy settings. Clearing active site storage signs you out cleanly and resets unconfirmed items in your Adoption Bag without affecting already-submitted orders saved to your collector account.',
        ],
      },
    ],
    newPagesToExplore: [
      NEW_NURSERY_CARDS.faq,
      NEW_NURSERY_CARDS.about,
      NEW_NURSERY_CARDS.craftsmanship,
    ],
  },

  refund: {
    id: 'refund',
    kicker: 'Legal & Collector Peace of Mind',
    title: 'Refund, Return & Cancellation Policy',
    subtitle:
      'Transparent cancellation rules, 14-day collector inspection returns, fast refund settlement timelines, and full insured transit protection.',
    effectiveDate: 'Updated December 2026',
    sections: [
      {
        heading: '1. Instant One-Click Cancellation While Pending Review',
        paragraphs: [
          'We understand plans and nursery budgets can shift quickly. As long as your ready-to-adopt order or bespoke custom commission carries the status "Pending Review", you can cancel directly inside your My Orders page with one click—or email our concierge desk—for a rapid 100% refund with zero restocking fees.',
        ],
      },
      {
        heading: '2. 14-Day Return & Inspection Guarantee (Ready-to-Adopt Dolls)',
        paragraphs: [
          'Every ready-to-adopt doll purchased directly from our Store is covered by a 14-calendar-day inspection period starting on the courier-recorded delivery date. If the weight, complexion, or facial expression feels different in person than you envisioned, contact our concierge team to arrange an insured return authorization.',
        ],
        bullets: [
          'Condition criteria: The doll, rooted mohair, hand-painted finish, original homecoming outfit, magnetic pacifier, and numbered Certificate of Authenticity must arrive back smoke-free, unwashed, undyed, and undamaged.',
          'Protective return packing: Please reuse the original double-walled nursery box, acid-free tissue wrap, and limb cushions so soft limbs are supported during transit back to Portland.',
          'Fast refund turnaround: Verified return refunds are issued within 3 to 5 business days after studio inspection, with confirmation emailed promptly.',
        ],
      },
      {
        heading: '3. Custom Commission Modifications & Cancellation Windows',
        paragraphs: [
          'Custom commissions are painted, rooted, and weighted solely to your personal choices (sculpt, skin tone, mohair color, birth certificate name, and glass weight). While status remains "Pending Review", you may revise specs or cancel completely for a full refund.',
          'Once an order advances to "Confirmed" or "Sculpting & Painting", artist kits and mohair supplies have been allocated to your commission. Cancellations mid-build carry a 25% materials/studio-time deduction prior to rooting, and custom completed dolls are final sale unless damaged in transit or materially mismatched from approved order specifications.',
        ],
      },
      {
        heading: '4. Transit Damage & Free Restoration Guarantee',
        paragraphs: [
          'Every parcel is insured for full retail value. In the rare event a carrier damages an exterior carton or loosens a glass eye or limb tie, take clear photographs of the outer box and inner wrap within 48 hours of arrival and contact concierge@willowbrookatelier.com. We cover 100% of return courier labels and studio restoration or replacement.',
        ],
      },
    ],
    newPagesToExplore: [
      NEW_NURSERY_CARDS['care-guide'],
      NEW_NURSERY_CARDS['sizing-guide'],
      NEW_NURSERY_CARDS.craftsmanship,
    ],
  },

  shipping: {
    id: 'shipping',
    kicker: 'Legal & Global Nursery Dispatch',
    title: 'Shipping Policy',
    subtitle:
      'Protective nursery wrapping, insured domestic and worldwide courier schedules, complimentary delivery thresholds, and international customs guidance.',
    effectiveDate: 'Updated December 2026',
    sections: [
      {
        heading: '1. Nursery Preparation & Dispatch Schedule',
        paragraphs: [
          'All ready-to-adopt babies and toddlers are carefully inspected, gently styled with conditioning mist, wrapped in breathable cotton swaddling, sealed with their Certificate of Authenticity and care card, and dispatched within 2 to 3 business days from Portland, Oregon.',
          'Bespoke custom commissions dispatch upon passing final Quality Check (typically 4 to 8 weeks from order confirmation, with tracking posted immediately inside your collector account).',
        ],
      },
      {
        heading: '2. Worldwide Shipping Rates & Complimentary Threshold',
        paragraphs: [
          'We deliver reliably to collectors across North America, Europe, the United Kingdom, Africa, Asia, Oceania, and Latin America:',
        ],
        bullets: [
          'Orders $500 USD & Above: Complimentary insured priority shipping worldwide.',
          'Every Custom Commission: Complimentary insured worldwide courier delivery included in every custom quote.',
          'Orders Under $500 USD: Flat $28 USD insured nursery courier rate including cushioned double-box protection and adult signature confirmation.',
        ],
      },
      {
        heading: '3. Estimated Transit Windows by Region',
        paragraphs: [
          'Once handed to our insured courier partner, typical door-to-door delivery times are:',
        ],
        bullets: [
          'United States: 3 – 5 business days via tracked UPS / USPS Priority Insured.',
          'Canada: 4 – 7 business days with customs pre-clearance documentation.',
          'United Kingdom & European Union: 6 – 10 business days via DHL Express / Priority Air.',
          'Australia, New Zealand, Asia, Africa & South America: 7 – 14 business days with live international tracking.',
        ],
      },
      {
        heading: '4. Customs Declarations, Import VAT & Adult Signature',
        paragraphs: [
          'Parcels ship with accurate commercial invoices describing heirloom collectible vinyl or silicone art dolls. Any country-specific import tariffs, VAT, or customs brokerage charges levied by local authorities remain the collector’s responsibility.',
          'All dolls over $250 ship requiring a signature at delivery to safeguard your keepsake against weather exposure or unattended doorstep misdelivery.',
        ],
      },
    ],
    newPagesToExplore: [
      NEW_NURSERY_CARDS['sizing-guide'],
      NEW_NURSERY_CARDS.faq,
      NEW_NURSERY_CARDS['care-guide'],
    ],
  },

  /* ================== BRAND NEW NURSERY PAGES ================== */

  about: {
    id: 'about',
    kicker: 'Our Story & Philosophy',
    title: 'About Willowbrook Atelier',
    subtitle:
      'Born in Portland, Oregon from a love of classical portraiture and comforting realism—crafting collectible reborn babies and toddlers treasured around the world.',
    effectiveDate: 'Studio Monograph',
    sections: [
      {
        heading: '1. Why Willowbrook Atelier Exists',
        paragraphs: [
          'Willowbrook Atelier began as a sunlit workbench dedicated to a single standard: a reborn doll should never look painted—it should feel alive with quiet warmth, balanced weight, and expressive serenity the moment you lift it.',
          'Today, our nursery serves dedicated fine-art doll collectors, families preserving heirloom milestones, photographers needing authentic infant models, and healthcare specialists supporting memory-care comfort programs.',
        ],
      },
      {
        heading: '2. Collaborations With Acclaimed Reborn Sculptors',
        paragraphs: [
          'Great painting relies on extraordinary sculpting. We source exclusively authentic, licensed vinyl and platinum silicone kits sculpted by respected artists including Ping Lau, Pat Moulton, Jan Wright, Jannie de Lange, and Tina Kewy.',
          'Every sculpt is verified authentic prior to studio finishing and accompanied by numbered studio provenance so your collection retains lasting artistic integrity.',
        ],
      },
      {
        heading: '3. Ethical Craft & Collector Transparency',
        paragraphs: [
          'We photograph every doll in natural window daylight without artificial filters, state exact weights and lengths in inches and pounds, and invite verified buyers to leave candid star ratings on both individual dolls and overall store service.',
        ],
      },
    ],
    newPagesToExplore: [
      NEW_NURSERY_CARDS.craftsmanship,
      NEW_NURSERY_CARDS['care-guide'],
      {
        target: 'store',
        label: 'Visit Full Doll Store',
        description: 'Explore all ready-to-adopt reborn newborns, toddlers, and silicone editions.',
      },
    ],
  },

  craftsmanship: {
    id: 'craftsmanship',
    kicker: 'Inside the Studio Bench',
    title: 'Painting, Mohair Rooting & Weighting Process',
    subtitle:
      'How raw vinyl and liquid eco-flex silicone become lifelike reborn children across 35+ hours of layered studio artistry.',
    effectiveDate: 'Atelier Craft Guide',
    sections: [
      {
        heading: '1. Translucent Skin Layering & 3D Depth',
        paragraphs: [
          'Real infant skin is never flat beige—it glows from cool undertones, gentle mottling, warm blush along knees and elbows, and whisper-thin capillaries across eyelids and temples.',
          'Our artists apply 12 to 18 ultra-sheer baked layers using Genesis Heat Set pigments or platinum-cure silicone tints, sealed with a velvety matte skin varnish that eliminates shiny plastic glare under bright room lighting.',
        ],
      },
      {
        heading: '2. Directional Micro-Rooted Angora Mohair & Lauscha Eyes',
        paragraphs: [
          'Each head of curls or downy newborn wisps is either hand-painted strand by strand or micro-rooted using ultra-fine 42-gauge needles and premium kid angora mohair so follicles mimic natural baby crown swirls.',
          'Awake toddlers receive mouth-blown German Lauscha glass eyes seated accurately for soft, lifelike gaze convergence, framed by hand-rooted eyelashes.',
        ],
      },
      {
        heading: '3. Natural Glass-Bead Weighting & Pose Balance',
        paragraphs: [
          'Instead of coarse sand (which leaks or mildews) or cheap plastic pellets, we weight soft doe-suede bodies and full limbs with ultra-fine virgin glass microbeads wrapped in hypoallergenic cloud fiberfill.',
          'The result is true child poise: newborn heads gently nestle into your shoulder, while 24" to 28" toddlers balance gracefully seated on a nursery chair or bed.',
        ],
      },
    ],
    newPagesToExplore: [
      NEW_NURSERY_CARDS['care-guide'],
      NEW_NURSERY_CARDS['sizing-guide'],
      {
        target: 'custom-order',
        label: 'Open Custom Order Studio',
        description: 'Choose your own sculpt kit, weight, skin mottling, and mohair rooting.',
      },
    ],
  },

  'care-guide': {
    id: 'care-guide',
    kicker: 'Long-Term Preservation',
    title: 'Doll Care & Vinyl / Silicone Maintenance Guide',
    subtitle:
      'Simple everyday habits to preserve velvety paint, keep micro-rooted mohair silky soft, and maintain solid silicone elasticity for decades.',
    effectiveDate: 'Collector Handbook',
    sections: [
      {
        heading: '1. Caring for Hand-Painted Vinyl & Doe Suede Bodies',
        paragraphs: [
          'Never submerge cloth-bodied vinyl dolls in water—their doe-suede torso contains sealed internal glass-bead pouches. Wipe vinyl limbs gently with a cool, barely damp microfiber cloth if dusty, then pat dry immediately.',
          'Keep reborn dolls out of direct hot summer car interiors and prolonged sunny window ledges to protect pigments and vinyl softness.',
        ],
      },
      {
        heading: '2. Styling Micro-Rooted Angora Mohair',
        paragraphs: [
          'Always lightly mist mohair with distilled water mixed with two drops of alcohol-free detangler or baby leave-in conditioner before styling with a soft baby boar-bristle brush or wide-tooth doll comb.',
          'Never brush dry mohair forcefully or pull tightly with sharp elastic bands—gentle spritzing restores natural newborn waves instantly.',
        ],
      },
      {
        heading: '3. Solid Platinum Silicone Bathing & Powder Care',
        paragraphs: [
          'Full-body solid silicone editions can enjoy brief lukewarm water baths using gentle dye-free baby wash. Pat dry gently with a soft lint-free towel without rubbing painted creases.',
          'After drying, lightly dust silicone skin with pure food-grade cornstarch matte powder using a clean makeup kabuki brush to restore the signature silky, peach-skin texture.',
        ],
      },
    ],
    newPagesToExplore: [
      NEW_NURSERY_CARDS['sizing-guide'],
      NEW_NURSERY_CARDS.craftsmanship,
      NEW_NURSERY_CARDS.faq,
    ],
  },

  'sizing-guide': {
    id: 'sizing-guide',
    kicker: 'Outfits & Proportions',
    title: 'Doll Sizing, Weight & Clothing Fit Chart',
    subtitle:
      'Match your reborn doll’s inches and sculpted limb proportions to real baby boutiques, knitted booties, and magnetic pacifiers.',
    effectiveDate: 'Nursery Sizing Reference',
    sections: [
      {
        heading: '1. Reborn Length to Real-Baby Clothing Equivalents',
        paragraphs: [
          'One of the joys of collecting reborn dolls is dressing them in real heirloom knitwear and boutique infant apparel. Use these studio-tested guidelines when shopping wardrobes:',
        ],
        bullets: [
          '14" – 16" Full-Body Silicone & Micro-Newborns: Fits Preemie clothing (up to 5 lbs baby sizing) and 2.5" soft crib booties.',
          '18" – 20" Newborn & Sleeping Infants (3–5 lbs): Fits real Newborn (NB) onesies, footed sleepers, and newborn knit bonnets.',
          '21" – 23" Older Infants (4–7 lbs): Fits 0–3 Months or 3 Months clothing, especially relaxed rompers and two-piece linen sets.',
          '24" – 27" Toddler Dolls (6–10 lbs): Fits 3–6 Months or 6–9 Months outfits, real toddler leather crib shoes (size 2–3), and hair clips.',
          '28"+ Standing Masterpiece Toddlers: Fits 9–12 Months to 18 Months boutique dresses, overalls, and toddler shoes (size 3–4).',
        ],
      },
      {
        heading: '2. Choosing Comfort Weights for Long Holding',
        paragraphs: [
          'When customizing a doll in our Custom Order Studio, consider how you plan to enjoy your doll. For effortless display and long therapeutic holding, 3.0 to 5.5 lbs offers realistic warmth without arm fatigue; for authentic heavier toddler heft, 6.5 to 10+ lbs replicates a solid older infant.',
        ],
      },
    ],
    newPagesToExplore: [
      NEW_NURSERY_CARDS['care-guide'],
      NEW_NURSERY_CARDS.faq,
      {
        target: 'store',
        label: 'Shop Dolls by Size',
        description: 'Sort our complete Store catalog from tallest toddlers to dainty newborns.',
      },
    ],
  },

  faq: {
    id: 'faq',
    kicker: 'Answers Before You Adopt',
    title: 'Collector FAQ & Adoption Guide',
    subtitle:
      'Clear answers to the questions collectors, gift-givers, and first-time adopters ask most before bringing a reborn child home.',
    effectiveDate: 'Helpful Guide',
    sections: [
      {
        heading: '1. Should I Choose GentleTouch Vinyl or Full-Body Platinum Silicone?',
        paragraphs: [
          'Doe-suede cloth-bodied vinyl dolls are lighter, ultra-cuddly, easier to pose in real clothing, and ideal for first-time collectors or long holding. Full-body platinum silicone dolls feature one-piece seamless squishy anatomy and can be bathed gently, commanding a higher sculptor and casting investment.',
        ],
      },
      {
        heading: '2. How Do Custom Commissions Differ From Ready-to-Adopt Store Dolls?',
        paragraphs: [
          'Ready-to-adopt dolls shown in the Store are already finished and leave our Portland studio within 2 to 3 business days. Custom Commissions let you tailor every specification—base kit, inches, bead weight, skin mottling, hair color, glass eye shade, homecoming dress, and birth certificate name—crafted over 4 to 8 weeks.',
        ],
      },
      {
        heading: '3. Can I Leave a Review or Track My Order Worldwide?',
        paragraphs: [
          'Yes! After creating and verifying your account with Email & Password, open My Orders to watch real-time crafting stages ("Sculpting & Painting", "Rooting & Weighting", "Quality Check", "Shipped") and review courier tracking numbers. Once your doll arrives, you can rate both the individual doll and Willowbrook Atelier Store directly on our website.',
        ],
      },
    ],
    newPagesToExplore: [
      NEW_NURSERY_CARDS.about,
      NEW_NURSERY_CARDS.craftsmanship,
      {
        target: 'custom-order',
        label: 'Design Your Custom Doll',
        description: 'Launch the Custom Order Studio to configure skin tone, weight, eyes, and outfit.',
      },
    ],
  },
};


export const InfoPage: React.FC<InfoPageProps> = ({
  page,
  contactSettings,
  onBack,
  onNavigate,
}) => {
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactTopic, setContactTopic] = useState('Adoption & Availability Question');
  const [contactOrderRef, setContactOrderRef] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) return;
    setContactSent(true);
  };

  return (
    <motion.div
      key={page}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_CALM }}
      className="min-h-[calc(100vh-4rem)] bg-[#FAF7F5] text-[#23141D]"
    >
      {/* Top Breadcrumb Bar */}
      <div className="bg-white/85 border-b border-[#E6D9D5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E2347] hover:text-[#471835] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Frontpage
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('store')}
              className="text-xs font-medium text-[#6E5863] hover:text-[#5E2347] transition-colors"
            >
              Visit Store
            </button>
            <span aria-hidden="true" className="text-[#C7B6BC]">
              ·
            </span>
            <button
              type="button"
              onClick={() => onNavigate('custom-order')}
              className="text-xs font-medium text-[#6E5863] hover:text-[#5E2347] transition-colors"
            >
              Custom Studio
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
        {page === 'contact' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Live Admin-Editable Studio Contact Card */}
            <div className="lg:col-span-5 min-w-0 lg:sticky lg:top-24">
              <div className="bg-gradient-to-br from-white to-[#FAF3F5] border border-[#E6D9D5] rounded-2xl p-6 sm:p-7 space-y-4 text-xs sm:text-sm text-[#4A3842] shadow-xs">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-widest text-[#9E7334] mb-1">
                    Direct Studio Desk
                  </p>
                  <p className="font-display text-2xl font-semibold text-[#23141D]">
                    {contactSettings.studioName}
                  </p>
                </div>
                <div className="space-y-2.5 pt-2 border-t border-[#E6D9D5]">
                  <p className="flex items-start gap-2.5">
                    <Mail className="w-4 h-4 text-[#5E2347] shrink-0 mt-0.5" />
                    <a
                      href={`mailto:${contactSettings.email}`}
                      className="hover:text-[#5E2347] underline underline-offset-2 break-all"
                    >
                      {contactSettings.email}
                    </a>
                  </p>
                  {contactSettings.phone && (
                    <p className="flex items-start gap-2.5">
                      <Phone className="w-4 h-4 text-[#5E2347] shrink-0 mt-0.5" />
                      <span className="tabular-nums">{contactSettings.phone}</span>
                    </p>
                  )}
                  <p className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-[#5E2347] shrink-0 mt-0.5" />
                    <span>{contactSettings.hours}</span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#5E2347] shrink-0 mt-0.5" />
                    <span>{contactSettings.address}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Right Main Contact Column */}
            <div className="lg:col-span-7 min-w-0 space-y-8">
              <div className="bg-white border border-[#E6D9D5] rounded-2xl p-6 sm:p-8 lg:p-10 space-y-6 shadow-xs">
                  <div className="space-y-2">
                    <p className="text-xs font-medium uppercase tracking-widest text-[#9E7334]">
                      Collector Support &amp; Artist Desk
                    </p>
                    <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#23141D] leading-tight balance-text">
                      Contact {contactSettings.studioName}
                    </h1>
                    <p className="text-sm sm:text-base text-[#4A3842] leading-relaxed max-w-2xl">
                      {contactSettings.responseNotice}
                    </p>
                    {contactSettings.supportHighlight && (
                      <p className="text-xs font-medium text-[#5E2347] bg-[#FAF3F5] border border-[#E6D9D5] rounded-lg px-3.5 py-2.5">
                        {contactSettings.supportHighlight}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="card-shine bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-4 space-y-1">
                      <p className="text-xs font-medium text-[#9E7334]">Concierge Email</p>
                      <p className="text-sm font-semibold text-[#23141D] break-all">
                        {contactSettings.email}
                      </p>
                      <p className="text-xs text-[#6E5863]">
                        Custom painting requests, order updates &amp; private video previews
                      </p>
                    </div>
                    <div className="card-shine bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-4 space-y-1">
                      <p className="text-xs font-medium text-[#9E7334]">Nursery Desk Phone</p>
                      <p className="text-sm font-semibold text-[#23141D] tabular-nums">
                        {contactSettings.phone || 'Email support preferred'}
                      </p>
                      <p className="text-xs text-[#6E5863]">{contactSettings.hours}</p>
                    </div>
                  </div>

                  <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl p-4 space-y-1 text-xs text-[#4A3842]">
                    <p className="font-semibold text-[#23141D]">Studio Location &amp; Dispatch Hub</p>
                    <p>{contactSettings.address}</p>
                  </div>

                  {contactSent ? (
                    <div className="bg-[#FAF3F5] border border-[#E6D9D5] rounded-xl p-6 space-y-3">
                      <div className="flex items-center gap-2.5 text-[#5E2347]">
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                          Inquiry Received by Our Nursery Team
                        </h2>
                      </div>
                      <p className="text-sm text-[#4A3842] leading-relaxed">
                        Thank you, {contactName}. We have logged your message regarding{' '}
                        <strong>{contactTopic}</strong> and will reply to{' '}
                        <strong>{contactEmail}</strong> within one business day.
                      </p>
                      <div className="flex flex-wrap gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setContactSent(false);
                            setContactMessage('');
                          }}
                          className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835]"
                        >
                          Send Another Message
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate('store')}
                          className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#F4ECE9]"
                        >
                          Return to Store
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleContactSubmit}
                      className="space-y-4 pt-4 border-t border-[#E6D9D5]"
                    >
                      <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                        Send a Message to the Studio
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-[#23141D] mb-1">
                            Your Full Name
                          </label>
                          <input
                            type="text"
                            required
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            placeholder="Clara Bennett"
                            className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#23141D] mb-1">
                            Email Address
                          </label>
                          <input
                            type="email"
                            required
                            value={contactEmail}
                            onChange={(e) => setContactEmail(e.target.value)}
                            placeholder="collector@example.com"
                            className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-[#23141D] mb-1">
                            Inquiry Topic
                          </label>
                          <select
                            value={contactTopic}
                            onChange={(e) => setContactTopic(e.target.value)}
                            className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                          >
                            <option>Adoption &amp; Availability Question</option>
                            <option>Bespoke Custom Commission Guidance</option>
                            <option>Worldwide Shipping &amp; Customs</option>
                            <option>Order Tracking, Return or Refund</option>
                            <option>Privacy &amp; Collector Account Support</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#23141D] mb-1">
                            Order Number (Optional)
                          </label>
                          <input
                            type="text"
                            value={contactOrderRef}
                            onChange={(e) => setContactOrderRef(e.target.value)}
                            placeholder="e.g. WB-4812 or WBC-1092"
                            className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#23141D] mb-1">
                          Message
                        </label>
                        <textarea
                          required
                          rows={4}
                          value={contactMessage}
                          onChange={(e) => setContactMessage(e.target.value)}
                          placeholder="Tell us which sculpt you are considering or how our artists can help..."
                          className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                        />
                      </div>

                      <button
                        type="submit"
                        className="btn-shine px-5 py-2.5 rounded-lg text-xs sm:text-sm font-medium bg-[#5E2347] text-white hover:bg-[#471835]"
                      >
                        Send Studio Inquiry
                      </button>
                    </form>
                  )}
                </div>

                {/* New Nursery Guides Linked From Contact Us */}
                <div className="space-y-3">
                  <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                    Explore New Nursery Guides &amp; Studio Resources
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {(
                      [
                        NEW_NURSERY_CARDS['care-guide'],
                        NEW_NURSERY_CARDS['sizing-guide'],
                        NEW_NURSERY_CARDS.faq,
                      ] as const
                    ).map((linkCard) => (
                      <button
                        key={linkCard.target}
                        type="button"
                        onClick={() => onNavigate(linkCard.target)}
                        className="card-shine text-left bg-white border border-[#E6D9D5] rounded-2xl p-5 space-y-1.5 hover:border-[#B88B4A]/70"
                      >
                        <p className="text-sm font-semibold text-[#5E2347] inline-flex items-center gap-1.5">
                          {linkCard.label}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </p>
                        <p className="text-xs text-[#5A4651] leading-relaxed">
                          {linkCard.description}
                        </p>
                      </button>
                    ))}
                  </div>
              </div>
            </div>
          </div>
        ) : (
          (() => {
            const docData = INFO_DOCUMENTS[page];
            return (
              <div className="max-w-4xl mx-auto space-y-8">
                <article className="bg-white border border-[#E6D9D5] rounded-2xl p-6 sm:p-8 lg:p-10 space-y-7 shadow-xs">
                  <header className="space-y-2 border-b border-[#E6D9D5] pb-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E5863]">
                      <span className="font-medium uppercase tracking-widest text-[#9E7334]">
                        {docData.kicker}
                      </span>
                      <span>{docData.effectiveDate}</span>
                    </div>
                    <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#23141D] leading-tight balance-text">
                      {docData.title}
                    </h1>
                    <p className="text-sm sm:text-base text-[#5A4651] leading-relaxed">
                      {docData.subtitle}
                    </p>
                  </header>

                  <div className="space-y-7">
                    {docData.sections.map((section) => (
                      <section key={section.heading} className="space-y-2.5">
                        <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                          {section.heading}
                        </h2>
                        {section.paragraphs.map((para, idx) => (
                          <p
                            key={idx}
                            className="text-sm sm:text-[15px] text-[#4A3842] leading-relaxed"
                          >
                            {para}
                          </p>
                        ))}
                        {section.bullets && (
                          <ul className="space-y-2 pt-1 pl-5 list-disc text-sm text-[#4A3842]">
                            {section.bullets.map((bullet, bIdx) => (
                              <li key={bIdx} className="leading-relaxed">
                                {bullet}
                              </li>
                            ))}
                          </ul>
                        )}
                      </section>
                    ))}
                  </div>
                </article>

                {/* Linked Related Guides & Action Pages */}
                <div className="space-y-3">
                  <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                    Continue Exploring
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {docData.newPagesToExplore.map((rel) => (
                      <button
                        key={rel.target}
                        type="button"
                        onClick={() => onNavigate(rel.target)}
                        className="card-shine text-left bg-white border border-[#E6D9D5] rounded-2xl p-5 space-y-1.5 hover:border-[#B88B4A]/70"
                      >
                        <p className="text-sm font-semibold text-[#5E2347] inline-flex items-center gap-1.5">
                          {rel.label}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </p>
                        <p className="text-xs text-[#5A4651] leading-relaxed">
                          {rel.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()
        )}
      </div>
    </motion.div>
  );
};
