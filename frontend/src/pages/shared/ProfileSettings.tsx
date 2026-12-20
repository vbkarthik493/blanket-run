import React, { useRef, useState } from 'react';
import {
  Bell,
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Gift,
  Lock,
  MapPin,
  Pencil,
  ShieldCheck,
  Truck,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Avatar, StatusLabel, WinterAtmosphere } from '../../components/Brand';
import { Modal } from '../../components/Modal';
import { LocationAutocomplete } from '../../components/LocationAutocomplete';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DEC_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const TRANSPORT_MODES = ['Two-wheeler', 'Car', 'Bicycle', 'Public Transport', 'Walking'] as const;
const MAX_DISTANCES = ['Within 2 km', 'Within 5 km', 'Within 10 km', 'More than 10 km'] as const;

const ToggleSwitch: React.FC<{ checked: boolean; onChange: (val: boolean) => void; label: string }> = ({
  checked,
  onChange,
  label,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
      checked ? 'bg-[#E85D2A]' : 'bg-[#D6CEC7]'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform ${
        checked ? 'translate-x-4' : 'translate-x-0'
      }`}
    />
  </button>
);

export const ProfileSettings: React.FC = () => {
  const {
    activeRole,
    currentUser,
    volunteerRoutes,
    volunteerProfile,
    donorProfile,
    needHelpProfile,
    hubs,
    updateVolunteerProfile,
    updateDonorProfile,
    updateNeedHelpProfile,
    deleteAccount,
    pushToast,
    setView,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Security password state
  const [currPw, setCurrPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confPw, setConfPw] = useState('');
  const [showPw1, setShowPw1] = useState(false);
  const [showPw2, setShowPw2] = useState(false);
  const [showPw3, setShowPw3] = useState(false);

  // Local editable drafts
  const [volDraft, setVolDraft] = useState(volunteerProfile);
  const [donorDraft, setDonorDraft] = useState(donorProfile);
  const [helpDraft, setHelpDraft] = useState(needHelpProfile);

  const volunteerIdentityKeys = [
    currentUser?.id,
    currentUser?.email,
    currentUser?.name,
    volunteerProfile.id,
    volunteerProfile.email,
    volunteerProfile.fullName,
  ].filter((value): value is string => Boolean(value?.trim())).map((value) => value.trim().toLowerCase());
  const completedVolunteerRoutes = volunteerRoutes.filter((route) =>
    route.status === 'Delivered'
    && [route.volunteerId, route.volunteerEmail, route.claimedBy]
      .some((value) => Boolean(value && volunteerIdentityKeys.includes(value.trim().toLowerCase()))),
  ).length;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (activeRole === 'volunteer') setVolDraft((p) => ({ ...p, avatarUrl: url }));
    if (activeRole === 'donor') setDonorDraft((p) => ({ ...p, avatarUrl: url }));
    if (activeRole === 'need-help') setHelpDraft((p) => ({ ...p, avatarUrl: url }));
    pushToast('Photo preview updated. Click Save Changes to keep it.', 'info');
  };

  const handleChangePassword = () => {
    if (!newPw || newPw.length < 8) {
      pushToast('New password must be at least 8 characters.', 'warning');
      return;
    }
    if (newPw !== confPw) {
      pushToast('New password and confirmation do not match.', 'warning');
      return;
    }
    setCurrPw('');
    setNewPw('');
    setConfPw('');
    pushToast('Password updated successfully.');
  };

  const handleSave = () => {
    if (activeRole === 'volunteer') updateVolunteerProfile(volDraft);
    if (activeRole === 'donor') updateDonorProfile(donorDraft);
    if (activeRole === 'need-help') updateNeedHelpProfile(helpDraft);
  };

  const handleCancel = () => {
    if (activeRole === 'volunteer') setVolDraft(volunteerProfile);
    if (activeRole === 'donor') setDonorDraft(donorProfile);
    if (activeRole === 'need-help') setHelpDraft(needHelpProfile);
    pushToast('Changes reverted.', 'info');
  };

  const subtitle =
    activeRole === 'volunteer'
      ? 'Manage your personal information, volunteer availability and account preferences.'
      : activeRole === 'donor'
      ? 'Manage your personal information, donation preferences and account settings.'
      : 'Manage your account information, delivery location and preferences.';

  const securityCard = (
    <div className="br-card p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-[16px] font-bold text-[#152033] flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#E85D2A]" /> Account Security
        </h2>
        <button
          type="button"
          onClick={handleChangePassword}
          className="px-3.5 py-1.5 rounded-lg border border-[#DDD2C8] bg-white hover:bg-[#FFF5EC] text-[12px] font-semibold text-[#152033] cursor-pointer"
        >
          Change Password
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: 'Current Password', val: currPw, set: setCurrPw, show: showPw1, toggle: () => setShowPw1((s) => !s), placeholder: '••••••••••••' },
          { label: 'New Password', val: newPw, set: setNewPw, show: showPw2, toggle: () => setShowPw2((s) => !s), placeholder: 'Enter new password' },
          { label: 'Confirm New Password', val: confPw, set: setConfPw, show: showPw3, toggle: () => setShowPw3((s) => !s), placeholder: 'Confirm new password' },
        ].map((f) => (
          <div key={f.label}>
            <label className="block text-[11.5px] font-semibold text-[#152033] mb-1">{f.label}</label>
            <div className="relative">
              <input
                type={f.show ? 'text' : 'password'}
                value={f.val}
                onChange={(e) => f.set(e.target.value)}
                placeholder={f.placeholder}
                className="w-full px-3 py-2 pr-8 rounded-lg border border-[#E2D9D1] text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
              />
              <button
                type="button"
                onClick={f.toggle}
                aria-label="Toggle password visibility"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] cursor-pointer"
              >
                {f.show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <WinterAtmosphere>
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8 pb-24">
        <div className="mb-6">
          <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#152033] tracking-tight flex items-center gap-2.5">
            <User className="w-7 h-7 text-[#E85D2A]" /> Profile Settings
          </h1>
          <p className="text-[14px] text-[#4A5568] mt-1">{subtitle}</p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handlePhotoUpload}
        />

        {/* VOLUNTEER SETTINGS */}
        {activeRole === 'volunteer' && (
          <div className="space-y-5">
            <div className="br-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-5">
                <div className="flex flex-col items-center gap-1.5">
                  <Avatar src={volDraft.avatarUrl} alt={volDraft.fullName} initials="AC" size="xl" />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2D6CB] bg-white hover:bg-[#FFF5EC] text-[11px] font-semibold text-[#152033] cursor-pointer"
                  >
                    <Camera className="w-3 h-3" /> Edit Photo
                  </button>
                </div>
                <div>
                  <h2 className="text-[20px] font-bold text-[#152033]">{volDraft.fullName}</h2>
                  <p className="text-[13px] text-[#4A5568] mt-0.5">
                    Volunteer · ID: <span className="font-mono">{volDraft.id}</span>
                  </p>
                  <p className="text-[12.5px] text-[#6B7280] flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5" /> {volDraft.city}, {volDraft.state}
                  </p>
                  <div className="mt-2">
                    <StatusLabel label="Active Volunteer" tone="green" />
                  </div>
                </div>
              </div>
              <p className="text-[13px] text-[#4A5568] tabular-nums">
                Joined {volDraft.joinedDate} · {completedVolunteerRoutes} Deliveries Completed ·{' '}
                {volDraft.rating} Rating
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left */}
              <div className="lg:col-span-6 space-y-5">
                <div className="br-card p-6">
                  <h2 className="text-[16px] font-bold text-[#152033] flex items-center gap-2 mb-4">
                    <Pencil className="w-4 h-4 text-[#E85D2A]" /> Personal Information
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">Full Name</label>
                      <input
                        type="text"
                        value={volDraft.fullName}
                        onChange={(e) => setVolDraft({ ...volDraft, fullName: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px] focus:border-[#E85D2A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">Email Address</label>
                      <input
                        type="email"
                        value={volDraft.email}
                        onChange={(e) => setVolDraft({ ...volDraft, email: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px] focus:border-[#E85D2A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={volDraft.phone}
                        onChange={(e) => setVolDraft({ ...volDraft, phone: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px] focus:border-[#E85D2A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">Date of Birth (Optional)</label>
                      <input
                        type="text"
                        value={volDraft.dob}
                        onChange={(e) => setVolDraft({ ...volDraft, dob: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px] focus:border-[#E85D2A] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="br-card p-6">
                  <h2 className="text-[16px] font-bold text-[#152033] flex items-center gap-2 mb-4">
                    <MapPin className="w-4 h-4 text-[#E85D2A]" /> Location Details
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-3.5">
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">State</label>
                      <LocationAutocomplete
                        value={volDraft.state}
                        onChange={(value) => setVolDraft((prev) => ({
                          ...prev,
                          state: value,
                          serviceLocationCoordinates: undefined,
                        }))}
                        onSelect={(place) => setVolDraft((prev) => ({
                          ...prev,
                          state: place.name,
                          serviceLocationCoordinates: { lat: place.lat, lng: place.lng },
                        }))}
                        placeholder="Search a state or region"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">City</label>
                      <LocationAutocomplete
                        value={volDraft.city}
                        onChange={(value) => setVolDraft((prev) => ({
                          ...prev,
                          city: value,
                          serviceLocationCoordinates: undefined,
                        }))}
                        onSelect={(place) => setVolDraft((prev) => ({
                          ...prev,
                          city: place.name,
                          serviceLocationCoordinates: { lat: place.lat, lng: place.lng },
                        }))}
                        placeholder="Search a city"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">Area / Locality</label>
                      <LocationAutocomplete
                        value={volDraft.area}
                        onChange={(value) => setVolDraft((prev) => ({
                          ...prev,
                          area: value,
                          serviceLocationCoordinates: undefined,
                        }))}
                        onSelect={(place) => setVolDraft((prev) => ({
                          ...prev,
                          area: place.name,
                          serviceLocationCoordinates: { lat: place.lat, lng: place.lng },
                        }))}
                        placeholder="Search an area or locality"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">PIN Code</label>
                      <input
                        type="text"
                        value={volDraft.pinCode}
                        onChange={(e) => setVolDraft({ ...volDraft, pinCode: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px] tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#152033] mb-1">Preferred Service Location</label>
                    <LocationAutocomplete
                      value={volDraft.serviceLocation}
                      onChange={(value) => setVolDraft({
                        ...volDraft,
                        serviceLocation: value,
                        serviceLocationCoordinates: undefined,
                      })}
                      onSelect={(place) => setVolDraft({
                        ...volDraft,
                        serviceLocation: place.address,
                        serviceLocationCoordinates: { lat: place.lat, lng: place.lng },
                      })}
                      placeholder="Search a service location"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px]"
                    />
                  </div>
                </div>

                <div className="br-card p-6">
                  <h2 className="text-[16px] font-bold text-[#152033] flex items-center gap-2 mb-4">
                    <Truck className="w-4 h-4 text-[#E85D2A]" /> Transportation Preferences
                  </h2>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {TRANSPORT_MODES.map((m) => {
                      const active = volDraft.transportMode === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setVolDraft({ ...volDraft, transportMode: m })}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-[12.5px] font-semibold cursor-pointer ${
                            active
                              ? 'border-[#E85D2A] bg-[#FFF4EC] text-[#C94B1E]'
                              : 'border-[#E2D9D1] bg-white text-[#4A5568]'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5" />} {m}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[12px] font-semibold text-[#152033] mb-2">Maximum Travel Distance</p>
                  <div className="flex flex-wrap gap-2">
                    {MAX_DISTANCES.map((d) => {
                      const active = volDraft.maxDistance === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setVolDraft({ ...volDraft, maxDistance: d })}
                          className={`px-3 py-1.5 rounded-full border text-[12px] font-semibold cursor-pointer ${
                            active
                              ? 'border-[#E85D2A] bg-[#FFF4EC] text-[#C94B1E]'
                              : 'border-[#E2D9D1] bg-white text-[#4A5568]'
                          }`}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right */}
              <div className="lg:col-span-6 space-y-5">
                <div className="br-card p-6">
                  <h2 className="text-[16px] font-bold text-[#152033] flex items-center gap-2 mb-4">
                    <Calendar className="w-4 h-4 text-[#E85D2A]" /> Volunteer Availability
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                    <div className="md:col-span-7 space-y-4">
                      <div>
                        <p className="text-[12px] font-semibold text-[#152033] mb-1.5">Availability Type</p>
                        <div className="flex flex-wrap gap-4 text-[13px]">
                          {(['regular', 'occasional'] as const).map((t) => (
                            <label key={t} className="inline-flex items-center gap-2 cursor-pointer">
                              <input
                                type="radio"
                                checked={volDraft.availabilityType === t}
                                onChange={() => setVolDraft({ ...volDraft, availabilityType: t })}
                                className="accent-[#E85D2A]"
                              />
                              {t === 'regular' ? 'Regular Volunteer' : 'Occasional Volunteer'}
                            </label>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-[12px] font-semibold text-[#152033] mb-1.5">Available Days</p>
                        <div className="flex flex-wrap gap-1.5">
                          {DAYS.map((d) => {
                            const active = volDraft.availableDays.includes(d);
                            return (
                              <button
                                key={d}
                                type="button"
                                onClick={() =>
                                  setVolDraft({
                                    ...volDraft,
                                    availableDays: active
                                      ? volDraft.availableDays.filter((x) => x !== d)
                                      : [...volDraft.availableDays, d],
                                  })
                                }
                                className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold border cursor-pointer ${
                                  active
                                    ? 'bg-[#E85D2A] text-white border-[#E85D2A]'
                                    : 'bg-white text-[#4A5568] border-[#E2D9D1]'
                                }`}
                              >
                                {d}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <p className="text-[12px] font-semibold text-[#152033] mb-1.5">Preferred Time</p>
                        <div className="space-y-1.5 text-[12.5px] text-[#4A5568]">
                          {[
                            { id: 'Morning', label: 'Morning (07:00 - 12:00)' },
                            { id: 'Afternoon', label: 'Afternoon (12:00 - 17:00)' },
                            { id: 'Evening', label: 'Evening (17:00 - 21:00)' },
                          ].map((slot) => {
                            const checked = volDraft.preferredTimes.includes(slot.id);
                            return (
                              <label key={slot.id} className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setVolDraft({
                                      ...volDraft,
                                      preferredTimes: checked
                                        ? volDraft.preferredTimes.filter((x) => x !== slot.id)
                                        : [...volDraft.preferredTimes, slot.id],
                                    })
                                  }
                                  className="accent-[#E85D2A]"
                                />
                                {slot.label}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-5">
                      <p className="text-[12px] font-semibold text-[#152033] mb-2">Available Dates</p>
                      <div className="rounded-xl border border-[#EDE1D6] bg-[#FFFBF7] p-3">
                        <div className="flex items-center justify-between text-[12px] font-bold text-[#152033] mb-2">
                          <span>December 2026</span>
                          <span className="flex gap-1 text-[#6B7280]">
                            <ChevronLeft className="w-3.5 h-3.5" />
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] tabular-nums">
                          {DEC_DAYS.map((day) => {
                            const active = volDraft.availableDates.includes(day);
                            return (
                              <button
                                key={day}
                                type="button"
                                onClick={() =>
                                  setVolDraft({
                                    ...volDraft,
                                    availableDates: active
                                      ? volDraft.availableDates.filter((x) => x !== day)
                                      : [...volDraft.availableDates, day],
                                  })
                                }
                                className={`h-6 w-6 mx-auto rounded-full flex items-center justify-center cursor-pointer ${
                                  active
                                    ? 'bg-[#E85D2A] text-white font-bold'
                                    : 'text-[#4A5568] hover:bg-[#FFE8D4]'
                                }`}
                              >
                                {day}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {securityCard}

                <div className="br-card p-6">
                  <h2 className="text-[16px] font-bold text-[#152033] flex items-center gap-2 mb-4">
                    <Bell className="w-4 h-4 text-[#E85D2A]" /> Notification Preferences
                  </h2>
                  <div className="space-y-3 text-[13px]">
                    {[
                      { key: 'nearbyPickups' as const, label: 'New Nearby Pickup Opportunities' },
                      { key: 'routeUpdates' as const, label: 'Route Claim Updates' },
                      { key: 'deliveryUpdates' as const, label: 'Delivery Status Updates' },
                      { key: 'announcements' as const, label: 'Important Platform Announcements' },
                    ].map((n) => (
                      <div key={n.key} className="flex items-center justify-between gap-3">
                        <span className="text-[#152033] font-medium">{n.label}</span>
                        <ToggleSwitch
                          label={n.label}
                          checked={volDraft.notifications[n.key]}
                          onChange={(val) =>
                            setVolDraft({
                              ...volDraft,
                              notifications: { ...volDraft.notifications, [n.key]: val },
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DONOR SETTINGS */}
        {activeRole === 'donor' && (
          <div className="space-y-5">
            <div className="br-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-5">
                <div className="flex flex-col items-center gap-1.5">
                  <Avatar src={donorDraft.avatarUrl} alt={donorDraft.fullName} initials="DC" size="xl" />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2D6CB] bg-white hover:bg-[#FFF5EC] text-[11px] font-semibold text-[#152033] cursor-pointer"
                  >
                    <Camera className="w-3 h-3" /> Edit Photo
                  </button>
                </div>
                <div>
                  <h2 className="text-[20px] font-bold text-[#152033]">{donorDraft.fullName}</h2>
                  <p className="text-[13px] text-[#4A5568] mt-0.5">
                    Donor · ID: <span className="font-mono">{donorDraft.id}</span>
                  </p>
                  <p className="text-[12.5px] text-[#6B7280] flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5" /> {donorDraft.city}, {donorDraft.state}
                  </p>
                  <div className="mt-2">
                    <StatusLabel label="Active Donor" tone="green" />
                  </div>
                </div>
              </div>
              <p className="text-[13px] text-[#4A5568] tabular-nums">
                Joined {donorDraft.joinedDate} · 14 Donations Made · 112 Items Donated
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="br-card p-6">
                <h2 className="text-[16px] font-bold text-[#152033] flex items-center gap-2 mb-4">
                  <Pencil className="w-4 h-4 text-[#E85D2A]" /> Personal Information
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[12px] font-semibold text-[#152033] mb-1">Full Name</label>
                    <input
                      type="text"
                      value={donorDraft.fullName}
                      onChange={(e) => setDonorDraft({ ...donorDraft, fullName: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#152033] mb-1">Email Address</label>
                    <input
                      type="email"
                      value={donorDraft.email}
                      onChange={(e) => setDonorDraft({ ...donorDraft, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#152033] mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={donorDraft.phone}
                      onChange={(e) => setDonorDraft({ ...donorDraft, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#152033] mb-1">Date of Birth (Optional)</label>
                    <input
                      type="text"
                      value={donorDraft.dob}
                      onChange={(e) => setDonorDraft({ ...donorDraft, dob: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px]"
                    />
                  </div>
                </div>
              </div>

              <div className="br-card p-6">
                <h2 className="text-[16px] font-bold text-[#152033] flex items-center gap-2 mb-4">
                  <MapPin className="w-4 h-4 text-[#E85D2A]" /> Location Details
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3.5">
                  <div>
                    <label className="block text-[12px] font-semibold text-[#152033] mb-1">State</label>
                    <LocationAutocomplete
                      value={donorDraft.state}
                      onChange={(value) => setDonorDraft((prev) => ({
                        ...prev,
                        state: value,
                        fullAddress: '',
                        locationCoordinates: undefined,
                      }))}
                      onSelect={(place) => setDonorDraft((prev) => ({
                        ...prev,
                        state: place.name,
                        fullAddress: '',
                        locationCoordinates: undefined,
                      }))}
                      placeholder="Search a state or region"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#152033] mb-1">City</label>
                    <LocationAutocomplete
                      value={donorDraft.city}
                      onChange={(value) => setDonorDraft((prev) => ({
                        ...prev,
                        city: value,
                        fullAddress: '',
                        locationCoordinates: undefined,
                      }))}
                      onSelect={(place) => setDonorDraft((prev) => ({
                        ...prev,
                        city: place.name,
                        fullAddress: '',
                        locationCoordinates: undefined,
                      }))}
                      placeholder="Search a city"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#152033] mb-1">Area / Locality</label>
                    <LocationAutocomplete
                      value={donorDraft.area}
                      onChange={(value) => setDonorDraft((prev) => ({
                        ...prev,
                        area: value,
                        fullAddress: '',
                        locationCoordinates: undefined,
                      }))}
                      onSelect={(place) => setDonorDraft((prev) => ({
                        ...prev,
                        area: place.name,
                        fullAddress: '',
                        locationCoordinates: undefined,
                      }))}
                      placeholder="Search an area or locality"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#152033] mb-1">PIN Code</label>
                    <input
                      type="text"
                      value={donorDraft.pinCode}
                      onChange={(e) => setDonorDraft((prev) => ({
                        ...prev,
                        pinCode: e.target.value,
                        fullAddress: '',
                        locationCoordinates: undefined,
                      }))}
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px] tabular-nums"
                    />
                  </div>
                </div>
                <label className="block text-[12px] font-semibold text-[#152033] mb-1">Full Address</label>
                <LocationAutocomplete
                  value={donorDraft.fullAddress}
                  onChange={(value) => setDonorDraft((prev) => ({
                    ...prev,
                    fullAddress: value,
                    locationCoordinates: undefined,
                  }))}
                  onSelect={(place) => setDonorDraft((prev) => ({
                    ...prev,
                    fullAddress: place.address,
                    locationCoordinates: { lat: place.lat, lng: place.lng },
                  }))}
                  placeholder="Search a location"
                  className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px]"
                />
              </div>
            </div>

            {/* Donation Preferences */}
            <div className="br-card p-6">
              <h2 className="text-[16px] font-bold text-[#152033] flex items-center gap-2 mb-4">
                <Gift className="w-4 h-4 text-[#E85D2A]" /> Donation Preferences
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
                <div>
                  <p className="text-[12px] font-semibold text-[#152033] mb-2">Preferred Donation Items</p>
                  <div className="flex flex-wrap gap-2">
                    {(['Blankets', 'Winter Jackets', 'Both'] as const).map((item) => {
                      const active = donorDraft.preferredItems.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() =>
                            setDonorDraft({
                              ...donorDraft,
                              preferredItems: active
                                ? donorDraft.preferredItems.filter((x) => x !== item)
                                : [...donorDraft.preferredItems, item],
                            })
                          }
                          className={`px-3 py-1.5 rounded-lg border text-[12.5px] font-semibold cursor-pointer ${
                            active
                              ? 'border-[#E85D2A] bg-[#FFF4EC] text-[#C94B1E]'
                              : 'border-[#E2D9D1] bg-white text-[#4A5568]'
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <p className="text-[12px] font-semibold text-[#152033] mb-2">Preferred Collection Method</p>
                  <div className="space-y-2 text-[13px] text-[#4A5568]">
                    {[
                      { id: 'drop-off' as const, label: 'Drop off at a collection point' },
                      { id: 'home-pickup' as const, label: 'Request home pickup (if available in area)' },
                    ].map((m) => (
                      <label key={m.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={donorDraft.collectionMethod.includes(m.id)}
                          onChange={() =>
                            setDonorDraft({
                              ...donorDraft,
                              collectionMethod: donorDraft.collectionMethod.includes(m.id)
                                ? donorDraft.collectionMethod.filter((x) => x !== m.id)
                                : [...donorDraft.collectionMethod, m.id],
                            })
                          }
                          className="accent-[#E85D2A]"
                        />
                        {m.label}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[12px] font-semibold text-[#152033] mb-2">Preferred Collection Points</p>
                  <div className="space-y-2 text-[13px] text-[#4A5568]">
                    {hubs.slice(0, 3).map((h) => (
                      <label key={h.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={donorDraft.preferredHubs.includes(h.id)}
                          onChange={() =>
                            setDonorDraft({
                              ...donorDraft,
                              preferredHubs: donorDraft.preferredHubs.includes(h.id)
                                ? donorDraft.preferredHubs.filter((x) => x !== h.id)
                                : [...donorDraft.preferredHubs, h.id],
                            })
                          }
                          className="accent-[#E85D2A]"
                        />
                        {h.name} · {h.city}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#152033] mb-1">Donation Notes (Optional)</label>
                <input
                  type="text"
                  value={donorDraft.notes}
                  onChange={(e) => setDonorDraft({ ...donorDraft, notes: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E2D9D1] text-[13px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {securityCard}
              <div className="br-card p-6">
                <h2 className="text-[16px] font-bold text-[#152033] flex items-center gap-2 mb-4">
                  <Bell className="w-4 h-4 text-[#E85D2A]" /> Notification Preferences
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
                  {[
                    { key: 'registrationConfirmation' as const, label: 'Donation Registration Confirmation' },
                    { key: 'completionUpdates' as const, label: 'Donation Completion Notifications' },
                    { key: 'pickupUpdates' as const, label: 'Volunteer Pickup Updates' },
                    { key: 'announcements' as const, label: 'Important Platform Announcements' },
                    { key: 'deliveryUpdates' as const, label: 'Donation Delivery Updates' },
                  ].map((n) => (
                    <div key={n.key} className="flex items-center justify-between gap-2">
                      <span className="text-[#152033] font-medium">{n.label}</span>
                      <ToggleSwitch
                        label={n.label}
                        checked={donorDraft.notifications[n.key]}
                        onChange={(val) =>
                          setDonorDraft({
                            ...donorDraft,
                            notifications: { ...donorDraft.notifications, [n.key]: val },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* NEED HELP SETTINGS */}
        {activeRole === 'need-help' && (
          <div className="space-y-5">
            <div className="br-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-5">
                <div className="flex flex-col items-center gap-1.5">
                  <Avatar src={helpDraft.avatarUrl} alt={helpDraft.fullName} initials="SJ" size="xl" />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2D6CB] bg-white hover:bg-[#FFF5EC] text-[11px] font-semibold text-[#152033] cursor-pointer"
                  >
                    <Camera className="w-3 h-3" /> Edit Photo
                  </button>
                </div>
                <div>
                  <h2 className="text-[20px] font-bold text-[#152033]">{helpDraft.fullName}</h2>
                  <p className="text-[13px] text-[#4A5568] mt-0.5 flex items-center gap-1.5">
                    Account Type: {helpDraft.accountType} <Lock className="w-3 h-3 text-[#6B7280]" />
                  </p>
                  <p className="text-[12.5px] text-[#6B7280] mt-0.5 font-mono">User ID: {helpDraft.id}</p>
                  <div className="mt-2">
                    <StatusLabel label="Active" tone="green" />
                  </div>
                </div>
              </div>
              <p className="text-[13px] text-[#4A5568] tabular-nums">
                Registered {helpDraft.registeredDate} · 3 Requests Submitted · 18 Deliveries Received
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
              <div className="space-y-5">
                <div className="br-card p-6">
                  <h2 className="text-[16px] font-bold text-[#152033] flex items-center gap-2 mb-1">
                    <User className="w-4 h-4 text-[#E85D2A]" /> Account Information
                  </h2>
                  <p className="text-[12px] text-[#6B7280] mb-4">
                    Registered as <strong>{helpDraft.accountType}</strong> account (read-only type).
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">Full Name</label>
                      <input
                        type="text"
                        value={helpDraft.fullName}
                        onChange={(e) => setHelpDraft({ ...helpDraft, fullName: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">Email Address</label>
                      <input
                        type="email"
                        value={helpDraft.email}
                        onChange={(e) => setHelpDraft({ ...helpDraft, email: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={helpDraft.phone}
                        onChange={(e) => setHelpDraft({ ...helpDraft, phone: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">Number of Family Members</label>
                      <input
                        type="number"
                        min={1}
                        value={helpDraft.familyMembers}
                        onChange={(e) => setHelpDraft({ ...helpDraft, familyMembers: Number(e.target.value) || 1 })}
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px] tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div className="br-card p-6">
                  <h2 className="text-[16px] font-bold text-[#152033] flex items-center gap-2 mb-4">
                    <MapPin className="w-4 h-4 text-[#E85D2A]" /> Delivery Address
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3.5">
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">State</label>
                      <LocationAutocomplete
                        value={helpDraft.state}
                        onChange={(value) => setHelpDraft((prev) => ({
                          ...prev,
                          state: value,
                          locationCoordinates: undefined,
                        }))}
                        onSelect={(place) => setHelpDraft((prev) => ({
                          ...prev,
                          state: place.name,
                          locationCoordinates: { lat: place.lat, lng: place.lng },
                        }))}
                        placeholder="Search a state or region"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">City</label>
                      <LocationAutocomplete
                        value={helpDraft.city}
                        onChange={(value) => setHelpDraft((prev) => ({
                          ...prev,
                          city: value,
                          locationCoordinates: undefined,
                        }))}
                        onSelect={(place) => setHelpDraft((prev) => ({
                          ...prev,
                          city: place.name,
                          locationCoordinates: { lat: place.lat, lng: place.lng },
                        }))}
                        placeholder="Search a city"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">Area / Locality</label>
                      <LocationAutocomplete
                        value={helpDraft.area}
                        onChange={(value) => setHelpDraft((prev) => ({
                          ...prev,
                          area: value,
                          locationCoordinates: undefined,
                        }))}
                        onSelect={(place) => setHelpDraft((prev) => ({
                          ...prev,
                          area: place.name,
                          locationCoordinates: { lat: place.lat, lng: place.lng },
                        }))}
                        placeholder="Search an area or locality"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">PIN Code</label>
                      <input
                        type="text"
                        value={helpDraft.pinCode}
                        onChange={(e) => setHelpDraft({ ...helpDraft, pinCode: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px] tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">Full Delivery Address</label>
                      <LocationAutocomplete
                        value={helpDraft.fullAddress}
                        onChange={(value) => setHelpDraft({
                          ...helpDraft,
                          fullAddress: value,
                          locationCoordinates: undefined,
                        })}
                        onSelect={(place) => setHelpDraft({
                          ...helpDraft,
                          fullAddress: place.address,
                          locationCoordinates: { lat: place.lat, lng: place.lng },
                        })}
                        placeholder="Search a delivery location"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#152033] mb-1">Delivery Instructions (Optional)</label>
                      <textarea
                        rows={2}
                        value={helpDraft.deliveryInstructions}
                        onChange={(e) => setHelpDraft({ ...helpDraft, deliveryInstructions: e.target.value })}
                        placeholder="e.g., Near water tank, call upon arrival"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px] resize-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-5">
                {securityCard}

                <div className="br-card p-6">
                  <h2 className="text-[16px] font-bold text-[#152033] flex items-center gap-2 mb-4">
                    <Bell className="w-4 h-4 text-[#E85D2A]" /> Notification Preferences
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12.5px]">
                    {[
                      { key: 'requestStatus' as const, label: 'Request Status Updates', sub: 'Get notified when status changes' },
                      { key: 'volunteerDispatch' as const, label: 'Volunteer Delivery Dispatch', sub: 'Notified when volunteer is en route' },
                      { key: 'arrivalHandover' as const, label: 'Delivery Arrival & Handover', sub: 'Alerts before arrival' },
                      { key: 'announcements' as const, label: 'Important Platform Announcements', sub: 'Weather & hub alerts' },
                    ].map((n) => (
                      <div key={n.key} className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#152033]">{n.label}</p>
                          <p className="text-[11px] text-[#6B7280]">{n.sub}</p>
                        </div>
                        <ToggleSwitch
                          label={n.label}
                          checked={helpDraft.notifications[n.key]}
                          onChange={(val) =>
                            setHelpDraft({
                              ...helpDraft,
                              notifications: { ...helpDraft.notifications, [n.key]: val },
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-[#FFF6EE] border border-[#F0DCC9] p-5 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#E85D2A] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-[14.5px] font-bold text-[#152033]">Verification &amp; Safety</h3>
                    <p className="text-[12.5px] text-[#4A5568] mt-1 leading-relaxed">
                      Your delivery information is only shared with verified volunteers assigned to
                      your claimed requests. Contact support if you need to update registration
                      status.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom sticky action bar */}
        <div className="fixed bottom-0 left-0 right-0 z-30 bg-[#FFFBF7]/95 backdrop-blur border-t border-[#EDE1D6]">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-3.5 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="text-[13px] font-semibold text-[#B42318] hover:underline cursor-pointer"
            >
              Delete Account
            </button>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 rounded-lg border border-[#DDD2C8] bg-white hover:bg-[#FFF5EC] text-[13px] font-semibold text-[#152033] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[13px] font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Account?"
        subtitle="This will clear your local session and reset all demo data."
        maxWidth="max-w-sm"
      >
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setDeleteOpen(false)}
            className="px-4 py-2 rounded-lg border border-[#E2D6CB] text-sm font-semibold text-[#152033] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteOpen(false);
              deleteAccount();
              setView('home');
            }}
            className="px-4 py-2 rounded-lg bg-[#B42318] hover:bg-[#991B1B] text-white text-sm font-semibold cursor-pointer"
          >
            Yes, Delete
          </button>
        </div>
      </Modal>
    </WinterAtmosphere>
  );
};
