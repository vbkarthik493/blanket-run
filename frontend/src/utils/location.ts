import type { GeoPoint } from '../types';

const EARTH_RADIUS_KM = 6371;
const geocodeCache = new Map<string, Promise<GeoPoint | undefined>>();
let nominatimQueue: Promise<void> = Promise.resolve();
let lastNominatimRequestAt = 0;
let cachedGpsCoordinates: { coordinates: GeoPoint; capturedAt: number } | undefined;

export interface AddressLocationQuery {
  address?: string;
  area?: string;
  city?: string;
  state?: string;
  pinCode?: string;
}

export interface ResolvedLocation {
  coordinates: GeoPoint;
  approximate: boolean;
}

const CITY_COORDINATES: Record<string, GeoPoint> = {
  tuni: { lat: 17.359, lng: 82.546 },
  payakaraopeta: { lat: 17.401, lng: 82.565 },
  payakaraopetaandhra: { lat: 17.401, lng: 82.565 },
  rajahmundry: { lat: 17.0005, lng: 81.804 },
  rajamahendravaram: { lat: 17.0005, lng: 81.804 },
  kakinada: { lat: 16.9891, lng: 82.2475 },
  vijayawada: { lat: 16.5062, lng: 80.648 },
};

const PIN_CODE_COORDINATES: Record<string, GeoPoint> = {
  '531126': { lat: 17.401, lng: 82.565 },
  '533001': { lat: 16.9891, lng: 82.2475 },
  '533101': { lat: 17.0005, lng: 81.804 },
  '533401': { lat: 17.359, lng: 82.546 },
  '520001': { lat: 16.5062, lng: 80.648 },
};

export function isValidGeoPoint(point: GeoPoint | undefined): point is GeoPoint {
  return Boolean(
    point &&
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lng) &&
    point.lat >= -90 &&
    point.lat <= 90 &&
    point.lng >= -180 &&
    point.lng <= 180,
  );
}

export function rememberGpsCoordinates(coordinates: GeoPoint): void {
  if (isValidGeoPoint(coordinates)) {
    cachedGpsCoordinates = { coordinates, capturedAt: Date.now() };
  }
}

export function getCachedGpsCoordinates(maxAgeMs = 15 * 60 * 1000): GeoPoint | undefined {
  if (!cachedGpsCoordinates || Date.now() - cachedGpsCoordinates.capturedAt > maxAgeMs) {
    return undefined;
  }
  return cachedGpsCoordinates.coordinates;
}

function toGeoPoint(lat: number, lng: number): GeoPoint | undefined {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return undefined;
  }
  return { lat, lng };
}

async function geocodeWithGoogle(address: string, apiKey: string): Promise<GeoPoint | undefined> {
  const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
  url.searchParams.set('address', address);
  url.searchParams.set('key', apiKey);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Google geocoding failed (${response.status}).`);

  const result = await response.json() as {
    status?: string;
    error_message?: string;
    results?: Array<{ geometry?: { location?: { lat?: number; lng?: number } } }>;
  };
  if (result.status === 'ZERO_RESULTS') return undefined;
  if (result.status !== 'OK') {
    throw new Error(result.error_message || `Google geocoding failed (${result.status || 'unknown error'}).`);
  }

  const location = result.results?.[0]?.geometry?.location;
  return location ? toGeoPoint(Number(location.lat), Number(location.lng)) : undefined;
}

function geocodeWithNominatim(address: string): Promise<GeoPoint | undefined> {
  const request = nominatimQueue.then(async () => {
    const waitMs = Math.max(0, 1000 - (Date.now() - lastNominatimRequestAt));
    if (waitMs > 0) await new Promise((resolve) => window.setTimeout(resolve, waitMs));
    lastNominatimRequestAt = Date.now();

    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', '1');
    url.searchParams.set('q', address);
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`OpenStreetMap geocoding failed (${response.status}).`);

    const results = await response.json() as Array<{ lat?: string; lon?: string }>;
    const first = results[0];
    return first ? toGeoPoint(Number(first.lat), Number(first.lon)) : undefined;
  });
  nominatimQueue = request.then(() => undefined, () => undefined);
  return request;
}

export function geocodeAddress(address: string): Promise<GeoPoint | undefined> {
  const query = address.trim().replace(/\s+/g, ' ');
  if (!query) return Promise.resolve(undefined);

  const cacheKey = query.toLowerCase();
  const cached = geocodeCache.get(cacheKey);
  if (cached) return cached;

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const request = apiKey
    ? geocodeWithGoogle(query, apiKey)
    : geocodeWithNominatim(query);
  geocodeCache.set(cacheKey, request);
  void request.catch(() => geocodeCache.delete(cacheKey));
  return request;
}

export async function resolveAddressCoordinates(
  location: AddressLocationQuery,
): Promise<ResolvedLocation | undefined> {
  const normalize = (value: string | undefined) => value?.trim().replace(/\s+/g, ' ') ?? '';
  const address = normalize(location.address);
  const area = normalize(location.area);
  const city = normalize(location.city);
  const state = normalize(location.state);
  const pinCode = normalize(location.pinCode);
  const localityQuery = [area, city, state, pinCode, 'India'].filter(Boolean).join(', ');
  const cityQuery = [city, state, 'India'].filter(Boolean).join(', ');
  const postalQuery = pinCode ? `${pinCode}, India` : '';
  const candidates = [
    { query: address, approximate: false },
    { query: localityQuery, approximate: true },
    { query: cityQuery, approximate: true },
    { query: postalQuery, approximate: true },
  ].filter((candidate, index, all) =>
    candidate.query &&
    all.findIndex((other) => other.query.toLowerCase() === candidate.query.toLowerCase()) === index
  );

  let lastError: unknown;
  for (const candidate of candidates) {
    try {
      const coordinates = await geocodeAddress(candidate.query);
      if (coordinates) return { coordinates, approximate: candidate.approximate };
    } catch (error) {
      lastError = error;
    }
  }

  const normalizedPinCode = pinCode.replace(/\D/g, '');
  const normalizedCity = city.toLowerCase().replace(/[^a-z]/g, '');
  const cityFallback = Object.entries(CITY_COORDINATES)
    .find(([name]) => normalizedCity.startsWith(name))?.[1];
  const fallbackCoordinates =
    PIN_CODE_COORDINATES[normalizedPinCode] ||
    cityFallback;

  if (fallbackCoordinates) {
    return { coordinates: fallbackCoordinates, approximate: true };
  }
  if (lastError) throw lastError;
  return undefined;
}

export function distanceInKm(from: GeoPoint, to: GeoPoint): number {
  const radians = (degrees: number) => degrees * (Math.PI / 180);
  const latitudeDelta = radians(to.lat - from.lat);
  const longitudeDelta = radians(to.lng - from.lng);
  const fromLatitude = radians(from.lat);
  const toLatitude = radians(to.lat);

  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(fromLatitude) * Math.cos(toLatitude) * Math.sin(longitudeDelta / 2) ** 2;
  const boundedHaversine = Math.min(1, Math.max(0, haversine));
  return EARTH_RADIUS_KM * 2 * Math.atan2(
    Math.sqrt(boundedHaversine),
    Math.sqrt(1 - boundedHaversine),
  );
}
