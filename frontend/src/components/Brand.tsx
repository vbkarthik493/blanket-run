import React, { useState } from 'react';
import { Snowflake } from 'lucide-react';

export const BrandLogo: React.FC<{
  variant?: 'outline' | 'filled';
  className?: string;
}> = ({ variant = 'outline', className = '' }) => {
  const isFilled = variant === 'filled';
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="32"
        height="22"
        viewBox="0 0 36 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Speed lines */}
        <path
          d="M1 8H5M0 12H4M2 16H5"
          stroke={isFilled ? '#E85D2A' : '#152033'}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Truck cargo body */}
        <rect
          x="7"
          y="4"
          width="16"
          height="13"
          rx="2"
          fill={isFilled ? '#E85D2A' : '#FFF0E8'}
          stroke={isFilled ? '#E85D2A' : '#152033'}
          strokeWidth="1.8"
        />
        {/* Cab */}
        <path
          d="M23 8H28.5L32 12.5V17H23V8Z"
          fill={isFilled ? '#E85D2A' : '#FFFFFF'}
          stroke={isFilled ? '#E85D2A' : '#152033'}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Cab window */}
        <path
          d="M25 10H27.8L29.8 12.5H25V10Z"
          fill={isFilled ? '#FFFFFF' : '#E85D2A'}
        />
        {/* Blanket stripe on cargo */}
        <path
          d="M10.5 9.5H19.5M10.5 12.5H16.5"
          stroke={isFilled ? '#FFFFFF' : '#E85D2A'}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Wheels */}
        <circle cx="12.5" cy="18" r="2.75" fill="#FFFFFF" stroke={isFilled ? '#E85D2A' : '#152033'} strokeWidth="1.8" />
        <circle cx="27" cy="18" r="2.75" fill="#FFFFFF" stroke={isFilled ? '#E85D2A' : '#152033'} strokeWidth="1.8" />
      </svg>
      <span
        className="font-bold tracking-tight text-[#152033] text-[19px] leading-none"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        Blanket Run
      </span>
    </span>
  );
};

export const Avatar: React.FC<{
  src: string;
  alt: string;
  initials: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}> = ({ src, alt, initials, size = 'md', className = '' }) => {
  const [failed, setFailed] = useState(false);
  const dims =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'md'
      ? 'h-9 w-9 text-xs'
      : size === 'lg'
      ? 'h-16 w-16 text-lg'
      : 'h-20 w-20 text-xl';

  if (failed || !src) {
    return (
      <div
        className={`${dims} rounded-full bg-gradient-to-br from-[#FDE2CE] to-[#F6B892] text-[#152033] font-bold flex items-center justify-center shrink-0 border border-[#EED9C8] ${className}`}
        aria-label={alt}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${dims} rounded-full object-cover object-top shrink-0 border border-[#EDE1D6] bg-[#FFF0E8] ${className}`}
    />
  );
};

export const SafeImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}> = ({ src, alt, className = '', fallbackLabel }) => {
  const [failed, setFailed] = useState(false);
  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#FFEFE2] to-[#F6DFCC] text-[#9A5B3A] p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Snowflake className="w-7 h-7 opacity-60 mb-1.5" />
        {fallbackLabel && <span className="text-xs font-medium text-center">{fallbackLabel}</span>}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const StatusLabel: React.FC<{
  label: string;
  tone?: 'green' | 'amber' | 'blue' | 'red' | 'neutral';
}> = ({ label, tone = 'neutral' }) => {
  const styles: Record<string, string> = {
    green: 'bg-[#E8F7EE] text-[#176B3A] border-[#C9EBD7]',
    amber: 'bg-[#FEF3E2] text-[#9A5300] border-[#F8DFB7]',
    blue: 'bg-[#EBF3FE] text-[#1D56A6] border-[#CBE0FC]',
    red: 'bg-[#FDECEC] text-[#B42318] border-[#F9CACA]',
    neutral: 'bg-[#F4F0EC] text-[#4A5568] border-[#E5DDD5]',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap shrink-0 ${styles[tone]}`}
    >
      {label}
    </span>
  );
};

export function toneForStatus(status: string): 'green' | 'amber' | 'blue' | 'red' | 'neutral' {
  const s = status.toLowerCase();
  if (s.includes('critical')) return 'red';
  if (s.includes('closed')) return 'red';
  if (s.includes('delivered') || s.includes('open') || s.includes('ready') || s === 'available' || s.includes('active')) return 'green';
  if (s.includes('high') || s.includes('claimed') || s.includes('picked up') || s.includes('closing') || s.includes('scheduled') || s.includes('moderate') || s.includes('urgent')) return 'amber';
  if (s.includes('transit') || s.includes('partial') || s.includes('normal')) return 'blue';
  return 'neutral';
}

export const WinterAtmosphere: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="relative min-h-[calc(100vh-69px)] bg-[#FFF7F0] overflow-x-clip">
    {/* Soft decorative warm arcs & subtle snowflakes */}
    <svg
      className="pointer-events-none select-none fixed inset-0 w-full h-full opacity-55 -z-0"
      aria-hidden="true"
      preserveAspectRatio="none"
      viewBox="0 0 1440 900"
    >
      <circle cx="1420" cy="140" r="240" fill="none" stroke="#F4DFCC" strokeWidth="48" />
      <circle cx="20" cy="780" r="210" fill="none" stroke="#F5E3D2" strokeWidth="42" />
      <path d="M-40 310 Q 180 260 360 380" fill="none" stroke="#F2DCC7" strokeWidth="1.5" />
      <path d="M1120 740 Q 1280 650 1480 710" fill="none" stroke="#F2DCC7" strokeWidth="1.5" />
    </svg>
    <div className="relative z-10">{children}</div>
  </div>
);
