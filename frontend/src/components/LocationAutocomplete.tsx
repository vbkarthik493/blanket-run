import React, { useEffect, useId, useRef, useState } from 'react';

export interface LocationPlace {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: Record<string, unknown>;
}

interface LocationAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (place: LocationPlace) => void;
  placeholder: string;
  className?: string;
  required?: boolean;
}

interface PlaceSuggestion extends LocationPlace {
  locality: string;
  country: string;
}

function textProperty(properties: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = properties[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function formatFeature(feature: PhotonFeature): PlaceSuggestion | null {
  const coordinates = feature.geometry?.coordinates;
  const properties = feature.properties;
  if (
    !coordinates ||
    coordinates.length < 2 ||
    !Number.isFinite(coordinates[0]) ||
    !Number.isFinite(coordinates[1]) ||
    !properties
  ) {
    return null;
  }

  const name = textProperty(properties, 'name', 'street', 'locality', 'city') || 'Selected place';
  const street = [
    textProperty(properties, 'housenumber'),
    textProperty(properties, 'street'),
  ].filter(Boolean).join(' ');
  const locality = textProperty(properties, 'city', 'locality', 'district', 'county');
  const state = textProperty(properties, 'state');
  const country = textProperty(properties, 'country');
  const postcode = textProperty(properties, 'postcode');
  const parts = [name, street, postcode, locality, state, country].filter(Boolean);
  const address = parts.filter((part, index) =>
    parts.findIndex((candidate) => candidate.toLowerCase() === part.toLowerCase()) === index
  ).join(', ');

  return {
    name,
    address,
    lat: coordinates[1],
    lng: coordinates[0],
    locality: [locality, state].filter(Boolean).join(', '),
    country,
  };
}

export const LocationAutocomplete: React.FC<LocationAutocompleteProps> = ({
  value,
  onChange,
  onSelect,
  placeholder,
  className,
  required = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const skipSearchRef = useRef(false);
  const listboxId = useId();
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return;
    }

    const query = value.trim();
    if (query.length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      setIsLoading(false);
      setFetchError('');
      return;
    }

    setSuggestions([]);
    setIsOpen(false);
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setFetchError('');
      try {
        const response = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6`,
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error(`Place search failed (${response.status}).`);

        const result = await response.json() as { features?: PhotonFeature[] };
        const places = (result.features ?? [])
          .map(formatFeature)
          .filter((place): place is PlaceSuggestion => place !== null);
        setSuggestions(places);
        setActiveIndex(-1);
        setIsOpen(places.length > 0);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        setSuggestions([]);
        setFetchError('Place suggestions are temporarily unavailable.');
        setIsOpen(true);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const selectSuggestion = (place: PlaceSuggestion) => {
    skipSearchRef.current = true;
    onChange(place.address);
    onSelect({ name: place.name, address: place.address, lat: place.lat, lng: place.lng });
    setSuggestions([]);
    setActiveIndex(-1);
    setIsOpen(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!suggestions.length) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
    } else if (event.key === 'Enter' && isOpen) {
      event.preventDefault();
      const place = suggestions[activeIndex >= 0 ? activeIndex : 0];
      if (place) selectSuggestion(place);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <input
        type="text"
        value={value}
        onChange={(event) => {
          skipSearchRef.current = false;
          onChange(event.target.value);
          setIsOpen(true);
        }}
        onFocus={() => {
          if (suggestions.length || fetchError) setIsOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen && suggestions.length > 0}
        aria-controls={listboxId}
        className={className}
      />
      {isOpen && (suggestions.length > 0 || isLoading || fetchError) && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-lg border border-[#E5DDD5] bg-white py-1 shadow-xl"
        >
          {suggestions.map((place, index) => (
            <li key={`${place.lat},${place.lng}`} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectSuggestion(place)}
                className={`w-full px-3.5 py-2.5 text-left transition-colors ${
                  index === activeIndex ? 'bg-[#FFF0E8]' : 'hover:bg-[#FFF7F0]'
                }`}
              >
                <span className="block truncate text-[13px] font-semibold text-[#152033]">{place.name}</span>
                <span className="mt-0.5 block truncate text-[11.5px] text-[#6B7280]">
                  {[place.locality, place.country].filter(Boolean).join(' · ') || place.address}
                </span>
              </button>
            </li>
          ))}
          {isLoading && <li className="px-3.5 py-2 text-[12px] text-[#6B7280]">Searching places…</li>}
          {fetchError && <li role="status" className="px-3.5 py-2 text-[12px] text-red-600">{fetchError}</li>}
        </ul>
      )}
    </div>
  );
};
