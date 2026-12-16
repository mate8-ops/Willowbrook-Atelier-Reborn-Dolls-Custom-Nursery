import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, Receipt } from 'lucide-react';
import { CustomDollSpecs, Order, Product } from '../types';
import { formatCurrency } from '../utils/imageHelpers';
import { STUDIO_ASSETS } from '../data/seedDolls';
import { ResilientImage } from './ResilientImage';
import { AddressAutocompleteInput } from './AddressAutocompleteInput';
import { User } from 'firebase/auth';

interface CustomOrderStudioProps {
  preselectedProduct: Product | null;
  currentUser: User | null;
  defaultAddress?: string;
  defaultPhone?: string;
  onBack?: () => void;
  onGoToAuth: (mode?: 'login' | 'register') => void;
  onViewMyOrders?: () => void;
  onViewReceipt?: (order: Order) => void;
  onSubmitCustomOrder: (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    customSpecs: CustomDollSpecs;
    estimatedPrice: number;
    previewImage: string;
  }) => Promise<Order>;
}

const SCULPT_PRESETS = [
  { name: 'Beautiful Baby Alanna (25" Toddler)', basePrice: 149.99, defaultSize: 25, defaultWeight: 3.7, image: STUDIO_ASSETS.alanna1 },
  { name: 'Rosie Full-Body Silicone (14" Newborn)', basePrice: 89.99, defaultSize: 14, defaultWeight: 3.3, image: STUDIO_ASSETS.rosie1 },
  { name: 'Charlotte by Jan Wright (21" Toddler)', basePrice: 97.99, defaultSize: 21, defaultWeight: 3.4, image: STUDIO_ASSETS.charlotte1 },
  { name: 'Swan Princess by Jan Wright (22" Toddler)', basePrice: 79.99, defaultSize: 22, defaultWeight: 3.6, image: STUDIO_ASSETS.swan1 },
  { name: 'Zelda Painted Whispers (22" Toddler)', basePrice: 89.99, defaultSize: 22, defaultWeight: 2.9, image: STUDIO_ASSETS.zelda1 },
  { name: 'Mariana by Jannie de Lange (20" Infant)', basePrice: 79.99, defaultSize: 20, defaultWeight: 3.4, image: STUDIO_ASSETS.mariana1 },
];

const SKIN_TONES = [
  { label: 'Porcelain Fair Mottled', hex: '#F4DDD4' },
  { label: 'Fair Rosy Peach', hex: '#EFC9BC' },
  { label: 'Natural Cream Mottled', hex: '#E7C1AE' },
  { label: 'Warm Olive Sun-Kissed', hex: '#D4A586' },
  { label: 'Warm Honey Brown', hex: '#B47F5B' },
  { label: 'Deep Espresso Umber', hex: '#7A4E36' },
];

const MATERIALS = [
  { label: 'GentleTouch Vinyl & Doe Suede Body', surcharge: 0 },
  { label: 'Full-Limb Soft Silicone-Vinyl', surcharge: 120 },
  { label: 'Solid Platinum Eco-Flex Silicone', surcharge: 450 },
];

const HAIR_STYLES = [
  { label: 'Fine Hand-Painted Newborn Hair', surcharge: 0 },
  { label: 'Micro-Rooted Angora Mohair', surcharge: 85 },
  { label: 'Human-Hair Blend Braids & Curls', surcharge: 160 },
];

export const CustomOrderStudio: React.FC<CustomOrderStudioProps> = ({
  preselectedProduct,
  currentUser,
  defaultAddress = '',
  defaultPhone = '',
  onBack,
  onGoToAuth,
  onViewMyOrders,
  onViewReceipt,
  onSubmitCustomOrder,
}) => {
  const [selectedSculpt, setSelectedSculpt] = useState(SCULPT_PRESETS[0].name);
  const [sizeInches, setSizeInches] = useState(25);
  const [weightLbs, setWeightLbs] = useState(3.7);
  const [material, setMaterial] = useState(MATERIALS[0].label);
  const [skinTone, setSkinTone] = useState(SKIN_TONES[1].label);
  const [hairStyle, setHairStyle] = useState(HAIR_STYLES[1].label);
  const [hairColor, setHairColor] = useState('Chestnut Brown');
  const [eyeColor, setEyeColor] = useState('German Lauscha Blue-Gray Glass');
  const [expression, setExpression] = useState('Gentle Curious Smile');
  const [outfitStyle, setOutfitStyle] = useState('Sage Linen Pinafore & Ivory Blouse');
  const [birthCertificateName, setBirthCertificateName] = useState('');
  const [magneticPacifier, setMagneticPacifier] = useState(true);
  const [artistNotes, setArtistNotes] = useState('');

  const [customerName, setCustomerName] = useState(currentUser?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || '');
  const [customerPhone, setCustomerPhone] = useState(defaultPhone);
  const [shippingAddress, setShippingAddress] = useState(defaultAddress);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (currentUser?.displayName && !customerName) {
      setCustomerName(currentUser.displayName);
    }
    if (currentUser?.email && !customerEmail) {
      setCustomerEmail(currentUser.email);
    }
  }, [currentUser, customerName, customerEmail]);

  useEffect(() => {
    if (defaultAddress && !shippingAddress) {
      setShippingAddress(defaultAddress);
    }
    if (defaultPhone && !customerPhone) {
      setCustomerPhone(defaultPhone);
    }
  }, [defaultAddress, defaultPhone, shippingAddress, customerPhone]);

  useEffect(() => {
    if (preselectedProduct) {
      setSelectedSculpt(`${preselectedProduct.sculptName} (${preselectedProduct.sculptor})`);
      setSizeInches(preselectedProduct.sizeInches);
      setWeightLbs(preselectedProduct.weightLbs);
      setEyeColor(preselectedProduct.eyeColor);
      setSkinTone(
        SKIN_TONES.find((t) =>
          t.label.toLowerCase().includes(preselectedProduct.skinTone.split(' ')[0].toLowerCase())
        )?.label || SKIN_TONES[1].label
      );
    }
  }, [preselectedProduct]);

  const preset =
    SCULPT_PRESETS.find((s) => s.name === selectedSculpt) ||
    (preselectedProduct
      ? {
          name: `${preselectedProduct.sculptName} (${preselectedProduct.sculptor})`,
          basePrice: preselectedProduct.price,
          image: preselectedProduct.images[0] || STUDIO_ASSETS.alanna1,
        }
      : SCULPT_PRESETS[0]);

  const materialAdd = MATERIALS.find((m) => m.label === material)?.surcharge || 0;
  const hairAdd = HAIR_STYLES.find((h) => h.label === hairStyle)?.surcharge || 0;
  const pacifierAdd = magneticPacifier ? 25 : 0;
  const totalEstimate = preset.basePrice + materialAdd + hairAdd + pacifierAdd;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanEmail = customerEmail.trim();
    if (!customerName.trim() || shippingAddress.trim().length < 5) {
      setErrorMsg('Please complete your recipient name and full shipping address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 160) {
      setErrorMsg('Please enter a valid email address for order updates.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await onSubmitCustomOrder({
        customerName: customerName.trim(),
        customerEmail: cleanEmail,
        customerPhone: customerPhone.trim(),
        shippingAddress: shippingAddress.trim(),
        estimatedPrice: totalEstimate,
        previewImage: preset.image,
        customSpecs: {
          baseSculpt: selectedSculpt,
          sizeInches,
          weightLbs,
          material,
          skinTone,
          hairColor,
          hairStyle,
          eyeColor,
          expression,
          outfitStyle,
          birthCertificateName: birthCertificateName.trim() || 'To Be Named on Arrival',
          magneticPacifier,
          artistNotes: artistNotes.trim(),
        },
      });
      setSubmittedOrder(order);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit custom commission.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="custom-order" className="bg-white min-h-[calc(100vh-4rem)]">
      {onBack && (
        <div className="bg-[#FAF7F5]/90 border-b border-[#E6D9D5]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E2347] hover:text-[#471835]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Storefront
            </button>
            <span className="text-xs text-[#6E5863]">Bespoke Nursery Commission</span>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-14">
        <div className="max-w-2xl mb-8 sm:mb-10">
          <p className="text-xs font-medium tracking-widest uppercase text-[#B88B4A] mb-2">
            Bespoke Nursery Commission
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#23141D] leading-tight balance-text">
            Commission a custom reborn child
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#6E5863] leading-relaxed">
            Tailor sculpt proportions, glass-bead weighting, skin mottling, hand-rooted mohair, and
            wardrobe. Every custom order is crafted by our lead reborn artist.
          </p>
        </div>

        {submittedOrder ? (
          <div className="max-w-2xl bg-[#FAF7F5] border border-[#E6D9D5] rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-3 text-[#5E2347]">
              <CheckCircle2 className="w-6 h-6 shrink-0" />
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#23141D]">
                  Custom Commission {submittedOrder.orderNumber} Received
                </h2>
                <p className="text-xs text-[#6E5863]">
                  Status: {submittedOrder.status} · Estimated Total{' '}
                  {formatCurrency(submittedOrder.totalAmount)}
                </p>
              </div>
            </div>
            <p className="text-sm text-[#4A3842] leading-relaxed">
              We have logged your custom specifications ({submittedOrder.customSpecs?.baseSculpt},{' '}
              {submittedOrder.customSpecs?.sizeInches}&quot;,{' '}
              {submittedOrder.customSpecs?.weightLbs} lbs, {submittedOrder.customSpecs?.skinTone}).
              You can monitor painting and rooting milestones from My Orders.
            </p>
            <div className="flex flex-wrap gap-2.5">
              {onViewReceipt && (
                <button
                  type="button"
                  onClick={() => onViewReceipt(submittedOrder)}
                  className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] transition-colors inline-flex items-center gap-1.5"
                >
                  <Receipt className="w-3.5 h-3.5 text-[#E7C896]" />
                  View Purchase Receipt
                </button>
              )}
              {onViewMyOrders && (
                <button
                  type="button"
                  onClick={onViewMyOrders}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-[#5E2347] text-[#5E2347] bg-white hover:bg-[#FAF3F5] transition-colors"
                >
                  Track Commission Status
                </button>
              )}
              <button
                type="button"
                onClick={() => setSubmittedOrder(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#F4ECE9] transition-colors"
              >
                Configure Another Custom Doll
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-7 space-y-8 min-w-0">
              {/* 01 Sculpt Selection */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#23141D]">
                  01. Select Base Sculpt Kit
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SCULPT_PRESETS.map((item) => {
                    const active = selectedSculpt === item.name;
                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => {
                          setSelectedSculpt(item.name);
                          setSizeInches(item.defaultSize);
                          setWeightLbs(item.defaultWeight);
                        }}
                        className={`text-left p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                          active
                            ? 'border-[#5E2347] bg-[#FAF3F5] ring-1 ring-[#5E2347]'
                            : 'border-[#E6D9D5] bg-white hover:bg-[#FAF7F5]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#23141D] truncate">{item.name}</p>
                          <p className="text-xs text-[#6E5863] tabular-nums mt-0.5">
                            From {formatCurrency(item.basePrice)}
                          </p>
                        </div>
                        {active && <Check className="w-4 h-4 text-[#5E2347] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 02 Material & Weighting */}
              <div className="space-y-4 pt-6 border-t border-[#E6D9D5]">
                <h3 className="text-sm font-semibold text-[#23141D]">
                  02. Material, Length &amp; Weighted Feel
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {MATERIALS.map((m) => (
                    <button
                      key={m.label}
                      type="button"
                      onClick={() => setMaterial(m.label)}
                      className={`text-left p-3.5 rounded-xl border transition-colors ${
                        material === m.label
                          ? 'border-[#5E2347] bg-[#FAF3F5] ring-1 ring-[#5E2347]'
                          : 'border-[#E6D9D5] bg-white hover:bg-[#FAF7F5]'
                      }`}
                    >
                      <p className="text-xs font-medium text-[#23141D]">{m.label}</p>
                      <p className="text-xs text-[#6E5863] tabular-nums mt-1">
                        {m.surcharge === 0 ? 'Included' : `+${formatCurrency(m.surcharge)}`}
                      </p>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                  <div>
                    <div className="flex justify-between text-xs mb-2">
                      <span className="font-medium text-[#23141D]">Target Height</span>
                      <span className="font-mono tabular-nums text-[#5E2347]">
                        {sizeInches} inches
                      </span>
                    </div>
                    <input
                      type="range"
                      min={14}
                      max={34}
                      step={1}
                      value={sizeInches}
                      onChange={(e) => setSizeInches(Number(e.target.value))}
                      className="w-full accent-[#5E2347]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-2">
                      <span className="font-medium text-[#23141D]">Glass-Bead Weighting</span>
                      <span className="font-mono tabular-nums text-[#5E2347]">
                        {weightLbs.toFixed(1)} lbs
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2.5}
                      max={12}
                      step={0.5}
                      value={weightLbs}
                      onChange={(e) => setWeightLbs(Number(e.target.value))}
                      className="w-full accent-[#5E2347]"
                    />
                  </div>
                </div>
              </div>

              {/* 03 Complexion, Hair & Eyes */}
              <div className="space-y-4 pt-6 border-t border-[#E6D9D5]">
                <h3 className="text-sm font-semibold text-[#23141D]">
                  03. Complexion, Hair Rooting &amp; Eyes
                </h3>
                <div>
                  <label className="block text-xs text-[#6E5863] mb-2">
                    Skin Tone &amp; Mottling
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {SKIN_TONES.map((tone) => (
                      <button
                        key={tone.label}
                        type="button"
                        onClick={() => setSkinTone(tone.label)}
                        className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-colors ${
                          skinTone === tone.label
                            ? 'border-[#5E2347] bg-[#FAF3F5] ring-1 ring-[#5E2347]'
                            : 'border-[#E6D9D5] bg-white hover:bg-[#FAF7F5]'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: tone.hex }}
                        />
                        <span className="text-xs font-medium text-[#23141D] leading-tight">
                          {tone.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {HAIR_STYLES.map((h) => (
                    <button
                      key={h.label}
                      type="button"
                      onClick={() => setHairStyle(h.label)}
                      className={`text-left p-3 rounded-xl border transition-colors ${
                        hairStyle === h.label
                          ? 'border-[#5E2347] bg-[#FAF3F5] ring-1 ring-[#5E2347]'
                          : 'border-[#E6D9D5] bg-white hover:bg-[#FAF7F5]'
                      }`}
                    >
                      <p className="text-xs font-medium text-[#23141D]">{h.label}</p>
                      <p className="text-xs text-[#6E5863] tabular-nums mt-1">
                        {h.surcharge === 0 ? 'Included' : `+${formatCurrency(h.surcharge)}`}
                      </p>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                      Hair Shade
                    </label>
                    <select
                      value={hairColor}
                      onChange={(e) => setHairColor(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                    >
                      <option>Strawberry Blonde</option>
                      <option>Golden Oatmeal</option>
                      <option>Chestnut Brown</option>
                      <option>Auburn Copper</option>
                      <option>Dark Espresso</option>
                      <option>Soft Raven</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                      Eye Selection
                    </label>
                    <select
                      value={eyeColor}
                      onChange={(e) => setEyeColor(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                    >
                      <option>German Lauscha Blue-Gray Glass</option>
                      <option>Hand-Blown Blue Glass</option>
                      <option>Warm Hazel Glass</option>
                      <option>Deep Amber Brown Glass</option>
                      <option>Sleeping / Closed with Rooted Lashes</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                      Expression
                    </label>
                    <select
                      value={expression}
                      onChange={(e) => setExpression(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                    >
                      <option>Gentle Curious Smile</option>
                      <option>Serene Resting / Sleeping</option>
                      <option>Bright Joyful Grin</option>
                      <option>Thoughtful Pout</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 04 Wardrobe & Personalization */}
              <div className="space-y-4 pt-6 border-t border-[#E6D9D5]">
                <h3 className="text-sm font-semibold text-[#23141D]">
                  04. Wardrobe, Certificate Name &amp; Artist Notes
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                      Homecoming Outfit
                    </label>
                    <select
                      value={outfitStyle}
                      onChange={(e) => setOutfitStyle(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                    >
                      <option>Sage Linen Pinafore &amp; Ivory Blouse</option>
                      <option>Oatmeal Knit Romper &amp; Booties</option>
                      <option>Striped Chambray &amp; Tan Overalls</option>
                      <option>Embroidered Terracotta Linen Dress</option>
                      <option>Organic Waffle-Knit Cream Sleeper</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                      Birth Certificate Name
                    </label>
                    <input
                      type="text"
                      value={birthCertificateName}
                      onChange={(e) => setBirthCertificateName(e.target.value)}
                      placeholder="Optional — e.g. Clara Mae"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-[#E6D9D5] bg-[#FAF7F5] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={magneticPacifier}
                    onChange={(e) => setMagneticPacifier(e.target.checked)}
                    className="w-4 h-4 accent-[#5E2347]"
                  />
                  <span className="text-xs text-[#23141D]">
                    Include fitted internal magnet &amp; matching natural-wood pacifier (+$25)
                  </span>
                </label>

                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1.5">
                    Special Artist Requests (Freckles, Birthmark, Hair Swirl)
                  </label>
                  <textarea
                    rows={2}
                    value={artistNotes}
                    onChange={(e) => setArtistNotes(e.target.value)}
                    placeholder="Optional painting notes for our studio..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                </div>
              </div>
            </div>

            {/* Right Sticky Summary & Worldwide Shipping */}
            <div className="lg:col-span-5 min-w-0 bg-gradient-to-b from-[#FAF7F5] to-[#F4ECE9] border border-[#E6D9D5] rounded-2xl p-5 sm:p-6 space-y-5 lg:sticky lg:top-24 shadow-xs">
              <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-white border border-[#E6D9D5]">
                <ResilientImage
                  src={preset.image}
                  alt={selectedSculpt}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-2 border-b border-[#E6D9D5] pb-4">
                <div className="flex justify-between gap-3 text-xs text-[#6E5863]">
                  <span>Selected Sculpt</span>
                  <span className="font-medium text-[#23141D] text-right">{selectedSculpt}</span>
                </div>
                <div className="flex justify-between gap-3 text-xs text-[#6E5863]">
                  <span>Dimensions &amp; Mass</span>
                  <span className="font-medium text-[#23141D] tabular-nums">
                    {sizeInches}&quot; · {weightLbs.toFixed(1)} lbs
                  </span>
                </div>
                <div className="flex justify-between gap-3 text-xs text-[#6E5863]">
                  <span>Material</span>
                  <span className="font-medium text-[#23141D] text-right">{material}</span>
                </div>
                <div className="flex justify-between gap-3 text-xs text-[#6E5863]">
                  <span>Finishing</span>
                  <span className="font-medium text-[#23141D] text-right">
                    {skinTone} · {hairColor}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-2">
                  <span className="text-sm font-semibold text-[#23141D]">Commission Estimate</span>
                  <span className="text-xl sm:text-2xl font-semibold text-[#5E2347] tabular-nums">
                    {formatCurrency(totalEstimate)}
                  </span>
                </div>
                <p className="text-[11px] text-[#6E5863]">
                  Complimentary insured shipping included · Turnaround 4–8 weeks
                </p>
              </div>

              <div className="space-y-3">
                {!currentUser && (
                  <div className="bg-white border border-[#E6D9D5] rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] text-[#4A3842]">
                      <strong>Guest Express Commission</strong> — No account required.
                    </p>
                    <button
                      type="button"
                      onClick={() => onGoToAuth('login')}
                      className="text-[11px] font-medium text-[#5E2347] hover:underline shrink-0"
                    >
                      Sign in (optional)
                    </button>
                  </div>
                )}

                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
                <input
                  type="email"
                  required
                  maxLength={160}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email address (order receipt)"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Phone number (optional)"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
                <AddressAutocompleteInput
                  required
                  value={shippingAddress}
                  onChange={setShippingAddress}
                  placeholder="Start typing street, city, or country..."
                />

                {errorMsg && (
                  <p className="text-xs text-[#9B3B4E] bg-white border border-[#9B3B4E]/30 rounded-lg p-2.5">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-shine w-full py-2.5 px-4 rounded-lg text-xs sm:text-sm font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Submitting Commission...' : 'Submit Custom Doll Order'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </section>
  );
};
