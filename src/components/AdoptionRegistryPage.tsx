import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Expand,
  Globe2,
  Images,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AdoptionRecord, Product } from '../types';
import { formatCurrency } from '../utils/imageHelpers';
import { ResilientImage } from './ResilientImage';

interface AdoptionRegistryPageProps {
  records: AdoptionRecord[];
  products: Product[];
  onOpenProduct: (product: Product) => void;
  onBack: () => void;
  onExploreStore: () => void;
  onOpenCustomStudio: () => void;
}

const EASE_CALM: [number, number, number, number] = [0.16, 1, 0.3, 1];

const CATEGORY_FILTERS = [
  'All Adoptions',
  'Luxury ($1,000+)',
  'Full-Body Silicone',
  'Toddler Dolls',
  'Newborn & Infant',
  'Limited Editions',
  'Custom Commission',
] as const;

const SAMPLE_LABELS = ['Studio Portrait', 'Sculpt & Complexion', 'Heirloom Detail'];

function getRecordSamples(rec: AdoptionRecord): string[] {
  const candidates = Array.isArray(rec.sampleImages) ? rec.sampleImages.filter(Boolean) : [];
  if (candidates.length > 0) return candidates;
  return rec.image ? [rec.image] : [];
}

export const AdoptionRegistryPage: React.FC<AdoptionRegistryPageProps> = ({
  records,
  products,
  onOpenProduct,
  onBack,
  onExploreStore,
  onOpenCustomStudio,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All Adoptions');
  const [selectedSampleByRecord, setSelectedSampleByRecord] = useState<Record<string, number>>({});
  const [modalState, setModalState] = useState<{
    record: AdoptionRecord;
    sampleIndex: number;
  } | null>(null);

  const productLookup = useMemo(() => {
    const byId = new Map<string, Product>();
    const byTitle = new Map<string, Product>();
    const bySculpt = new Map<string, Product>();
    for (const p of products) {
      byId.set(p.id, p);
      byTitle.set(p.title.trim().toLowerCase(), p);
      bySculpt.set(p.sculptName.trim().toLowerCase(), p);
    }
    return { byId, byTitle, bySculpt };
  }, [products]);

  const resolveLinkedProduct = (rec: AdoptionRecord): Product | undefined => {
    if (rec.productId) {
      const exact = productLookup.byId.get(rec.productId);
      if (exact) return exact;
    }
    const titleMatch = productLookup.byTitle.get(rec.dollTitle.trim().toLowerCase());
    if (titleMatch) return titleMatch;
    return productLookup.bySculpt.get(rec.sculptName.trim().toLowerCase());
  };

  useEffect(() => {
    if (!modalState) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalState(null);
      } else if (e.key === 'ArrowLeft') {
        const total = getRecordSamples(modalState.record).length;
        if (total > 1) {
          setModalState((prev) =>
            prev ? { ...prev, sampleIndex: (prev.sampleIndex - 1 + total) % total } : null
          );
        }
      } else if (e.key === 'ArrowRight') {
        const total = getRecordSamples(modalState.record).length;
        if (total > 1) {
          setModalState((prev) =>
            prev ? { ...prev, sampleIndex: (prev.sampleIndex + 1) % total } : null
          );
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalState]);

  const sortedRecords = useMemo(() => {
    return [...records].sort((a, b) => {
      const timeA = Date.parse(a.adoptedAtIso) || 0;
      const timeB = Date.parse(b.adoptedAtIso) || 0;
      return timeB - timeA;
    });
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedRecords.filter((rec) => {
      const linked = resolveLinkedProduct(rec);
      const displayPrice = typeof rec.price === 'number' ? rec.price : linked?.price ?? 0;
      if (categoryFilter === 'Luxury ($1,000+)') {
        if (displayPrice < 1000) return false;
      } else if (categoryFilter !== 'All Adoptions' && rec.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        rec.dollTitle.toLowerCase().includes(q) ||
        rec.sculptName.toLowerCase().includes(q) ||
        rec.artist.toLowerCase().includes(q) ||
        rec.collectorName.toLowerCase().includes(q) ||
        rec.country.toLowerCase().includes(q) ||
        rec.coaNumber.toLowerCase().includes(q) ||
        rec.storyNote.toLowerCase().includes(q)
      );
    });
  }, [sortedRecords, searchQuery, categoryFilter, productLookup]);

  const uniqueCountriesCount = useMemo(() => {
    return new Set(records.map((r) => r.country).filter(Boolean)).size;
  }, [records]);

  const totalSamplePhotosCount = useMemo(() => {
    return records.reduce((acc, rec) => acc + getRecordSamples(rec).length, 0);
  }, [records]);

  const modalLinkedProduct = modalState ? resolveLinkedProduct(modalState.record) : undefined;
  const modalDisplayPrice = modalState
    ? typeof modalState.record.price === 'number'
      ? modalState.record.price
      : modalLinkedProduct?.price
    : undefined;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_CALM }}
      className="min-h-[calc(100vh-4rem)] bg-[#FAF7F5] text-[#23141D]"
    >
      {/* Top Breadcrumb */}
      <div className="bg-white/85 border-b border-[#E6D9D5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E2347] hover:text-[#471835] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Storefront
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onExploreStore}
              className="text-xs font-medium text-[#6E5863] hover:text-[#5E2347]"
            >
              Browse Store Editions
            </button>
            <span aria-hidden="true" className="text-[#C7B6BC]">
              ·
            </span>
            <button
              type="button"
              onClick={onOpenCustomStudio}
              className="text-xs font-medium text-[#5E2347] hover:underline"
            >
              Commission a Custom Doll
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12 space-y-8">
        {/* Header Hero */}
        <div className="bg-white border border-[#E6D9D5] rounded-2xl p-6 sm:p-8 lg:p-10 shadow-xs space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-widest text-[#9E7334]">
                Signed Provenance &amp; Store-Linked Archive
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#23141D] leading-tight">
                Adopted Dolls History &amp; Samples
              </h1>
              <p className="text-sm sm:text-base text-[#4A3842] leading-relaxed">
                A timestamped ledger of adopted reborn newborns, flagship solid platinum silicone
                babies, toddlers, and custom commissions—linked directly to their store listings so
                you can inspect full specifications or adopt available editions.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
              <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl px-4 py-3 text-center">
                <p className="font-display text-2xl font-semibold text-[#5E2347] tabular-nums">
                  {records.length}
                </p>
                <p className="text-[11px] text-[#6E5863]">Adopted Dolls</p>
              </div>
              <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl px-4 py-3 text-center">
                <p className="font-display text-2xl font-semibold text-[#5E2347] tabular-nums">
                  {totalSamplePhotosCount}
                </p>
                <p className="text-[11px] text-[#6E5863]">Studio Samples</p>
              </div>
              <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl px-4 py-3 text-center">
                <p className="font-display text-2xl font-semibold text-[#5E2347] tabular-nums">
                  {uniqueCountriesCount}
                </p>
                <p className="text-[11px] text-[#6E5863]">Countries</p>
              </div>
            </div>
          </div>

          {/* Search & Category Controls */}
          <div className="pt-4 border-t border-[#E6D9D5] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative w-full md:max-w-xs">
              <Search className="w-4 h-4 text-[#6E5863] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sculpt, COA, artist, country..."
                className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-[#FAF7F5] border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#5E2347] text-white'
                      : 'bg-[#FAF7F5] border border-[#E6D9D5] text-[#4A3842] hover:bg-[#F4ECE9]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Adoption Ledger Timeline Cards */}
        {filteredRecords.length === 0 ? (
          <div className="bg-white border border-[#E6D9D5] rounded-2xl p-10 text-center space-y-2">
            <Sparkles className="w-7 h-7 text-[#B88B4A] mx-auto" />
            <p className="font-display text-2xl text-[#23141D]">
              No matching adoptions found
            </p>
            <p className="text-xs text-[#6E5863]">
              Clear your search filter or view all logged collector adoptions.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRecords.map((rec) => {
              const samples = getRecordSamples(rec);
              const rawIdx = selectedSampleByRecord[rec.id] ?? 0;
              const activeSampleIndex = rawIdx < samples.length ? rawIdx : 0;
              const activeSampleSrc = samples[activeSampleIndex] || rec.image;
              const linkedProduct = resolveLinkedProduct(rec);
              const displayPrice =
                typeof rec.price === 'number' ? rec.price : linkedProduct?.price;

              const parsedDate = new Date(rec.adoptedAtIso);
              const validDate = !Number.isNaN(parsedDate.getTime());
              const dateOnly = validDate
                ? parsedDate.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : rec.adoptedAtLabel;
              const timeOnly = validDate
                ? parsedDate.toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                    timeZoneName: 'short',
                  })
                : '';

              return (
                <article
                  key={rec.id}
                  className="card-shine bg-white border border-[#E6D9D5] rounded-2xl overflow-hidden flex flex-col shadow-xs"
                >
                  {/* Primary Sample Preview */}
                  <div className="relative aspect-4/3 bg-[#F4ECE9] overflow-hidden group">
                    <button
                      type="button"
                      onClick={() =>
                        setModalState({ record: rec, sampleIndex: activeSampleIndex })
                      }
                      aria-label={`Inspect studio samples for ${rec.dollTitle}`}
                      className="block w-full h-full text-left cursor-zoom-in"
                    >
                      <ResilientImage
                        src={activeSampleSrc}
                        alt={`${rec.dollTitle} — ${SAMPLE_LABELS[activeSampleIndex] || `Sample ${activeSampleIndex + 1}`}`}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </button>

                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-xs border border-[#E6D9D5] text-[10px] font-mono font-semibold text-[#5E2347] inline-flex items-center gap-1 pointer-events-none">
                      <Award className="w-3 h-3 text-[#B88B4A]" />
                      {rec.coaNumber}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setModalState({ record: rec, sampleIndex: activeSampleIndex })
                      }
                      className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-xs border border-[#E6D9D5] text-[10px] font-medium text-[#23141D] hover:bg-[#5E2347] hover:text-white hover:border-[#5E2347] transition-colors inline-flex items-center gap-1"
                    >
                      <Expand className="w-3 h-3" />
                      View Samples
                    </button>

                    <div className="absolute bottom-3 left-3 right-3 px-3 py-1.5 rounded-lg bg-[#23141D]/80 backdrop-blur-xs text-white text-[11px] flex items-center justify-between gap-2 pointer-events-none">
                      <span className="inline-flex items-center gap-1 truncate">
                        <Calendar className="w-3 h-3 text-[#E7C896] shrink-0" />
                        {dateOnly}
                      </span>
                      {timeOnly && (
                        <span className="inline-flex items-center gap-1 text-[#E7C896] tabular-nums shrink-0">
                          <Clock className="w-3 h-3 shrink-0" />
                          {timeOnly}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Interactive Per-Doll Sample Switcher Strip */}
                  {samples.length > 1 && (
                    <div className="px-4 pt-3 pb-1 flex items-center justify-between gap-2 border-b border-[#F2E9E6] bg-[#FAF7F5]/60">
                      <div className="flex items-center gap-2">
                        {samples.map((sampleUrl, idx) => {
                          const isSelected = idx === activeSampleIndex;
                          return (
                            <button
                              key={`${rec.id}-sample-${idx}`}
                              type="button"
                              onClick={() =>
                                setSelectedSampleByRecord((prev) => ({
                                  ...prev,
                                  [rec.id]: idx,
                                }))
                              }
                              aria-label={`Select sample ${idx + 1} for ${rec.dollTitle}`}
                              aria-pressed={isSelected}
                              className={`relative w-14 h-11 rounded-lg overflow-hidden border-2 transition-all ${
                                isSelected
                                  ? 'border-[#5E2347] ring-1 ring-[#5E2347]/30'
                                  : 'border-[#E6D9D5] opacity-75 hover:opacity-100 hover:border-[#B88B4A]'
                              }`}
                            >
                              <ResilientImage
                                src={sampleUrl}
                                alt={`${rec.dollTitle} sample thumbnail ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          );
                        })}
                      </div>
                      <span className="text-[10px] font-medium text-[#6E5863] inline-flex items-center gap-1 tabular-nums">
                        <Images className="w-3 h-3 text-[#9E7334]" />
                        {activeSampleIndex + 1}/{samples.length}
                      </span>
                    </div>
                  )}

                  {/* Metadata & Provenance Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-medium text-[#6E5863] truncate">
                          <span className="uppercase tracking-wider text-[#9E7334]">
                            {rec.category}
                          </span>
                          <span aria-hidden="true" className="mx-1.5 text-[#C7B6BC]">
                            ·
                          </span>
                          <span>{rec.editionType}</span>
                        </p>
                        {typeof displayPrice === 'number' && displayPrice > 0 && (
                          <span className="text-xs font-semibold text-[#5E2347] tabular-nums shrink-0">
                            {formatCurrency(displayPrice)}
                          </span>
                        )}
                      </div>
                      <h2 className="font-display text-xl font-semibold text-[#23141D] leading-snug">
                        {rec.dollTitle}
                      </h2>
                      <p className="text-xs text-[#6E5863]">
                        Sculpt: <strong className="text-[#23141D]">{rec.sculptName}</strong> ·
                        Artist: {rec.artist}
                      </p>
                      <p className="text-xs text-[#4A3842] leading-relaxed">
                        {rec.storyNote}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#E6D9D5] space-y-2.5 text-[11px] text-[#5A4651]">
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          Collector: <strong className="text-[#23141D]">{rec.collectorName}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#5E2347]">
                          <Globe2 className="w-3 h-3" />
                          {rec.country}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#8E7680] tabular-nums">
                        Recorded: {rec.adoptedAtLabel}
                      </p>

                      {linkedProduct && (
                        <div className="pt-2 border-t border-[#F2E9E6] flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] font-medium ${
                              linkedProduct.stock > 0 ? 'text-[#5E2347]' : 'text-[#8E7680]'
                            }`}
                          >
                            {linkedProduct.stock > 0
                              ? `In Store · ${linkedProduct.stock} Available`
                              : 'Store Archive · Sold Out'}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenProduct(linkedProduct)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#FAF7F5] border border-[#E6D9D5] text-[#5E2347] hover:bg-[#5E2347] hover:text-white hover:border-[#5E2347] transition-colors shrink-0"
                          >
                            <ShoppingBag className="w-3 h-3" />
                            <span>View in Store</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Adopted Doll Sample Inspector Modal */}
      {modalState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="adopted-sample-modal-title"
          className="fixed inset-0 z-50 bg-[#23141D]/75 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          onClick={() => setModalState(null)}
        >
          <div
            className="bg-white border border-[#E6D9D5] rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Large Sample Frame */}
            <div className="lg:col-span-7 bg-[#FAF7F5] p-4 sm:p-5 flex flex-col gap-3 border-b lg:border-b-0 lg:border-r border-[#E6D9D5]">
              {(() => {
                const samples = getRecordSamples(modalState.record);
                const idx =
                  modalState.sampleIndex < samples.length ? modalState.sampleIndex : 0;
                const currentImg = samples[idx] || modalState.record.image;
                return (
                  <>
                    <div className="relative aspect-4/3 rounded-xl overflow-hidden bg-[#F4ECE9] border border-[#E6D9D5]">
                      <ResilientImage
                        src={currentImg}
                        alt={`${modalState.record.dollTitle} sample ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {samples.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setModalState((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      sampleIndex: (idx - 1 + samples.length) % samples.length,
                                    }
                                  : null
                              )
                            }
                            aria-label="Previous sample photo"
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-[#E6D9D5] text-[#23141D] hover:bg-[#5E2347] hover:text-white flex items-center justify-center transition-colors"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setModalState((prev) =>
                                prev
                                  ? { ...prev, sampleIndex: (idx + 1) % samples.length }
                                  : null
                              )
                            }
                            aria-label="Next sample photo"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-[#E6D9D5] text-[#23141D] hover:bg-[#5E2347] hover:text-white flex items-center justify-center transition-colors"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {samples.map((sUrl, sIdx) => (
                          <button
                            key={`modal-thumb-${sIdx}`}
                            type="button"
                            onClick={() =>
                              setModalState((prev) =>
                                prev ? { ...prev, sampleIndex: sIdx } : null
                              )
                            }
                            aria-label={`View sample ${sIdx + 1}`}
                            className={`w-16 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                              sIdx === idx
                                ? 'border-[#5E2347]'
                                : 'border-[#E6D9D5] opacity-70 hover:opacity-100'
                            }`}
                          >
                            <ResilientImage
                              src={sUrl}
                              alt={`${modalState.record.dollTitle} sample angle ${sIdx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                      <span className="text-[11px] font-medium text-[#6E5863] tabular-nums">
                        {SAMPLE_LABELS[idx] || `Sample ${idx + 1}`} ({idx + 1} of {samples.length})
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Metadata Details Column */}
            <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FAF7F5] border border-[#E6D9D5] text-[11px] font-mono font-semibold text-[#5E2347]">
                    <Award className="w-3.5 h-3.5 text-[#B88B4A]" />
                    {modalState.record.coaNumber}
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalState(null)}
                    aria-label="Close sample gallery"
                    className="w-8 h-8 rounded-lg border border-[#E6D9D5] text-[#4A3842] hover:bg-[#FAF7F5] flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-[#6E5863]">
                    <span className="uppercase tracking-wider text-[#9E7334]">
                      {modalState.record.category}
                    </span>
                    <span aria-hidden="true" className="mx-1.5 text-[#C7B6BC]">
                      ·
                    </span>
                    <span>{modalState.record.editionType}</span>
                  </p>
                  <h2
                    id="adopted-sample-modal-title"
                    className="font-display text-2xl font-semibold text-[#23141D] leading-snug"
                  >
                    {modalState.record.dollTitle}
                  </h2>
                  <p className="text-xs text-[#6E5863]">
                    Sculpt:{' '}
                    <strong className="text-[#23141D]">{modalState.record.sculptName}</strong> ·
                    Artist: {modalState.record.artist}
                  </p>
                </div>

                <p className="text-sm text-[#4A3842] leading-relaxed">
                  {modalState.record.storyNote}
                </p>

                <dl className="pt-3 border-t border-[#E6D9D5] space-y-2 text-xs">
                  {typeof modalDisplayPrice === 'number' && modalDisplayPrice > 0 && (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[#6E5863]">Edition Value</dt>
                      <dd className="font-semibold text-[#5E2347] tabular-nums">
                        {formatCurrency(modalDisplayPrice)}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#6E5863]">Collector</dt>
                    <dd className="font-semibold text-[#23141D]">
                      {modalState.record.collectorName}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#6E5863]">Destination</dt>
                    <dd className="font-medium text-[#5E2347] inline-flex items-center gap-1">
                      <Globe2 className="w-3.5 h-3.5" />
                      {modalState.record.country}
                    </dd>
                  </div>
                  {modalLinkedProduct && (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[#6E5863]">Store Status</dt>
                      <dd className="font-medium text-[#23141D]">
                        {modalLinkedProduct.stock > 0
                          ? `In Store (${modalLinkedProduct.stock} Ready to Adopt)`
                          : 'Sold Archive · Adopted Out'}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#6E5863]">Recorded Timestamp</dt>
                    <dd className="text-[#4A3842] tabular-nums">
                      {modalState.record.adoptedAtLabel}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="pt-4 border-t border-[#E6D9D5] flex flex-col gap-2">
                {modalLinkedProduct && (
                  <button
                    type="button"
                    onClick={() => {
                      setModalState(null);
                      onOpenProduct(modalLinkedProduct);
                    }}
                    className="btn-shine w-full py-2.5 px-4 rounded-xl text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-[#E7C896]" />
                    <span>
                      {modalLinkedProduct.stock > 0
                        ? 'View & Adopt in Store'
                        : 'View Listing in Store Archive'}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setModalState(null);
                      onOpenCustomStudio();
                    }}
                    className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-medium transition-colors ${
                      modalLinkedProduct
                        ? 'border border-[#E6D9D5] bg-[#FAF7F5] text-[#23141D] hover:bg-[#F4ECE9]'
                        : 'btn-shine bg-[#5E2347] text-white hover:bg-[#471835]'
                    }`}
                  >
                    Commission Similar Sculpt
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalState(null)}
                    className="py-2.5 px-4 rounded-xl text-xs font-medium border border-[#E6D9D5] text-[#4A3842] hover:bg-[#FAF7F5] transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
