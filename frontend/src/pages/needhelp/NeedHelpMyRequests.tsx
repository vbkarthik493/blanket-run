import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Hourglass,
  Info,
  Plus,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusLabel, WinterAtmosphere, toneForStatus } from '../../components/Brand';
import { RoutePreviewMap } from '../../components/StylizedMap';
import { useLocatedCollectionHubs, useResolvedLocation } from '../../hooks/useLocationData';
import { distanceInKm, isValidGeoPoint } from '../../utils/location';
import { filterShelterRequestsForUser, trackShelterRequest } from '../../utils/shelterRequestTracking';

export const NeedHelpMyRequests: React.FC = () => {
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
  const trackedRequests = useMemo(() => {
    const ownedRequests = filterShelterRequestsForUser(shelterRequests, [
      currentUser?.id,
      currentUser?.email,
      needHelpProfile.id,
      needHelpProfile.email,
    ]);
    return ownedRequests.map((request) => trackShelterRequest(request, donations));
  }, [shelterRequests, donations, currentUser?.id, currentUser?.email, needHelpProfile.id, needHelpProfile.email]);
  const myRequests = useMemo(() => trackedRequests.map((tracked) => tracked.request), [trackedRequests]);

  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return myRequests.filter(
      (r) =>
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q) ||
        r.priority.toLowerCase().includes(q)
    );
  }, [myRequests, query]);

  const selected = myRequests.find((r) => r.id === selectedId) ?? filtered[0] ?? myRequests[0];
  const selectedTracking = trackedRequests.find((tracked) => tracked.request.id === selected?.id);
  const activeBundle = selectedTracking?.activeBundle;
  const requestLocationQuery = useMemo(() => ({
    coordinates: selected?.coordinates,
    address: selected
      ? `${selected.area}, ${selected.city}, ${needHelpProfile.state}, India`
      : needHelpProfile.fullAddress,
    area: selected?.area || needHelpProfile.area,
    city: selected?.city || needHelpProfile.city,
    state: needHelpProfile.state,
    pinCode: needHelpProfile.pinCode,
  }), [
    selected?.coordinates,
    selected?.area,
    selected?.city,
    needHelpProfile.state,
    needHelpProfile.fullAddress,
    needHelpProfile.area,
    needHelpProfile.city,
    needHelpProfile.pinCode,
  ]);
  const { location: requestLocation } = useResolvedLocation(requestLocationQuery, pushToast, false);
  const locatedHubs = useLocatedCollectionHubs(hubs, pushToast);
  const routeHub = locatedHubs.find((hub) => hub.name === activeBundle?.hubName)
    ?? locatedHubs.find((hub) => hub.name.toLowerCase().includes('central library'))
    ?? locatedHubs[0];
  const requestCoordinates = selected?.coordinates ?? requestLocation?.coordinates;
  const routeOriginCoordinates = activeBundle?.hubCoordinates ?? routeHub?.coordinates;
  const routeDestinationCoordinates = activeBundle?.destinationCoordinates ?? requestCoordinates;
  const routeOriginLabel = activeBundle?.hubName || routeHub?.name || 'Collection Hub';
  const routeDestination = activeBundle?.destination || (selected ? `${selected.area}, ${selected.city}` : '');
  const routeDistance = isValidGeoPoint(routeOriginCoordinates) && isValidGeoPoint(routeDestinationCoordinates)
    ? distanceInKm(routeOriginCoordinates, routeDestinationCoordinates)
    : undefined;

  useEffect(() => {
    if (!isAuthenticated) return;
    const refreshTimer = window.setInterval(() => void refreshLiveData(), 15000);
    return () => window.clearInterval(refreshTimer);
  }, [isAuthenticated, refreshLiveData]);
  useEffect(() => {
    if (myRequests.length > 0 && !myRequests.some((request) => request.id === selectedId)) {
      setSelectedId(myRequests[0].id);
    }
  }, [myRequests, selectedId]);

  const pendingCount = myRequests.filter(
    (r) => r.status === 'Pending' || r.status === 'Pickup Scheduled'
  ).length;
  const completedCount = myRequests.filter((r) => r.status === 'Delivered').length;

  return (
    <WinterAtmosphere>
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#152033] tracking-tight">
              My Requests
            </h1>
            <p className="text-[14px] text-[#4A5568] mt-1">
              Track your winter item requests and delivery progress.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setView('needhelp-request-items')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Submit a New Request
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left column */}
          <div className="lg:col-span-8 space-y-5">
            {/* 3 KPI cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label: 'Total Requests', val: myRequests.length, sub: 'Total submitted requests', icon: <ClipboardList className="w-5 h-5 text-[#152033]" /> },
                { label: 'Pending Requests', val: pendingCount, sub: 'Awaiting volunteer', icon: <Hourglass className="w-5 h-5 text-[#152033]" /> },
                { label: 'Completed Requests', val: completedCount, sub: 'All items delivered', icon: <CheckCircle2 className="w-5 h-5 text-[#152033]" /> },
              ].map((k) => (
                <div key={k.label} className="br-card p-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[12.5px] font-semibold text-[#152033]">{k.label}</p>
                    <p className="text-[28px] font-extrabold text-[#152033] mt-1 tabular-nums leading-none">
                      {k.val}
                    </p>
                    <p className="text-[11.5px] text-[#6B7280] mt-1.5">{k.sub}</p>
                  </div>
                  <div className="w-9 h-9 rounded-lg bg-[#FFF3E8] border border-[#F2DEC9] flex items-center justify-center shrink-0">
                    {k.icon}
                  </div>
                </div>
              ))}
            </div>

            {/* History Table */}
            <div className="br-card p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <h2 className="text-[17px] font-bold text-[#152033]">My Request History</h2>
                <div className="relative w-full sm:w-56">
                  <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by Request ID..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E2D6CB] bg-white text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EFE5DC] text-[11.5px] font-semibold text-[#152033]">
                      <th className="py-2.5 pr-2">Request ID</th>
                      <th className="py-2.5 pr-2">Date Submitted</th>
                      <th className="py-2.5 pr-2">Blankets</th>
                      <th className="py-2.5 pr-2">Jackets</th>
                      <th className="py-2.5 pr-2">Priority</th>
                      <th className="py-2.5 pr-2">Status</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4ECE4] text-[12.5px]">
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-[#6B7280]">
                          {myRequests.length === 0
                            ? 'No requests yet. Submit a request to see it here.'
                            : 'No requests match your search.'}
                        </td>
                      </tr>
                    ) : filtered.map((r) => {
                      const isSel = selected?.id === r.id;
                      return (
                        <tr
                          key={r.id}
                          onClick={() => setSelectedId(r.id)}
                          className={`cursor-pointer transition-colors ${
                            isSel ? 'bg-[#FFF6EE]' : 'hover:bg-[#FFFBF7]'
                          }`}
                        >
                          <td className="py-3 pr-2 font-mono font-semibold text-[#152033]">{r.id}</td>
                          <td className="py-3 pr-2 text-[#4A5568] whitespace-nowrap">{r.submittedDate}</td>
                          <td className="py-3 pr-2 text-[#152033] font-medium tabular-nums">{r.blanketsNeeded}</td>
                          <td className="py-3 pr-2 text-[#152033] font-medium tabular-nums">{r.jacketsNeeded}</td>
                          <td className="py-3 pr-2">
                            <StatusLabel label={r.priority} tone={toneForStatus(r.priority)} />
                          </td>
                          <td className="py-3 pr-2">
                            <StatusLabel label={r.status} tone={toneForStatus(r.status)} />
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedId(r.id);
                              }}
                              className="px-3 py-1 rounded-lg border border-[#E6B89C] text-[#B84B1E] hover:bg-[#FFF0E8] text-[11.5px] font-semibold whitespace-nowrap cursor-pointer"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Selected Request Details */}
            {selected && (
              <div className="br-card p-6">
                <h2 className="text-[16.5px] font-bold text-[#152033] mb-4">
                  Selected Request Details — <span className="font-mono">{selected.id}</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-[13px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4A5568]">Submission Date</span>
                    <span className="font-bold text-[#152033]">{selected.submittedDate}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4A5568]">Blankets Requested</span>
                    <span className="font-bold text-[#152033] tabular-nums">
                      {selected.blanketsNeeded} ({selected.blanketsDelivered} Delivered,{' '}
                      {selected.blanketsNeeded - selected.blanketsDelivered} Remaining)
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4A5568]">Account Type</span>
                    <span className="font-bold text-[#152033]">{selected.accountType}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4A5568]">Jackets Requested</span>
                    <span className="font-bold text-[#152033] tabular-nums">
                      {selected.jacketsNeeded} ({selected.jacketsDelivered} Delivered,{' '}
                      {selected.jacketsNeeded - selected.jacketsDelivered} Remaining)
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 items-center">
                    <span className="text-[#4A5568]">Calculated Priority</span>
                    <StatusLabel label={selected.priority} tone={toneForStatus(selected.priority)} />
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4A5568]">People Needing Support</span>
                    <span className="font-bold text-[#152033] tabular-nums">{selected.peopleCount} People</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4A5568]">Delivery Location</span>
                    <span className="font-bold text-[#152033]">{selected.area}, {selected.city}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4A5568]">Current Status</span>
                    <span className="font-bold text-[#152033]">{selected.status}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right column: Vertical Tracker + Volunteer Info */}
          {selected && (
            <div className="lg:col-span-4 space-y-5">
              <div className="br-card p-6">
                <h2 className="text-[16.5px] font-bold text-[#152033] mb-4">
                  Delivery Progress Tracker (<span className="font-mono">{selected.id}</span>)
                </h2>
                <div className="space-y-4">
                  {selected.timeline.map((step, idx) => (
                    <div key={step.label} className="relative flex gap-3">
                      {idx < selected.timeline.length - 1 && (
                        <span
                          className={`absolute left-[7px] top-4 bottom-[-16px] w-[2px] ${
                            step.state === 'done' ? 'bg-[#176B3A]' : 'bg-[#E5DCD3]'
                          }`}
                        />
                      )}
                      <span
                        className={`mt-0.5 w-4 h-4 rounded-full shrink-0 flex items-center justify-center ${
                          step.state === 'done'
                            ? 'bg-[#16A34A] text-white'
                            : step.state === 'active'
                            ? 'bg-[#E85D2A] ring-4 ring-[#FFE3D3]'
                            : 'bg-white border-2 border-[#D1C7BE]'
                        }`}
                      >
                        {step.state === 'done' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-white" />
                        )}
                      </span>
                      <div>
                        <p
                          className={`text-[13px] font-bold leading-tight ${
                            step.state === 'pending' ? 'text-[#6B7280]' : 'text-[#152033]'
                          }`}
                        >
                          {step.label}
                        </p>
                        <p className="text-[11.5px] text-[#6B7280] mt-0.5">{step.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="br-card p-6">
                <h3 className="text-[15.5px] font-bold text-[#152033] mb-3.5">
                  Volunteer &amp; Delivery Information
                </h3>
                <div className="space-y-2.5 text-[12.5px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4A5568]">Volunteer Name</span>
                    <span className="font-bold text-[#152033] text-right">
                      {selected.assignedVolunteer || 'Awaiting assignment'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4A5568]">Current Delivery Status</span>
                    <span className="font-bold text-[#152033] text-right">
                      {selected.assignedVehicle
                        ? `En Route via ${selected.assignedVehicle}`
                        : selected.status}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4A5568]">Expected Delivery Date</span>
                    <span className="font-bold text-[#152033] text-right">
                      {selected.eta || 'Pending dispatch'}
                    </span>
                  </div>
                </div>
                <div className="mt-4 rounded-xl bg-[#FFF6EE] border border-[#F0DCC9] p-3 text-[12px] text-[#4A5568] flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#E85D2A] shrink-0 mt-0.5" />
                  <span>
                    Your items are coordinated with verified volunteers. You will be notified as
                    each delivery step updates.
                  </span>
                </div>
                {selected.status !== 'Pending' && (
                  <>
                    {routeHub && (
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <span className="text-[12px] text-[#4A5568]">
                          Collection hub: {routeHub.name}
                        </span>
                        <StatusLabel label={routeHub.status} tone={toneForStatus(routeHub.status)} />
                      </div>
                    )}
                    <RoutePreviewMap
                      fromLabel={routeOriginLabel}
                      toLabel={routeDestination}
                      originCoordinates={routeOriginCoordinates}
                      destinationCoordinates={routeDestinationCoordinates}
                      compact
                      heightClass="h-40"
                    />
                    {routeDistance !== undefined && (
                      <p className="text-[11.5px] text-[#6B7280]">
                        {routeDistance.toFixed(1)} km{routeHub?.coordinatesApproximate || requestLocation?.approximate ? ' approx.' : ''} straight-line distance
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => openDirections(
                        routeDestination,
                        routeOriginLabel,
                        routeDestinationCoordinates,
                        routeOriginCoordinates,
                      )}
                      className="mt-1 w-full py-2.5 rounded-lg bg-[#152033] text-white text-[12.5px] font-semibold cursor-pointer"
                    >
                      Open Live Delivery Route
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </WinterAtmosphere>
  );
};
