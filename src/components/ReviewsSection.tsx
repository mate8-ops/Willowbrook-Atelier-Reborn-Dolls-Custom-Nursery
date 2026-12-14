import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MessageSquarePlus,
  Star,
} from 'lucide-react';
import { motion } from 'motion/react';
import { User } from 'firebase/auth';
import { Product, Review, ReviewTargetType } from '../types';
import { WORLD_LOCALITIES } from '../data/worldLocalities';

const SELECTABLE_REVIEW_COUNTRIES = Array.from(
  new Set(
    WORLD_LOCALITIES.map((l) => l.country).filter(
      (c) => c.trim().toLowerCase() !== 'nigeria'
    )
  )
).sort((a, b) => a.localeCompare(b));

interface ReviewsSectionProps {
  mode: 'store' | 'product';
  product?: Product;
  studioName?: string;
  reviews: Review[];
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
}

const EASE_CALM: [number, number, number, number] = [0.16, 1, 0.3, 1];
const INITIAL_VISIBLE_REVIEWS = 3;

export const StarRatingRow: React.FC<{ rating: number; size?: 'sm' | 'md' }> = ({
  rating,
  size = 'sm',
}) => {
  const iconCls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(rating);
        return (
          <Star
            key={star}
            className={`${iconCls} ${
              filled ? 'fill-[#B88B4A] text-[#B88B4A]' : 'text-[#D6C5C1]'
            }`}
          />
        );
      })}
    </div>
  );
};

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  mode,
  product,
  studioName = 'Willowbrook Nursery',
  reviews,
  currentUser,
  onGoToAuth,
  onSubmitReview,
}) => {
  const [filterTab, setFilterTab] = useState<'all' | 'store' | 'product' | 'positive' | 'negative'>(
    'all'
  );
  const [formOpen, setFormOpen] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [country, setCountry] = useState<string>('United States');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedOk, setSubmittedOk] = useState(false);

  useEffect(() => {
    setFormOpen(false);
    setShowAllReviews(false);
    setRating(5);
    setHoverRating(0);
    setCountry('United States');
    setTitle('');
    setComment('');
    setErrorMsg('');
    setSubmittedOk(false);
  }, [mode, product?.id]);

  const scopedReviews = useMemo(() => {
    if (mode === 'product' && product) {
      return reviews.filter(
        (r) => r.targetType === 'product' && r.productId === product.id
      );
    }
    return reviews;
  }, [mode, product, reviews]);

  const filteredReviews = useMemo(() => {
    if (mode === 'product') return scopedReviews;
    return scopedReviews.filter((r) => {
      if (filterTab === 'store') return r.targetType === 'store';
      if (filterTab === 'product') return r.targetType === 'product';
      if (filterTab === 'positive') return r.rating >= 4;
      if (filterTab === 'negative') return r.rating <= 2;
      return true;
    });
  }, [mode, scopedReviews, filterTab]);

  const hasMoreReviews = filteredReviews.length > INITIAL_VISIBLE_REVIEWS;
  const visibleReviews = showAllReviews
    ? filteredReviews
    : filteredReviews.slice(0, INITIAL_VISIBLE_REVIEWS);

  const stats = useMemo(() => {
    const base =
      mode === 'store'
        ? scopedReviews.filter((r) => r.targetType === 'store')
        : scopedReviews;
    const list = base.length > 0 ? base : scopedReviews;
    if (list.length === 0) return { avg: 0, count: 0 };
    const sum = list.reduce((s, r) => s + r.rating, 0);
    return { avg: sum / list.length, count: scopedReviews.length };
  }, [mode, scopedReviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmittedOk(false);

    if (!currentUser || !currentUser.emailVerified) {
      onGoToAuth('login');
      return;
    }

    if (title.trim().length < 2 || comment.trim().length < 5) {
      setErrorMsg('Please include a short headline and at least 5 characters in your review.');
      return;
    }

    const isProductMode = mode === 'product' && Boolean(product);
    const effectiveType: ReviewTargetType = isProductMode ? 'product' : 'store';
    const effectiveProductId = isProductMode && product ? product.id : '';
    const effectiveProductTitle =
      isProductMode && product ? product.title : `${studioName} Store`;
    const defaultTopic = isProductMode ? 'Product Quality & Realism' : 'Store Experience';

    setSubmitting(true);
    try {
      await onSubmitReview({
        targetType: effectiveType,
        productId: effectiveProductId,
        productTitle: effectiveProductTitle,
        country: country || 'United States',
        rating,
        topic: defaultTopic,
        title: title.trim(),
        comment: comment.trim(),
      });
      setTitle('');
      setComment('');
      setRating(5);
      setCountry('United States');
      setSubmittedOk(true);
      setFormOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit review right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const ctaLabel = mode === 'product' ? 'Rate This Doll' : 'Rate Our Store';

  return (
    <section
      aria-label={mode === 'product' ? 'Collector Reviews for This Doll' : 'Store & Collector Reviews'}
      className={
        mode === 'product'
          ? 'mt-14 pt-10 border-t border-[#E6D9D5]'
          : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14'
      }
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.36, ease: EASE_CALM }}
        className="space-y-6"
      >
        {/* Header & Rating Summary */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium tracking-widest uppercase text-[#9E7334]">
              {mode === 'product' ? 'Collector Impressions' : 'Verified Store & Doll Feedback'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#23141D]">
              {mode === 'product'
                ? `Reviews for ${product?.title}`
                : `What collectors say about ${studioName}`}
            </h2>
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#5A4651] pt-0.5">
              {stats.count > 0 ? (
                <>
                  <StarRatingRow rating={stats.avg} size="md" />
                  <span className="font-semibold text-[#23141D] tabular-nums">
                    {stats.avg.toFixed(1)} / 5.0
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {stats.count} published review{stats.count === 1 ? '' : 's'}
                  </span>
                </>
              ) : (
                <span>Be the first verified collector to leave a star rating and review.</span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSubmittedOk(false);
              setErrorMsg('');
              setFormOpen((o) => !o);
            }}
            className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto shadow-xs"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-[#E7C896]" />
            {formOpen ? 'Close Review Form' : ctaLabel}
          </button>
        </div>

        {submittedOk && (
          <div className="bg-white border border-[#E6D9D5] rounded-xl p-4 flex items-center gap-2.5 text-xs text-[#5E2347]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Thank you! Your review has been published live to the website.</span>
          </div>
        )}

        {/* Interactive Write a Review Form (Store-only on Frontpage/Store; Product-only on Product Page) */}
        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-[#E6D9D5] rounded-2xl p-5 sm:p-7 space-y-4 shadow-xs"
          >
            {(!currentUser || !currentUser.emailVerified) && (
              <div className="bg-[#FAF3F5] border border-[#E6D9D5] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#4A3842]">
                  {!currentUser
                    ? 'Sign in or register with your email to submit a verified star rating.'
                    : 'Please verify your email address before posting a review.'}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onGoToAuth('login')}
                    className="px-3 py-1.5 rounded-md text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835]"
                  >
                    {!currentUser ? 'Sign In' : 'Verify Email'}
                  </button>
                  {!currentUser && (
                    <button
                      type="button"
                      onClick={() => onGoToAuth('register')}
                      className="px-3 py-1.5 rounded-md text-xs font-medium border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#F4ECE9]"
                    >
                      Create Account
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
              <div>
                <p className="text-xs font-medium text-[#9E7334]">
                  {mode === 'product' ? `Rating Doll: ${product?.title}` : `Rating ${studioName} Store`}
                </p>
                <label className="block text-xs font-medium text-[#23141D] mt-1">
                  Your Star Rating ({hoverRating || rating} / 5)
                </label>
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= (hoverRating || rating);
                  return (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} star${star === 1 ? '' : 's'}`}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      className="p-1 rounded-md hover:bg-[#FAF3F5] transition-colors"
                    >
                      <Star
                        className={`w-6 h-6 transition-transform ${
                          active
                            ? 'fill-[#B88B4A] text-[#B88B4A] scale-105'
                            : 'text-[#D6C5C1]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#23141D] mb-1">
                  Your Country
                </label>
                <select
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                >
                  {SELECTABLE_REVIEW_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#23141D] mb-1">
                  Review Headline
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    mode === 'product'
                      ? 'e.g. Lifelike weight and delicate painted details'
                      : 'e.g. Warm studio care and smooth delivery'
                  }
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#23141D] mb-1">
                Your Review
              </label>
              <textarea
                required
                rows={3}
                minLength={5}
                maxLength={1500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={
                  mode === 'product'
                    ? 'Share your impressions of this doll’s complexion, rooting, weighting, and outfit...'
                    : `Share your experience shopping with ${studioName}, packaging, delivery, or concierge support...`
                }
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-[#9B3B4E] bg-[#FAF3F5] border border-[#9B3B4E]/30 rounded-lg p-2.5">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={submitting}
                className="btn-shine px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60"
              >
                {submitting ? 'Publishing...' : 'Publish Review'}
              </button>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white text-[#23141D] hover:bg-[#F4ECE9]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Filter Tabs (Store Overview Mode) */}
        {mode === 'store' && scopedReviews.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[#E6D9D5] pb-1">
            {(
              [
                { id: 'all', label: `All Reviews (${scopedReviews.length})` },
                {
                  id: 'store',
                  label: `Store Experience (${
                    scopedReviews.filter((r) => r.targetType === 'store').length
                  })`,
                },
                {
                  id: 'product',
                  label: `Doll Reviews (${
                    scopedReviews.filter((r) => r.targetType === 'product').length
                  })`,
                },
                {
                  id: 'positive',
                  label: `4–5 Stars (${scopedReviews.filter((r) => r.rating >= 4).length})`,
                },
                {
                  id: 'negative',
                  label: `1–2 Stars (${scopedReviews.filter((r) => r.rating <= 2).length})`,
                },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setFilterTab(t.id);
                  setShowAllReviews(false);
                }}
                className={`pb-2.5 text-xs whitespace-nowrap transition-colors ${
                  filterTab === t.id
                    ? 'font-medium text-[#5E2347] border-b-2 border-[#5E2347]'
                    : 'text-[#5A4651] hover:text-[#23141D]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Reviews Grid (Initially compact; expandable & collapsible) */}
        {filteredReviews.length === 0 ? (
          <div className="bg-white border border-[#E6D9D5] rounded-2xl p-8 text-center space-y-2">
            <p className="font-display text-xl text-[#23141D]">No reviews in this view yet</p>
            <p className="text-xs text-[#5A4651]">
              Click &ldquo;{ctaLabel}&rdquo; to share your experience.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="card-shine bg-white border border-[#E6D9D5] rounded-2xl p-5 flex flex-col justify-between gap-4 min-w-0"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <StarRatingRow rating={rev.rating} size="sm" />
                      <span className="text-[11px] font-medium text-[#9E7334] truncate">
                        {rev.topic}
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-semibold text-[#23141D] leading-snug">
                      {rev.title}
                    </h3>

                    <p className="text-xs sm:text-[13px] text-[#4A3842] leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E6D9D5] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A4651]">
                    <span className="font-semibold text-[#23141D]">
                      {rev.reviewerName}
                      {rev.country ? (
                        <span className="font-normal text-[#6E5863]"> · {rev.country}</span>
                      ) : null}
                    </span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="truncate max-w-[140px]">
                        {rev.targetType === 'store' ? 'Store Review' : rev.productTitle}
                      </span>
                      {rev.verifiedPurchase && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#5E2347] font-medium">Verified</span>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {hasMoreReviews && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAllReviews((prev) => !prev)}
                  aria-expanded={showAllReviews}
                  className="btn-shine px-4 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-white text-[#5E2347] hover:bg-[#FAF3F5] hover:border-[#B88B4A] transition-colors inline-flex items-center gap-1.5 shadow-xs"
                >
                  {showAllReviews ? (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      Show Less Reviews
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      View All {filteredReviews.length} Reviews
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </section>
  );
};
