import React, { useMemo, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { WORLD_LOCALITIES, WorldLocality } from '../data/worldLocalities';

const STREET_SUFFIXES = ['Street', 'Avenue', 'Road', 'Lane', 'Boulevard', 'Drive', 'Close', 'Way'];

interface AddressAutocompleteInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
}

export const AddressAutocompleteInput: React.FC<AddressAutocompleteInputProps> = ({
  value,
  onChange,
  placeholder = 'Start typing street, city, or country...',
  required = false,
  className = '',
}) => {
  const [focused, setFocused] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const blurTimeout = useRef<number | null>(null);

  const suggestions = useMemo(() => {
    const raw = value.trim();
    if (raw.length === 0) return [];

    const parts = raw.split(',');
    const hasComma = parts.length > 1;
    const streetPrefix = hasComma ? parts.slice(0, -1).join(',').trim() : '';
    const lastToken = (parts[parts.length - 1] || '').trim().toLowerCase();

    const matchesLocality = (loc: WorldLocality, q: string) =>
      loc.city.toLowerCase().includes(q) ||
      loc.region.toLowerCase().includes(q) ||
      loc.country.toLowerCase().includes(q) ||
      loc.postalHint.toLowerCase().includes(q);

    const scoreLocality = (loc: WorldLocality, q: string) => {
      const c = loc.city.toLowerCase();
      const k = loc.country.toLowerCase();
      if (c.startsWith(q) || k.startsWith(q)) return 0;
      return 1;
    };

    // Case 1: User typed a comma ("14 Maple Rd, ...") -> suggest matching worldwide cities/countries after comma
    if (hasComma) {
      const pool = lastToken.length > 0
        ? WORLD_LOCALITIES.filter((loc) => matchesLocality(loc, lastToken)).sort(
            (a, b) => scoreLocality(a, lastToken) - scoreLocality(b, lastToken)
          )
        : WORLD_LOCALITIES;

      return pool.slice(0, 7).map((loc) => ({
        label: `${streetPrefix}, ${loc.city}, ${loc.region}, ${loc.country} ${loc.postalHint}`,
        sub: `${loc.city}, ${loc.country}`,
      }));
    }

    // Case 2: Match raw text or trailing word against all countries & cities worldwide
    const lowerRaw = raw.toLowerCase();
    const tokens = raw.split(/\s+/);
    const tail = tokens[tokens.length - 1].toLowerCase();

    const directHits = WORLD_LOCALITIES.filter(
      (loc) => matchesLocality(loc, lowerRaw) || (tail.length >= 2 && matchesLocality(loc, tail))
    )
      .sort((a, b) => scoreLocality(a, tail) - scoreLocality(b, tail))
      .slice(0, 7);

    if (directHits.length > 0) {
      const usePrefix = tokens.length > 1 && !matchesLocality(directHits[0], lowerRaw);
      const prefixBeforeTail = usePrefix ? `${tokens.slice(0, -1).join(' ')}, ` : '';
      return directHits.map((loc) => ({
        label: `${prefixBeforeTail}${loc.city}, ${loc.region}, ${loc.country} ${loc.postalHint}`,
        sub: `${loc.region}, ${loc.country}`,
      }));
    }

    // Case 3: Pure street number + street name (e.g. "221B Baker") -> offer street suffixes + comma
    if (/^\d+\w*\s+[a-zA-Z]{2,}$/.test(raw)) {
      return STREET_SUFFIXES.slice(0, 5).map((suffix) => ({
        label: `${raw} ${suffix}, `,
        sub: 'Choose city & country worldwide after comma',
      }));
    }

    // Case 4: User typed only a street number (e.g. "42") -> offer street starters
    if (/^\d+\w*$/.test(raw)) {
      return ['Oakwood Avenue, ', 'High Street, ', 'Maple Road, ', 'Victoria Lane, '].map((st) => ({
        label: `${raw} ${st}`,
        sub: 'Continue with street name or pick city & country',
      }));
    }

    return [];
  }, [value]);

  const showDropdown = focused && suggestions.length > 0;

  const pickSuggestion = (text: string) => {
    onChange(text);
    if (!text.endsWith(', ')) {
      setFocused(false);
    }
    setHighlightIndex(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pickSuggestion(suggestions[highlightIndex].label);
    } else if (e.key === 'Escape') {
      setFocused(false);
    }
  };

  return (
    <div className="relative w-full min-w-0">
      <div className="relative">
        <MapPin className="w-4 h-4 text-[#8C6D79] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          required={required}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setHighlightIndex(0);
          }}
          onFocus={() => {
            if (blurTimeout.current) window.clearTimeout(blurTimeout.current);
            setFocused(true);
          }}
          onBlur={() => {
            blurTimeout.current = window.setTimeout(() => setFocused(false), 160);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="street-address"
          className={`w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347] ${className}`}
        />
      </div>

      {showDropdown && (
        <ul
          role="listbox"
          className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-[#E6D9D5] rounded-xl shadow-lg overflow-hidden max-h-60 overflow-y-auto"
        >
          {suggestions.map((item, idx) => (
            <li key={`${item.label}-${idx}`}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  pickSuggestion(item.label);
                }}
                className={`w-full text-left px-3 py-2 text-xs transition-colors flex items-start gap-2 ${
                  idx === highlightIndex
                    ? 'bg-[#FAF3F5] text-[#23141D]'
                    : 'text-[#23141D] hover:bg-[#FAF7F5]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-[#B88B4A] shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium break-words leading-snug">{item.label}</p>
                  <p className="text-[11px] text-[#6E5863] break-words">{item.sub}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
