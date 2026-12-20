import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ClipboardList,
  Clock,
  MapPin,
  Navigation,
  Package,
  Plus,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { CollectionHub, CollectionPointStatus, GeoPoint } from '../../types';
import { StatusLabel, WinterAtmosphere, toneForStatus } from '../../components/Brand';
import { RealGoogleMap, RoutePreviewMap } from '../../components/StylizedMap';
import { Modal } from '../../components/Modal';
import { LocationAutocomplete, LocationPlace } from '../../components/LocationAutocomplete';
import { CurrentLocationButton } from '../../components/CurrentLocationButton';
import {
  distanceInKm,
  getCachedGpsCoordinates,
  isValidGeoPoint,
  rememberGpsCoordinates,
  resolveAddressCoordinates,
  type ResolvedLocation,
} from '../../utils/location';
import { getCollectionPointStatus } from '../../utils/collectionPointStatus';

function joinAddressParts(...parts: Array<string | undefined>): string {
  const seen = new Set<string>();
  return parts
    .map((part) => part?.trim() ?? '')
    .filter((part) => {
      const normalized = part.toLowerCase();
      if (!normalized || seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    })
    .join(', ');
}

function inferLocality(address: string, city: string): string {
  const cityName = city.trim().toLowerCase();
  if (!cityName) return '';
  const parts = address.split(',').map((part) => part.trim()).filter(Boolean);
  const cityIndex = parts.findIndex((part) => part.toLowerCase() === cityName);
  if (cityIndex <= 0) return '';

  const locality = parts[cityIndex - 1];
  if (/^near\b/i.test(locality) && cityIndex > 1) {
    return parts[cityIndex - 2];
  }
  return /^\d/.test(locality) ? '' : locality;
}

export const DonorCollectionPoints: React.FC = () => {
  const { hubs, donorProfile, addCollectionPoint, setSelectedDonateHubId, setView, openDirections, pushToast } = useApp();

  const [query, setQuery] = useState('');
  const [searchCoordinates, setSearchCoordinates] = useState<GeoPoint | undefined>();
  const [userLocation, setUserLocation] = useState<ResolvedLocation | undefined>(() => {
    const cachedGps = getCachedGpsCoordinates();
    if (cachedGps) return { coordinates: cachedGps, approximate: false };
    return isValidGeoPoint(donorProfile.locationCoordinates)
      ? { coordinates: donorProfile.locationCoordinates, approximate: false }
      : undefined;
  });
  const userCoordinates = userLocation?.coordinates;
  const [geocodedHubCoordinates, setGeocodedHubCoordinates] = useState<Record<string, ResolvedLocation>>({});
  const [isResolvingProfileLocation, setIsResolvingProfileLocation] = useState(false);
  const [isResolvingHubs, setIsResolvingHubs] = useState(false);
  const [isRequestingLocation, setIsRequestingLocation] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [cityFilter, setCityFilter] = useState('All Cities');
  const [selectedHub, setSelectedHub] = useState<CollectionHub | null>(null);
  const [directionsHub, setDirectionsHub] = useState<CollectionHub | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const manuallySelectedLocation = useRef(false);
  const attemptedHubQueries = useRef(new Set<string>());

  // Add hub form state
  const [hubName, setHubName] = useState('');
  const [hubAddress, setHubAddress] = useState('');
  const [hubCoordinates, setHubCoordinates] = useState<GeoPoint | undefined>();
  const [hubCity, setHubCity] = useState('Rajahmundry');
  const [hubHours, setHubHours] = useState('8:00 AM – 8:00 PM');
  const [hubPhone, setHubPhone] = useState('+91 98765 43210');
  const [accepted, setAccepted] = useState<('Blankets' | 'Jackets' | 'Sleeping Bags')[]>([
    'Blankets',
    'Jackets',
  ]);
  const [hubNotes, setHubNotes] = useState('');

  const profileAddress = useMemo(
    () => joinAddressParts(
      donorProfile.fullAddress,
      donorProfile.area,
      donorProfile.city,
      donorProfile.state,
      donorProfile.pinCode,
      'India',
    ),
    [
      donorProfile.fullAddress,
      donorProfile.area,
      donorProfile.city,
      donorProfile.state,
      donorProfile.pinCode,
    ],
  );

  useEffect(() => {
    let active = true;
    manuallySelectedLocation.current = false;

    if (isValidGeoPoint(donorProfile.locationCoordinates)) {
      setUserLocation({ coordinates: donorProfile.locationCoordinates, approximate: false });
      setIsResolvingProfileLocation(false);
      return () => {
        active = false;
      };
    }

    const cachedGps = getCachedGpsCoordinates();
    if (cachedGps) {
      setUserLocation({ coordinates: cachedGps, approximate: false });
      setIsResolvingProfileLocation(false);
      return () => {
        active = false;
      };
    }

    const hasProfileLocation = Boolean(
      donorProfile.fullAddress ||
      donorProfile.area ||
      donorProfile.city ||
      donorProfile.state ||
      donorProfile.pinCode,
    );
    if (!hasProfileLocation) {
      setUserLocation(undefined);
      setIsResolvingProfileLocation(false);
      return () => {
        active = false;
      };
    }

    setUserLocation(undefined);
    setIsResolvingProfileLocation(true);
    void resolveAddressCoordinates({
      address: donorProfile.fullAddress,
      area: donorProfile.area || inferLocality(donorProfile.fullAddress, donorProfile.city),
      city: donorProfile.city,
      state: donorProfile.state,
      pinCode: donorProfile.pinCode,
    })
      .then((location) => {
        if (!active || manuallySelectedLocation.current) return;
        setUserLocation(location);
        if (!location) {
          pushToast('Could not find coordinates for your saved profile address.', 'warning');
        }
      })
      .catch((error: unknown) => {
        if (!active || manuallySelectedLocation.current) return;
        pushToast(
          error instanceof Error ? `Could not locate your profile address: ${error.message}` : 'Could not locate your profile address.',
          'error',
        );
      })
      .finally(() => {
        if (active) setIsResolvingProfileLocation(false);
      });

    return () => {
      active = false;
    };
  }, [
    donorProfile.area,
    donorProfile.city,
    donorProfile.fullAddress,
    donorProfile.locationCoordinates,
    donorProfile.pinCode,
    donorProfile.state,
    pushToast,
  ]);

  useEffect(() => {
    if (isValidGeoPoint(donorProfile.locationCoordinates)) return;
    const cachedGps = getCachedGpsCoordinates();
    if (cachedGps) {
      setUserLocation({ coordinates: cachedGps, approximate: false });
      return;
    }
    if (!navigator.geolocation) return;

    let active = true;
    setIsRequestingLocation(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!active) return;
        const coordinates = { lat: coords.latitude, lng: coords.longitude };
        rememberGpsCoordinates(coordinates);
        manuallySelectedLocation.current = true;
        setUserLocation({ coordinates, approximate: false });
        setIsRequestingLocation(false);
      },
      () => {
        if (active) setIsRequestingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 15 * 60 * 1000 },
    );
    return () => {
      active = false;
    };
  }, [donorProfile.locationCoordinates]);

  useEffect(() => {
    const intervalId = window.setInterval(() => setCurrentTime(new Date()), 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const unresolvedHubs = hubs.filter((hub) => !isValidGeoPoint(hub.coordinates));
    const requests = unresolvedHubs
      .map((hub) => ({
        hub,
        location: {
          address: hub.address,
          area: hub.area || inferLocality(hub.address, hub.city),
          city: hub.city,
          state: hub.state,
          pinCode: hub.pinCode,
        },
      }))
      .filter(({ hub, location }) => {
        const key = `${hub.id}:${Object.values(location).join('|').toLowerCase()}`;
        if ((!hub.address && !hub.city && !hub.pinCode) || attemptedHubQueries.current.has(key)) return false;
        attemptedHubQueries.current.add(key);
        return true;
      });

    if (requests.length === 0) return;

    let active = true;
    setIsResolvingHubs(true);
    void Promise.all(requests.map(async ({ hub, location }) => {
      try {
        const resolved = await resolveAddressCoordinates(location);
        return { id: hub.id, resolved, error: undefined };
      } catch (error) {
        return { id: hub.id, resolved: undefined, error };
      }
    })).then((results) => {
      if (!active) return;
      const resolved: Record<string, ResolvedLocation> = {};
      const failed: string[] = [];
      for (const result of results) {
        if (result.resolved && isValidGeoPoint(result.resolved.coordinates)) {
          resolved[result.id] = result.resolved;
        } else {
          failed.push(result.id);
          if (result.error) console.error(`Could not geocode collection point ${result.id}.`, result.error);
        }
      }
      setGeocodedHubCoordinates((previous) => ({ ...previous, ...resolved }));
      if (failed.length > 0) {
        pushToast(
          `Could not locate ${failed.length} collection point${failed.length === 1 ? '' : 's'}; distance will be unavailable for them.`,
          'warning',
        );
      }
    }).finally(() => {
      if (active) setIsResolvingHubs(false);
    });

    return () => {
      active = false;
    };
  }, [hubs, pushToast]);

  const locatedHubs = useMemo(
    () => hubs.map((hub) => {
      const location = isValidGeoPoint(hub.coordinates)
        ? { coordinates: hub.coordinates, approximate: false }
        : geocodedHubCoordinates[hub.id];
      return {
        ...hub,
        coordinates: location?.coordinates,
        coordinatesApproximate: location?.approximate ?? false,
        status: getCollectionPointStatus(hub.hours, currentTime),
      };
    }),
    [currentTime, geocodedHubCoordinates, hubs],
  );

  const cities = useMemo(() => {
    const unique = Array.from(new Set(locatedHubs.map((h) => h.city)));
    return ['All Cities', ...unique];
  }, [locatedHubs]);

  const filteredHubs = useMemo(() => {
    return locatedHubs.filter((h) => {
      const matchCity = cityFilter === 'All Cities' || h.city === cityFilter;
      const q = query.trim().toLowerCase();
      const locationTerms = q.split(',').map((term) => term.trim()).filter(Boolean);
      const matchQuery =
        !q ||
        h.name.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.address.toLowerCase().includes(q) ||
        locationTerms.some((term) =>
          h.name.toLowerCase().includes(term) ||
          h.city.toLowerCase().includes(term) ||
          h.address.toLowerCase().includes(term)
        );
      return matchCity && matchQuery;
    });
  }, [locatedHubs, query, cityFilter]);

  const displayedHubs = useMemo(() => {
    if (!userCoordinates) return filteredHubs;
    return [...filteredHubs].sort((a, b) => {
      const aDistance = a.coordinates ? distanceInKm(userCoordinates, a.coordinates) : Number.POSITIVE_INFINITY;
      const bDistance = b.coordinates ? distanceInKm(userCoordinates, b.coordinates) : Number.POSITIVE_INFINITY;
      if (aDistance === bDistance) return 0;
      return aDistance - bDistance;
    });
  }, [filteredHubs, userCoordinates]);

  useEffect(() => {
    if (displayedHubs.length === 0) {
      setSelectedHub(null);
      return;
    }
    const refreshedSelectedHub = displayedHubs.find((hub) => hub.id === selectedHub?.id);
    if (!refreshedSelectedHub) {
      setSelectedHub(displayedHubs[0]);
    } else if (refreshedSelectedHub !== selectedHub) {
      setSelectedHub(refreshedSelectedHub);
    }
  }, [displayedHubs, selectedHub]);

  const toggleAccepted = (item: 'Blankets' | 'Jackets' | 'Sleeping Bags') => {
    setAccepted((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleAddHub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hubName.trim() || !hubAddress.trim()) return;
    addCollectionPoint({
      name: hubName.trim(),
      address: hubAddress.trim(),
      coordinates: hubCoordinates,
      city: hubCity.trim() || 'Rajahmundry',
      hours: hubHours.trim() || '8:00 AM – 8:00 PM',
      phone: hubPhone.trim(),
      acceptedItems: accepted,
      notes: hubNotes.trim(),
    });
    setHubName('');
    setHubAddress('');
    setHubCoordinates(undefined);
    setHubNotes('');
    setAddModalOpen(false);
  };

  const handleLocationError = async (message: string) => {
    pushToast(message, 'warning');
    manuallySelectedLocation.current = true;

    if (isValidGeoPoint(donorProfile.locationCoordinates)) {
      setUserLocation({ coordinates: donorProfile.locationCoordinates, approximate: false });
      setSearchCoordinates(undefined);
      pushToast('Using the location saved in your profile.', 'info');
      return;
    }

    if (![
      donorProfile.fullAddress,
      donorProfile.area,
      donorProfile.city,
      donorProfile.state,
      donorProfile.pinCode,
    ].some((part) => part.trim())) {
      pushToast('Add your full address in Profile Settings to calculate nearby distances.', 'error');
      return;
    }

    setIsResolvingProfileLocation(true);
    try {
      const location = await resolveAddressCoordinates({
        address: donorProfile.fullAddress,
        area: donorProfile.area || inferLocality(donorProfile.fullAddress, donorProfile.city),
        city: donorProfile.city,
        state: donorProfile.state,
        pinCode: donorProfile.pinCode,
      });
      if (!location) {
        pushToast('Could not find coordinates for your saved profile address.', 'error');
        return;
      }
      setUserLocation(location);
      setSearchCoordinates(undefined);
      pushToast('Using your saved profile address to calculate distances.', 'info');
    } catch (error) {
      pushToast(
        error instanceof Error ? `Could not locate your saved address: ${error.message}` : 'Could not locate your saved address.',
        'error',
      );
    } finally {
      setIsResolvingProfileLocation(false);
    }
  };

  const directionsDistance = directionsHub && userCoordinates && isValidGeoPoint(directionsHub.coordinates)
    ? `${userLocation?.approximate ? '~' : ''}${distanceInKm(userCoordinates, directionsHub.coordinates).toFixed(1)} km${userLocation?.approximate ? ' (approx.)' : ''}`
    : undefined;
  const statusCounts = useMemo(
    () => displayedHubs.reduce<Record<CollectionPointStatus, number>>((counts, hub) => {
      counts[hub.status] += 1;
      return counts;
    }, { 'Open Now': 0, 'Closing Soon': 0, Closed: 0 }),
    [displayedHubs],
  );

  return (
    <WinterAtmosphere>
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8">
        {/* Header + Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#152033] tracking-tight">
              Collection Points
            </h1>
            <p className="text-[14px] text-[#4A5568] mt-1">
              Find nearby drop-off hubs to donate your blankets and winter jackets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-initial sm:w-72">
              <div className="relative min-w-0 flex-1">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <LocationAutocomplete
                  value={query}
                  onChange={(value) => {
                    setQuery(value);
                    setSearchCoordinates(undefined);
                  }}
                  onSelect={(place) => {
                    const coordinates = { lat: place.lat, lng: place.lng };
                    setSearchCoordinates(coordinates);
                    setUserLocation({ coordinates, approximate: false });
                    manuallySelectedLocation.current = true;
                  }}
                  placeholder="Search by city, area, or hub name..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E2D6CB] bg-white text-[13px] text-[#152033] placeholder:text-[#9CA3AF] focus:border-[#E85D2A] focus:outline-none"
                />
              </div>
              <CurrentLocationButton
                onLocate={(coordinates) => {
                  rememberGpsCoordinates(coordinates);
                  setSearchCoordinates(coordinates);
                  setUserLocation({ coordinates, approximate: false });
                  manuallySelectedLocation.current = true;
                  pushToast('Current location found. Showing the nearest collection points.');
                }}
                onError={(message) => {
                  void handleLocationError(message);
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[13px] font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Collection Point
            </button>

            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#E2D6CB] bg-white text-[13px] font-medium text-[#152033] focus:border-[#E85D2A] focus:outline-none cursor-pointer"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {userCoordinates && (
              <span className="text-[12px] font-medium text-[#4A5568] whitespace-nowrap">
                Sorted nearest first
              </span>
            )}
          </div>
        </div>

        {/* Main split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left hub list */}
          <div className="lg:col-span-7">
            <p className="text-[12px] text-[#6B7280] text-right mb-2 tabular-nums">
              Showing {displayedHubs.length} hub{displayedHubs.length === 1 ? '' : 's'} available
            </p>
            <div className="space-y-3.5 max-h-[620px] overflow-y-auto warm-scroll pr-1.5">
              {displayedHubs.length === 0 ? (
                <div className="br-card p-10 text-center">
                  <p className="text-sm font-semibold text-[#152033]">No matching hubs found</p>
                  <p className="text-xs text-[#6B7280] mt-1">
                    Try adjusting your search or register a new drop-off point.
                  </p>
                </div>
              ) : (
                displayedHubs.map((hub) => {
                  const isSelected = selectedHub?.id === hub.id;
                  const isApproximate = Boolean(userLocation?.approximate || hub.coordinatesApproximate);
                  const distance = userCoordinates && isValidGeoPoint(hub.coordinates)
                    ? `${isApproximate ? '~' : ''}${distanceInKm(userCoordinates, hub.coordinates).toFixed(1)} km away${isApproximate ? ' (approx.)' : ''}`
                    : isRequestingLocation || isResolvingProfileLocation
                      ? 'Finding your location'
                      : isResolvingHubs
                        ? 'Locating hub'
                      : 'Distance unavailable';
                  return (
                    <div
                      key={hub.id}
                      onClick={() => {
                        setSearchCoordinates(undefined);
                        setSelectedHub(hub);
                      }}
                      className={`br-card p-5 transition-all cursor-pointer ${
                        isSelected ? 'border-[#E85D2A] ring-1 ring-[#E85D2A]/25' : 'hover:border-[#DFC4B0]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="text-[16px] font-bold text-[#152033]">
                            {hub.name} · {hub.city}
                          </h2>
                          <div className="space-y-1.5 mt-2.5 text-[12.5px] text-[#4A5568]">
                            <p className="flex items-center gap-2">
                              <MapPin className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                              {hub.address}
                            </p>
                            <p className="flex items-center gap-2 tabular-nums">
                              <Clock className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                              {hub.hours}
                            </p>
                            <p className="flex items-center gap-2 tabular-nums">
                              <Package className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                              Current Stock: {hub.blankets} Blankets · {hub.jackets} Jackets
                            </p>
                            <span className="inline-flex rounded-full bg-[#FFF4EC] px-2.5 py-1 text-[11px] font-semibold text-[#A9441E] tabular-nums">
                              {distance}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col items-end justify-between gap-6 shrink-0">
                          <StatusLabel label={hub.status} tone={toneForStatus(hub.status)} />
                          <div className="hidden sm:flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDirections(
                                  joinAddressParts(hub.address, hub.city, hub.state, 'India'),
                                  profileAddress || undefined,
                                  hub.coordinates,
                                  userCoordinates,
                                );
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2D6CB] bg-white hover:bg-[#FFF5EC] text-[12.5px] font-semibold text-[#152033] whitespace-nowrap cursor-pointer"
                            >
                              <Navigation className="w-3.5 h-3.5" /> Get Directions
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDonateHubId(hub.id);
                                setView('donor-dashboard');
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[12.5px] font-semibold whitespace-nowrap cursor-pointer"
                            >
                              Donate Here <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex sm:hidden items-center gap-2 mt-4">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDirections(
                              joinAddressParts(hub.address, hub.city, hub.state, 'India'),
                              profileAddress || undefined,
                              hub.coordinates,
                              userCoordinates,
                            );
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2D6CB] bg-white text-[12.5px] font-semibold text-[#152033]"
                        >
                          <Navigation className="w-3.5 h-3.5" /> Directions
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDonateHubId(hub.id);
                            setView('donor-dashboard');
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E85D2A] text-white text-[12.5px] font-semibold"
                        >
                          Donate Here <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Map View + Drop-off Guidelines */}
          <div className="lg:col-span-5 space-y-4">
            <div className="br-card p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[15px] font-bold text-[#152033]">Map View</h2>
                <span className="text-[12px] text-[#6B7280] tabular-nums">
                  {displayedHubs.length} Hubs Found
                </span>
              </div>
              <RealGoogleMap
                selectedHubName={
                  searchCoordinates ? query : selectedHub?.name || filteredHubs[0]?.name || 'Rajahmundry'
                }
                selectedHubAddress={
                  searchCoordinates
                    ? query
                    : selectedHub
                    ? joinAddressParts(selectedHub.address, selectedHub.city, selectedHub.state, 'India')
                    : filteredHubs[0]
                      ? joinAddressParts(filteredHubs[0].address, filteredHubs[0].city, filteredHubs[0].state, 'India')
                      : 'Rajahmundry, Andhra Pradesh'
                }
                coordinates={
                  searchCoordinates ||
                  selectedHub?.coordinates ||
                  filteredHubs[0]?.coordinates
                }
                heightClass="h-80"
              />
              {selectedHub && (
                <div className="flex items-center gap-2 mt-2 rounded-lg border border-[#E5DDD5] bg-white px-3 py-2 text-[12px] text-[#4A5568]">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      selectedHub.status === 'Closed'
                        ? 'bg-[#6B7280]'
                        : selectedHub.status === 'Closing Soon'
                          ? 'bg-[#D97706]'
                          : 'bg-[#16A34A]'
                    }`}
                  />
                  <span className="font-semibold text-[#152033]">{selectedHub.name}</span>
                  <span>{selectedHub.status}</span>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-[12px] font-medium text-[#4A5568]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" /> Open Now ({statusCounts['Open Now']})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" /> Closing Soon ({statusCounts['Closing Soon']})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#6B7280]" /> Closed ({statusCounts.Closed})
                </span>
              </div>
              {!import.meta.env.VITE_GOOGLE_MAPS_API_KEY && (
                <p className="mt-2 text-[10px] text-[#6B7280]">
                  Geocoding by{' '}
                  <a
                    href="https://www.openstreetmap.org/copyright"
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    OpenStreetMap contributors
                  </a>
                  .
                </p>
              )}
            </div>

            <div className="br-card p-5">
              <h3 className="text-[15px] font-bold text-[#152033] flex items-center gap-2 mb-3">
                <ClipboardList className="w-4 h-4 text-[#E85D2A]" /> Drop-Off Guidelines
              </h3>
              <ul className="space-y-2 text-[13px] text-[#4A5568] list-disc pl-5">
                <li>Clean &amp; dry items only</li>
                <li>Pack in weatherproof bags if possible</li>
                <li>Label bundle with item type &amp; count</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Add Collection Point Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Collection Point"
        subtitle="Register a location as a drop-off hub for winter donations."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleAddHub} className="space-y-4">
          <div>
            <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
              Hub / Location Name
            </label>
            <input
              type="text"
              required
              value={hubName}
              onChange={(e) => setHubName(e.target.value)}
              placeholder="e.g., Sri Sai Community Hall"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2D9D1] text-[13.5px] focus:border-[#E85D2A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                Full Address
              </label>
              <LocationAutocomplete
                value={hubAddress}
                required
                onChange={(nextAddress) => {
                  setHubAddress(nextAddress);
                  setHubCoordinates(undefined);
                }}
                onSelect={(place: LocationPlace) => {
                  setHubCoordinates({ lat: place.lat, lng: place.lng });
                  setHubName((current) => current.trim() || place.name);
                }}
                placeholder="Main Road, Danavaipeta"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2D9D1] text-[13.5px] focus:border-[#E85D2A] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                City
              </label>
              <LocationAutocomplete
                value={hubCity}
                required
                onChange={setHubCity}
                onSelect={(place) => setHubCity(place.name)}
                placeholder="Rajahmundry"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2D9D1] text-[13.5px] focus:border-[#E85D2A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                Operating Hours
              </label>
              <input
                type="text"
                value={hubHours}
                onChange={(e) => setHubHours(e.target.value)}
                placeholder="8:00 AM – 8:00 PM"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2D9D1] text-[13.5px] focus:border-[#E85D2A] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                Contact Phone
              </label>
              <input
                type="tel"
                value={hubPhone}
                onChange={(e) => setHubPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2D9D1] text-[13.5px] focus:border-[#E85D2A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold text-[#152033] mb-2">
              Accepted Items
            </label>
            <div className="flex flex-wrap gap-2.5">
              {(['Blankets', 'Jackets', 'Sleeping Bags'] as const).map((item) => {
                const checked = accepted.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleAccepted(item)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-[13px] font-medium transition-colors cursor-pointer ${
                      checked
                        ? 'border-[#E85D2A] bg-[#FFF4EC] text-[#152033]'
                        : 'border-[#E2D9D1] bg-white text-[#4A5568]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {}}
                      className="accent-[#E85D2A] pointer-events-none"
                    />
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
              Drop-Off Instructions / Notes (Optional)
            </label>
            <textarea
              rows={3}
              value={hubNotes}
              onChange={(e) => setHubNotes(e.target.value)}
              placeholder="e.g., Leave bags at the front security desk..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2D9D1] text-[13px] focus:border-[#E85D2A] focus:outline-none resize-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2.5 rounded-lg border border-[#E2D6CB] text-[13.5px] font-semibold text-[#152033] hover:bg-[#FFF5EC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[13.5px] font-semibold cursor-pointer"
            >
              Submit Collection Point <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </Modal>

      {/* Directions modal */}
      <Modal
        open={Boolean(directionsHub)}
        onClose={() => setDirectionsHub(null)}
        title={`Directions to ${directionsHub?.name || ''}`}
        subtitle={directionsHub?.address}
      >
        {directionsHub && (
          <div className="space-y-4">
            <RoutePreviewMap
              fromLabel={profileAddress || 'Your Location'}
              toLabel={directionsHub.name}
              originCoordinates={userCoordinates}
              destinationCoordinates={directionsHub.coordinates}
              heightClass="h-52"
            />
            <div className="text-sm text-[#4A5568] flex flex-wrap justify-between gap-2 tabular-nums">
              <span>Distance: <strong className="text-[#152033]">{directionsDistance || 'Unavailable'}</strong></span>
              <span>Hours: <strong className="text-[#152033]">{directionsHub.hours}</strong></span>
              <span>Phone: <strong className="text-[#152033]">{directionsHub.phone}</strong></span>
            </div>
            <button
              type="button"
              onClick={() => {
                openDirections(
                  joinAddressParts(directionsHub.address, directionsHub.city, directionsHub.state, 'India'),
                  profileAddress || undefined,
                  directionsHub.coordinates,
                  userCoordinates,
                );
              }}
              className="w-full py-2.5 rounded-lg bg-[#152033] text-white text-sm font-semibold cursor-pointer"
            >
              Open in Google Maps
            </button>
          </div>
        )}
      </Modal>
    </WinterAtmosphere>
  );
};
