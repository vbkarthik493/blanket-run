import React, { useState } from 'react';
import { Plus, Minus, Crosshair, MapPin } from 'lucide-react';
import { CollectionHub, GeoPoint } from '../types';

function coordinatesQuery(coordinates?: GeoPoint): string | undefined {
  if (
    !coordinates ||
    !Number.isFinite(coordinates.lat) ||
    !Number.isFinite(coordinates.lng) ||
    coordinates.lat < -90 ||
    coordinates.lat > 90 ||
    coordinates.lng < -180 ||
    coordinates.lng > 180
  ) {
    return undefined;
  }
  return `${coordinates.lat},${coordinates.lng}`;
}

export const RealGoogleMap: React.FC<{
  selectedHubName: string;
  selectedHubAddress?: string;
  coordinates?: GeoPoint;
  heightClass?: string;
}> = ({ selectedHubName, selectedHubAddress, coordinates, heightClass = 'h-80' }) => {
  const placeCoordinates = coordinatesQuery(coordinates);
  const query = placeCoordinates
    ? placeCoordinates
    : encodeURIComponent(selectedHubAddress || selectedHubName || 'Rajahmundry, Andhra Pradesh');
  const zoom = placeCoordinates ? 15 : 14;

  return (
    <div className={`w-full ${heightClass} rounded-xl overflow-hidden border border-[#E5DDD5] bg-white`}>
      <iframe
        title="Google Map View"
        width="100%"
        height="100%"
        style={{ border: 0 }}
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
        src={`https://maps.google.com/maps?q=${query}&t=&z=${zoom}&ie=UTF8&iwloc=&output=embed`}
      />
    </div>
  );
};

export const RouteGoogleMap: React.FC<{
  origin: string;
  destination: string;
  originCoordinates?: GeoPoint;
  destinationCoordinates?: GeoPoint;
  heightClass?: string;
}> = ({ origin, destination, originCoordinates, destinationCoordinates, heightClass = 'h-48' }) => {
  const originValue = coordinatesQuery(originCoordinates) || encodeURIComponent(origin);
  const destinationValue =
    coordinatesQuery(destinationCoordinates) || encodeURIComponent(destination);
  const query = `https://maps.google.com/maps?saddr=${originValue}&daddr=${destinationValue}&output=embed`;

  return (
    <div className={`w-full ${heightClass} rounded-xl overflow-hidden border border-[#E5DDD5] bg-white`}>
      <iframe
        title="Google Maps pickup route"
        width="100%"
        height="100%"
        style={{ border: 0 }}
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
        src={query}
      />
    </div>
  );
};

export const HubVectorMap: React.FC<{
  hubs: CollectionHub[];
  selectedHubId?: string | null;
  onSelectHub?: (hub: CollectionHub) => void;
  heightClass?: string;
}> = ({ hubs, selectedHubId, onSelectHub, heightClass = 'h-72' }) => {
  const [zoom, setZoom] = useState(1);

  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-[#E5DDD5] bg-[#EAE6DC]`}>
      {/* Vector street map backdrop */}
      <div
        className="w-full h-full transition-transform duration-200 origin-center relative"
        style={{ transform: `scale(${zoom})` }}
      >
        <svg viewBox="0 0 400 300" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="400" height="300" fill="#ECE7DC" />
          {/* Parks */}
          <path d="M10 15 Q 70 10 85 75 Q 50 110 8 85 Z" fill="#D4E3C9" />
          <path d="M295 190 Q 360 180 390 230 L 390 290 L 285 280 Z" fill="#D4E3C9" />
          <rect x="195" y="20" width="58" height="42" rx="8" fill="#D8E5CE" />
          {/* River */}
          <path
            d="M0 190 Q 90 150 165 205 T 330 225 T 400 200 L 400 232 Q 320 255 155 232 Q 80 180 0 218 Z"
            fill="#C0D8EC"
          />
          {/* Secondary streets */}
          <path d="M0 60 L 400 100 M0 130 L 400 120 M0 255 L 400 270" stroke="#F8F5EF" strokeWidth="4" />
          <path d="M60 0 L 90 300 M165 0 L 145 300 M265 0 L 285 300 M340 0 L 330 300" stroke="#F8F5EF" strokeWidth="4" />
          {/* Arterial roads */}
          <path d="M-10 210 Q 120 130 240 135 T 410 75" fill="none" stroke="#F7D8A8" strokeWidth="8" />
          <path d="M120 -10 L 210 140 L 250 310" fill="none" stroke="#F7D8A8" strokeWidth="7" />
          <path d="M-10 210 Q 120 130 240 135 T 410 75" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="0" />
          <path d="M120 -10 L 210 140 L 250 310" fill="none" stroke="#FFFFFF" strokeWidth="2" />
        </svg>

        {/* Hub markers */}
        {hubs.map((hub) => {
          const isSelected = hub.id === selectedHubId;
          const isClosing = hub.status === 'Closing Soon';
          const isClosed = hub.status === 'Closed';
          const markerColor = isClosed
            ? 'bg-[#6B7280]'
            : isClosing
              ? 'bg-[#D97706]'
              : 'bg-[#16A34A]';
          return (
            <button
              key={hub.id}
              type="button"
              onClick={() => onSelectHub?.(hub)}
              style={{ left: `${hub.mapX}%`, top: `${hub.mapY}%` }}
              className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center group cursor-pointer focus:outline-none"
              title={`${hub.name} (${hub.city}) - ${hub.status}`}
            >
              <span
                className={`flex items-center justify-center rounded-full shadow-md transition-transform ${
                  isSelected ? 'scale-125' : 'group-hover:scale-110'
                } ${markerColor} text-white p-1.5 border-2 border-white`}
              >
                <MapPin className="w-3.5 h-3.5" />
              </span>
              <span
                className={`mt-1 px-2 py-0.5 rounded bg-white/95 text-[10px] font-semibold text-[#152033] shadow-sm border border-[#E5DDD5] whitespace-nowrap max-w-[125px] truncate ${
                  isSelected ? 'ring-1 ring-[#E85D2A]' : ''
                }`}
              >
                {hub.name.replace(' Drop-Off', '')}
              </span>
            </button>
          );
        })}
      </div>

      {/* Zoom controls */}
      <div className="absolute top-3 right-3 flex flex-col gap-1 z-10">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
          aria-label="Zoom in map"
          className="w-8 h-8 rounded-lg bg-white border border-[#EDE1D6] shadow-sm flex items-center justify-center text-[#152033] hover:bg-[#FFF0E8] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.9, Number((z - 0.15).toFixed(2))))}
          aria-label="Zoom out map"
          className="w-8 h-8 rounded-lg bg-white border border-[#EDE1D6] shadow-sm flex items-center justify-center text-[#152033] hover:bg-[#FFF0E8] cursor-pointer"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          aria-label="Reset map view"
          className="w-8 h-8 rounded-lg bg-white border border-[#EDE1D6] shadow-sm flex items-center justify-center text-[#152033] hover:bg-[#FFF0E8] cursor-pointer"
        >
          <Crosshair className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const RoutePreviewMap: React.FC<{
  fromLabel: string;
  toLabel: string;
  originCoordinates?: GeoPoint;
  destinationCoordinates?: GeoPoint;
  compact?: boolean;
  showTruck?: boolean;
  heightClass?: string;
}> = ({
  fromLabel,
  toLabel,
  originCoordinates,
  destinationCoordinates,
  compact = false,
  showTruck = true,
  heightClass = 'h-48',
}) => {
  const [zoom, setZoom] = useState(1);

  if (coordinatesQuery(originCoordinates) || coordinatesQuery(destinationCoordinates)) {
    return (
      <RouteGoogleMap
        origin={fromLabel}
        destination={toLabel}
        originCoordinates={originCoordinates}
        destinationCoordinates={destinationCoordinates}
        heightClass={heightClass}
      />
    );
  }

  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-[#E5DDD5] bg-[#ECE7DC]`}>
      <div
        className="w-full h-full transition-transform duration-200 origin-center relative"
        style={{ transform: `scale(${zoom})` }}
      >
        <svg viewBox="0 0 420 200" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="420" height="200" fill="#EFEBE3" />
          <path d="M20 0 Q 80 70 40 160 L 0 180 L 0 0 Z" fill="#D9E6CF" />
          <path d="M310 10 Q 375 35 420 15 L 420 110 Q 350 90 310 10 Z" fill="#D9E6CF" />
          <path
            d="M110 0 Q 175 75 190 135 T 240 200 L 210 200 Q 160 135 145 75 Q 115 25 82 0 Z"
            fill="#C7DCEE"
          />
          {/* Roads */}
          <path d="M0 110 L 420 75 M0 160 L 420 150 M75 0 L 110 200 M295 0 L 310 200" stroke="#FAF7F1" strokeWidth="4" />
          <path d="M0 48 L 420 135" stroke="#F8DCAC" strokeWidth="6" />
          <path d="M0 48 L 420 135" stroke="#FFFFFF" strokeWidth="2" />
          {/* Dashed route path */}
          <path
            d="M 78 135 C 145 125, 165 65, 235 82 C 285 95, 295 62, 342 56"
            fill="none"
            stroke="#9C6B4E"
            strokeWidth="2.8"
            strokeDasharray="6 5"
          />
          {/* Point A */}
          <circle cx="78" cy="135" r="10" fill="#E85D2A" stroke="#FFFFFF" strokeWidth="2.5" />
          <text x="78" y="139" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">A</text>
          {/* Point B */}
          <circle cx="342" cy="56" r="10" fill="#152033" stroke="#FFFFFF" strokeWidth="2.5" />
          <text x="342" y="60" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">B</text>
          {/* Truck midpoint */}
          {showTruck && (
            <g transform="translate(215, 65)">
              <circle cx="12" cy="12" r="13" fill="#FFF0E8" stroke="#E85D2A" strokeWidth="2" />
              <rect x="6" y="8" width="8" height="6" rx="1" fill="#E85D2A" />
              <path d="M14 10H17.5L19 12V14H14V10Z" fill="#E85D2A" />
              <circle cx="8.5" cy="15" r="1.4" fill="#152033" />
              <circle cx="16.5" cy="15" r="1.4" fill="#152033" />
            </g>
          )}
        </svg>

        <div className="absolute left-3 bottom-3 px-2 py-1 rounded-md bg-white/95 border border-[#E5DDD5] shadow-sm text-[11px] font-semibold text-[#152033] max-w-[44%] truncate">
          {fromLabel}
        </div>
        <div className="absolute right-3 top-3 px-2 py-1 rounded-md bg-white/95 border border-[#E5DDD5] shadow-sm text-[11px] font-semibold text-[#152033] max-w-[44%] truncate">
          {toLabel}
        </div>
      </div>

      {!compact && (
        <div className="absolute bottom-3 right-3 flex flex-col gap-1 z-10">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in route map"
            className="w-7 h-7 rounded-lg bg-white border border-[#EDE1D6] shadow-sm flex items-center justify-center text-[#152033] hover:bg-[#FFF0E8] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.95, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out route map"
            className="w-7 h-7 rounded-lg bg-white border border-[#EDE1D6] shadow-sm flex items-center justify-center text-[#152033] hover:bg-[#FFF0E8] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
