import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Gift,
  Package,
  Search,
  Truck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusLabel, WinterAtmosphere, toneForStatus } from '../../components/Brand';
import { LocationAutocomplete } from '../../components/LocationAutocomplete';

const FILTERS = ['All', 'Available', 'Ready for Pickup', 'Claimed', 'In Transit', 'Delivered'] as const;

export const DonorMyDonations: React.FC = () => {
  const { donorDonations, setView, openDirections } = useApp();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<(typeof FILTERS)[number]>('All');
  const [selectedId, setSelectedId] = useState<string>(donorDonations[0]?.id || '');

  const filtered = useMemo(() => {
    return donorDonations.filter((d) => {
      const matchStatus = statusFilter === 'All' || d.status === statusFilter;
      const q = query.trim().toLowerCase();
      const locationTerms = q.split(',').map((term) => term.trim()).filter(Boolean);
      const matchQuery =
        !q ||
        d.id.toLowerCase().includes(q) ||
        d.itemType.toLowerCase().includes(q) ||
        d.hubName.toLowerCase().includes(q) ||
        locationTerms.some((term) =>
          d.hubName.toLowerCase().includes(term) || d.city.toLowerCase().includes(term)
        );
      return matchStatus && matchQuery;
    });
  }, [donorDonations, query, statusFilter]);

  const selected = donorDonations.find((d) => d.id === selectedId) ?? filtered[0] ?? donorDonations[0];

  const totalBlankets =
    donorDonations.filter((d) => d.itemType === 'Blankets').reduce((acc, d) => acc + d.quantity, 0);
  const totalJackets =
    donorDonations.filter((d) => d.itemType === 'Jackets').reduce((acc, d) => acc + d.quantity, 0);
  const inTransitCount = donorDonations.filter((d) => d.status === 'In Transit').length;
  const readyCount =
    donorDonations.filter((d) => d.status === 'Ready for Pickup' || d.status === 'Available').length;
  const deliveredCount = donorDonations.filter((d) => d.status === 'Delivered').length;

  return (
    <WinterAtmosphere>
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8">
        <div className="mb-5">
          <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#152033] tracking-tight">
            My Donations
          </h1>
          <p className="text-[14px] text-[#4A5568] mt-1">
            Track your registered donations, current dispatch status, and delivery progress.
          </p>
        </div>

        {/* Search + Filter bar */}
        <div className="flex flex-wrap items-center gap-2.5 mb-6">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
            <LocationAutocomplete
              value={query}
              onChange={setQuery}
              onSelect={() => undefined}
              placeholder="Search by donation ID, item, or collection point..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E2D6CB] bg-white text-[13px] text-[#152033] placeholder:text-[#9CA3AF] focus:border-[#E85D2A] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTERS.map((f) => {
              const active = statusFilter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`px-3.5 py-2 rounded-full text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#E85D2A] text-white'
                      : 'bg-white border border-[#E2D6CB] text-[#4A5568] hover:border-[#E85D2A]'
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Donations', val: donorDonations.length, icon: <Gift className="w-5 h-5 text-[#152033]" /> },
            { label: 'In Transit', val: inTransitCount, icon: <Truck className="w-5 h-5 text-[#152033]" /> },
            { label: 'Ready for Pickup', val: readyCount, icon: <Package className="w-5 h-5 text-[#152033]" /> },
            { label: 'Completed Deliveries', val: deliveredCount, icon: <CheckCircle2 className="w-5 h-5 text-[#152033]" /> },
          ].map((stat) => (
            <div key={stat.label} className="br-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-[#FFF3E8] border border-[#F0DCC9] flex items-center justify-center shrink-0">
                {stat.icon}
              </div>
              <div>
                <p className="text-[26px] font-extrabold text-[#152033] leading-none tabular-nums">
                  {stat.val}
                </p>
                <p className="text-[12.5px] text-[#4A5568] mt-1">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Main 2-column Tracking Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Table */}
          <div className="lg:col-span-8 space-y-4">
            <div className="br-card p-6">
              <h2 className="text-[17px] font-bold text-[#152033] mb-4">
                Donation History &amp; Tracking
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EFE5DC] text-[12px] font-semibold text-[#152033]">
                      <th className="py-2.5 pr-3">Donation ID</th>
                      <th className="py-2.5 pr-3">Date</th>
                      <th className="py-2.5 pr-3">Item Type</th>
                      <th className="py-2.5 pr-3">Quantity</th>
                      <th className="py-2.5 pr-3">Collection Hub</th>
                      <th className="py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4ECE4] text-[13px]">
                    {filtered.map((d) => {
                      const isSel = selected?.id === d.id;
                      return (
                        <tr
                          key={d.id}
                          onClick={() => setSelectedId(d.id)}
                          className={`cursor-pointer transition-colors ${
                            isSel ? 'bg-[#FFF5EC]' : 'hover:bg-[#FFFBF7]'
                          }`}
                        >
                          <td className="py-3.5 pr-3 font-mono font-semibold text-[#152033] tabular-nums">
                            {d.id}
                          </td>
                          <td className="py-3.5 pr-3 text-[#4A5568] whitespace-nowrap">{d.date}</td>
                          <td className="py-3.5 pr-3 text-[#2D3748]">{d.itemType}</td>
                          <td className="py-3.5 pr-3 font-semibold text-[#152033] tabular-nums">
                            {d.quantity}
                          </td>
                          <td className="py-3.5 pr-3 text-[#4A5568]">{d.hubName}</td>
                          <td className="py-3.5 text-right">
                            <StatusLabel label={d.status} tone={toneForStatus(d.status)} />
                          </td>
                        </tr>
                      );
                    })}
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-sm text-[#6B7280]">
                          {donorDonations.length === 0
                            ? 'No donations yet.'
                            : 'No donations match your current filter.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-4 mt-2 border-t border-[#F4ECE4] text-[12.5px] text-[#6B7280]">
                <span className="tabular-nums">
                  Showing {filtered.length} of {donorDonations.length} donations
                </span>
                <button
                  type="button"
                  onClick={() => setView('donor-dashboard')}
                  className="inline-flex items-center gap-1 font-semibold text-[#C94B1E] hover:underline cursor-pointer"
                >
                  Register New Donation <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-[#FFF3E8] border border-[#F0DCC9] px-5 py-3.5 text-[13px] text-[#152033]">
              <strong>Your Kindness Makes a Difference</strong> — {totalBlankets} Blankets and{' '}
              {totalJackets} Jackets contributed, with {deliveredCount} successful deliveries to
              shelters.
            </div>
          </div>

          {/* Right details & timeline */}
          {selected && (
            <div className="lg:col-span-4 br-card p-6">
              <h2 className="text-[17px] font-bold text-[#152033]">
                Donation Details — {selected.id}
              </h2>
              <p className="text-[13.5px] font-semibold text-[#152033] mt-3">
                {selected.id} · {selected.itemType} ({selected.quantity} Items)
              </p>
              <div className="mt-2 space-y-1 text-[13px] text-[#4A5568]">
                <p>
                  <span className="text-[#6B7280]">Drop-off location:</span> {selected.hubName} ·{' '}
                  {selected.city}
                </p>
                <p>
                  <span className="text-[#6B7280]">Delivery destination:</span>{' '}
                  {selected.destination}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#EFE5DC]">
                <p className="text-[13.5px] font-bold text-[#152033] mb-3.5">Tracker</p>
                <div className="space-y-4">
                  {selected.timeline.map((step, idx) => (
                    <div key={step.label} className="relative flex gap-3">
                      {idx < selected.timeline.length - 1 && (
                        <span
                          className={`absolute left-[5.5px] top-4 bottom-[-14px] w-[2px] ${
                            step.completed ? 'bg-[#E85D2A]' : 'bg-[#E5DCD3]'
                          }`}
                        />
                      )}
                      <span
                        className={`mt-1 w-3 h-3 rounded-full shrink-0 border-2 ${
                          step.completed
                            ? 'bg-[#E85D2A] border-[#E85D2A]'
                            : 'bg-white border-[#D1C7BE]'
                        }`}
                      />
                      <p
                        className={`text-[12.5px] leading-snug ${
                          step.completed ? 'text-[#152033] font-medium' : 'text-[#6B7280]'
                        }`}
                      >
                        <span className="font-semibold">{step.timestamp}</span> — {step.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#EFE5DC] text-[13px] text-[#152033]">
                <span className="text-[#4A5568]">Estimated Arrival: </span>
                <span className="font-bold">{selected.eta}</span>
              </div>
              {selected.status !== 'Available' && selected.status !== 'Delivered' && (
                <button
                  type="button"
                  onClick={() =>
                    openDirections(
                      selected.destination,
                      selected.hubName,
                      selected.destinationCoordinates,
                      selected.hubCoordinates,
                    )
                  }
                  className="mt-4 w-full py-2.5 rounded-lg bg-[#152033] text-white text-[12.5px] font-semibold cursor-pointer"
                >
                  Open Donation Tracking Route
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </WinterAtmosphere>
  );
};
