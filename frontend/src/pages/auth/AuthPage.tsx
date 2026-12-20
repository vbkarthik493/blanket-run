import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  HeartHandshake,
  Home,
  Snowflake,
  Truck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { GeoPoint, UserRole } from '../../types';
import { BrandLogo } from '../../components/Brand';
import { Modal } from '../../components/Modal';
import { ASSETS } from '../../data/seedData';
import { LocationAutocomplete, LocationPlace } from '../../components/LocationAutocomplete';
import { blanketApi } from '../../services/api';

const ROLE_OPTIONS: { id: UserRole; label: string; desc: string; icon: React.ReactNode }[] = [
  { id: 'donor', label: 'Donor', desc: 'Drop off or donate.', icon: <HeartHandshake className="w-5 h-5" /> },
  { id: 'volunteer', label: 'Volunteer', desc: 'Claim and deliver routes.', icon: <Truck className="w-5 h-5" /> },
  { id: 'need-help', label: 'Need Help', desc: 'Shelter or individual.', icon: <Home className="w-5 h-5" /> },
];

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DEC_2026_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
type ForgotPasswordStep = 1 | 2 | 3;

export const AuthPage: React.FC = () => {
  const { authInitialTab, authInitialRole, scrollToPublicSection, login, signup, pushToast } = useApp();

  const [tab, setTab] = useState<'signin' | 'signup'>(authInitialTab);
  const [role, setRole] = useState<UserRole>(authInitialRole);

  // Shared inputs
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [signupCoordinates, setSignupCoordinates] = useState<GeoPoint | undefined>();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Need Help specifics
  const [needHelpSubType, setNeedHelpSubType] = useState<'Shelter / Organisation' | 'Individual / Family'>(
    'Shelter / Organisation'
  );
  const [orgName, setOrgName] = useState('');

  // Volunteer specifics
  const [availabilityType, setAvailabilityType] = useState<'occasional' | 'regular'>('occasional');
  const [availableDays, setAvailableDays] = useState<string[]>(['Mon', 'Wed', 'Sat']);
  const [availableDates, setAvailableDates] = useState<number[]>([19, 20, 26]);
  const [calendarOpen, setCalendarOpen] = useState(true);

  // Password reset flow
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStep, setForgotStep] = useState<ForgotPasswordStep>(1);
  const [forgotOtp, setForgotOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [isForgotBusy, setIsForgotBusy] = useState(false);

  const toggleDay = (d: string) => {
    setAvailableDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const toggleDate = (num: number) => {
    setAvailableDates((prev) => (prev.includes(num) ? prev.filter((x) => x !== num) : [...prev, num]));
  };

  const selectRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setSignupCoordinates(undefined);
  };

  const selectSignupLocation = (place: LocationPlace) => {
    setSignupCoordinates({ lat: place.lat, lng: place.lng });
  };

  const openForgotPassword = () => {
    setForgotEmail(email.trim());
    setForgotOtp('');
    setNewPassword('');
    setConfirmNewPassword('');
    setForgotError('');
    setForgotStep(1);
    setForgotOpen(true);
  };

  const closeForgotPassword = () => {
    setForgotOpen(false);
    setForgotOtp('');
    setNewPassword('');
    setConfirmNewPassword('');
    setForgotError('');
    setForgotStep(1);
  };

  const handleRequestPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    const resetEmail = forgotEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail)) {
      setForgotError('Enter a valid email address to receive your OTP.');
      return;
    }

    setIsForgotBusy(true);
    try {
      const response = await blanketApi.requestPasswordReset(resetEmail) as {
        success?: boolean;
        error?: string;
        message?: string;
      };
      if (response?.success === false || response?.error) {
        throw new Error(response.error || response.message || 'Could not send the OTP.');
      }
      setForgotEmail(resetEmail);
      setForgotStep(2);
      pushToast(`A password reset OTP was sent to ${resetEmail}.`, 'info');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not send the OTP. Please try again.';
      setForgotError(message);
      pushToast(message, 'error');
    } finally {
      setIsForgotBusy(false);
    }
  };

  const handleVerifyResetOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    if (!/^\d{6}$/.test(forgotOtp)) {
      setForgotError('Enter the 6-digit OTP sent to your email.');
      return;
    }
    setForgotStep(3);
  };

  const handleResendResetOtp = async () => {
    setForgotError('');
    const resetEmail = forgotEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail)) {
      setForgotError('Enter a valid email address before requesting another OTP.');
      setForgotStep(1);
      return;
    }

    setIsForgotBusy(true);
    try {
      const response = await blanketApi.requestPasswordReset(resetEmail) as {
        success?: boolean;
        error?: string;
        message?: string;
      };
      if (response?.success === false || response?.error) {
        throw new Error(response.error || response.message || 'Could not resend the OTP.');
      }
      setForgotOtp('');
      pushToast(`A new OTP was sent to ${resetEmail}.`, 'info');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not resend the OTP. Please try again.';
      setForgotError(message);
      pushToast(message, 'error');
    } finally {
      setIsForgotBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    if (!/^\d{6}$/.test(forgotOtp)) {
      setForgotError('Enter the 6-digit OTP sent to your email.');
      setForgotStep(2);
      return;
    }
    if (newPassword.length < 8) {
      setForgotError('New password must contain at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setForgotError('The new passwords do not match.');
      return;
    }

    setIsForgotBusy(true);
    try {
      const response = await blanketApi.resetPassword({
        email: forgotEmail.trim(),
        otp: forgotOtp,
        newPassword,
      }) as {
        success?: boolean;
        error?: string;
        message?: string;
      };
      if (response?.success === false || response?.error) {
        throw new Error(response.error || response.message || 'Could not reset the password.');
      }
      setPassword('');
      setTab('signin');
      closeForgotPassword();
      pushToast('Password reset successfully. Sign in with your new password.', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not reset the password. Please try again.';
      setForgotError(message);
      pushToast(message, 'error');
    } finally {
      setIsForgotBusy(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!email.trim() || !password.trim() || !role) {
      setAuthError('Enter your email and password, then choose an account type.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(email.trim(), password, role);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sign in failed. Please try again.';
      setAuthError(message);
      pushToast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!email.trim() || !password.trim() || !role) {
      setAuthError('Email, password, and account type are required.');
      return;
    }
    if (password.length < 8) {
      setAuthError('Password must contain at least 8 characters.');
      return;
    }
    if (!confirmPassword || password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await signup({
        role,
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        phone: phone.trim(),
        address: address.trim(),
        coordinates: signupCoordinates,
        city: city.trim(),
        organisationName: orgName.trim(),
        needHelpSubType,
        availabilityType,
        availableDays,
        availableDates,
      });
      setTab('signin');
      setPassword('');
      setConfirmPassword('');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sign up failed. Please try again.';
      setAuthError(message);
      pushToast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitLabel =
    role === 'donor'
      ? 'Create Donor Account'
      : role === 'volunteer'
      ? 'Create Volunteer Account'
      : 'Create Account';

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#FFF7F0]">
      {/* Left warm editorial column */}
      <div className="relative lg:col-span-6 bg-gradient-to-br from-[#FFF6EC] via-[#FFEFE0] to-[#FDE7D4] p-8 sm:p-12 lg:p-16 flex flex-col justify-between overflow-hidden">
        <img
          src={ASSETS.heroBanner}
          alt="Volunteers sorting and delivering winter essentials"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#FFF7F0]/95 via-[#FFF7F0]/82 to-[#FFF7F0]/20" />
        {/* Decorative rings & subtle snowflakes */}
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full opacity-70"
          viewBox="0 0 600 800"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <circle cx="560" cy="40" r="220" fill="none" stroke="#F6D5B8" strokeWidth="44" />
          <circle cx="20" cy="760" r="210" fill="none" stroke="#F5CFAF" strokeWidth="48" />
          <circle cx="520" cy="210" r="14" fill="#F2CAA8" opacity="0.35" />
          <circle cx="550" cy="240" r="4" fill="#E8B48A" opacity="0.5" />
          <circle cx="525" cy="240" r="4" fill="#E8B48A" opacity="0.5" />
          <circle cx="500" cy="240" r="4" fill="#E8B48A" opacity="0.5" />
          <circle cx="550" cy="265" r="4" fill="#E8B48A" opacity="0.5" />
          <circle cx="525" cy="265" r="4" fill="#E8B48A" opacity="0.5" />
          <circle cx="500" cy="265" r="4" fill="#E8B48A" opacity="0.5" />
        </svg>

        <Snowflake className="pointer-events-none absolute top-28 right-36 w-7 h-7 text-[#E5B896]/60" />
        <Snowflake className="pointer-events-none absolute top-[45%] right-20 w-6 h-6 text-[#E5B896]/55" />
        <Snowflake className="pointer-events-none absolute bottom-44 left-12 w-6 h-6 text-[#E5B896]/55" />

        <div className="relative z-10">
          <button
            type="button"
            onClick={() => scrollToPublicSection('home')}
            className="cursor-pointer block"
          >
            <BrandLogo variant="filled" />
          </button>
          <button
            type="button"
            onClick={() => scrollToPublicSection('home')}
            className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#4A5568] hover:text-[#E85D2A] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </button>
        </div>

        <div className="relative z-10 my-16 lg:my-0 max-w-md">
          <div className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/85 border border-[#EED8C5] text-[11px] font-semibold tracking-[0.07em] text-[#4A5568] uppercase mb-6">
            Winter Coordination Platform
          </div>
          <h1
            className="text-[#152033] font-extrabold tracking-[-0.03em] leading-[1.08] mb-5"
            style={{ fontSize: 'clamp(2.4rem, 4vw, 3.4rem)' }}
          >
            Be the Warmth Someone Needs.
          </h1>
          <p className="text-[16px] text-[#4A5568] leading-relaxed">
            Every donation, every delivery, and every helping hand makes a difference.
          </p>
        </div>

        <div className="relative z-10 text-xs text-[#6B7280]">
          Blanket Run · Real-time winter coordination
        </div>
      </div>

      {/* Right form card */}
      <div className="lg:col-span-6 flex items-center justify-center p-5 sm:p-10 bg-[#FCF2E8]">
        <div className="w-full max-w-[520px] bg-white rounded-2xl border border-[#EDE1D6] shadow-[0_14px_40px_-14px_rgba(21,32,51,0.12)] px-6 sm:px-9 py-8">
          <div className="flex justify-center mb-5">
            <BrandLogo variant="filled" />
          </div>

          {/* Sign In / Sign Up Tabs */}
          <div className="grid grid-cols-2 border-b border-[#EDE1D6] mb-5">
            <button
              type="button"
              onClick={() => setTab('signin')}
              className={`pb-3 text-[14px] font-semibold transition-colors relative cursor-pointer ${
                tab === 'signin' ? 'text-[#152033]' : 'text-[#6B7280] hover:text-[#152033]'
              }`}
            >
              Sign In
              {tab === 'signin' && (
                <span className="absolute bottom-[-1px] left-0 right-0 h-[2.5px] bg-[#E85D2A] rounded-full" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('signup')}
              className={`pb-3 text-[14px] font-semibold transition-colors relative cursor-pointer ${
                tab === 'signup' ? 'text-[#152033]' : 'text-[#6B7280] hover:text-[#152033]'
              }`}
            >
              Sign Up
              {tab === 'signup' && (
                <span className="absolute bottom-[-1px] left-0 right-0 h-[2.5px] bg-[#E85D2A] rounded-full" />
              )}
            </button>
          </div>

          {tab === 'signin' ? (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="text-center mb-4">
                <h2 className="text-[26px] font-extrabold text-[#152033] tracking-tight">Welcome Back</h2>
                <p className="text-[13.5px] text-[#4A5568] mt-1">
                  Enter your credentials to access your Blanket Run account.
                </p>
              </div>
              {authError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
                  {authError}
                </p>
              )}

              <div>
                <p className="text-[12.5px] font-semibold text-[#152033] mb-2">Sign In as a:</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {ROLE_OPTIONS.map((opt) => {
                    const active = role === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => selectRole(opt.id)}
                        className={`relative rounded-xl border p-3 text-center flex flex-col items-center gap-1 transition-all cursor-pointer ${
                          active
                            ? 'border-[#E85D2A] bg-[#FFF6F0] ring-1 ring-[#E85D2A]/30'
                            : 'border-[#E2DBD4] bg-white hover:border-[#D3C4B7]'
                        }`}
                      >
                        {active && (
                          <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-[#E85D2A] text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                          </span>
                        )}
                        <span className={active ? 'text-[#E85D2A]' : 'text-[#4A5568]'}>{opt.icon}</span>
                        <span className="text-[13px] font-bold text-[#152033]">{opt.label}</span>
                        <span className="text-[10.5px] text-[#6B7280] leading-tight">{opt.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2D9D1] text-[13.5px] text-[#152033] placeholder:text-[#9CA3AF] focus:border-[#E85D2A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold text-[#152033] mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-[#E2D9D1] text-[13.5px] text-[#152033] placeholder:text-[#9CA3AF] focus:border-[#E85D2A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#152033] cursor-pointer"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-[12.5px]">
                <label className="inline-flex items-center gap-2 text-[#4A5568] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-[#D5C9BF] accent-[#E85D2A]"
                  />
                  Remember Me
                </label>
                <button
                  type="button"
                  onClick={openForgotPassword}
                  className="font-semibold text-[#C94B1E] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] disabled:opacity-60 text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isSubmitting ? 'Signing in…' : 'Sign In to Dashboard'} <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-center text-[13px] text-[#4A5568] pt-1">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => setTab('signup')}
                  className="font-semibold text-[#E85D2A] hover:underline cursor-pointer"
                >
                  Sign Up
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleSignUp} className="space-y-3.5">
              <p className="text-center text-[13px] text-[#4A5568] mb-2">
                Join Blanket Run · Create an account to get started
              </p>
              {authError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
                  {authError}
                </p>
              )}

              <div>
                <p className="text-[12px] font-semibold text-[#152033] mb-2">Join as a:</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {ROLE_OPTIONS.map((opt) => {
                    const active = role === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => selectRole(opt.id)}
                        className={`relative rounded-xl border p-2.5 text-center flex flex-col items-center gap-1 transition-all cursor-pointer ${
                          active
                            ? 'border-[#E85D2A] bg-[#FFF6F0] ring-1 ring-[#E85D2A]/30'
                            : 'border-[#E2DBD4] bg-white hover:border-[#D3C4B7]'
                        }`}
                      >
                        {active && (
                          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#E85D2A] text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                          </span>
                        )}
                        <span className={active ? 'text-[#E85D2A]' : 'text-[#4A5568]'}>{opt.icon}</span>
                        <span className="text-[12.5px] font-bold text-[#152033]">{opt.label}</span>
                        <span className="text-[10px] text-[#6B7280] leading-tight">{opt.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {role === 'donor' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[12px] font-semibold text-[#152033] mb-1">Full Name</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px] focus:border-[#E85D2A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#152033] mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px] focus:border-[#E85D2A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#152033] mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px] focus:border-[#E85D2A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#152033] mb-1">Address</label>
                    <LocationAutocomplete
                      value={address}
                      onChange={(nextAddress) => {
                        setAddress(nextAddress);
                        setSignupCoordinates(undefined);
                      }}
                      onSelect={selectSignupLocation}
                      placeholder="Enter your address"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[13px] focus:border-[#E85D2A] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {role === 'volunteer' && (
                <div className="space-y-3">
                  <p className="text-[11.5px] font-bold text-[#152033]">Basic Details</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#152033] mb-1">Full Name</label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#152033] mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#152033] mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (555) 000-0000"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#152033] mb-1">Address</label>
                      <LocationAutocomplete
                        value={address}
                        onChange={(nextAddress) => {
                          setAddress(nextAddress);
                          setSignupCoordinates(undefined);
                        }}
                        onSelect={selectSignupLocation}
                        placeholder="Enter your address"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="text-[11.5px] font-semibold text-[#152033] mb-1.5">Availability Type</p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { id: 'occasional' as const, title: 'Occasional', desc: 'I volunteer whenever available.' },
                        { id: 'regular' as const, title: 'Regular', desc: 'I volunteer regularly.' },
                      ].map((opt) => {
                        const active = availabilityType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAvailabilityType(opt.id)}
                            className={`rounded-lg border p-2.5 text-left flex items-start gap-2 cursor-pointer transition-colors ${
                              active ? 'border-[#E85D2A] bg-[#FFF4EC]' : 'border-[#E2DBD4] bg-white'
                            }`}
                          >
                            <span
                              className={`mt-0.5 w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                active ? 'border-[#E85D2A]' : 'border-[#CBD5E1]'
                              }`}
                            >
                              {active && <span className="w-2 h-2 rounded-full bg-[#E85D2A]" />}
                            </span>
                            <span>
                              <span className="block text-[12px] font-bold text-[#152033]">{opt.title}</span>
                              <span className="block text-[10.5px] text-[#6B7280] leading-tight mt-0.5">{opt.desc}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <p className="text-[11.5px] font-semibold text-[#152033] mb-1.5">Preferred Availability</p>
                      <div className="flex flex-wrap gap-1.5">
                        {WEEKDAYS.map((d) => {
                          const active = availableDays.includes(d);
                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() => toggleDay(d)}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#E85D2A] text-white border-[#E85D2A]'
                                  : 'bg-white text-[#4A5568] border-[#E2D9D1] hover:border-[#E85D2A]'
                              }`}
                            >
                              {d}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => setCalendarOpen((c) => !c)}
                        className="mt-2 text-[11px] font-semibold text-[#E85D2A] hover:underline cursor-pointer"
                      >
                        {calendarOpen ? 'Hide December 2026 calendar' : 'Pick specific dates'}
                      </button>
                    </div>

                    {calendarOpen && (
                      <div className="rounded-lg border border-[#EDE1D6] bg-[#FFFBF7] p-2.5 w-full sm:w-[196px] shrink-0">
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#152033] mb-2">
                          <span>December 2026</span>
                          <span className="flex gap-1 text-[#6B7280]">
                            <ChevronLeft className="w-3 h-3" />
                            <ChevronRight className="w-3 h-3" />
                          </span>
                        </div>
                        <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] tabular-nums">
                          {DEC_2026_DAYS.map((day) => {
                            const active = availableDates.includes(day);
                            return (
                              <button
                                key={day}
                                type="button"
                                onClick={() => toggleDate(day)}
                                className={`h-5 w-5 mx-auto rounded-full flex items-center justify-center transition-colors cursor-pointer ${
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
                    )}
                  </div>
                </div>
              )}

              {role === 'need-help' && (
                <div className="space-y-3">
                  <p className="text-[11.5px] font-bold text-[#152033]">Basic Details</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#152033] mb-1">Full Name</label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#152033] mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#152033] mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (555) 000-0000"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#152033] mb-1">Location / City</label>
                      <LocationAutocomplete
                        value={city}
                        onChange={(nextCity) => {
                          setCity(nextCity);
                          setSignupCoordinates(undefined);
                        }}
                        onSelect={(place) => {
                          setCity(place.name);
                          selectSignupLocation(place);
                        }}
                        placeholder="Enter your location / city"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="text-[11.5px] font-semibold text-[#152033] mb-1.5">I am requesting help as:</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {[
                        {
                          id: 'Shelter / Organisation' as const,
                          title: 'Shelter / Organisation',
                          desc: 'We represent a shelter or organisation.',
                        },
                        {
                          id: 'Individual / Family' as const,
                          title: 'Individual',
                          desc: 'I need winter essentials for myself or my family.',
                        },
                      ].map((opt) => {
                        const active = needHelpSubType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setNeedHelpSubType(opt.id)}
                            className={`rounded-lg border p-2.5 text-left flex items-start gap-2 cursor-pointer transition-colors ${
                              active ? 'border-[#E85D2A] bg-[#FFF4EC]' : 'border-[#E2DBD4] bg-white'
                            }`}
                          >
                            <span
                              className={`mt-0.5 w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                active ? 'border-[#E85D2A]' : 'border-[#CBD5E1]'
                              }`}
                            >
                              {active && <span className="w-2 h-2 rounded-full bg-[#E85D2A]" />}
                            </span>
                            <span>
                              <span className="block text-[12px] font-bold text-[#152033]">{opt.title}</span>
                              <span className="block text-[10.5px] text-[#6B7280] leading-tight mt-0.5">{opt.desc}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <p className="text-[11.5px] font-bold text-[#152033]">Additional Details</p>
                    {needHelpSubType === 'Shelter / Organisation' && (
                      <div>
                        <label className="block text-[11.5px] font-semibold text-[#152033] mb-1">
                          Shelter / Organisation Name
                        </label>
                        <input
                          type="text"
                          value={orgName}
                          onChange={(e) => setOrgName(e.target.value)}
                          placeholder="Enter shelter or organisation name"
                          className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#152033] mb-1">Full Address</label>
                      <LocationAutocomplete
                        value={address}
                        onChange={(nextAddress) => {
                          setAddress(nextAddress);
                          setSignupCoordinates(undefined);
                        }}
                        onSelect={selectSignupLocation}
                        placeholder="Enter full address"
                        className="w-full px-3 py-2 rounded-lg border border-[#E2D9D1] text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Account Security */}
              <div className="pt-1">
                {role !== 'donor' && (
                  <p className="text-[11.5px] font-bold text-[#152033] mb-1.5">Account Security</p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#152033] mb-1">Password</label>
                    <div className="relative">
                      <input
                        type={showPw ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full px-3 py-2 pr-8 rounded-lg border border-[#E2D9D1] text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((s) => !s)}
                        aria-label="Toggle password visibility"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] cursor-pointer"
                      >
                        {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#152033] mb-1">Confirm Password</label>
                    <div className="relative">
                      <input
                        type={showConfirmPw ? 'text' : 'password'}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full px-3 py-2 pr-8 rounded-lg border border-[#E2D9D1] text-[12.5px] focus:border-[#E85D2A] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPw((s) => !s)}
                        aria-label="Toggle confirm password visibility"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] cursor-pointer"
                      >
                        {showConfirmPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-[#6B7280] mt-1">
                  Password must contain at least 8 characters.
                </p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] disabled:opacity-60 text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isSubmitting ? 'Creating account…' : submitLabel} <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-center text-[12.5px] text-[#4A5568]">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setTab('signin')}
                  className="font-semibold text-[#E85D2A] hover:underline cursor-pointer"
                >
                  Sign In
                </button>
              </p>
            </form>
          )}
        </div>
      </div>

      <Modal
        open={forgotOpen}
        onClose={closeForgotPassword}
        title={
          forgotStep === 1
            ? 'Reset Your Password'
            : forgotStep === 2
              ? 'Verify Your OTP'
              : 'Choose a New Password'
        }
        subtitle={`Step ${forgotStep} of 3 · ${
          forgotStep === 1
            ? 'Enter the email address on your account.'
            : forgotStep === 2
              ? `Enter the 6-digit code sent to ${forgotEmail}.`
              : 'Create a new password for your account.'
        }`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2" aria-label={`Step ${forgotStep} of 3`}>
            {[1, 2, 3].map((step) => (
              <span
                key={step}
                className={`h-1.5 flex-1 rounded-full ${step <= forgotStep ? 'bg-[#E85D2A]' : 'bg-[#F0E4D8]'}`}
              />
            ))}
          </div>

          {forgotError && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
              {forgotError}
            </p>
          )}

          {forgotStep === 1 && (
            <form onSubmit={handleRequestPasswordReset} className="space-y-4">
              <label htmlFor="reset-email" className="block text-[12.5px] font-semibold text-[#152033]">
                Email Address
              </label>
              <input
                id="reset-email"
                type="email"
                required
                autoComplete="email"
                value={forgotEmail}
                onChange={(e) => {
                  setForgotEmail(e.target.value);
                  setForgotError('');
                }}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2D9D1] text-sm focus:border-[#E85D2A] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isForgotBusy}
                className="w-full inline-flex items-center justify-center rounded-lg bg-[#E85D2A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#D14D1E] disabled:opacity-60 cursor-pointer"
              >
                {isForgotBusy ? 'Sending OTP…' : 'Send OTP'}
              </button>
            </form>
          )}

          {forgotStep === 2 && (
            <form onSubmit={handleVerifyResetOtp} className="space-y-4">
              <label htmlFor="reset-otp" className="block text-[12.5px] font-semibold text-[#152033]">
                6-digit OTP
              </label>
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={forgotOtp}
                onChange={(e) => {
                  setForgotOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setForgotError('');
                }}
                placeholder="000000"
                className="w-full rounded-lg border border-[#E2D9D1] px-3.5 py-3 text-center font-mono text-xl tracking-[0.45em] focus:border-[#E85D2A] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isForgotBusy}
                className="w-full rounded-lg bg-[#E85D2A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#D14D1E] disabled:opacity-60 cursor-pointer"
              >
                Verify OTP
              </button>
              <p className="text-center text-xs text-[#6B7280]">
                Didn&apos;t receive a code?{' '}
                <button
                  type="button"
                  disabled={isForgotBusy}
                  onClick={() => void handleResendResetOtp()}
                  className="font-semibold text-[#C94B1E] hover:underline disabled:opacity-60 cursor-pointer"
                >
                  {isForgotBusy ? 'Sending…' : 'Resend OTP'}
                </button>
              </p>
            </form>
          )}

          {forgotStep === 3 && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label htmlFor="reset-new-password" className="mb-1.5 block text-[12.5px] font-semibold text-[#152033]">
                  New Password
                </label>
                <input
                  id="reset-new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setForgotError('');
                  }}
                  placeholder="At least 8 characters"
                  className="w-full rounded-lg border border-[#E2D9D1] px-3.5 py-2.5 text-sm focus:border-[#E85D2A] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="reset-confirm-password" className="mb-1.5 block text-[12.5px] font-semibold text-[#152033]">
                  Confirm New Password
                </label>
                <input
                  id="reset-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={confirmNewPassword}
                  onChange={(e) => {
                    setConfirmNewPassword(e.target.value);
                    setForgotError('');
                  }}
                  placeholder="Re-enter your new password"
                  className="w-full rounded-lg border border-[#E2D9D1] px-3.5 py-2.5 text-sm focus:border-[#E85D2A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isForgotBusy}
                className="w-full rounded-lg bg-[#E85D2A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#D14D1E] disabled:opacity-60 cursor-pointer"
              >
                {isForgotBusy ? 'Resetting Password…' : 'Reset Password'}
              </button>
            </form>
          )}

          <button
            type="button"
            disabled={isForgotBusy}
            onClick={() => {
              closeForgotPassword();
              setTab('signin');
            }}
            className="w-full text-center text-xs font-semibold text-[#4A5568] hover:text-[#E85D2A] disabled:opacity-60 cursor-pointer"
          >
            Back to Login
          </button>
        </div>
      </Modal>
    </div>
  );
};
