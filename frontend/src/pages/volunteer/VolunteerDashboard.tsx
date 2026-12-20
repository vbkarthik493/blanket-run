import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  MapPin,
  Package,
  Route,
  Shirt,
  Truck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusLabel, WinterAtmosphere, toneForStatus } from '../../components/Brand';

export const VolunteerDashboard: React.FC = () => {
  const {
    volunteerProfile,
    pickups,
    volunteerRoutes,
    hubs,
    shelterRequests,
    claimPickup,
    advanceRouteStatus,
    setView,
    openDirections,
  } = useApp();

  const activeRoutes = volunteerRoutes.filter((r) => r.status !== 'Delivered');
  const completedCount = volunteerProfile.completedDeliveries;
  const totalDeliveredItems =
    volunteerRoutes
      .filter((r) => r.status === 'Delivered')
      .reduce((acc, r) => acc + r.itemCount, 0) + 162;

  const totalBlanketsAvail = hubs.reduce((a, h) => a + h.blankets, 0);
  const totalJacketsAvail = hubs.reduce((a, h) => a + h.jackets, 0);
  const firstName = volunteerProfile.fullName.split(' ')[0] || 'Alex';

  return (
    <WinterAtmosphere>
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8">
        {/* Greeting row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#152033] tracking-tight">
              Hello, {firstName}!
            </h1>
            <p className="text-[14px] text-[#4A5568] mt-1">
              Your time and effort help deliver warmth to people who need it most. Find nearby
              pickups, choose deliveries and make a difference.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setView('volunteer-my-routes')}
              className="px-4 py-2.5 rounded-lg bg-white hover:bg-[#FFF5EC] border border-[#DDD1C6] text-[#152033] text-[13px] font-semibold whitespace-nowrap cursor-pointer"
            >
              View My Routes
            </button>
            <button
              type="button"
              onClick={() => setView('volunteer-available-pickups')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[13px] font-semibold whitespace-nowrap cursor-pointer"
            >
              View Available Pickups <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 KPI cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { value: pickups.length + 8, label: 'Available Pickups', icon: <Package className="w-5 h-5 text-[#152033]" /> },
            { value: activeRoutes.length, label: 'Active Routes', icon: <Route className="w-5 h-5 text-[#152033]" /> },
            { value: completedCount, label: 'Completed Deliveries', icon: <CheckCircle2 className="w-5 h-5 text-[#152033]" /> },
            { value: totalDeliveredItems, label: 'Blankets & Jackets Delivered', icon: <Truck className="w-5 h-5 text-[#152033]" /> },
          ].map((kpi) => (
            <div key={kpi.label} className="br-card p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[28px] font-extrabold text-[#152033] leading-none tabular-nums">
                  {kpi.value}
                </p>
                <p className="text-[12.5px] text-[#4A5568] mt-1.5">{kpi.label}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#FFF3E8] border border-[#F2DEC9] flex items-center justify-center shrink-0">
                {kpi.icon}
              </div>
            </div>
          ))}
        </div>

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6 items-start">
          {/* Left column */}
          <div className="lg:col-span-6 space-y-5">
            {/* Available Bundles to Claim */}
            <div className="br-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-[17px] font-bold text-[#152033]">Available Bundles to Claim</h2>
                  <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                    Find nearby donation bundles and choose a pickup that works for you.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setView('volunteer-available-pickups')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2D6CB] hover:bg-[#FFF5EC] text-[12px] font-semibold text-[#152033] whitespace-nowrap cursor-pointer"
                >
                  View All Available Pickups <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2.5">
                {pickups.slice(0, 3).map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-[#EDE1D6] bg-[#FFFDFB] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-4">
                      <div className="min-w-[88px]">
                        <p className="font-mono text-[13px] font-bold text-[#152033]">{p.bundleId}</p>
                        <p className="text-[11.5px] text-[#6B7280] mt-0.5 tabular-nums">
                          {p.itemType} ({p.quantity})
                        </p>
                      </div>
                      <div>
                        <p className="text-[13.5px] font-bold text-[#152033]">{p.hubName}</p>
                        <p className="text-[11.5px] text-[#6B7280] mt-0.5 tabular-nums">
                          {p.distanceKm} km · {p.destinationShelter}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const route = claimPickup(p.id);
                        if (route) {
                          openDirections(
                            `${p.hubName}, ${p.hubCity}`,
                            'My Location',
                            p.hubCoordinates,
                            volunteerProfile.serviceLocationCoordinates,
                          );
                        }
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Claim Bundle <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {pickups.length === 0 && (
                  <p className="text-sm text-[#6B7280] text-center py-6">
                    All current bundles have been claimed. Check back shortly!
                  </p>
                )}
              </div>
            </div>

            {/* My Active Routes */}
            <div className="br-card p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-[17px] font-bold text-[#152033]">My Active Routes</h2>
                <button
                  type="button"
                  onClick={() => setView('volunteer-my-routes')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2D6CB] hover:bg-[#FFF5EC] text-[12px] font-semibold text-[#152033] whitespace-nowrap cursor-pointer"
                >
                  View All Routes <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EFE5DC] text-[11.5px] font-semibold text-[#4A5568]">
                      <th className="py-2 pr-2">Route ID</th>
                      <th className="py-2 pr-2">Bundle</th>
                      <th className="py-2 pr-2">Destination</th>
                      <th className="py-2 pr-2">Status</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4ECE4] text-[12.5px]">
                    {activeRoutes.slice(0, 3).map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-2 font-mono font-semibold text-[#152033]">{r.id}</td>
                        <td className="py-3 pr-2 text-[#4A5568] whitespace-nowrap">
                          {r.bundleId} ({r.itemsSummary})
                        </td>
                        <td className="py-3 pr-2 text-[#2D3748]">{r.destinationShelter}</td>
                        <td className="py-3 pr-2 text-[#4A5568]">{r.status}</td>
                        <td className="py-3 text-right">
                          {r.status === 'Claimed' && (
                            <button
                              type="button"
                              onClick={() => setView('volunteer-my-routes')}
                              className="px-3 py-1.5 rounded-lg border border-[#E85D2A] text-[#C94B1E] hover:bg-[#FFF2E8] text-[11.5px] font-semibold whitespace-nowrap cursor-pointer"
                            >
                              Verify Pickup PIN
                            </button>
                          )}
                          {r.status === 'Picked Up' && (
                            <button
                              type="button"
                              onClick={() => {
                                openDirections(r.destinationShelter, r.hubName, r.destinationCoordinates, r.hubCoordinates);
                                advanceRouteStatus(r.id, 'In Transit');
                              }}
                              className="px-3 py-1.5 rounded-lg border border-[#E85D2A] text-[#C94B1E] hover:bg-[#FFF2E8] text-[11.5px] font-semibold whitespace-nowrap cursor-pointer"
                            >
                              Start Delivery
                            </button>
                          )}
                          {r.status === 'In Transit' && (
                            <button
                              type="button"
                              onClick={() => setView('volunteer-my-routes')}
                              className="px-3 py-1.5 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[11.5px] font-semibold whitespace-nowrap cursor-pointer"
                            >
                              Verify Delivery PIN
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="lg:col-span-6 space-y-5">
            {/* Community Donation Inventory */}
            <div className="br-card p-6">
              <h2 className="text-[17px] font-bold text-[#152033]">Community Donation Inventory</h2>
              <p className="text-[12.5px] text-[#6B7280] mt-0.5 mb-4">
                Available winter essentials across all shelter needs.
              </p>
              <div className="grid grid-cols-3 gap-3">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#FFF9F4] border border-[#F2E5D8]">
                  <Layers className="w-5 h-5 text-[#E85D2A] shrink-0" />
                  <div>
                    <p className="text-[19px] font-extrabold text-[#152033] leading-none tabular-nums">
                      {totalBlanketsAvail}
                    </p>
                    <p className="text-[11px] text-[#6B7280] mt-1">Blankets Available</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#FFF9F4] border border-[#F2E5D8]">
                  <Shirt className="w-5 h-5 text-[#E85D2A] shrink-0" />
                  <div>
                    <p className="text-[19px] font-extrabold text-[#152033] leading-none tabular-nums">
                      {totalJacketsAvail}
                    </p>
                    <p className="text-[11px] text-[#6B7280] mt-1">Jackets Available</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#FFF9F4] border border-[#F2E5D8]">
                  <Package className="w-5 h-5 text-[#E85D2A] shrink-0" />
                  <div>
                    <p className="text-[19px] font-extrabold text-[#152033] leading-none tabular-nums">
                      {pickups.length + 8}
                    </p>
                    <p className="text-[11px] text-[#6B7280] mt-1">Available Bundles</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Priority Deliveries */}
            <div className="br-card p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-[17px] font-bold text-[#152033]">Priority Deliveries</h2>
                  <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                    Explore requests based on the needs of shelters.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setView('volunteer-available-pickups')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2D6CB] hover:bg-[#FFF5EC] text-[12px] font-semibold text-[#152033] whitespace-nowrap cursor-pointer"
                >
                  View Available Pickups <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {shelterRequests
                  .filter((r) => r.priority === 'CRITICAL' || r.priority === 'HIGH')
                  .slice(0, 2)
                  .map((req) => (
                    <div
                      key={req.id}
                      onClick={() => setView('volunteer-shelter-needs')}
                      className="rounded-xl border border-[#EDE1D6] bg-[#FFFDFB] p-4 hover:border-[#E85D2A] transition-colors cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[13.5px] font-bold text-[#152033]">
                          {req.requesterName} ({req.city})
                        </h3>
                        <StatusLabel label={req.priority} tone={toneForStatus(req.priority)} />
                      </div>
                      <p className="text-[12px] text-[#4A5568] mt-2 tabular-nums">
                        {req.blanketsNeeded} Blankets, {req.jacketsNeeded} Jackets
                      </p>
                      <p className="text-[11.5px] text-[#6B7280] mt-1">{req.area}</p>
                    </div>
                  ))}
              </div>
            </div>

            {/* Nearby Shelter Needs */}
            <div className="br-card p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-[17px] font-bold text-[#152033]">Nearby Shelter Needs</h2>
                <button
                  type="button"
                  onClick={() => setView('volunteer-shelter-needs')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2D6CB] hover:bg-[#FFF5EC] text-[12px] font-semibold text-[#152033] whitespace-nowrap cursor-pointer"
                >
                  Explore All Shelter Needs <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-2.5">
                {hubs.slice(0, 2).map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl border border-[#EDE1D6] bg-[#FFFDFB] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-lg bg-[#FFF2E8] border border-[#F0D6C0] flex items-center justify-center shrink-0">
                        <MapPin className="w-5 h-5 text-[#E85D2A]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-[#152033] truncate">
                          {h.name} ({h.city})
                        </p>
                        <p className="text-[12px] text-[#6B7280] mt-0.5 tabular-nums">
                          {h.blankets} Blankets, {h.jackets} Jackets · {h.distanceKm} km away
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setView('volunteer-shelter-needs')}
                      className="px-3 py-1.5 rounded-lg border border-[#E2D6CB] hover:bg-[#FFF5EC] text-[12px] font-semibold text-[#152033] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      View Details
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom encouragement banner */}
        <div className="rounded-2xl border border-[#F0DCC9] bg-gradient-to-r from-[#FFF3E8] via-[#FFF8F2] to-[#FFF1E4] px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-[17px] font-bold text-[#152033]">Every Delivery Brings Warmth</h3>
            <p className="text-[13px] text-[#4A5568] mt-0.5">
              Thank you for helping bridge donors and people in need across your community.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 shrink-0 tabular-nums">
            <div>
              <p className="text-[20px] font-extrabold text-[#152033] leading-none">{completedCount}</p>
              <p className="text-[11.5px] text-[#6B7280] mt-1">Completed Deliveries</p>
            </div>
            <div>
              <p className="text-[20px] font-extrabold text-[#152033] leading-none">124</p>
              <p className="text-[11.5px] text-[#6B7280] mt-1">Blankets Delivered</p>
            </div>
            <div>
              <p className="text-[20px] font-extrabold text-[#152033] leading-none">60</p>
              <p className="text-[11.5px] text-[#6B7280] mt-1">Jackets Delivered</p>
            </div>
          </div>
        </div>
      </div>
    </WinterAtmosphere>
  );
};
