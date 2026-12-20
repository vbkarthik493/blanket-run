import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckSquare,
  ClipboardList,
  Clock,
  Copy,
  Info,
  Layers,
  MapPin,
  Plus,
  Shirt,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ShelterRequest } from '../../types';
import { StatusLabel, WinterAtmosphere, toneForStatus } from '../../components/Brand';
import { RoutePreviewMap } from '../../components/StylizedMap';
import { Modal } from '../../components/Modal';
import { useLocatedCollectionHubs, useResolvedLocation } from '../../hooks/useLocationData';
import { distanceInKm, isValidGeoPoint } from '../../utils/location';
import { filterShelterRequestsForUser, trackShelterRequest } from '../../utils/shelterRequestTracking';

export const NeedHelpDashboard: React.FC = () => {
  const {
    currentUser,
    donations,
    isAuthenticated,
    needHelpProfile,
    refreshLiveData,
    shelterRequests,
    hubs,
    setView,
    openDirections,
    pushToast,
  } = useApp();
  const [guidelinesOpen, setGuidelinesOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [receiptReq, setReceiptReq] = useState<ShelterRequest | null>(null);

  const profileLocationQuery = useMemo(() => ({
    coordinates: needHelpProfile.locationCoordinates,
    address: needHelpProfile.fullAddress,
    area: needHelpProfile.area,
    city: needHelpProfile.city,
    state: needHelpProfile.state,
    pinCode: needHelpProfile.pinCode,
  }), [
    needHelpProfile.locationCoordinates,
    needHelpProfile.fullAddress,
    needHelpProfile.area,
    needHelpProfile.city,
    needHelpProfile.state,
    needHelpProfile.pinCode,
  ]);
  const { location: userLocation } = useResolvedLocation(profileLocationQuery, pushToast);
  const locatedHubs = useLocatedCollectionHubs(hubs, pushToast);
  const trackedRequests = useMemo(() => {
    const ownedRequests = filterShelterRequestsForUser(shelterRequests, [
      currentUser?.id,
      currentUser?.email,
      needHelpProfile.id,
      needHelpProfile.email,
    ]);
    return ownedRequests.map((request) => trackShelterRequest(request, donations));
  }, [shelterRequests, donations, currentUser?.id, currentUser?.email, needHelpProfile.id, needHelpProfile.email]);
  const myRequests = trackedRequests.map((tracked) => tracked.request);
  const activeTracking = trackedRequests.find((tracked) => tracked.status !== 'Delivered');
  const activeRequest = activeTracking?.request;
  const activeBundle = activeTracking?.activeBundle;
  const routeHub = locatedHubs.find((hub) => hub.name === activeBundle?.hubName)
    ?? locatedHubs.find((hub) => hub.name.toLowerCase().includes('central library'))
    ?? locatedHubs[0];
  const requestCoordinates = activeRequest?.coordinates ?? userLocation?.coordinates;
  const routeOriginCoordinates = activeBundle?.hubCoordinates ?? routeHub?.coordinates;
  const routeDestinationCoordinates = activeBundle?.destinationCoordinates ?? requestCoordinates;
  const routeOriginLabel = activeBundle?.hubName || routeHub?.name || 'Collection Hub';
  const requestAddress = activeRequest
    ? activeBundle?.destination || `${activeRequest.area}, ${activeRequest.city}, ${needHelpProfile.state}`
    : needHelpProfile.fullAddress || `${needHelpProfile.area}, ${needHelpProfile.city}, ${needHelpProfile.state}`;
  const nearbyHubs = useMemo(() => {
    if (!isValidGeoPoint(userLocation?.coordinates)) return [];
    return locatedHubs
      .flatMap((hub) => {
        if (!isValidGeoPoint(hub.coordinates)) return [];
        return [{ hub, distanceKm: distanceInKm(userLocation.coordinates, hub.coordinates) }];
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [locatedHubs, userLocation]);
  const routeDistance = isValidGeoPoint(routeOriginCoordinates) && isValidGeoPoint(routeDestinationCoordinates)
    ? distanceInKm(routeOriginCoordinates, routeDestinationCoordinates)
    : undefined;
  const activeCount = myRequests.filter((r) => r.status !== 'Delivered').length;
  const totalItems = myRequests.reduce((a, r) => a + r.blanketsNeeded + r.jacketsNeeded, 0);
  const totalBlankets = myRequests.reduce((a, r) => a + r.blanketsNeeded, 0);
  const totalJackets = myRequests.reduce((a, r) => a + r.jacketsNeeded, 0);
  const completedCount = myRequests.filter((r) => r.status === 'Delivered').length;

  const firstName = needHelpProfile.fullName.split(' ')[0] || 'there';

  useEffect(() => {
    if (!isAuthenticated) return;
    const refreshTimer = window.setInterval(() => void refreshLiveData(), 15000);
    return () => window.clearInterval(refreshTimer);
  }, [isAuthenticated, refreshLiveData]);

  const copyDeliveryPin = async (pin: string) => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable in this browser.');
      await navigator.clipboard.writeText(pin);
      pushToast('Delivery PIN copied.');
    } catch (error) {
      pushToast(
        error instanceof Error ? error.message : 'Could not copy the Delivery PIN.',
        'error',
      );
    }
  };

  return (
    <WinterAtmosphere>
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8">
        {/* Greeting */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#152033] tracking-tight">
              Hello, {firstName}!
            </h1>
            <p className="text-[14px] text-[#4A5568] mt-1">
              Request winter essentials for yourself or your organisation, track deliveries, and
              stay updated on distribution progress.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setGuidelinesOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white hover:bg-[#FFF5EC] border border-[#DDD1C6] text-[#152033] text-[13px] font-semibold whitespace-nowrap cursor-pointer"
            >
              <Info className="w-4 h-4 text-[#4A5568]" /> Request Guidelines
            </button>
            <button
              type="button"
              onClick={() => setView('needhelp-request-items')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[13px] font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Request Winter Items
            </button>
          </div>
        </div>

        {/* 3 KPI cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          {[
            {
              val: activeCount,
              label: 'Active Requests',
              sub: 'Current open requests',
              icon: <ClipboardList className="w-5 h-5 text-[#152033]" />,
            },
            {
              val: totalItems,
              label: 'Items Requested',
              sub: `${totalBlankets} Blankets · ${totalJackets} Jackets`,
              icon: <Layers className="w-5 h-5 text-[#152033]" />,
            },
            {
              val: completedCount,
              label: 'Completed Deliveries',
              sub: 'Successfully received',
              icon: <CheckSquare className="w-5 h-5 text-[#152033]" />,
            },
          ].map((k) => (
            <div key={k.label} className="br-card p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[15px] font-bold text-[#152033]">
                  <span className="text-[26px] font-extrabold tabular-nums mr-1.5">{k.val}</span>
                  {k.label}
                </p>
                <p className="text-[12px] text-[#6B7280] mt-1">{k.sub}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#FFF3E8] border border-[#F2DEC9] flex items-center justify-center shrink-0">
                {k.icon}
              </div>
            </div>
          ))}
        </div>

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left column */}
          <div className="lg:col-span-6 space-y-5">
            <div className="br-card p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-[17px] font-bold text-[#152033]">
                  My Active Requests &amp; Delivery Status
                </h2>
                <button
                  type="button"
                  onClick={() => setView('needhelp-my-requests')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2D6CB] hover:bg-[#FFF5EC] text-[12px] font-semibold text-[#152033] whitespace-nowrap cursor-pointer"
                >
                  View All Requests <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EFE5DC] text-[11.5px] font-semibold text-[#4A5568]">
                      <th className="py-2 pr-2">Request ID</th>
                      <th className="py-2 pr-2">Date</th>
                      <th className="py-2 pr-2">Items</th>
                      <th className="py-2 pr-2">Qty</th>
                      <th className="py-2 pr-2">Delivery Status</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4ECE4] text-[12.5px]">
                    {myRequests.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#6B7280]">
                          No requests yet. Submit a request to track its progress here.
                        </td>
                      </tr>
                    ) : myRequests.slice(0, 4).map((r) => {
                      const tracked = trackedRequests.find((item) => item.request.id === r.id);
                      const bundle = tracked?.activeBundle;
                      return (
                      <tr key={r.id}>
                        <td className="py-3 pr-2 font-mono font-semibold text-[#152033]">{r.id}</td>
                        <td className="py-3 pr-2 text-[#4A5568] whitespace-nowrap">{r.submittedDate}</td>
                        <td className="py-3 pr-2 text-[#2D3748]">
                          {r.blanketsNeeded > 0 && r.jacketsNeeded > 0
                            ? 'Blankets & Jackets'
                            : r.blanketsNeeded > 0
                            ? 'Blankets'
                            : 'Winter Jackets'}
                        </td>
                        <td className="py-3 pr-2 font-semibold text-[#152033] tabular-nums">
                          {r.blanketsNeeded + r.jacketsNeeded}
                        </td>
                        <td className="py-3 pr-2">
                          <div className="space-y-2">
                            <StatusLabel
                              label={r.status === 'Pickup Scheduled' ? 'Claimed by Volunteer' : r.status}
                              tone={toneForStatus(r.status)}
                            />
                            {r.status !== 'Delivered' && r.deliveryPin && (
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#F1C5AA] bg-[#FFF8F2] px-2 py-1">
                                  <span className="text-[9px] font-bold uppercase tracking-wide text-[#9A421D]">Delivery PIN</span>
                                  <span className="font-mono font-extrabold tracking-wider text-[#152033]">{r.deliveryPin}</span>
                                </span>
                                <span className="basis-full text-[10px] text-[#6B7280]">
                                  Share this PIN with the volunteer upon delivery.
                                </span>
                                <button
                                  type="button"
                                  onClick={() => r.deliveryPin && void copyDeliveryPin(r.deliveryPin)}
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#4A5568] hover:text-[#E85D2A] cursor-pointer"
                                  >
                                  <Copy className="h-3 w-3" /> Copy
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-3 text-right">
                          {r.status === 'In Transit' ? (
                            <button
                              type="button"
                              onClick={() => openDirections(
                                bundle?.destination || `${r.area}, ${r.city}`,
                                bundle?.hubName || routeHub?.name || 'Collection Hub',
                                bundle?.destinationCoordinates ?? r.coordinates,
                                bundle?.hubCoordinates ?? routeHub?.coordinates,
                              )}
                              className="px-3 py-1.5 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[11.5px] font-semibold whitespace-nowrap cursor-pointer"
                            >
                              Track Live
                            </button>
                          ) : r.status === 'Delivered' ? (
                            <button
                              type="button"
                              onClick={() => setReceiptReq(r)}
                              className="px-3 py-1.5 rounded-lg border border-[#E2D6CB] hover:bg-[#FFF5EC] text-[#152033] text-[11.5px] font-semibold whitespace-nowrap cursor-pointer"
                            >
                              Receipt
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setView('needhelp-my-requests')}
                              className="px-3 py-1.5 rounded-lg border border-[#E2D6CB] hover:bg-[#FFF5EC] text-[#152033] text-[11.5px] font-semibold whitespace-nowrap cursor-pointer"
                            >
                              View Details
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Nearby Collection Hubs & Inventories */}
            <div className="br-card p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-[17px] font-bold text-[#152033]">
                  Nearby Collection Hubs &amp; Inventories
                </h2>
                <button
                  type="button"
                  onClick={() => setMapOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2D6CB] hover:bg-[#FFF5EC] text-[12px] font-semibold text-[#152033] whitespace-nowrap cursor-pointer"
                >
                  View Hub Map <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-3">
                {nearbyHubs.slice(0, 2).map(({ hub: h, distanceKm }) => (
                  <div key={h.id} className="rounded-xl border border-[#EDE1D6] bg-[#FFFDFB] p-3.5">
                    <p className="text-[14px] font-bold text-[#152033]">
                      {h.name} · {h.city}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#4A5568] mt-1.5 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#6B7280]" /> {distanceKm.toFixed(1)} km{h.coordinatesApproximate || userLocation?.approximate ? ' approx.' : ''} away
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-[#6B7280]" /> {h.blankets} Blankets available
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Shirt className="w-3.5 h-3.5 text-[#6B7280]" /> {h.jackets} Jackets available
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#6B7280]" /> {h.hours}
                      </span>
                      <StatusLabel label={h.status} tone={toneForStatus(h.status)} />
                    </div>
                  </div>
                ))}
                {nearbyHubs.length === 0 && (
                  <p className="text-sm text-[#6B7280] text-center py-5">
                    Hub distances will appear when your profile location is available.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="lg:col-span-6 space-y-5">
            {/* Incoming Deliveries Tracker */}
            <div className="br-card p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-[17px] font-bold text-[#152033]">Incoming Deliveries Tracker</h2>
                <button
                  type="button"
                  onClick={() => setMapOpen(true)}
                  className="px-3 py-1.5 rounded-lg border border-[#E2D6CB] hover:bg-[#FFF5EC] text-[12px] font-semibold text-[#152033] cursor-pointer"
                >
                  View Map
                </button>
              </div>
              <div className="space-y-3.5">
                {trackedRequests
                  .filter((tracked) => tracked.bundles.some((bundle) =>
                    bundle.status === 'Claimed' || bundle.status === 'In Transit',
                  ))
                  .slice(0, 2)
                  .map((tracked) => {
                    const r = tracked.request;
                    const bundle = tracked.activeBundle;
                    if (!bundle) return null;
                    const bundleStatus = bundle.routeStatus || bundle.status;
                    const enRoute = bundleStatus === 'IN TRANSIT' || bundleStatus === 'In Transit';
                    return (
                      <div key={r.id} className="rounded-xl border border-[#EDE1D6] bg-[#FFFDFB] p-4">
                        <p className="text-[14.5px] font-bold text-[#152033]">
                          {enRoute
                            ? `${bundle.quantity} ${bundle.itemType} on the Way`
                            : `${bundle.quantity} ${bundle.itemType} Claimed`}
                        </p>
                        <p className="text-[12.5px] text-[#4A5568] mt-0.5">
                          Volunteer: {bundle.volunteerEmail || bundle.claimedBy || 'Assigned'} · Status: {bundleStatus}
                        </p>
                        {r.deliveryPin && (
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <div>
                              <span className="mr-2 inline-flex rounded-md bg-[#FFF0E8] px-2 py-1 font-mono text-sm font-extrabold tracking-widest text-[#9A421D]">
                                Delivery PIN: {r.deliveryPin}
                              </span>
                              <p className="mt-1 text-[11px] text-[#6B7280]">
                                Share this PIN with the volunteer upon delivery.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void copyDeliveryPin(r.deliveryPin!)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E2D6CB] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#152033] hover:bg-[#FFF5EC] cursor-pointer"
                            >
                              <Copy className="h-3 w-3" /> Copy
                            </button>
                          </div>
                        )}

                        <div className="mt-4 flex items-center gap-2 text-[11.5px] text-[#4A5568]">
                          <span className="whitespace-nowrap font-medium text-[#152033]">
                            {bundleStatus === 'PICKED UP' || enRoute ? 'Hub Picked Up' : 'Hub Scheduled'}
                          </span>
                          <span className="w-2.5 h-2.5 rounded-full bg-[#152033] shrink-0" />
                          <span className={`flex-1 h-[2px] ${enRoute ? 'bg-[#152033]' : 'bg-[#DDD5CD]'}`} />
                          <span className="whitespace-nowrap">En Route</span>
                          <span
                            className={`w-3 h-3 rounded-full shrink-0 border-2 ${
                              enRoute
                                ? 'bg-[#E85D2A] border-[#F9C6AD]'
                                : 'bg-white border-[#CBD5E1]'
                            }`}
                          />
                          <span className="flex-1 h-[2px] bg-[#DDD5CD]" />
                          <span className="whitespace-nowrap">Delivery</span>
                          <span className="w-2.5 h-2.5 rounded-full bg-white border border-[#CBD5E1] shrink-0" />
                        </div>
                        <button
                          type="button"
                          onClick={() => openDirections(
                            bundle.destination || `${r.area}, ${r.city}`,
                            bundle.hubName,
                            bundle.destinationCoordinates ?? r.coordinates,
                            bundle.hubCoordinates,
                          )}
                          className="mt-4 w-full rounded-lg bg-[#152033] px-3 py-2 text-[12px] font-semibold text-white cursor-pointer"
                        >
                          View Live Route
                        </button>
                      </div>
                    );
                  })}
                {trackedRequests.every((tracked) =>
                  !tracked.bundles.some((bundle) => bundle.status === 'Claimed' || bundle.status === 'In Transit'),
                ) && (
                  <p className="rounded-xl border border-dashed border-[#E2D6CB] py-6 text-center text-sm text-[#6B7280]">
                    {myRequests.length === 0 ? 'No requests yet' : 'No active deliveries yet'}
                  </p>
                )}
              </div>
            </div>

            {/* Warmth banner */}
            <div className="rounded-2xl border border-[#F0DCC9] bg-gradient-to-r from-[#FFF3E8] to-[#FFECDC] px-6 py-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-[17px] font-bold text-[#152033]">
                  Your Safety and Warmth Matter
                </h3>
                <p className="text-[13px] text-[#4A5568] mt-1">
                  Every successful delivery brings comfort, care and warmth closer to you.
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[28px] font-extrabold text-[#152033] leading-none tabular-nums">
                  {completedCount}
                </p>
                <p className="text-[12px] text-[#4A5568] mt-1">Deliveries Received</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Guidelines Modal */}
      <Modal
        open={guidelinesOpen}
        onClose={() => setGuidelinesOpen(false)}
        title="Request Guidelines"
        subtitle="How Blanket Run prioritizes and delivers winter items."
      >
        <ul className="space-y-2.5 text-sm text-[#4A5568] list-disc pl-5 mb-5">
          <li>Provide accurate counts for blankets, winter jackets, and people supported.</li>
          <li>Answer the three urgency assessment questions honestly so critical needs dispatch first.</li>
          <li>Have your 4-digit delivery confirmation PIN ready when the volunteer arrives.</li>
          <li>Your exact delivery address is shared only with your assigned verified volunteer.</li>
        </ul>
        <button
          type="button"
          onClick={() => setGuidelinesOpen(false)}
          className="w-full py-2.5 rounded-lg bg-[#152033] text-white text-sm font-semibold cursor-pointer"
        >
          Got It
        </button>
      </Modal>

      {/* Map Modal */}
      <Modal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        title="Incoming Delivery Route"
        subtitle={`Route preview from ${routeHub?.name || 'Central Library Hub'} to ${requestAddress}.`}
      >
        <RoutePreviewMap
          fromLabel={routeOriginLabel}
          toLabel={requestAddress}
          originCoordinates={routeOriginCoordinates}
          destinationCoordinates={routeDestinationCoordinates}
          heightClass="h-56"
        />
        {routeDistance !== undefined && (
          <p className="text-xs text-[#6B7280] mt-3">
            {routeDistance.toFixed(1)} km{routeHub?.coordinatesApproximate || userLocation?.approximate ? ' approx.' : ''} straight-line distance. Google Maps provides live travel directions.
          </p>
        )}
        <button
          type="button"
          onClick={() =>
            openDirections(
              requestAddress,
              routeOriginLabel,
              routeDestinationCoordinates,
              routeOriginCoordinates,
            )
          }
          className="mt-4 w-full py-2.5 rounded-lg bg-[#152033] text-white text-sm font-semibold cursor-pointer"
        >
          Open Live Directions in Google Maps
        </button>
      </Modal>

      {/* Receipt Modal */}
      <Modal
        open={Boolean(receiptReq)}
        onClose={() => setReceiptReq(null)}
        title={`Delivery Receipt — ${receiptReq?.id || ''}`}
        subtitle="Confirmed winter essentials handover."
        maxWidth="max-w-sm"
      >
        {receiptReq && (
          <div className="space-y-3 text-sm text-[#4A5568]">
            <p><strong className="text-[#152033]">Date:</strong> {receiptReq.submittedDate}</p>
            <p><strong className="text-[#152033]">Blankets Received:</strong> {receiptReq.blanketsDelivered}</p>
            <p><strong className="text-[#152033]">Jackets Received:</strong> {receiptReq.jacketsDelivered}</p>
            <p><strong className="text-[#152033]">Delivered By:</strong> {receiptReq.assignedVolunteer || 'Volunteer Driver'}</p>
            <StatusLabel label="Verified & Delivered" tone="green" />
          </div>
        )}
      </Modal>
    </WinterAtmosphere>
  );
};
