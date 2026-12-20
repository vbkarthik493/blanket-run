import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  Lock,
  MapPin,
  Shirt,
  User,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { WinterAtmosphere } from '../../components/Brand';
import { GeoPoint } from '../../types';
import { LocationAutocomplete, LocationPlace } from '../../components/LocationAutocomplete';

export const NeedHelpRequestItems: React.FC = () => {
  const { needHelpProfile, submitNeedHelpRequest } = useApp();

  const [blankets, setBlankets] = useState(2);
  const [jackets, setJackets] = useState(2);
  const [peopleCount, setPeopleCount] = useState(4);
  const [address, setAddress] = useState('Apartment 4B, 12 Park Avenue, Danavaipeta');
  const [addressCoordinates, setAddressCoordinates] = useState<GeoPoint | undefined>();
  const [city, setCity] = useState(needHelpProfile.city || 'Rajahmundry');
  const [notes, setNotes] = useState('');

  // Urgency Assessment answers
  const [noShelter, setNoShelter] = useState<boolean>(false);
  const [vulnerable, setVulnerable] = useState<boolean>(true);
  const [zeroBlankets, setZeroBlankets] = useState<boolean>(true);

  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = submitNeedHelpRequest({
      blankets: Math.max(0, blankets),
      jackets: Math.max(0, jackets),
      peopleCount: Math.max(1, peopleCount),
      address: address.trim(),
      coordinates: addressCoordinates,
      city: city.trim(),
      notes: notes.trim(),
      noShelterTonight: noShelter,
      vulnerableMembers: vulnerable,
      zeroBlankets,
    });
    setSubmittedId(created.id);
    setNotes('');
  };

  const ToggleYesNo: React.FC<{ value: boolean; onChange: (v: boolean) => void }> = ({
    value,
    onChange,
  }) => (
    <div className="flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={() => onChange(true)}
        className={`px-3 py-1 rounded-md text-[11.5px] font-bold border transition-colors cursor-pointer ${
          value
            ? 'bg-[#FFEFE4] border-[#E85D2A] text-[#C94B1E]'
            : 'bg-white border-[#DDD2C8] text-[#6B7280] hover:border-[#BFAEA0]'
        }`}
      >
        YES
      </button>
      <button
        type="button"
        onClick={() => onChange(false)}
        className={`px-3 py-1 rounded-md text-[11.5px] font-bold border transition-colors cursor-pointer ${
          !value
            ? 'bg-[#F3F0EC] border-[#A89F96] text-[#152033]'
            : 'bg-white border-[#DDD2C8] text-[#6B7280] hover:border-[#BFAEA0]'
        }`}
      >
        NO
      </button>
    </div>
  );

  return (
    <WinterAtmosphere>
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#152033] tracking-tight">
            Request Winter Items
          </h1>
          <p className="text-[14px] text-[#4A5568] mt-1 max-w-2xl">
            Request blankets and jackets for yourself, your family or your organisation. Share your
            requirements so we can understand your situation and arrange assistance.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left column */}
          <div className="lg:col-span-8 space-y-5">
            <div className="br-card p-6">
              <h2 className="text-[16.5px] font-bold text-[#152033] mb-4">Request Details</h2>

              <div className="mb-4">
                <p className="text-[12px] font-semibold text-[#152033] mb-1.5">Requesting For</p>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F4F0EC] border border-[#E5DDD5] text-[12.5px] font-medium text-[#152033]">
                  <Lock className="w-3.5 h-3.5 text-[#6B7280]" />
                  <span>
                    {needHelpProfile.accountType} ({needHelpProfile.fullName})
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                    Number of Blankets Needed
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={blankets}
                    onChange={(e) => setBlankets(Number(e.target.value) || 0)}
                    placeholder="e.g., 2"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2C8] bg-white text-[13.5px] tabular-nums focus:border-[#E85D2A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                    Number of Jackets Needed
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={jackets}
                    onChange={(e) => setJackets(Number(e.target.value) || 0)}
                    placeholder="e.g., 2"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2C8] bg-white text-[13.5px] tabular-nums focus:border-[#E85D2A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="max-w-xs mb-4">
                <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                  Number of People Requiring Support
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={peopleCount}
                  onChange={(e) => setPeopleCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2C8] bg-white text-[13.5px] tabular-nums focus:border-[#E85D2A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                    Delivery Address
                  </label>
                  <LocationAutocomplete
                    value={address}
                    required
                    onChange={(nextAddress) => {
                      setAddress(nextAddress);
                      setAddressCoordinates(undefined);
                    }}
                    onSelect={(place: LocationPlace) => {
                      setAddressCoordinates({ lat: place.lat, lng: place.lng });
                    }}
                    placeholder="Search for a delivery address"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2C8] bg-white text-[13.5px] focus:border-[#E85D2A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                    City
                  </label>
                  <LocationAutocomplete
                    value={city}
                    required
                    onChange={setCity}
                    onSelect={(place) => {
                      setCity(place.name);
                      setAddressCoordinates({ lat: place.lat, lng: place.lng });
                    }}
                    placeholder="Search for a city"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2C8] bg-white text-[13.5px] focus:border-[#E85D2A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">
                  Additional Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Provide any additional context or specific sizing requirements..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DDD2C8] bg-white text-[13px] focus:border-[#E85D2A] focus:outline-none resize-none"
                />
              </div>
            </div>

            {/* Urgency Assessment */}
            <div className="br-card p-6">
              <h2 className="text-[16.5px] font-bold text-[#152033]">Urgency Assessment</h2>
              <p className="text-[12.5px] text-[#6B7280] mt-0.5 mb-4">
                Please answer the following questions honestly. Your answers help us understand the
                urgency of your request.
              </p>

              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-4 py-1">
                  <p className="text-[13.5px] font-medium text-[#152033]">
                    Is there no shelter available tonight?
                  </p>
                  <ToggleYesNo value={noShelter} onChange={setNoShelter} />
                </div>
                <div className="flex items-center justify-between gap-4 py-1">
                  <p className="text-[13.5px] font-medium text-[#152033]">
                    Does your request involve elderly people, children or people with medical needs?
                  </p>
                  <ToggleYesNo value={vulnerable} onChange={setVulnerable} />
                </div>
                <div className="flex items-center justify-between gap-4 py-1">
                  <p className="text-[13.5px] font-medium text-[#152033]">
                    Do you currently have zero blankets?
                  </p>
                  <ToggleYesNo value={zeroBlankets} onChange={setZeroBlankets} />
                </div>
              </div>

              <p className="text-[12px] text-[#6B7280] mt-4">
                Note: Priority is automatically assessed based on your answers.
              </p>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              Submit Request <ArrowRight className="w-4 h-4" />
            </button>

            {submittedId && (
              <div className="rounded-xl bg-[#E8F7EE] border border-[#C9EBD7] px-4 py-3 text-[13px] font-medium text-[#176B3A] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Your request (<span className="font-mono font-bold">{submittedId}</span>) has been
                  submitted successfully! You can check your request details and delivery progress
                  from your dashboard.
                </span>
              </div>
            )}
          </div>

          {/* Right summary + checklist */}
          <div className="lg:col-span-4 space-y-4">
            <div className="br-card p-6">
              <h2 className="text-[16.5px] font-bold text-[#152033] mb-4">Request Summary</h2>
              <div className="space-y-3 text-[13px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[#4A5568]">
                    <User className="w-4 h-4 text-[#6B7280]" /> Account Type
                  </span>
                  <span className="font-bold text-[#152033]">{needHelpProfile.accountType}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[#4A5568]">
                    <Layers className="w-4 h-4 text-[#6B7280]" /> Blankets Requested
                  </span>
                  <span className="font-bold text-[#152033] tabular-nums">{blankets} Blankets</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[#4A5568]">
                    <Shirt className="w-4 h-4 text-[#6B7280]" /> Jackets Requested
                  </span>
                  <span className="font-bold text-[#152033] tabular-nums">{jackets} Jackets</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[#4A5568]">
                    <Users className="w-4 h-4 text-[#6B7280]" /> People Requiring Support
                  </span>
                  <span className="font-bold text-[#152033] tabular-nums">{peopleCount} People</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[#4A5568]">
                    <MapPin className="w-4 h-4 text-[#6B7280]" /> Delivery Location
                  </span>
                  <span className="font-bold text-[#152033] text-right truncate max-w-[160px]">
                    {needHelpProfile.area}, {city}
                  </span>
                </div>
              </div>
              <p className="text-[12px] text-[#6B7280] mt-5 pt-4 border-t border-[#EFE5DC]">
                <strong className="text-[#152033]">Pending Review</strong> · Awaiting volunteer
                claim upon submission
              </p>
            </div>

            <div className="br-card p-6">
              <h3 className="text-[15px] font-bold text-[#152033] mb-3.5">
                Before Submitting Your Request
              </h3>
              <ul className="space-y-2.5 text-[13px] text-[#4A5568]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#E85D2A] shrink-0 mt-0.5" />
                  <span>Provide accurate information about your requirements.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#E85D2A] shrink-0 mt-0.5" />
                  <span>Request only the quantities you genuinely need.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#E85D2A] shrink-0 mt-0.5" />
                  <span>Answer the urgency questions honestly.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#E85D2A] shrink-0 mt-0.5" />
                  <span>You can track your request through the My Requests page.</span>
                </li>
              </ul>
            </div>
          </div>
        </form>
      </div>
    </WinterAtmosphere>
  );
};
