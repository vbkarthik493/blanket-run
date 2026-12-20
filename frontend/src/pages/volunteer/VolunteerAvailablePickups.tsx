import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Home,
  MapPin,
  Package,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusLabel, WinterAtmosphere } from '../../components/Brand';
import { RouteGoogleMap } from '../../components/StylizedMap';
import { LocationAutocomplete } from '../../components/LocationAutocomplete';
import { CurrentLocationButton } from '../../components/CurrentLocationButton';
import { useLocatedCollectionHubs, useResolvedLocation } from '../../hooks/useLocationData';
import { getNearbyPickups } from '../../utils/nearbyPickups';

export const VolunteerAvailablePickups: React.FC = () => {
  const { pickups, hubs, volunteerProfile, claimPickup, setView, openDirections, pushToast } = useApp();
  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('All Cities');
  const [itemFilter, setItemFilter] = useState('All Items');
  const [selectedId, setSelectedId] = useState<string>(pickups[0]?.id || '');

  const cities = useMemo(() => ['All Cities', ...Array.from(new Set(pickups.map((p) => p.hubCity)))], [pickups]);

  const profileLocationQuery = useMemo(() => ({
    coordinates: volunteerProfile.serviceLocationCoordinates,
    address: volunteerProfile.serviceLocation,
    area: volunteerProfile.area,
    city: volunteerProfile.city,
    state: volunteerProfile.state,
    pinCode: volunteerProfile.pinCode,
  }), [
    volunteerProfile.serviceLocationCoordinates,
    volunteerProfile.serviceLocation,
    volunteerProfile.area,
    volunteerProfile.city,
    volunteerProfile.state,
    volunteerProfile.pinCode,
  ]);
  const { location: volunteerLocation, setCurrentLocation } = useResolvedLocation(profileLocationQuery, pushToast);
  const locatedHubs = useLocatedCollectionHubs(hubs, pushToast);
  const distanceOrigin = volunteerLocation?.coordinates;
  const nearbyPickups = useMemo(
    () => getNearbyPickups(pickups, locatedHubs, distanceOrigin),
    [pickups, locatedHubs, distanceOrigin],
  );

  const filtered = useMemo(() => {
    return nearbyPickups.filter(({ pickup: p }) => {
      const matchCity = cityFilter === 'All Cities' || p.hubCity === cityFilter;
      const matchItem = itemFilter === 'All Items' || p.itemType === itemFilter;
      const q = query.trim().toLowerCase();
      const locationTerms = q.split(',').map((term) => term.trim()).filter(Boolean);
      const matchesPickupLocation = (term: string) =>
        p.hubName.toLowerCase().includes(term) ||
        p.hubCity.toLowerCase().includes(term) ||
        p.destinationShelter.toLowerCase().includes(term) ||
        p.destinationCity.toLowerCase().includes(term);
      const matchQuery =
        !q ||
        p.bundleId.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        matchesPickupLocation(q) ||
        locationTerms.some(matchesPickupLocation);
      return matchCity && matchItem && matchQuery;
    });
  }, [nearbyPickups, query, cityFilter, itemFilter]);

  const selected = filtered.find(({ pickup }) => pickup.id === selectedId)?.pickup ?? filtered[0]?.pickup ?? null;

  return (
    <WinterAtmosphere>
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#152033] tracking-tight">
              Available Pickups
            </h1>
            <p className="text-[14px] text-[#4A5568] mt-1">
              Claim ready-to-deliver bundles from local collection points and bring them to shelters.
            </p>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <div className="flex w-full min-w-0 items-center gap-2 sm:w-72">
              <div className="relative min-w-0 flex-1">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <LocationAutocomplete
                  value={query}
                  onChange={(value) => {
                    setQuery(value);
                  }}
                  onSelect={() => undefined}
                  placeholder="Search by bundle ID, item, or hub..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E2D6CB] bg-white text-[13px] focus:border-[#E85D2A] focus:outline-none"
                />
              </div>
              <CurrentLocationButton
                onLocate={(coordinates) => {
                  setCurrentLocation(coordinates);
                  pushToast('Current location found. Pickup distances are updated.');
                }}
                onError={(message) => pushToast(message, 'error')}
              />
            </div>
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="min-w-0 flex-1 px-3.5 py-2.5 rounded-lg border border-[#E2D6CB] bg-white text-[13px] font-medium text-[#152033] cursor-pointer sm:flex-initial"
            >
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={itemFilter}
              onChange={(e) => setItemFilter(e.target.value)}
              className="min-w-0 flex-1 px-3.5 py-2.5 rounded-lg border border-[#E2D6CB] bg-white text-[13px] font-medium text-[#152033] cursor-pointer sm:flex-initial"
            >
              <option value="All Items">All Items</option>
              <option value="Blankets">Blankets</option>
              <option value="Jackets">Jackets</option>
              <option value="Sleeping Bags">Sleeping Bags</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left bundle list */}
          <div className="lg:col-span-7">
            <p className="text-[12px] text-[#6B7280] text-right mb-2 tabular-nums">
              {filtered.length} bundle{filtered.length === 1 ? '' : 's'} available
            </p>
            <div className="space-y-3.5 max-h-[600px] overflow-y-auto warm-scroll pr-1.5">
              {filtered.length === 0 ? (
                <div className="br-card p-10 text-center">
                  <p className="text-sm font-bold text-[#152033]">
                    {!distanceOrigin
                      ? 'Set your profile address or enable location access to find pickups within 100 km.'
                      : 'No open bundles within 100 km match your filters.'}
                  </p>
                  <p className="text-xs text-[#6B7280] mt-1 mb-4">
                    Check your active deliveries in My Routes or reset filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => setView('volunteer-my-routes')}
                    className="px-4 py-2 rounded-lg bg-[#E85D2A] text-white text-xs font-semibold cursor-pointer"
                  >
                    Go to My Routes
                  </button>
                </div>
              ) : (
                filtered.map(({ pickup: p, distanceKm, approximate }) => {
                  const isSel = selected?.id === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedId(p.id)}
                      className={`br-card p-5 transition-all cursor-pointer ${
                        isSel ? 'border-[#E85D2A] ring-1 ring-[#E85D2A]/25' : 'hover:border-[#DFC4B0]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="min-w-0 break-words text-[16px] font-bold text-[#152033]">
                          <span className="font-mono">{p.bundleId}</span> · {p.title}
                        </h2>
                        <StatusLabel label="READY FOR PICKUP" tone="green" />
                      </div>
                      <div className="mt-3 space-y-1.5 text-[13px] text-[#4A5568]">
                        <p className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-[#6B7280] shrink-0" />
                          <span>Pickup Hub: <strong className="text-[#152033]">{p.hubName}</strong> ({p.hubCity})</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Home className="w-4 h-4 text-[#6B7280] shrink-0" />
                          <span>Suggested Destination: <strong className="text-[#152033]">{p.destinationShelter}</strong> · {p.destinationCity}</span>
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-[#F4ECE4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-[#4A5568] tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" /> Distance: {distanceKm.toFixed(1)} km{approximate || volunteerLocation?.approximate ? ' approx.' : ''} away
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Package className="w-3.5 h-3.5" /> Est. Weight: ~{p.estWeightKg} kg
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedId(p.id);
                            }}
                            className="px-3.5 py-2 rounded-lg border border-[#E2D6CB] bg-white hover:bg-[#FFF5EC] text-[12.5px] font-semibold text-[#152033] cursor-pointer whitespace-nowrap"
                          >
                            View Route
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const route = claimPickup(p.id);
                              if (route) {
                                openDirections(
                                  `${p.hubName}, ${p.hubCity}`,
                                  volunteerProfile.serviceLocation || `${volunteerProfile.area}, ${volunteerProfile.city}, ${volunteerProfile.state}`,
                                  p.hubCoordinates,
                                  distanceOrigin,
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[12.5px] font-semibold cursor-pointer whitespace-nowrap"
                          >
                            Claim Pickup <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Pickup Route Map + Checklist */}
          <div className="lg:col-span-5 space-y-4">
            <div className="br-card p-5">
              <h2 className="text-[16px] font-bold text-[#152033]">Pickup Route Map</h2>
              <p className="text-[12.5px] text-[#6B7280] mt-0.5 mb-3">
                Active route preview from hub to shelter
              </p>
              {selected ? (
                <RouteGoogleMap
                  origin={`${selected.hubName}, ${selected.hubCity}`}
                  destination={`${selected.destinationShelter}, ${selected.destinationCity}`}
                  originCoordinates={selected.hubCoordinates}
                  destinationCoordinates={selected.destinationCoordinates}
                  heightClass="h-64"
                />
              ) : (
                <div className="w-full h-64 rounded-xl overflow-hidden border border-[#E5DDD5] bg-white flex items-center justify-center text-sm text-[#6B7280]">
                  Select a pickup to preview its route.
                </div>
              )}
              <div className="flex items-center gap-5 mt-3 text-[12px] font-medium text-[#4A5568]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E85D2A]" /> Pickup Hub
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#152033]" /> Destination Shelter
                </span>
              </div>
              {selected && (
                <button
                  type="button"
                  onClick={() =>
                    openDirections(
                      `${selected.destinationShelter}, ${selected.destinationCity}`,
                      `${selected.hubName}, ${selected.hubCity}`,
                      selected.destinationCoordinates,
                      selected.hubCoordinates,
                    )
                  }
                  className="mt-4 w-full py-2.5 rounded-lg bg-[#152033] hover:bg-[#24334A] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Open in Google Maps
                </button>
              )}
            </div>

            <div className="br-card p-5">
              <h3 className="text-[15px] font-bold text-[#152033] mb-3">Quick Pickup Checklist</h3>
              <ul className="space-y-2.5 text-[13px] text-[#4A5568]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#E85D2A] shrink-0" />
                  Verify bundle ID &amp; item count
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#E85D2A] shrink-0" />
                  Mark Picked Up in My Routes
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#E85D2A] shrink-0" />
                  Check shelter receiving hours before departure
                </li>
              </ul>
              <p className="text-[12px] text-[#6B7280] mt-4 pt-3 border-t border-[#F4ECE4]">
                Always wear your volunteer lanyard and badge.
              </p>
            </div>
          </div>
        </div>
      </div>
    </WinterAtmosphere>
  );
};
