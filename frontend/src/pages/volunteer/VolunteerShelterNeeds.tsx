import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Info,
  Layers,
  Search,
  Shirt,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ShelterRequest } from '../../types';
import { StatusLabel, WinterAtmosphere, toneForStatus } from '../../components/Brand';
import { RoutePreviewMap } from '../../components/StylizedMap';
import { Modal } from '../../components/Modal';
import { LocationAutocomplete } from '../../components/LocationAutocomplete';

export const VolunteerShelterNeeds: React.FC = () => {
  const { shelterRequests, setView, reviewShelterRequest } = useApp();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(shelterRequests[0]?.id || 'REQ-401');
  const [infoModal, setInfoModal] = useState<ShelterRequest | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const locationTerms = q.split(',').map((term) => term.trim()).filter(Boolean);
    return shelterRequests.filter(
      (r) =>
        !q ||
        r.requesterName.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q) ||
        r.area.toLowerCase().includes(q) ||
        locationTerms.some((term) =>
          r.city.toLowerCase().includes(term) || r.area.toLowerCase().includes(term)
        )
    );
  }, [shelterRequests, query]);

  const selected = shelterRequests.find((r) => r.id === selectedId) ?? filtered[0] ?? shelterRequests[0];

  const activeCount = shelterRequests.filter((r) => r.status !== 'Delivered').length + 19;
  const urgentCount = shelterRequests.filter((r) => r.priority === 'CRITICAL' || r.priority === 'HIGH').length + 3;
  const totalBlankets = shelterRequests.reduce((a, r) => a + r.blanketsNeeded, 0) + 301;
  const totalJackets = shelterRequests.reduce((a, r) => a + r.jacketsNeeded, 0) + 151;

  const pctFulfilled = selected
    ? Math.round(
        ((selected.blanketsDelivered + selected.jacketsDelivered) /
          Math.max(1, selected.blanketsNeeded + selected.jacketsNeeded)) *
          100
      )
    : 0;

  return (
    <WinterAtmosphere>
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#152033] tracking-tight">
              Shelter Needs
            </h1>
            <p className="text-[14px] text-[#4A5568] mt-1">
              Explore winter assistance requests, understand their urgency, and help deliver
              blankets and jackets to people who need them most.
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
            { val: activeCount, label: 'Active Requests Across Shelters', icon: <Building2 className="w-5 h-5 text-[#152033]" /> },
            { val: urgentCount, label: 'Requiring Urgent Delivery', icon: <AlertCircle className="w-5 h-5 text-[#152033]" /> },
            { val: totalBlankets, label: 'Total Blankets Requested', icon: <Layers className="w-5 h-5 text-[#152033]" /> },
            { val: totalJackets, label: 'Total Jackets Requested', icon: <Shirt className="w-5 h-5 text-[#152033]" /> },
          ].map((k) => (
            <div key={k.label} className="br-card p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[26px] font-extrabold text-[#152033] leading-none tabular-nums">
                  {k.val}
                </p>
                <p className="text-[12px] text-[#4A5568] mt-1.5">{k.label}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#FFF3E8] border border-[#F2DEC9] flex items-center justify-center shrink-0">
                {k.icon}
              </div>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className="relative max-w-lg mb-5">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
          <LocationAutocomplete
            value={query}
            onChange={setQuery}
            onSelect={() => undefined}
            placeholder="Search by shelter name, request ID, or location..."
            className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E2D6CB] bg-white text-[13px] focus:border-[#E85D2A] focus:outline-none"
          />
        </div>

        {/* Main Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left requests list */}
          <div className="lg:col-span-6 br-card p-5">
            <h2 className="text-[16px] font-bold text-[#152033] mb-4">
              Active Shelter &amp; Individual Requests
            </h2>
            <div className="space-y-3 max-h-[540px] overflow-y-auto warm-scroll pr-1">
              {filtered.map((req) => {
                const isSel = selected?.id === req.id;
                return (
                  <div
                    key={req.id}
                    onClick={() => setSelectedId(req.id)}
                    className={`rounded-xl border p-4 transition-colors cursor-pointer ${
                      isSel
                        ? 'border-[#E85D2A] bg-[#FFF8F2]'
                        : 'border-[#EDE1D6] bg-white hover:border-[#DFC4B0]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-[14.5px] font-bold text-[#152033]">
                          {req.accountType === 'Individual / Family'
                            ? `Individual Request #${req.id}`
                            : req.requesterName}
                        </h3>
                        <p className="text-[12px] text-[#6B7280] mt-0.5 tabular-nums">
                          {req.city} · {req.area} | <span className="font-mono">{req.id}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <StatusLabel label={req.priority} tone={toneForStatus(req.priority)} />
                        <StatusLabel label={req.status} tone={toneForStatus(req.status)} />
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-[#152033] tabular-nums">
                          {req.blanketsNeeded} Blankets Needed · {req.jacketsNeeded} Jackets Needed
                        </p>
                        <p className="text-[12px] text-[#4A5568] mt-0.5 line-clamp-2">{req.summary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(req.id);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#E2D6CB] bg-white hover:bg-[#FFF5EC] text-[12px] font-semibold text-[#152033] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right selected details */}
          <div className="lg:col-span-6 space-y-4">
            {selected && (
              <div className="br-card p-6">
                <h2 className="text-[17px] font-bold text-[#152033] mb-4">
                  Selected Request Details — <span className="font-mono">{selected.id}</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-[13px]">
                  <div className="space-y-4">
                    <div>
                      <p className="font-bold text-[#152033] text-[15px]">{selected.requesterName}</p>
                      <p className="text-[#6B7280] mt-0.5">
                        {selected.city} · {selected.area}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#152033] mb-1">Required Items</p>
                      <p className="text-[#4A5568] tabular-nums">
                        Blankets: {selected.blanketsNeeded} Needed ({selected.blanketsDelivered} Delivered,{' '}
                        {selected.blanketsNeeded - selected.blanketsDelivered} Remaining)
                      </p>
                      <p className="text-[#4A5568] tabular-nums">
                        Jackets: {selected.jacketsNeeded} Needed ({selected.jacketsDelivered} Delivered,{' '}
                        {selected.jacketsNeeded - selected.jacketsDelivered} Remaining)
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#152033] mb-1">Urgency Information</p>
                      <p className="text-[#4A5568] leading-relaxed">{selected.summary}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#152033] mb-1.5">Progress Timeline</p>
                      <div className="h-2 rounded-full bg-[#EFE5DC] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#E85D2A] transition-all"
                          style={{ width: `${pctFulfilled}%` }}
                        />
                      </div>
                      <p className="text-[12px] text-[#6B7280] mt-1.5 tabular-nums">
                        {pctFulfilled}% Fulfilled —{' '}
                        {selected.blanketsNeeded +
                          selected.jacketsNeeded -
                          (selected.blanketsDelivered + selected.jacketsDelivered)}{' '}
                        Items Pending
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="font-semibold text-[#152033] mb-1">Priority Level</p>
                      <StatusLabel label={selected.priority} tone={toneForStatus(selected.priority)} />
                    </div>
                    <div>
                      <p className="font-semibold text-[#152033] mb-1">Request Status</p>
                      <p className="text-[#4A5568]">{selected.status}</p>
                    </div>
                    {selected.status === 'Pending' && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => reviewShelterRequest(selected.id, false)}
                          className="px-3 py-2 rounded-lg border border-[#E2D6CB] bg-white text-[12px] font-semibold text-[#152033] cursor-pointer"
                        >
                          Needs Review
                        </button>
                        <button
                          type="button"
                          onClick={() => reviewShelterRequest(selected.id, true)}
                          className="px-3 py-2 rounded-lg bg-[#E85D2A] text-[12px] font-semibold text-white cursor-pointer"
                        >
                          Approve Request
                        </button>
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-[#152033] mb-2">Delivery Route Preview</p>
                      <RoutePreviewMap
                        fromLabel="Nearby Hub"
                        toLabel={selected.requesterName}
                        destinationCoordinates={selected.coordinates}
                        compact
                        heightClass="h-28"
                      />
                      <button
                        type="button"
                        onClick={() => setInfoModal(selected)}
                        className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2D6CB] bg-white hover:bg-[#FFF5EC] text-[12.5px] font-semibold text-[#152033] cursor-pointer"
                      >
                        View Full Request Info <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="rounded-xl bg-[#FFF9F4] border border-[#EFE3D8] p-3 text-[12px] text-[#4A5568] flex items-start gap-2">
                      <Info className="w-4 h-4 text-[#E85D2A] shrink-0 mt-0.5" />
                      <span>
                        Available pickups for this shelter can be claimed on the Available Pickups
                        page.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-[#F0DCC9] bg-gradient-to-r from-[#FFF3E8] to-[#FFECDC] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-[16px] font-bold text-[#152033]">Every Delivery Brings Warmth</h3>
                <p className="text-[12.5px] text-[#4A5568] mt-0.5">
                  Explore community needs, choose a delivery that works for you, and help bring
                  warmth to those who need it most.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView('volunteer-available-pickups')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[12.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore Available Pickups <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(infoModal)}
        onClose={() => setInfoModal(null)}
        title={`Request Info — ${infoModal?.id || ''}`}
        subtitle={infoModal?.requesterName}
      >
        {infoModal && (
          <div className="space-y-4 text-sm text-[#4A5568]">
            <div className="flex items-center gap-2">
              <StatusLabel label={infoModal.priority} tone={toneForStatus(infoModal.priority)} />
              <StatusLabel label={infoModal.status} tone={toneForStatus(infoModal.status)} />
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#FFF7F0] border border-[#EDE1D6] p-4">
              <div>
                <p className="text-xs text-[#6B7280]">Location</p>
                <p className="font-semibold text-[#152033]">{infoModal.area}, {infoModal.city}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">People Supported</p>
                <p className="font-semibold text-[#152033] tabular-nums">{infoModal.peopleCount} People</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Blankets Needed</p>
                <p className="font-semibold text-[#152033] tabular-nums">{infoModal.blanketsNeeded}</p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Jackets Needed</p>
                <p className="font-semibold text-[#152033] tabular-nums">{infoModal.jacketsNeeded}</p>
              </div>
            </div>
            <p><strong className="text-[#152033]">Summary:</strong> {infoModal.summary}</p>
            {infoModal.notes && <p><strong className="text-[#152033]">Drop-off Notes:</strong> {infoModal.notes}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="px-4 py-2 rounded-lg border border-[#E2D6CB] font-semibold text-[#152033] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setInfoModal(null);
                  setView('volunteer-available-pickups');
                }}
                className="px-4 py-2 rounded-lg bg-[#E85D2A] text-white font-semibold cursor-pointer"
              >
                Find Matching Pickup →
              </button>
            </div>
          </div>
        )}
      </Modal>
    </WinterAtmosphere>
  );
};
