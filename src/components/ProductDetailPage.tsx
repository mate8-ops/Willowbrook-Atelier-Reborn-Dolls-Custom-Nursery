import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minus,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { User } from 'firebase/auth';
import { Product, Review, ReviewTargetType } from '../types';
import { formatCurrency } from '../utils/imageHelpers';
import { ResilientImage } from './ResilientImage';
import { ReviewsSection, StarRatingRow } from './ReviewsSection';
import {
  DEFAULT_WATERMARK_SETTINGS,
  WatermarkConfig,
  WatermarkOverlay,
} from './WatermarkOverlay';

interface ProductDetailPageProps {
  product: Product;
  relatedProducts: Product[];
  reviews: Review[];
  studioName?: string;
  watermarkSettings?: WatermarkConfig;
  currentUser: User | null;
  onGoToAuth: (mode?: 'login' | 'register') => void;
  onSubmitReview: (payload: {
    targetType: ReviewTargetType;
    productId: string;
    productTitle: string;
    country: string;
    rating: number;
    topic: string;
    title: string;
    comment: string;
  }) => Promise<void>;
  onBack: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onCustomizeFromSculpt: (product: Product) => void;
  onOpenGuide?: (guide: 'sizing-guide' | 'care-guide' | 'shipping' | 'faq') => void;
}

const EASE_LUXURY: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  relatedProducts,
  reviews,
  studioName,
  watermarkSettings = DEFAULT_WATERMARK_SETTINGS,
  currentUser,
  onGoToAuth,
  onSubmitReview,
  onBack,
  onSelectProduct,
  onAddToCart,
  onCustomizeFromSculpt,
  onOpenGuide,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [coaPreviewOpen, setCoaPreviewOpen] = useState(false);

  const productReviews = reviews.filter(
    (r) => r.targetType === 'product' && r.productId === product.id
  );
  const avgProductRating =
    productReviews.length > 0
      ? productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length
      : 0;

  useEffect(() => {
    setActiveIndex(0);
    setQuantity(1);
    setAddedFeedback(false);
    setLightboxOpen(false);
    setCoaPreviewOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id]);

  const images = product.images.length > 0 ? product.images : [''];
  const currentImg = images[Math.min(activeIndex, images.length - 1)];

  const handleAdd = () => {
    onAddToCart(product, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <motion.div
      key={product.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: EASE_LUXURY }}
      className="min-h-[calc(100vh-4rem)] bg-[#FAF7F5] text-[#23141D]"
    >
      {/* Breadcrumb Bar */}
      <div className="bg-white/80 border-b border-[#E6D9D5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E2347] hover:text-[#471835] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to All Dolls
          </button>

          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#6E5863] min-w-0">
            <button type="button" onClick={onBack} className="hover:text-[#23141D] shrink-0">
              Collection
            </button>
            <span aria-hidden="true">/</span>
            <span className="shrink-0">{product.category}</span>
            <span aria-hidden="true">/</span>
            <span className="text-[#23141D] font-medium truncate max-w-[160px] sm:max-w-[220px]">
              {product.title}
            </span>
          </nav>
        </div>
      </div>

      {/* Main Full-Page Product Showcase */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left 7 Columns: Gallery Showcase */}
          <div className="lg:col-span-7 space-y-4 min-w-0">
            <div
              onContextMenu={(e) => {
                if (watermarkSettings.enabled) e.preventDefault();
              }}
              className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-white border border-[#E6D9D5] shadow-sm group"
            >
              <ResilientImage
                src={currentImg}
                alt={`${product.title} — studio view ${activeIndex + 1}`}
                fallbackLabel={product.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02] select-none"
              />

              <WatermarkOverlay settings={watermarkSettings} studioName={studioName} />

              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Inspect full-screen photo"
                className="absolute top-4 right-4 z-20 w-10 h-10 rounded-lg bg-white/90 border border-[#E6D9D5] flex items-center justify-center text-[#23141D] hover:bg-white transition-colors shadow-xs"
              >
                <Maximize2 className="w-4 h-4" />
              </button>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setActiveIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1))
                    }
                    className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-lg bg-white/90 border border-[#E6D9D5] flex items-center justify-center text-[#23141D] hover:bg-white transition-colors shadow-xs"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() =>
                      setActiveIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1))
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-lg bg-white/90 border border-[#E6D9D5] flex items-center justify-center text-[#23141D] hover:bg-white transition-colors shadow-xs"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                {images.map((img, idx) => (
                  <button
                    key={`${img.slice(0, 24)}-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`View gallery photo ${idx + 1}`}
                    className={`aspect-[4/3] rounded-xl overflow-hidden border transition-all bg-white ${
                      idx === activeIndex
                        ? 'border-[#5E2347] ring-2 ring-[#B88B4A]/50'
                        : 'border-[#E6D9D5] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <ResilientImage
                      src={img}
                      alt={`${product.title} thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Provenance & Shipping Assurance Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
              <div className="bg-white border border-[#E6D9D5] rounded-xl p-4">
                <p className="text-xs font-medium text-[#B88B4A]">Provenance</p>
                <p className="text-sm font-medium text-[#23141D] mt-1">
                  Signed Certificate of Authenticity
                </p>
                <button
                  type="button"
                  onClick={() => setCoaPreviewOpen(true)}
                  className="mt-1.5 text-[11px] font-medium text-[#5E2347] hover:underline underline-offset-2"
                >
                  Preview Sample Certificate
                </button>
              </div>
              <div className="bg-white border border-[#E6D9D5] rounded-xl p-4">
                <p className="text-xs font-medium text-[#B88B4A]">Safety &amp; Craft</p>
                <p className="text-sm font-medium text-[#23141D] mt-1">
                  BPA-Free Collectible Vinyl &amp; Silicone
                </p>
              </div>
              <div className="bg-white border border-[#E6D9D5] rounded-xl p-4">
                <p className="text-xs font-medium text-[#B88B4A]">Global Dispatch</p>
                <p className="text-sm font-medium text-[#23141D] mt-1">
                  Insured Worldwide Nursery Courier
                </p>
                {onOpenGuide && (
                  <button
                    type="button"
                    onClick={() => onOpenGuide('shipping')}
                    className="mt-1.5 text-[11px] font-medium text-[#5E2347] hover:underline underline-offset-2"
                  >
                    Read Shipping Policy
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Sticky Purchase & Specifications Module */}
          <div className="lg:col-span-5 min-w-0 bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-7 lg:p-9 space-y-5 lg:sticky lg:top-24 shadow-xs">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E5863]">
                <span className="font-medium text-[#B88B4A]">{product.sculptor}</span>
                <span aria-hidden="true">·</span>
                <span>{product.editionType}</span>
                <span aria-hidden="true">·</span>
                <span>{product.category}</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#23141D] leading-tight balance-text">
                {product.title}
              </h1>
              <p className="text-sm text-[#6E5863]">{product.sculptName}</p>
              {productReviews.length > 0 && (
                <div className="flex items-center gap-2 pt-1 text-xs text-[#5A4651]">
                  <StarRatingRow rating={avgProductRating} size="sm" />
                  <span className="font-semibold text-[#23141D] tabular-nums">
                    {avgProductRating.toFixed(1)}
                  </span>
                  <span>
                    ({productReviews.length} review{productReviews.length === 1 ? '' : 's'})
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-3 border-y border-[#E6D9D5] py-4">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-3xl font-semibold text-[#5E2347] tabular-nums">
                  {formatCurrency(product.price)}
                </span>
              </div>
              <span className="text-xs font-medium text-[#5E2347]">
                {product.stock > 0 ? `${product.stock} Ready to Adopt` : 'Waitlist / Custom Order'}
              </span>
            </div>

            <p className="text-[15px] text-[#4A3842] leading-relaxed">{product.description}</p>

            {/* Full Specification Grid */}
            <dl className="grid grid-cols-2 gap-x-5 gap-y-3.5 pt-4 text-xs border-t border-[#E6D9D5]">
              <div>
                <dt className="text-[#6E5863]">Length</dt>
                <dd className="font-medium text-[#23141D] tabular-nums mt-0.5">
                  {product.sizeInches} inches
                </dd>
              </div>
              <div>
                <dt className="text-[#6E5863]">Weighted Mass</dt>
                <dd className="font-medium text-[#23141D] tabular-nums mt-0.5">
                  {product.weightLbs} lbs
                </dd>
              </div>
              <div>
                <dt className="text-[#6E5863]">Material &amp; Body</dt>
                <dd className="font-medium text-[#23141D] mt-0.5">{product.material}</dd>
              </div>
              <div>
                <dt className="text-[#6E5863]">Hair Finishing</dt>
                <dd className="font-medium text-[#23141D] mt-0.5">{product.hairType}</dd>
              </div>
              <div>
                <dt className="text-[#6E5863]">Eyes</dt>
                <dd className="font-medium text-[#23141D] mt-0.5">{product.eyeColor}</dd>
              </div>
              <div>
                <dt className="text-[#6E5863]">Complexion</dt>
                <dd className="font-medium text-[#23141D] mt-0.5">{product.skinTone}</dd>
              </div>
            </dl>

            {onOpenGuide && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#5A4651] pt-1">
                <button
                  type="button"
                  onClick={() => onOpenGuide('sizing-guide')}
                  className="text-[#5E2347] font-medium hover:underline underline-offset-2"
                >
                  Sizing &amp; clothing fit chart
                </button>
                <span aria-hidden="true" className="text-[#C7B6BC]">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => onOpenGuide('care-guide')}
                  className="text-[#5E2347] font-medium hover:underline underline-offset-2"
                >
                  Vinyl &amp; silicone care guide
                </button>
              </div>
            )}

            {/* Quantity & Actions */}
            <div className="pt-5 border-t border-[#E6D9D5] space-y-3">
              {product.stock > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#6E5863]">Quantity</span>
                  <div className="inline-flex items-center border border-[#E6D9D5] rounded-lg bg-[#FAF7F5]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="w-9 h-9 flex items-center justify-center text-[#23141D] hover:bg-[#F4ECE9] rounded-l-lg"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-medium tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                      aria-label="Increase quantity"
                      className="w-9 h-9 flex items-center justify-center text-[#23141D] hover:bg-[#F4ECE9] rounded-r-lg"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                disabled={product.stock <= 0}
                onClick={handleAdd}
                className="btn-shine w-full py-2.5 px-4 rounded-lg text-xs sm:text-sm font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:bg-[#E6D9D5] disabled:text-[#6E5863] transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4" />
                    Added to Adoption Bag
                  </>
                ) : product.stock > 0 ? (
                  `Adopt This Doll — ${formatCurrency(product.price * quantity)}`
                ) : (
                  'Currently Adopted Out'
                )}
              </motion.button>

              <button
                type="button"
                onClick={() => onCustomizeFromSculpt(product)}
                className="w-full py-2.5 px-4 rounded-lg text-xs sm:text-sm font-medium border border-[#E6D9D5] bg-[#FAF7F5] text-[#23141D] hover:bg-[#F4ECE9] transition-colors flex items-center justify-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#B88B4A]" />
                Order Custom Version of This Sculpt
              </button>
            </div>
          </div>
        </div>

        {/* Doll Collector Star Ratings & Reviews */}
        <ReviewsSection
          mode="product"
          product={product}
          studioName={studioName}
          reviews={reviews}
          currentUser={currentUser}
          onGoToAuth={onGoToAuth}
          onSubmitReview={onSubmitReview}
        />

        {/* Related Nursery Editions */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#E6D9D5]">
            <div className="flex items-end justify-between mb-8">
              <div>
                <p className="text-xs font-medium tracking-widest uppercase text-[#B88B4A] mb-1">
                  Continue Exploring
                </p>
                <h2 className="font-display text-3xl font-semibold text-[#23141D]">
                  More reborn children in the nursery
                </h2>
              </div>
              <button
                type="button"
                onClick={onBack}
                className="text-xs font-medium text-[#5E2347] hover:underline"
              >
                View Full Collection
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {relatedProducts.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectProduct(item)}
                  className="card-shine group text-left bg-white border border-[#E6D9D5] rounded-xl overflow-hidden flex flex-col min-w-0"
                >
                  <div
                    onContextMenu={(e) => {
                      if (watermarkSettings.enabled) e.preventDefault();
                    }}
                    className="relative aspect-[4/3] w-full bg-[#F4ECE9] overflow-hidden"
                  >
                    <ResilientImage
                      src={item.images[0]}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] select-none"
                    />
                    <WatermarkOverlay
                      settings={watermarkSettings}
                      studioName={studioName}
                      compact
                    />
                  </div>
                  <div className="p-3 sm:p-4 space-y-1">
                    <p className="text-[11px] text-[#6E5863] truncate">
                      {item.sculptor} · {item.sizeInches}&quot;
                    </p>
                    <h3 className="font-display text-base sm:text-xl font-semibold text-[#23141D] group-hover:text-[#5E2347] transition-colors line-clamp-1">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold text-[#5E2347] tabular-nums">
                      {formatCurrency(item.price)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Fullscreen Photo Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close fullscreen photo"
            className="absolute top-5 right-5 w-11 h-11 rounded-lg bg-white/15 text-white hover:bg-white/25 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="max-w-4xl max-h-[88vh] w-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              onContextMenu={(e) => {
                if (watermarkSettings.enabled) e.preventDefault();
              }}
              className="relative inline-block overflow-hidden rounded-xl"
            >
              <ResilientImage
                src={currentImg}
                alt={product.title}
                className="max-h-[85vh] w-auto block object-contain select-none"
              />
              <WatermarkOverlay settings={watermarkSettings} studioName={studioName} />
            </div>
          </div>
        </div>
      )}

      {/* Numbered Certificate of Authenticity Preview Modal */}
      {coaPreviewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setCoaPreviewOpen(false)}
        >
          <div
            className="max-w-3xl w-full bg-[#FAF7F5] border border-[#E6D9D5] rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-white border-b border-[#E6D9D5] flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A]">
                  Numbered Edition Provenance
                </p>
                <h3 className="font-display text-lg font-semibold text-[#23141D]">
                  Certificate of Authenticity
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCoaPreviewOpen(false)}
                aria-label="Close certificate preview"
                className="w-9 h-9 rounded-lg border border-[#E6D9D5] flex items-center justify-center text-[#23141D] hover:bg-[#F4ECE9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-6 flex items-center justify-center bg-[#F4ECE9]">
              <img
                src="/src/assets/images/nursery_coa_certificate_v2_1797292206448.jpg"
                alt="Numbered Willowbrook Nursery Certificate of Authenticity sample"
                referrerPolicy="no-referrer"
                className="w-full max-h-[72vh] object-contain rounded-xl shadow-md border border-[#E6D9D5]"
              />
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
