import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CollectionHub, GeoPoint } from '../types';
import {
  getCachedGpsCoordinates,
  isValidGeoPoint,
  rememberGpsCoordinates,
  resolveAddressCoordinates,
  type AddressLocationQuery,
  type ResolvedLocation,
} from '../utils/location';
import { getCollectionPointStatus } from '../utils/collectionPointStatus';

type Toast = (message: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;

export interface ProfileLocationQuery extends AddressLocationQuery {
  coordinates?: GeoPoint;
}

export type LocatedCollectionHub = CollectionHub & {
  coordinatesApproximate: boolean;
};

export function useResolvedLocation(
  query: ProfileLocationQuery,
  pushToast: Toast,
  requestGps = true,
): { location: ResolvedLocation | undefined; setCurrentLocation: (coordinates: GeoPoint) => void } {
  const { address, area, city, state, pinCode, coordinates } = query;
  const [location, setLocation] = useState<ResolvedLocation | undefined>(() => {
    const cachedGps = getCachedGpsCoordinates();
    if (cachedGps) return { coordinates: cachedGps, approximate: false };
    return isValidGeoPoint(coordinates) ? { coordinates, approximate: false } : undefined;
  });
  const manuallySelectedLocation = useRef(false);

  useEffect(() => {
    let active = true;
    manuallySelectedLocation.current = false;

    if (isValidGeoPoint(coordinates)) {
      setLocation({ coordinates, approximate: false });
      return () => {
        active = false;
      };
    }

    const cachedGps = getCachedGpsCoordinates();
    if (cachedGps) {
      setLocation({ coordinates: cachedGps, approximate: false });
      return () => {
        active = false;
      };
    }

    const hasAddress = [address, area, city, state, pinCode].some((part) => Boolean(part?.trim()));
    setLocation(undefined);
    if (hasAddress) {
      void resolveAddressCoordinates({ address, area, city, state, pinCode })
        .then((resolved) => {
          if (!active || manuallySelectedLocation.current) return;
          setLocation(resolved);
          if (!resolved) pushToast('Could not resolve your saved location for distance calculations.', 'warning');
        })
        .catch((error: unknown) => {
          if (!active || manuallySelectedLocation.current) return;
          pushToast(
            error instanceof Error ? `Could not resolve your saved location: ${error.message}` : 'Could not resolve your saved location.',
            'error',
          );
        });
    }

    if (requestGps && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        ({ coords: gps }) => {
          if (!active) return;
          const currentCoordinates = { lat: gps.latitude, lng: gps.longitude };
          rememberGpsCoordinates(currentCoordinates);
          manuallySelectedLocation.current = true;
          setLocation({ coordinates: currentCoordinates, approximate: false });
        },
        () => undefined,
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 15 * 60 * 1000 },
      );
    }

    return () => {
      active = false;
    };
  }, [address, area, city, coordinates, pinCode, pushToast, requestGps, state]);

  const setCurrentLocation = useCallback((currentCoordinates: GeoPoint) => {
    rememberGpsCoordinates(currentCoordinates);
    manuallySelectedLocation.current = true;
    setLocation({ coordinates: currentCoordinates, approximate: false });
  }, []);

  return { location, setCurrentLocation };
}

export function useLocatedCollectionHubs(
  hubs: CollectionHub[],
  pushToast: Toast,
): LocatedCollectionHub[] {
  const [resolvedLocations, setResolvedLocations] = useState<Record<string, ResolvedLocation>>({});
  const [now, setNow] = useState(() => new Date());
  const attemptedQueries = useRef(new Set<string>());

  useEffect(() => {
    const requests = hubs
      .filter((hub) => !isValidGeoPoint(hub.coordinates))
      .map((hub) => ({
        hub,
        query: {
          address: [hub.address, hub.city, hub.state, 'India'].filter(Boolean).join(', '),
          area: hub.area,
          city: hub.city,
          state: hub.state,
          pinCode: hub.pinCode,
        },
      }))
      .filter(({ hub, query }) => {
        const key = `${hub.id}:${Object.values(query).join('|').toLowerCase()}`;
        if (attemptedQueries.current.has(key)) return false;
        attemptedQueries.current.add(key);
        return true;
      });

    if (requests.length === 0) return;
    let active = true;
    void Promise.all(requests.map(async ({ hub, query }) => {
      try {
        return { id: hub.id, location: await resolveAddressCoordinates(query), error: undefined };
      } catch (error) {
        return { id: hub.id, location: undefined, error };
      }
    })).then((results) => {
      if (!active) return;
      const resolved: Record<string, ResolvedLocation> = {};
      const failed: string[] = [];
      for (const result of results) {
        if (result.location) resolved[result.id] = result.location;
        else {
          failed.push(result.id);
          if (result.error) console.error(`Could not resolve collection hub ${result.id}.`, result.error);
        }
      }
      setResolvedLocations((previous) => ({ ...previous, ...resolved }));
      if (failed.length > 0) {
        pushToast(`Could not resolve locations for ${failed.length} collection hub${failed.length === 1 ? '' : 's'}.`, 'warning');
      }
    });

    return () => {
      active = false;
    };
  }, [hubs, pushToast]);

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  return useMemo(
    () => hubs.map((hub) => {
      const resolved = isValidGeoPoint(hub.coordinates)
        ? { coordinates: hub.coordinates, approximate: false }
        : resolvedLocations[hub.id];
      return {
        ...hub,
        coordinates: resolved?.coordinates,
        coordinatesApproximate: resolved?.approximate ?? false,
        status: getCollectionPointStatus(hub.hours, now),
      };
    }),
    [hubs, now, resolvedLocations],
  );
}
