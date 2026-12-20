import type { AvailablePickup, GeoPoint } from '../types';
import type { LocatedCollectionHub } from '../hooks/useLocationData';
import { distanceInKm, isValidGeoPoint } from './location';

export interface NearbyPickup {
  pickup: AvailablePickup;
  distanceKm: number;
  approximate: boolean;
}

function normalizeLocation(value: string): string {
  return value.toLowerCase().replace(/drop[- ]?off/g, '').replace(/[^a-z0-9]/g, '');
}

function findPickupHub(pickup: AvailablePickup, hubs: LocatedCollectionHub[]): LocatedCollectionHub | undefined {
  const pickupName = normalizeLocation(pickup.hubName);
  const pickupCity = normalizeLocation(pickup.hubCity);
  return hubs.find((hub) => normalizeLocation(hub.name) === pickupName)
    ?? hubs.find((hub) => normalizeLocation(hub.name).includes(pickupName) || pickupName.includes(normalizeLocation(hub.name)))
    ?? hubs.find((hub) => normalizeLocation(hub.city) === pickupCity);
}

export function getNearbyPickups(
  pickups: AvailablePickup[],
  hubs: LocatedCollectionHub[],
  origin: GeoPoint | undefined,
  maxDistanceKm = 100,
): NearbyPickup[] {
  if (!isValidGeoPoint(origin)) return [];

  return pickups
    .flatMap((pickup) => {
      const hub = findPickupHub(pickup, hubs);
      const hubNameMatches = Boolean(hub && (
        normalizeLocation(hub.name) === normalizeLocation(pickup.hubName)
        || normalizeLocation(hub.name).includes(normalizeLocation(pickup.hubName))
        || normalizeLocation(pickup.hubName).includes(normalizeLocation(hub.name))
      ));
      const coordinates = isValidGeoPoint(pickup.hubCoordinates)
        ? pickup.hubCoordinates
        : hub?.coordinates;
      if (!isValidGeoPoint(coordinates)) return [];

      const distanceKm = distanceInKm(origin, coordinates);
      if (distanceKm > maxDistanceKm) return [];
      return [{
        pickup: { ...pickup, hubCoordinates: coordinates },
        distanceKm,
        approximate: !isValidGeoPoint(pickup.hubCoordinates)
          && (hub?.coordinatesApproximate === true || !hubNameMatches),
      }];
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
