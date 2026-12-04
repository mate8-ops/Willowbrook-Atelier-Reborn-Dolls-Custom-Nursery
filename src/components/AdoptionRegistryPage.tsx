import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Calendar,
  Clock,
  Globe2,
  Search,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AdoptionRecord } from '../types';
import { ResilientImage } from './ResilientImage';

interface AdoptionRegistryPageProps {
  records: AdoptionRecord[];
  onBack: () => void;
  onExploreStore: () => void;
  onOpenCustomStudio: () => void;
}

const EASE_CALM: [number, number, number, number] = [0.16, 1, 0.3, 1];

const CATEGORY_FILTERS = [
  'All Adoptions',
  'Full-Body Silicone',
  'Toddler Dolls',
  'Newborn & Infant',
  'Limited Editions',
  'Custom Commission',
] as const;

export const AdoptionRegistryPage: React.FC<AdoptionRegistryPageProps> = ({
  records,
  onBack,
  onExploreStore,
  onOpenCustomStudio,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All Adoptions');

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
      if (categoryFilter !== 'All Adoptions' && rec.category !== categoryFilter) {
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
  }, [sortedRecords, searchQuery, categoryFilter]);

  const uniqueCountriesCount = useMemo(() => {
    return new Set(records.map((r) => r.country).filter(Boolean)).size;
  }, [records]);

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
              Browse Available Dolls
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
                Signed Provenance &amp; Nursery Ledger
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#23141D] leading-tight">
                Adopted Dolls History &amp; Registry
              </h1>
              <p className="text-sm sm:text-base text-[#4A3842] leading-relaxed">
                A timestamped archive of finished reborn newborns, silicone babies, toddlers, and
                bespoke studio commissions welcomed into collector nurseries around the world.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
              <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl px-4 py-3 text-center">
                <p className="font-display text-2xl font-semibold text-[#5E2347] tabular-nums">
                  {records.length}
                </p>
                <p className="text-[11px] text-[#6E5863]">Logged Adoptions</p>
              </div>
              <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl px-4 py-3 text-center">
                <p className="font-display text-2xl font-semibold text-[#5E2347] tabular-nums">
                  {uniqueCountriesCount}
                </p>
                <p className="text-[11px] text-[#6E5863]">Countries</p>
              </div>
              <div className="bg-[#FAF7F5] border border-[#E6D9D5] rounded-xl px-4 py-3 text-center">
                <p className="font-display text-2xl font-semibold text-[#5E2347] tabular-nums">
                  100%
                </p>
                <p className="text-[11px] text-[#6E5863]">COA Signed</p>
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
                  <div className="relative h-60 bg-[#F4ECE9] overflow-hidden">
                    <ResilientImage
                      src={rec.image}
                      alt={rec.dollTitle}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-xs border border-[#E6D9D5] text-[10px] font-mono font-semibold text-[#5E2347] inline-flex items-center gap-1">
                      <Award className="w-3 h-3 text-[#B88B4A]" />
                      {rec.coaNumber}
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 px-3 py-1.5 rounded-lg bg-[#23141D]/80 backdrop-blur-xs text-white text-[11px] flex items-center justify-between gap-2">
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

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-medium uppercase tracking-wider text-[#9E7334]">
                          {rec.category}
                        </span>
                        <span className="text-[#6E5863]">{rec.editionType}</span>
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

                    <div className="pt-3 border-t border-[#E6D9D5] space-y-1.5 text-[11px] text-[#5A4651]">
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
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
};
