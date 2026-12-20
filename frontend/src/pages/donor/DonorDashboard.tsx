import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Copy,
  HeartHandshake,
  Layers,
  MapPin,
  Plus,
  Shirt,
  Truck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusLabel, WinterAtmosphere, toneForStatus } from '../../components/Brand';
import { CollectionHub } from '../../types';
import { Modal } from '../../components/Modal';

export const DonorDashboard: React.FC = () => {
  const {
    donorProfile,
    donorDonations,
    hubs,
    setView,
    registerDonation,
    selectedDonateHubId,
    setSelectedDonateHubId,
    pushToast,
  } = useApp();

  const [itemType, setItemType] = useState<'Blankets' | 'Jackets' | 'Sleeping Bags'>('Blankets');
  const [quantity, setQuantity] = useState<number>(10);
  const [hubId, setHubId] = useState<string>(selectedDonateHubId || hubs[0]?.id || 'hub-1');
  const [notes, setNotes] = useState<string>('');
  const [detailHub, setDetailHub] = useState<CollectionHub | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedDonateHubId) {
      setHubId(selectedDonateHubId);
      setSelectedDonateHubId(null);
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [selectedDonateHubId, setSelectedDonateHubId]);

  const totalDonations = donorDonations.length;
  const blanketsDonated =
    donorDonations.filter((d) => d.itemType === 'Blankets').reduce((acc, d) => acc + d.quantity, 0);
  const jacketsDonated =
    donorDonations.filter((d) => d.itemType === 'Jackets').reduce((acc, d) => acc + d.quantity, 0);
  const completedDeliveries =
    donorDonations.filter((d) => d.status === 'Delivered').length;
  const activeDonations = donorDonations.filter((donation) => donation.status !== 'Delivered');

  const firstName = donorProfile.fullName.split(' ')[0] || 'David';

  const copyPickupPin = async (pin: string) => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable in this browser.');
      await navigator.clipboard.writeText(pin);
      pushToast('Pickup PIN copied.');
    } catch (error) {
      pushToast(
        error instanceof Error ? error.message : 'Could not copy the Pickup PIN.',
        'error',
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quantity < 1) return;
    registerDonation(itemType, quantity, hubId, notes.trim());
    setNotes('');
    setQuantity(10);
  };

  return (
    <WinterAtmosphere>
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8">
        {/* Top Greeting Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#152033] tracking-tight">
              Hello, {firstName}!
            </h1>
            <p className="text-[14px] text-[#4A5568] mt-1">
              Your generosity brings warmth and comfort to people who need it most. Every donation
              makes a difference.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setView('donor-collection-points')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-[#FFF5EC] border border-[#DDD1C6] text-[#152033] text-[13px] font-semibold whitespace-nowrap cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-[#4A5568]" /> Find Collection Points
            </button>
            <button
              type="button"
              onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[13px] font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Register a Donation
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            {
              label: 'Total Donations',
              value: totalDonations,
              sub: 'Total Donations Registered',
              icon: <HeartHandshake className="w-5 h-5 text-[#E85D2A]" />,
            },
            {
              label: 'Blankets Donated',
              value: blanketsDonated,
              sub: 'Blankets Contributed',
              icon: <Layers className="w-5 h-5 text-[#E85D2A]" />,
            },
            {
              label: 'Jackets Donated',
              value: jacketsDonated,
              sub: 'Jackets Contributed',
              icon: <Shirt className="w-5 h-5 text-[#E85D2A]" />,
            },
            {
              label: 'Completed Deliveries',
              value: completedDeliveries,
              sub: 'Donations Successfully Delivered',
              icon: <Truck className="w-5 h-5 text-[#E85D2A]" />,
            },
          ].map((kpi) => (
            <div key={kpi.label} className="br-card p-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-[12.5px] font-semibold text-[#152033]">{kpi.label}</p>
                <p className="text-[30px] font-extrabold text-[#152033] leading-tight mt-1.5 tabular-nums">
                  {kpi.value}
                </p>
                <p className="text-[12px] text-[#6B7280] mt-1">{kpi.sub}</p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-[#FFF3E8] border border-[#F3DFCE] flex items-center justify-center shrink-0">
                {kpi.icon}
              </div>
            </div>
          ))}
        </div>

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6 items-start">
          {/* Left column */}
          <div className="lg:col-span-6 space-y-5">
            <div ref={formRef} className="br-card p-6">
              <h2 className="text-[18px] font-bold text-[#152033]">Register a Donation</h2>
              <p className="text-[13px] text-[#6B7280] mt-0.5 mb-5">
                Have extra blankets or jackets? Register your donation and help someone stay warm.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                      Donation Item
                    </label>
                    <select
                      value={itemType}
                      onChange={(e) => setItemType(e.target.value as 'Blankets' | 'Jackets' | 'Sleeping Bags')}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2C8] bg-white text-[13.5px] text-[#152033] focus:border-[#E85D2A] focus:outline-none"
                    >
                      <option value="Blankets">Blankets</option>
                      <option value="Jackets">Jackets</option>
                      <option value="Sleeping Bags">Sleeping Bags</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2C8] bg-white text-[13.5px] text-[#152033] tabular-nums focus:border-[#E85D2A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                      Collection Point
                    </label>
                    <select
                      value={hubId}
                      onChange={(e) => setHubId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2C8] bg-white text-[13.5px] text-[#152033] focus:border-[#E85D2A] focus:outline-none"
                    >
                      {hubs.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} ({h.city})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                      Additional Notes (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Packaged in clean, weatherproof bags..."
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DDD2C8] bg-white text-[13px] text-[#152033] placeholder:text-[#9CA3AF] focus:border-[#E85D2A] focus:outline-none resize-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  Submit Donation <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* My Recent Donations */}
            <div className="br-card p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="text-[17px] font-bold text-[#152033]">My Recent Donations</h2>
                <button
                  type="button"
                  onClick={() => setView('donor-my-donations')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2D6CB] hover:bg-[#FFF5EC] text-[12px] font-semibold text-[#152033] whitespace-nowrap cursor-pointer"
                >
                  View All Donations <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="mb-5 space-y-3">
                {activeDonations.map((donation) => (
                  <div
                    key={`pin-${donation.id}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#F0DCC9] bg-[#FFF8F2] p-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#152033]">
                        {donation.id} · {donation.quantity} {donation.itemType}
                      </p>
                      <p className="mt-1 text-xs text-[#6B7280]">
                        {donation.hubName} · {donation.status}
                      </p>
                      <p className="mt-2 text-xs text-[#4A5568]">
                        Share this PIN with the volunteer at pickup.
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <div className="rounded-lg border border-[#F1C5AA] bg-white px-3 py-2 text-center">
                        <span className="block text-[10px] font-bold uppercase tracking-wide text-[#9A421D]">
                          Pickup PIN
                        </span>
                        <span className="font-mono text-lg font-extrabold tracking-[0.2em] text-[#152033]">
                          {donation.pickupPin || '----'}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={!donation.pickupPin}
                        onClick={() => donation.pickupPin && void copyPickupPin(donation.pickupPin)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2D6CB] bg-white px-3 py-2 text-xs font-semibold text-[#152033] hover:bg-[#FFF5EC] disabled:opacity-50 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </button>
                    </div>
                  </div>
                ))}
                {donorDonations.length === 0 && (
                  <p className="rounded-xl border border-dashed border-[#E2D6CB] px-4 py-6 text-center text-sm text-[#6B7280]">
                    No donations yet. Register your first donation to see it here.
                  </p>
                )}
                {donorDonations.length > 0 && activeDonations.length === 0 && (
                  <p className="rounded-xl border border-dashed border-[#E2D6CB] px-4 py-6 text-center text-sm text-[#6B7280]">
                    No active donations right now.
                  </p>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EFE5DC] text-[11.5px] font-semibold text-[#4A5568]">
                      <th className="py-2.5 pr-3">Donation ID</th>
                      <th className="py-2.5 pr-3">Item Type</th>
                      <th className="py-2.5 pr-3">Quantity</th>
                      <th className="py-2.5 pr-3">Collection Point</th>
                      <th className="py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4ECE4] text-[13px]">
                    {donorDonations.slice(0, 4).map((d) => (
                      <tr key={d.id} className="hover:bg-[#FFF9F4] transition-colors">
                        <td className="py-3 pr-3 font-mono font-medium text-[#152033] tabular-nums">
                          {d.id}
                        </td>
                        <td className="py-3 pr-3 text-[#2D3748]">{d.itemType}</td>
                        <td className="py-3 pr-3 text-[#152033] font-medium tabular-nums">{d.quantity}</td>
                        <td className="py-3 pr-3 text-[#4A5568]">{d.hubName}</td>
                        <td className="py-3 text-right">
                          <StatusLabel label={d.status} tone={toneForStatus(d.status)} />
                        </td>
                      </tr>
                    ))}
                    {donorDonations.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-sm text-[#6B7280]">
                          No donations yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right column: Available Collection Points */}
          <div className="lg:col-span-6 br-card p-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
              <div>
                <h2 className="text-[18px] font-bold text-[#152033]">Available Collection Points</h2>
                <p className="text-[13px] text-[#6B7280] mt-0.5">
                  Find convenient locations to drop off your winter essentials.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView('donor-collection-points')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2D6CB] hover:bg-[#FFF5EC] text-[12px] font-semibold text-[#152033] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore All Collection Points <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              {hubs.slice(0, 4).map((hub) => (
                <div
                  key={hub.id}
                  className="rounded-xl border border-[#EDE1D6] bg-[#FFFDFB] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[#DFC4B0] transition-colors"
                >
                  <div>
                    <h3 className="text-[14.5px] font-bold text-[#152033]">{hub.name}</h3>
                    <p className="text-[12.5px] text-[#4A5568] mt-0.5">
                      {hub.city} · {hub.address.split(',')[0]}
                    </p>
                    <p className="text-[12px] text-[#6B7280] mt-1 tabular-nums">
                      {hub.blankets} Blankets · {hub.jackets} Jackets Available
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailHub(hub)}
                    className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#FFF3E8] border border-[#DFD2C7] text-[12.5px] font-semibold text-[#152033] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    View Details
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom impact banner */}
        <div className="rounded-2xl border border-[#F0DCC9] bg-gradient-to-r from-[#FFF3E8] via-[#FFF8F2] to-[#FFF1E4] px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-[17px] font-bold text-[#152033]">
              Your Kindness Makes a Difference
            </h3>
            <p className="text-[13px] text-[#4A5568] mt-0.5">
              Every blanket and jacket you contribute brings us one step closer to a warmer
              community.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <span className="px-3.5 py-2 rounded-lg bg-white border border-[#EDE1D6] text-[12.5px] font-bold text-[#152033] tabular-nums">
              {blanketsDonated} Blankets Contributed
            </span>
            <span className="px-3.5 py-2 rounded-lg bg-white border border-[#EDE1D6] text-[12.5px] font-bold text-[#152033] tabular-nums">
              {jacketsDonated} Jackets Contributed
            </span>
            <span className="px-3.5 py-2 rounded-lg bg-white border border-[#EDE1D6] text-[12.5px] font-bold text-[#152033] tabular-nums">
              {completedDeliveries} Successful Deliveries
            </span>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(detailHub)}
        onClose={() => setDetailHub(null)}
        title={detailHub?.name || ''}
        subtitle={detailHub?.address}
      >
        {detailHub && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusLabel label={detailHub.status} tone={toneForStatus(detailHub.status)} />
              <span className="text-sm text-[#4A5568] tabular-nums">{detailHub.distanceKm} km away</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-lg bg-[#FFF7F0] border border-[#EDE1D6] p-3 text-center">
                <p className="text-lg font-extrabold text-[#152033] tabular-nums">{detailHub.blankets}</p>
                <p className="text-[11px] text-[#6B7280]">Blankets</p>
              </div>
              <div className="rounded-lg bg-[#FFF7F0] border border-[#EDE1D6] p-3 text-center">
                <p className="text-lg font-extrabold text-[#152033] tabular-nums">{detailHub.jackets}</p>
                <p className="text-[11px] text-[#6B7280]">Jackets</p>
              </div>
              <div className="rounded-lg bg-[#FFF7F0] border border-[#EDE1D6] p-3 text-center">
                <p className="text-lg font-extrabold text-[#152033] tabular-nums">{detailHub.sleepingBags}</p>
                <p className="text-[11px] text-[#6B7280]">Sleeping Bags</p>
              </div>
            </div>
            <div className="text-sm text-[#4A5568] space-y-1">
              <p><strong className="text-[#152033]">Hours:</strong> {detailHub.hours}</p>
              <p><strong className="text-[#152033]">Phone:</strong> {detailHub.phone}</p>
              {detailHub.notes && <p><strong className="text-[#152033]">Notes:</strong> {detailHub.notes}</p>}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDetailHub(null)}
                className="px-4 py-2 rounded-lg border border-[#E2D6CB] text-sm font-semibold text-[#152033] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setHubId(detailHub.id);
                  setDetailHub(null);
                  formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="px-4 py-2 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-sm font-semibold cursor-pointer"
              >
                Donate Here →
              </button>
            </div>
          </div>
        )}
      </Modal>
    </WinterAtmosphere>
  );
};
