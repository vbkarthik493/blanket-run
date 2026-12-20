import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Route,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VolunteerRoute } from '../../types';
import { StatusLabel, WinterAtmosphere, toneForStatus } from '../../components/Brand';
import { RoutePreviewMap } from '../../components/StylizedMap';
import { Modal } from '../../components/Modal';
import { useLocatedCollectionHubs, useResolvedLocation } from '../../hooks/useLocationData';
import { distanceInKm, isValidGeoPoint } from '../../utils/location';

const PROGRESS_STEPS = [
  { title: 'Route Claimed', desc: 'Assigned to your active list' },
  { title: 'Reached Collection Point', desc: 'Ready to inspect & load bundle' },
  { title: 'Items Picked Up', desc: 'Loaded & checked against count' },
  { title: 'Delivery Started', desc: 'En route to destination shelter' },
  { title: 'Successfully Delivered', desc: 'Verified with recipient PIN' },
];

type PinVerificationStage = 'pickup' | 'delivery';

export const VolunteerMyRoutes: React.FC = () => {
  const {
    currentUser,
    volunteerRoutes,
    volunteerProfile,
    hubs,
    shelterRequests,
    advanceRouteStatus,
    setView,
    pushToast,
    openDirections,
  } = useApp();

  const identityKeys = [
    currentUser?.id,
    currentUser?.email,
    currentUser?.name,
    volunteerProfile.id,
    volunteerProfile.email,
    volunteerProfile.fullName,
  ].filter((value): value is string => Boolean(value?.trim())).map((value) => value.trim().toLowerCase());
  const myRoutes = volunteerRoutes.filter((route) =>
    [route.volunteerId, route.volunteerEmail, route.claimedBy]
      .some((value) => Boolean(value && identityKeys.includes(value.trim().toLowerCase()))),
  );
  const activeRoutes = myRoutes.filter((r) => r.status !== 'Delivered');
  const completedRoutes = myRoutes.filter((r) => r.status === 'Delivered');

  const profileLocationQuery = {
    coordinates: volunteerProfile.serviceLocationCoordinates,
    address: volunteerProfile.serviceLocation,
    area: volunteerProfile.area,
    city: volunteerProfile.city,
    state: volunteerProfile.state,
    pinCode: volunteerProfile.pinCode,
  };
  const { location: volunteerLocation } = useResolvedLocation(profileLocationQuery, pushToast);
  const locatedHubs = useLocatedCollectionHubs(hubs, pushToast);

  const [selectedId, setSelectedId] = useState<string>(activeRoutes[0]?.id || myRoutes[0]?.id || '');
  const [pinModalRoute, setPinModalRoute] = useState<VolunteerRoute | null>(null);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinVerificationStage, setPinVerificationStage] = useState<PinVerificationStage>('delivery');
  const [pinError, setPinError] = useState('');

  const selected = myRoutes.find((r) => r.id === selectedId) ?? activeRoutes[0] ?? myRoutes[0];
  const selectedHub = selected
    ? locatedHubs.find((hub) => hub.name.toLowerCase().includes(selected.hubName.toLowerCase())
      || selected.hubName.toLowerCase().includes(hub.name.toLowerCase()))
      ?? locatedHubs.find((hub) => hub.city.toLowerCase() === selected.hubCity.toLowerCase())
    : undefined;
  const selectedRequest = selected
    ? shelterRequests.find((request) => request.id === selected.shelterRequestId)
      ?? shelterRequests.find((request) =>
        request.requesterName.toLowerCase() === selected.destinationShelter.toLowerCase()
        && request.city.toLowerCase() === (selected.destinationCity || '').toLowerCase())
    : undefined;
  const selectedHubCoordinates = selected?.hubCoordinates ?? selectedHub?.coordinates;
  const selectedDestinationCoordinates = selected?.destinationCoordinates ?? selectedRequest?.coordinates;
  const selectedDistance = selected?.status === 'Claimed'
    ? isValidGeoPoint(volunteerLocation?.coordinates) && isValidGeoPoint(selectedHubCoordinates)
      ? distanceInKm(volunteerLocation.coordinates, selectedHubCoordinates)
      : undefined
    : isValidGeoPoint(selectedHubCoordinates) && isValidGeoPoint(selectedDestinationCoordinates)
      ? distanceInKm(selectedHubCoordinates, selectedDestinationCoordinates)
      : undefined;

  const awaitingCount = activeRoutes.filter((r) => r.status === 'Claimed').length;
  const inProgressCount = activeRoutes.filter((r) => r.status === 'Picked Up' || r.status === 'In Transit').length;

  const handleConfirmPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinModalRoute) return;
    const expectedPin = pinVerificationStage === 'pickup'
      ? pinModalRoute.pickupPin
      : pinModalRoute.deliveryPin ?? pinModalRoute.pinCode;
    if (enteredPin.trim().length !== 4 || !/^\d{4}$/.test(enteredPin.trim())) {
      const message = 'Enter the 4-digit PIN to continue.';
      setPinError(message);
      pushToast(message, 'error');
      return;
    }
    if (enteredPin.trim() !== expectedPin) {
      const message = pinVerificationStage === 'pickup'
        ? 'Pickup PIN does not match. Confirm the code with the donor.'
        : 'Delivery PIN does not match. Confirm the code with the recipient.';
      setPinError(message);
      pushToast(message, 'error');
      return;
    }

    const nextStatus = pinVerificationStage === 'pickup' ? 'Picked Up' : 'Delivered';
    const verified = advanceRouteStatus(pinModalRoute.id, nextStatus, enteredPin.trim());
    if (!verified) {
      setPinError('PIN verification failed. Please try again.');
      return;
    }
    setEnteredPin('');
    setPinError('');
    setPinModalRoute(null);
  };

  const openPinVerification = (route: VolunteerRoute, stage: PinVerificationStage) => {
    setPinModalRoute(route);
    setPinVerificationStage(stage);
    setEnteredPin('');
    setPinError('');
  };

  return (
    <WinterAtmosphere>
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#152033] tracking-tight">
              My Routes
            </h1>
            <p className="text-[14px] text-[#4A5568] mt-1">
              Manage your claimed pickups, track deliveries and update your progress as you bring
              warmth to those in need.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setView('volunteer-available-pickups')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore Available Pickups <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { val: myRoutes.length, label: 'Total Routes', sub: 'Routes claimed by you', icon: <Route className="w-5 h-5 text-[#152033]" /> },
            { val: awaitingCount, label: 'Awaiting Pickup', sub: 'Waiting for collection', icon: <Clock className="w-5 h-5 text-[#152033]" /> },
            { val: inProgressCount, label: 'In Progress', sub: 'Deliveries underway', icon: <Truck className="w-5 h-5 text-[#152033]" /> },
            { val: completedRoutes.length, label: 'Completed Deliveries', sub: 'Successfully delivered', icon: <CheckCircle2 className="w-5 h-5 text-[#152033]" /> },
          ].map((k) => (
            <div key={k.label} className="br-card p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[15px] font-bold text-[#152033]">
                  <span className="text-[24px] font-extrabold tabular-nums mr-1.5">{k.val}</span>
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

        {/* Main split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Active & History */}
          <div className="lg:col-span-6 space-y-5">
            <div className="br-card p-6">
              <h2 className="text-[17px] font-bold text-[#152033]">My Active Routes</h2>
              <p className="text-[12.5px] text-[#6B7280] mt-0.5 mb-4">
                Track your claimed bundles and complete your deliveries.
              </p>
              <div className="space-y-3">
                {activeRoutes.length === 0 ? (
                  <div className="text-center py-8 bg-[#FFF9F4] rounded-xl border border-[#EDE1D6]">
                    <p className="text-sm font-semibold text-[#152033]">
                      {myRoutes.length === 0 ? 'No claimed routes yet' : 'No active routes right now'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setView('volunteer-available-pickups')}
                      className="mt-3 px-4 py-2 rounded-lg bg-[#E85D2A] text-white text-xs font-semibold cursor-pointer"
                    >
                      Claim a Pickup
                    </button>
                  </div>
                ) : (
                  activeRoutes.map((r) => {
                    const isSel = selected?.id === r.id;
                    const routeHub = locatedHubs.find((hub) => hub.name.toLowerCase().includes(r.hubName.toLowerCase())
                      || r.hubName.toLowerCase().includes(hub.name.toLowerCase()))
                      ?? locatedHubs.find((hub) => hub.city.toLowerCase() === r.hubCity.toLowerCase());
                    const routeRequest = shelterRequests.find((request) => request.id === r.shelterRequestId)
                      ?? shelterRequests.find((request) =>
                        request.requesterName.toLowerCase() === r.destinationShelter.toLowerCase()
                        && request.city.toLowerCase() === (r.destinationCity || '').toLowerCase());
                    return (
                      <div
                        key={r.id}
                        onClick={() => setSelectedId(r.id)}
                        className={`rounded-xl border p-4 transition-colors cursor-pointer ${
                          isSel
                            ? 'border-[#E85D2A] bg-[#FFF8F2]'
                            : 'border-[#EDE1D6] bg-white hover:border-[#DFC4B0]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[13.5px] font-bold text-[#152033]">
                            Route <span className="font-mono">{r.id}</span>
                            <span className="mx-2 text-[#D1C7BE]">|</span>
                            Bundle: <span className="font-mono">{r.bundleId}</span>
                            <span className="mx-2 text-[#D1C7BE]">|</span>
                            {r.itemsSummary}
                          </p>
                          <StatusLabel label={r.status} tone={toneForStatus(r.status)} />
                        </div>

                        <div className="mt-3 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                          <div className="text-[12.5px] text-[#4A5568] space-y-1">
                            <p>Pickup: <strong className="text-[#152033]">{r.hubName}</strong>, {r.hubCity}</p>
                            <p className="flex items-center gap-2 flex-wrap">
                              <span>Destination: <strong className="text-[#152033]">{r.destinationShelter}</strong></span>
                              {r.priority !== 'CRITICAL' && (
                                <StatusLabel label={r.priority} tone={toneForStatus(r.priority)} />
                              )}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {r.status === 'Claimed' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openDirections(
                                    `${r.hubName}, ${r.hubCity}`,
                                    volunteerProfile.serviceLocation || `${volunteerProfile.area}, ${volunteerProfile.city}, ${volunteerProfile.state}`,
                                    r.hubCoordinates ?? routeHub?.coordinates,
                                    volunteerLocation?.coordinates,
                                  );
                                  openPinVerification(r, 'pickup');
                                }}
                                className="px-3.5 py-2 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                              >
                                Verify Pickup PIN
                              </button>
                            )}
                            {r.status === 'Picked Up' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openDirections(
                                    r.destinationShelter,
                                    `${r.hubName}, ${r.hubCity}`,
                                    r.destinationCoordinates ?? routeRequest?.coordinates,
                                    r.hubCoordinates ?? routeHub?.coordinates,
                                  );
                                  advanceRouteStatus(r.id, 'In Transit');
                                }}
                                className="px-3.5 py-2 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                              >
                                Start Delivery
                              </button>
                            )}
                            {r.status === 'In Transit' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openPinVerification(r, 'delivery');
                                }}
                                className="px-3.5 py-2 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                              >
                                Verify Delivery PIN
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedId(r.id);
                              }}
                              className="px-3 py-2 rounded-lg border border-[#E2D6CB] bg-white hover:bg-[#FFF5EC] text-[12px] font-semibold text-[#152033] cursor-pointer whitespace-nowrap"
                            >
                              View Details
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Completed History */}
            <div className="br-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[17px] font-bold text-[#152033]">Completed Routes History</h2>
                <span className="text-[12px] font-semibold text-[#6B7280] tabular-nums">
                  {completedRoutes.length} Completed
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EFE5DC] text-[11.5px] font-semibold text-[#4A5568]">
                      <th className="py-2 pr-2">Route ID</th>
                      <th className="py-2 pr-2">Bundle</th>
                      <th className="py-2 pr-2">Destination</th>
                      <th className="py-2 pr-2">Date</th>
                      <th className="py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4ECE4] text-[12.5px]">
                    {completedRoutes.map((r) => (
                      <tr
                        key={r.id}
                        onClick={() => setSelectedId(r.id)}
                        className="hover:bg-[#FFF9F4] cursor-pointer"
                      >
                        <td className="py-3 pr-2 font-mono font-semibold text-[#152033]">{r.id}</td>
                        <td className="py-3 pr-2 font-mono text-[#4A5568]">{r.bundleId}</td>
                        <td className="py-3 pr-2 text-[#2D3748]">{r.destinationShelter}</td>
                        <td className="py-3 pr-2 text-[#4A5568] whitespace-nowrap">{r.completedDate || '—'}</td>
                        <td className="py-3 text-right">
                          <StatusLabel label="Delivered" tone="green" />
                        </td>
                      </tr>
                    ))}
                    {completedRoutes.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-5 text-center text-[#6B7280]">
                          No completed routes yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Selected Route Details + Progress */}
          <div className="lg:col-span-6 space-y-5">
            {selected && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-7 br-card p-5 space-y-3">
                  <h2 className="text-[16px] font-bold text-[#152033]">Selected Route Details</h2>
                  <p className="text-[12.5px] text-[#6B7280]">Route {selected.id} Overview</p>
                  <div className="text-[13px] space-y-1.5 text-[#4A5568]">
                    <p>
                      <strong className="text-[#152033]">Route ID:</strong>{' '}
                      <span className="font-mono">{selected.id}</span> ·{' '}
                      <strong className="text-[#152033]">Bundle ID:</strong>{' '}
                      <span className="font-mono">{selected.bundleId}</span>
                    </p>
                    <p><strong className="text-[#152033]">Items:</strong> {selected.itemsSummary}</p>
                    <p>
                      <strong className="text-[#152033]">Collection Point:</strong> {selected.hubName},{' '}
                      {selected.hubCity}
                    </p>
                    <p><strong className="text-[#152033]">Destination:</strong> {selected.destinationShelter}</p>
                    <p><strong className="text-[#152033]">Status:</strong> {selected.status}</p>
                  </div>
                  <RoutePreviewMap
                    fromLabel={selected.hubName.replace(' Drop-Off', '')}
                    toLabel={selected.destinationShelter}
                    originCoordinates={selectedHubCoordinates}
                    destinationCoordinates={selectedDestinationCoordinates}
                    compact
                    heightClass="h-32"
                  />
                  {selectedDistance !== undefined && (
                    <p className="text-[11.5px] text-[#6B7280]">
                      {selectedDistance.toFixed(1)} km{selectedHub?.coordinatesApproximate || volunteerLocation?.approximate ? ' approx.' : ''} straight-line distance
                    </p>
                  )}
                  {selected.status !== 'Delivered' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (selected.status === 'In Transit') {
                          openPinVerification(selected, 'delivery');
                        } else if (selected.status === 'Claimed') {
                          openDirections(
                            `${selected.hubName}, ${selected.hubCity}`,
                            volunteerProfile.serviceLocation || `${volunteerProfile.area}, ${volunteerProfile.city}, ${volunteerProfile.state}`,
                            selectedHubCoordinates,
                            volunteerLocation?.coordinates,
                          );
                          openPinVerification(selected, 'pickup');
                        } else {
                          openDirections(
                            selected.destinationShelter,
                            `${selected.hubName}, ${selected.hubCity}`,
                            selectedDestinationCoordinates,
                            selectedHubCoordinates,
                          );
                          advanceRouteStatus(selected.id, 'In Transit');
                        }
                      }}
                      className="w-full py-2.5 rounded-lg border border-[#E2D6CB] hover:bg-[#FFF5EC] text-[12.5px] font-semibold text-[#152033] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {selected.status === 'Claimed'
                        ? 'Verify Pickup PIN'
                        : selected.status === 'Picked Up'
                        ? 'Start Delivery Run'
                        : 'Verify Delivery PIN'}{' '}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="md:col-span-5 space-y-4">
                  <div className="rounded-xl bg-[#FFF6EE] border border-[#F0DCC9] p-4">
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="w-4.5 h-4.5 text-[#E85D2A] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[13px] font-bold text-[#152033]">
                          {selected.status === 'Claimed' ? 'Pickup Verification' : 'Delivery Confirmation'}
                        </p>
                        <p className="text-[12px] text-[#4A5568] mt-1 leading-relaxed">
                          Once you reach the destination, confirm the delivery using the
                          recipient&apos;s four-digit PIN.
                        </p>
                        <p className="text-[11px] text-[#9A421D] mt-2">
                          {selected.status === 'Claimed'
                            ? 'Ask the donor to provide the Pickup PIN before confirming collection.'
                            : 'Ask the recipient to provide the Delivery PIN before confirming handoff.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="br-card p-5">
                    <h3 className="text-[14.5px] font-bold text-[#152033] mb-4">
                      Delivery Progress ({selected.id})
                    </h3>
                    <div className="space-y-3.5">
                      {PROGRESS_STEPS.map((s, idx) => {
                        const done = idx < selected.stepIndex;
                        const current = idx === selected.stepIndex;
                        return (
                          <div key={s.title} className="relative flex gap-3">
                            {idx < PROGRESS_STEPS.length - 1 && (
                              <span
                                className={`absolute left-[7px] top-4 bottom-[-14px] w-[2px] ${
                                  done ? 'bg-[#E85D2A]' : 'bg-[#E5DCD3]'
                                }`}
                              />
                            )}
                            <span
                              className={`mt-0.5 w-4 h-4 rounded-full shrink-0 flex items-center justify-center border-2 ${
                                done
                                  ? 'bg-[#E85D2A] border-[#E85D2A] text-white'
                                  : current
                                  ? 'bg-[#FFF0E8] border-[#E85D2A]'
                                  : 'bg-[#F0ECE7] border-[#D8D0C8]'
                              }`}
                            >
                              {done && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                              {current && <span className="w-1.5 h-1.5 rounded-full bg-[#E85D2A]" />}
                            </span>
                            <div>
                              <p
                                className={`text-[12.5px] font-semibold leading-tight ${
                                  done || current ? 'text-[#152033]' : 'text-[#6B7280]'
                                }`}
                              >
                                {s.title}
                              </p>
                              <p className="text-[11px] text-[#6B7280] mt-0.5">
                                {current ? 'Current Step' : done && idx === 0 ? `Claimed on ${selected.claimedAt}` : s.desc}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-[#F0DCC9] bg-gradient-to-r from-[#FFF3E8] to-[#FFECDC] p-5">
              <h3 className="text-[16px] font-bold text-[#152033]">Every Delivery Brings Warmth</h3>
              <p className="text-[13px] text-[#4A5568] mt-0.5">
                Thank you for helping connect donations with people who need them.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4-digit PIN confirmation modal */}
      <Modal
        open={Boolean(pinModalRoute)}
        onClose={() => {
          setPinModalRoute(null);
          setEnteredPin('');
          setPinError('');
        }}
        title={pinVerificationStage === 'pickup' ? 'Verify Pickup PIN' : 'Verify Delivery PIN'}
        subtitle={`Enter the 4-digit ${pinVerificationStage} PIN for Route ${pinModalRoute?.id || ''}.`}
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleConfirmPin} className="space-y-4">
          <div className="rounded-lg bg-[#FFF6EE] border border-[#F0DCC9] p-3 text-xs text-[#7D3212]">
            {pinVerificationStage === 'pickup'
              ? 'Ask the donor to share the Pickup PIN at the collection point.'
              : `Ask ${pinModalRoute?.destinationShelter || 'the recipient'} to share the Delivery PIN at handoff.`}
          </div>
          <label htmlFor="route-verification-pin" className="block text-xs font-semibold text-[#152033]">
            Enter PIN
          </label>
          <input
            id="route-verification-pin"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{4}"
            maxLength={4}
            value={enteredPin}
            onChange={(e) => {
              setEnteredPin(e.target.value.replace(/\D/g, '').slice(0, 4));
              setPinError('');
            }}
            placeholder="0000"
            aria-invalid={Boolean(pinError)}
            className="w-full text-center font-mono text-2xl tracking-[0.5em] px-4 py-3 rounded-xl border border-[#E2D6CB] focus:border-[#E85D2A] focus:outline-none"
          />
          {pinError && (
            <p role="alert" className="text-xs font-medium text-red-700">{pinError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setPinModalRoute(null);
                setEnteredPin('');
                setPinError('');
              }}
              className="px-4 py-2 rounded-lg border border-[#E2D6CB] text-sm font-semibold text-[#152033] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-sm font-semibold cursor-pointer"
            >
              Verify PIN
            </button>
          </div>
        </form>
      </Modal>
    </WinterAtmosphere>
  );
};
