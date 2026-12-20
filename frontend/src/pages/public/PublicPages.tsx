import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Lock,
  Snowflake,
  Home,
  Truck,
  MapPin,
  Clock,
  Package,
  Building2,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../data/seedData';
import { BrandLogo, SafeImage, StatusLabel } from '../../components/Brand';
import { RoutePreviewMap } from '../../components/StylizedMap';
import { Modal } from '../../components/Modal';

export const PublicHomePage: React.FC = () => {
  const { scrollToPublicSection, openAuth, pickups } = useApp();
  return (
    <section
      id="home"
      className="relative w-full min-h-[calc(100vh-68px)] bg-[#FFF3E8] overflow-hidden flex items-center scroll-mt-[68px]"
    >
      {/* Right editorial hero photo with smooth warm cream left fade */}
      <div className="absolute inset-0">
        <SafeImage
          src={ASSETS.heroBanner}
          alt="Volunteers sorting donated plaid blankets and winter coats beside cargo vans"
          className="w-full h-full object-cover object-center lg:object-[72%_45%]"
          fallbackLabel="Volunteers coordinating winter blankets"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #FFF5EC 0%, rgba(255,245,236,0.96) 36%, rgba(255,245,236,0.68) 54%, rgba(255,245,236,0.06) 76%, rgba(255,245,236,0) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 max-w-[1360px] w-full mx-auto px-5 sm:px-8 py-16 lg:py-24">
        <div className="max-w-[540px]">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDFB]/90 border border-[#EED8C5] text-[11px] font-semibold tracking-[0.06em] text-[#3B485E] uppercase mb-7 shadow-sm">
            <Snowflake className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Winter Coordination Platform · Real-Time Dispatch</span>
          </div>

          <h1
            className="text-[#152033] font-extrabold tracking-[-0.03em] leading-[1.08] mb-6"
            style={{ fontSize: 'clamp(2.4rem, 4.4vw, 3.65rem)', textWrap: 'balance' }}
          >
            Turning Donated Warmth Into Timely Deliveries
          </h1>

          <p className="text-[16.5px] leading-[1.65] text-[#2D3748] max-w-[490px] mb-7">
            Help turn piles of donated blankets and jackets into useful deliveries. View live
            collection points, see what nearby shelters urgently need, and claim route pickups in
            real time with zero duplicate claims.
          </p>

          <p className="text-[13px] font-medium text-[#4A5568] mb-8 tabular-nums">
            Powered by real-time volunteer coordination · {pickups.length + 6} open routes right now
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => openAuth('signup', 'volunteer')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer whitespace-nowrap"
            >
              Get Started <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToPublicSection('collection-points')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white/95 hover:bg-white border border-[#E7D3C2] text-[#152033] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Explore How It Works
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

const StepItem: React.FC<{ num: string; title: string; body: string; last?: boolean }> = ({
  num,
  title,
  body,
  last,
}) => (
  <div className="relative flex gap-4">
    {!last && (
      <span
        className="absolute left-[15px] top-9 bottom-[-12px] w-[1.5px] bg-[#ECC6AE]"
        aria-hidden="true"
      />
    )}
    <div className="w-8 h-8 rounded-full bg-[#E85D2A] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums shadow-sm">
      {num}
    </div>
    <div className="pb-6">
      <h3 className="text-[16px] font-bold text-[#152033] leading-snug">{title}</h3>
      <p className="text-[14px] text-[#4A5568] leading-relaxed mt-1">{body}</p>
    </div>
  </div>
);

export const PublicCollectionPointsPage: React.FC = () => {
  const { openAuth } = useApp();
  return (
    <section
      id="collection-points"
      className="relative bg-[#FFFBF7] border-t border-[#F2E4D8] scroll-mt-[68px]"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left copy */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#EED8C5] text-[11px] font-semibold tracking-[0.06em] text-[#B8562E] uppercase mb-5">
              <Snowflake className="w-3.5 h-3.5 text-[#E85D2A]" />
              <span>Collection Points</span>
            </div>

            <h1
              className="text-[#152033] font-extrabold tracking-[-0.025em] leading-[1.12] mb-5"
              style={{ fontSize: 'clamp(2.1rem, 3.6vw, 3rem)', textWrap: 'balance' }}
            >
              What is a Collection Point &amp; How It Works
            </h1>

            <p className="text-[15.5px] text-[#4A5568] leading-[1.65] mb-8 max-w-xl">
              Collection points are verified neighborhood hubs—community centers, churches, cafes,
              and libraries—where anyone can drop off winter gear. Hosts bundle donations on-site,
              and volunteer drivers pick them up for direct dispatch.
            </p>

            <div className="mb-8">
              <StepItem
                num="01"
                title="Donors drop off winter gear"
                body="Bring clean blankets, coats, and sleeping bags to any official local hub in your area."
              />
              <StepItem
                num="02"
                title="Hosts sort & bundle items"
                body="Site coordinators organize, count, and log items so real-time needs stay up to date."
              />
              <StepItem
                num="03"
                title="Volunteers dispatch to shelters"
                body="Registered drivers pick up prepared bundles and deliver directly to shelters."
                last
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 mb-4">
              <button
                type="button"
                onClick={() => openAuth('signin', 'donor')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#152033] hover:bg-[#1E2E47] text-white text-[13.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Sign In to View All Collection Points <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openAuth('signup', 'donor')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white hover:bg-[#FFF5EC] border border-[#DFD2C7] text-[#152033] text-[13.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Register Your Location as a Hub
              </button>
            </div>
            <p className="text-[12.5px] text-[#6B7280]">
              Sign in as a volunteer, donor, or shelter coordinator to view the live dispatch network.
            </p>
          </div>

          {/* Right visual preview */}
          <div className="lg:col-span-6 relative pb-10 lg:pb-6">
            <div className="br-card p-4 sm:p-5 relative">
              <p className="text-[14px] font-semibold text-[#152033] mb-3">
                What a Collection Point Looks Like
              </p>
              <div className="rounded-xl overflow-hidden border border-[#EDE1D6] aspect-[4/3]">
                <SafeImage
                  src={ASSETS.collectionHub}
                  alt="Volunteers sorting blankets inside a bright neighborhood collection hub"
                  className="w-full h-full object-cover"
                  fallbackLabel="Neighborhood Donation Hub"
                />
              </div>

              {/* Floating Hub Card */}
              <div className="sm:absolute sm:-top-5 sm:-right-4 mt-4 sm:mt-0 w-full sm:w-[300px] bg-white rounded-xl border border-[#EDE1D6] shadow-xl p-4">
                <p className="text-[13.5px] font-bold text-[#152033]">
                  Central Community Center · Hub #04
                </p>
                <div className="flex items-center justify-between gap-2 mt-2">
                  <StatusLabel label="Open & Accepting" tone="green" />
                  <span className="text-[11px] text-[#6B7280] tabular-nums">8:00 AM – 6:00 PM</span>
                </div>
                <p className="text-[11.5px] font-semibold text-[#152033] mt-3">
                  Items urgently needed:
                </p>
                <p className="text-[12px] text-[#4A5568]">
                  Heavy blankets, Sleeping bags, Thermal jackets
                </p>
                <div className="mt-3 px-2.5 py-1.5 rounded-md bg-[#FFF2E8] text-[11px] font-semibold text-[#9A421D] tabular-nums">
                  340 Blankets Collected · 26 Drivers Dispatched
                </div>
              </div>

              {/* Floating Mini Map Card */}
              <div className="sm:absolute sm:-bottom-8 sm:-right-4 mt-4 sm:mt-0 w-full sm:w-[270px] bg-white rounded-xl border border-[#EDE1D6] shadow-xl p-3.5">
                <div className="rounded-lg overflow-hidden h-24 border border-[#E5DDD5] bg-[#ECE7DC] relative mb-2.5">
                  <svg viewBox="0 0 240 100" className="w-full h-full" aria-hidden="true">
                    <rect width="240" height="100" fill="#ECE7DC" />
                    <path d="M0 70 Q 80 40 160 65 T 240 50 L 240 100 L 0 100 Z" fill="#D5E3CA" />
                    <path d="M40 0 L 90 100 M160 0 L 140 100 M0 40 L 240 55" stroke="#FFFFFF" strokeWidth="4" />
                    <path d="M0 20 L 240 75" stroke="#F6D5A1" strokeWidth="6" />
                    <circle cx="120" cy="46" r="9" fill="#152033" />
                    <circle cx="120" cy="45" r="3" fill="#FFF7F0" />
                  </svg>
                </div>
                <p className="text-[13.5px] font-bold text-[#152033]">28 Active Hubs Nearby</p>
                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFF0E8] text-[11px] font-medium text-[#9A421D]">
                  <Lock className="w-3 h-3" />
                  <span>Sign in to unlock full map &amp; directions</span>
                </div>
                <p className="text-[11px] text-[#6B7280] mt-1.5">
                  Map preview of neighborhood collection points
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const PublicShelterNeedsPage: React.FC = () => {
  const { openAuth } = useApp();
  const previews = [
    {
      name: 'Hope Harbor Emergency Shelter',
      item: '45 Heavy Winter Blankets',
      done: 18,
      total: 45,
      updated: 'Last updated 20m ago',
      badge: 'Critical Need',
      tone: 'red' as const,
    },
    {
      name: 'Downtown Winter Outreach Hub',
      item: '30 Adult Sleeping Bags',
      done: 12,
      total: 30,
      updated: 'Last updated 1h ago',
      badge: 'Urgent',
      tone: 'amber' as const,
    },
    {
      name: 'Westside Family Shelter',
      item: "25 Children's Winter Coats",
      done: 15,
      total: 25,
      updated: 'Last updated 2h ago',
      badge: 'Moderate',
      tone: 'amber' as const,
    },
  ];

  return (
    <section
      id="shelter-needs"
      className="relative bg-[#FFF7F0] border-t border-[#F2E4D8] scroll-mt-[68px]"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#EED8C5] text-[11px] font-semibold tracking-[0.06em] text-[#B8562E] uppercase mb-5">
              <Home className="w-3.5 h-3.5 text-[#E85D2A]" />
              <span>Shelter Needs</span>
            </div>

            <h1
              className="text-[#152033] font-extrabold tracking-[-0.025em] leading-[1.12] mb-5"
              style={{ fontSize: 'clamp(2.1rem, 3.6vw, 3rem)', textWrap: 'balance' }}
            >
              Real-Time Shelter Needs: Deliveries Where They Matter Most
            </h1>

            <p className="text-[15.5px] text-[#4A5568] leading-[1.65] mb-8 max-w-xl">
              Local emergency shelters update their urgent winter inventory daily. See what
              shelters need right now, claim specific items from local collection hubs, and help us
              fill shortage gaps.
            </p>

            <div className="mb-8">
              <StepItem
                num="01"
                title="Shelters post exact needs"
                body="Shelters post requested items, such as heavy blankets, sleeping bags, and winter coats, with specific quantities."
              />
              <StepItem
                num="02"
                title="Real-time urgency tracking"
                body="Needs are prioritized (Critical, Urgent, Standard) to ensure shelters facing extreme weather shortages get help first."
              />
              <StepItem
                num="03"
                title="Claimed & delivered without waste"
                body="Volunteer drivers claim specific requests from nearby hubs, eliminating double deliveries and wasted trips."
                last
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 mb-4">
              <button
                type="button"
                onClick={() => openAuth('signin', 'volunteer')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#152033] hover:bg-[#1E2E47] text-white text-[13.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Sign In to View All Shelter Needs <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openAuth('signup', 'need-help')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white hover:bg-[#FFF5EC] border border-[#DFD2C7] text-[#152033] text-[13.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Are You a Shelter? Register Here
              </button>
            </div>
            <p className="text-[12.5px] text-[#6B7280]">
              Sign in as a volunteer, donor, or shelter coordinator to view real-time inventory and
              delivery routes.
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="br-card p-5 sm:p-6">
              <p className="text-[14px] font-bold text-[#152033] mb-3">
                Real-Time Shelter Needs (Preview)
              </p>
              <p className="text-[12.5px] font-semibold text-[#4A5568] mb-3">
                Active Shelter Requests
              </p>
              <div className="space-y-3">
                {previews.map((p) => {
                  const pct = Math.round((p.done / p.total) * 100);
                  return (
                    <div key={p.name} className="rounded-xl border border-[#EDE1D6] p-4 bg-[#FFFDFB]">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-[14.5px] font-bold text-[#152033]">{p.name}</h3>
                          <p className="text-[12.5px] text-[#4A5568] mt-0.5">{p.item}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <StatusLabel label={p.badge} tone={p.tone} />
                          <span className="text-[11.5px] text-[#6B7280] tabular-nums">
                            {p.done}/{p.total} fulfilled
                          </span>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-[#F2E4D9] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#E85D2A]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11.5px] font-semibold text-[#4A5568] tabular-nums w-8 text-right">
                          {pct}%
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6B7280] mt-2">{p.updated}</p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-col sm:flex-row items-stretch gap-3">
                <div className="sm:w-36 h-24 rounded-xl overflow-hidden border border-[#EDE1D6] shrink-0">
                  <SafeImage
                    src={ASSETS.heroBanner}
                    alt="Volunteers handing winter coats and blankets"
                    className="w-full h-full object-cover object-right"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => openAuth('signin', 'volunteer')}
                  className="flex-1 rounded-xl bg-[#FFF3E8] hover:bg-[#FFE8D4] border border-[#F0D6C0] px-4 py-3 text-left text-[13px] font-semibold text-[#8E3F1C] transition-colors cursor-pointer"
                >
                  Sign in to view all shelters, exact addresses &amp; claim requests →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const PublicActiveRoutesPage: React.FC = () => {
  const { openAuth, pickups } = useApp();
  return (
    <section
      id="active-routes"
      className="relative bg-[#FFFBF7] border-t border-[#F2E4D8] scroll-mt-[68px]"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#EED8C5] text-[11px] font-semibold tracking-[0.06em] text-[#B8562E] uppercase mb-5">
              <Truck className="w-3.5 h-3.5 text-[#E85D2A]" />
              <span>Active Routes</span>
            </div>

            <h1
              className="text-[#152033] font-extrabold tracking-[-0.025em] leading-[1.12] mb-5"
              style={{ fontSize: 'clamp(2.1rem, 3.6vw, 3rem)', textWrap: 'balance' }}
            >
              Real-Time Dispatch: Claim an Active Delivery Route
            </h1>

            <p className="text-[15.5px] text-[#4A5568] leading-[1.65] mb-8 max-w-xl">
              Volunteer drivers connect collection hubs to shelters in need. Browse pre-coordinated
              dispatch routes, claim a pickup near you, and deliver warmth directly to those who
              need it most.
            </p>

            <div className="mb-8">
              <StepItem
                num="01"
                title="Browse & claim open routes"
                body="View available dispatch routes showing estimated travel time, total distance, and item counts ready for pickup."
              />
              <StepItem
                num="02"
                title="Load pre-bundled items at the hub"
                body="Arrive at the designated neighborhood collection point where hosts have blankets and jackets already bundled and logged."
              />
              <StepItem
                num="03"
                title="Deliver to shelter & complete"
                body="Drop off directly to the receiving shelter, check in with staff, and mark the route as fulfilled in real time."
                last
              />
            </div>

            <button
              type="button"
              onClick={() => openAuth('signin', 'volunteer')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#152033] hover:bg-[#1E2E47] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
            >
              Sign In to Claim a Route <ArrowRight className="w-4 h-4" />
            </button>
            <p className="text-[12.5px] text-[#6B7280] mt-3">
              Sign in as a volunteer driver to view live GPS routes, pickup times, and shelter
              drop-off hours.
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="br-card p-5 sm:p-6">
              <p className="text-[14px] font-bold text-[#152033] mb-3">Live Dispatch Preview</p>
              <p className="text-[12.5px] font-semibold text-[#4A5568] mb-3 tabular-nums">
                Active Dispatches ({pickups.length + 6} Open Routes Today)
              </p>

              <div className="rounded-xl border border-[#EDE1D6] p-4 mb-3 bg-[#FFFDFB]">
                <h3 className="text-[14px] font-bold text-[#152033]">
                  Route #08 · Northside Hub → Hope Harbor Shelter
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#4A5568] mt-1.5 tabular-nums">
                  <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> 4.2 miles</span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> ~15 mins</span>
                  <span className="inline-flex items-center gap-1"><Package className="w-3.5 h-3.5" /> 25 Heavy Blankets, 10 Coats</span>
                </div>
                <div className="mt-2.5 mb-3">
                  <StatusLabel label="READY FOR PICKUP" tone="green" />
                </div>
                <RoutePreviewMap fromLabel="Collection Hub" toLabel="Shelter" compact heightClass="h-36" />
              </div>

              <div className="rounded-xl border border-[#EDE1D6] p-4 mb-4 bg-[#FFFDFB]">
                <h3 className="text-[14px] font-bold text-[#152033]">
                  Route #11 · East End Library → Downtown Winter Shelter
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#4A5568] mt-1.5 tabular-nums">
                  <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> 6.8 miles</span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> ~22 mins</span>
                  <span className="inline-flex items-center gap-1"><Package className="w-3.5 h-3.5" /> 30 Sleeping Bags, 15 Jackets</span>
                </div>
                <div className="mt-2.5">
                  <StatusLabel label="READY FOR PICKUP" tone="green" />
                </div>
              </div>

              <div className="rounded-xl bg-[#FFF6EE] border border-[#F0DCC9] p-4 flex flex-col sm:flex-row items-center gap-4">
                <div className="w-full sm:w-32 h-24 rounded-lg overflow-hidden border border-[#EDE1D6] shrink-0">
                  <SafeImage
                    src={ASSETS.collectionHub}
                    alt="Volunteers preparing blanket bundles for pickup"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1">
                  <p className="text-[14px] font-bold text-[#152033] leading-snug inline-flex items-start gap-1.5">
                    <Lock className="w-4 h-4 text-[#9A421D] shrink-0 mt-0.5" />
                    <span>Sign in to claim routes &amp; unlock live GPS navigation</span>
                  </p>
                  <p className="text-[12px] text-[#176B3A] font-medium mt-1 tabular-nums">
                    {pickups.length + 6} Open Routes Today · Join as Driver
                  </p>
                  <button
                    type="button"
                    onClick={() => openAuth('signin', 'volunteer')}
                    className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#FFE3CE] hover:bg-[#FFD4B5] border border-[#F0BFA0] text-[#7D3212] text-[12.5px] font-semibold transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" /> Sign In to Claim Route
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const PublicAboutPage: React.FC = () => {
  const { scrollToPublicSection, openAuth, pushToast } = useApp();
  const [reportOpen, setReportOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) {
      pushToast('Please enter a valid email address.', 'warning');
      return;
    }
    pushToast('Subscribed to Blanket Run winter updates.');
    setNewsletterEmail('');
  };

  return (
    <section
      id="about"
      className="relative bg-[#FFF7F0] border-t border-[#F2E4D8] scroll-mt-[68px]"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#EED8C5] text-[11px] font-semibold tracking-[0.06em] text-[#6B5A4E] uppercase mb-5">
              <span>About Blanket Run</span>
            </div>

            <h1
              className="text-[#152033] font-extrabold tracking-[-0.025em] leading-[1.12] mb-5"
              style={{ fontSize: 'clamp(2.1rem, 3.6vw, 3rem)', textWrap: 'balance' }}
            >
              Driven by Community, Delivering Warmth
            </h1>

            <p className="text-[15.5px] text-[#4A5568] leading-[1.65] mb-8 max-w-xl">
              Blanket Run is a volunteer-led coordination platform founded to bridge the gap between
              neighbors who want to help and emergency shelters facing winter shortages. We connect
              donors, local drop-off hubs, and volunteer drivers through real-time logistics so no
              warm blanket goes unused.
            </p>

            <div className="mb-8">
              <StepItem
                num="01"
                title="100% Community-Powered"
                body="We rely entirely on everyday neighbors who volunteer as collection point hosts, donors, and drivers. No corporate overhead—just people helping people."
              />
              <StepItem
                num="02"
                title="Zero-Waste Real-Time Logistics"
                body="Our platform ensures every donated blanket, coat, and sleeping bag goes straight to shelters with active shortages, eliminating duplicate deliveries."
              />
              <StepItem
                num="03"
                title="Transparent & Direct Impact"
                body="Every route claimed and delivery made is tracked live, verifying that donations reach the front lines of winter emergency care within hours."
                last
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 mb-4">
              <button
                type="button"
                onClick={() => openAuth('signup', 'volunteer')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#152033] hover:bg-[#1E2E47] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
              >
                Sign In to Get Involved <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white hover:bg-[#FFF5EC] border border-[#DFD2C7] text-[#152033] text-[13.5px] font-semibold transition-colors cursor-pointer"
              >
                Our Annual Impact Report
              </button>
            </div>
            <p className="text-[12.5px] text-[#6B7280]">
              Join as a volunteer driver, collection point host, or donor. Together, we keep our
              community warm.
            </p>
          </div>

          <div className="lg:col-span-6 relative pb-12 lg:pb-8">
            <div className="br-card p-4 sm:p-5 relative">
              <p className="text-[14px] font-semibold text-[#152033] mb-3">
                Who We Are &amp; Our Impact
              </p>
              <div className="rounded-xl overflow-hidden border border-[#EDE1D6] aspect-[4/3]">
                <SafeImage
                  src={ASSETS.aboutGroup}
                  alt="Diverse group of community volunteers smiling in front of a loaded cargo van"
                  className="w-full h-full object-cover"
                  fallbackLabel="Blanket Run Volunteers"
                />
              </div>

              {/* Floating impact card */}
              <div className="sm:absolute sm:-top-5 sm:-right-4 mt-4 sm:mt-0 w-full sm:w-[270px] bg-white rounded-xl border border-[#EDE1D6] shadow-xl p-4">
                <p className="text-[14px] font-bold text-[#152033] mb-3">Our Winter Impact</p>
                <ul className="space-y-2.5 text-[12.5px] text-[#2D3748]">
                  <li className="flex items-center gap-2.5">
                    <Package className="w-4 h-4 text-[#E85D2A] shrink-0" />
                    <span className="font-medium">Warm Blankets Delivered</span>
                    <span className="ml-auto font-bold tabular-nums">4,280</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-[#E85D2A] shrink-0" />
                    <span className="font-medium">Verified Neighborhood Hubs</span>
                    <span className="ml-auto font-bold tabular-nums">28</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Building2 className="w-4 h-4 text-[#E85D2A] shrink-0" />
                    <span className="font-medium">Emergency Shelters Supported</span>
                    <span className="ml-auto font-bold tabular-nums">16</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-[#E85D2A] shrink-0" />
                    <span className="font-medium">Active Volunteer Drivers</span>
                    <span className="ml-auto font-bold tabular-nums">142</span>
                  </li>
                </ul>
              </div>

              {/* Floating testimonial card */}
              <div className="sm:absolute sm:-bottom-8 sm:-left-6 mt-4 sm:mt-0 w-full sm:w-[390px] bg-white rounded-xl border border-[#EDE1D6] shadow-xl p-4 flex items-center gap-3.5">
                <div className="w-20 h-16 rounded-lg overflow-hidden border border-[#EDE1D6] shrink-0">
                  <SafeImage
                    src={ASSETS.heroBanner}
                    alt="Volunteers sharing warm blankets"
                    className="w-full h-full object-cover object-right"
                  />
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#2D3748] font-medium">
                  &ldquo;Blanket Run turned our surplus donations into immediate warmth on the
                  coldest nights of the year.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-[#FFF9F4] border-t border-[#EFE3D8] mt-8">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <BrandLogo variant="outline" />
            <p className="text-[13px] text-[#4A5568] mt-3 leading-relaxed max-w-xs">
              Delivering warmth to emergency shelters through community-powered logistics.
            </p>
          </div>
          <div>
            <h4 className="text-[13.5px] font-bold text-[#152033] mb-3">Quick Links</h4>
            <ul className="space-y-2 text-[13px] text-[#4A5568]">
              <li><button type="button" onClick={() => scrollToPublicSection('collection-points')} className="hover:text-[#E85D2A] cursor-pointer">Collection Points</button></li>
              <li><button type="button" onClick={() => scrollToPublicSection('shelter-needs')} className="hover:text-[#E85D2A] cursor-pointer">Shelter Needs</button></li>
              <li><button type="button" onClick={() => scrollToPublicSection('active-routes')} className="hover:text-[#E85D2A] cursor-pointer">Active Routes</button></li>
              <li><button type="button" onClick={() => setReportOpen(true)} className="hover:text-[#E85D2A] cursor-pointer">Impact Reports</button></li>
            </ul>
          </div>
          <div>
            <h4 className="text-[13.5px] font-bold text-[#152033] mb-3">Get Involved</h4>
            <ul className="space-y-2 text-[13px] text-[#4A5568]">
              <li><button type="button" onClick={() => openAuth('signup', 'volunteer')} className="hover:text-[#E85D2A] cursor-pointer">Volunteer</button></li>
              <li><button type="button" onClick={() => openAuth('signup', 'donor')} className="hover:text-[#E85D2A] cursor-pointer">Host a Drop-Off Hub</button></li>
              <li><button type="button" onClick={() => openAuth('signup', 'donor')} className="hover:text-[#E85D2A] cursor-pointer">Donate Blankets</button></li>
              <li><button type="button" onClick={() => openAuth('signup', 'need-help')} className="hover:text-[#E85D2A] cursor-pointer">Shelter Partners</button></li>
            </ul>
          </div>
          <div>
            <h4 className="text-[13.5px] font-bold text-[#152033] mb-1.5">Stay Connected</h4>
            <p className="text-[12.5px] text-[#4A5568] mb-3">Sign up for winter updates</p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email"
                className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#E2D6CB] bg-white text-[13px] text-[#152033] placeholder:text-[#9CA3AF]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#E85D2A] hover:bg-[#D14D1E] text-white text-[13px] font-semibold whitespace-nowrap cursor-pointer"
              >
                Sign Up
              </button>
            </form>
          </div>
        </div>
      </footer>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="2026 Winter Impact Report"
        subtitle="Community-verified blanket & coat coordination summary."
      >
        <div className="grid grid-cols-2 gap-3 mb-5">
          {[
            { label: 'Warm Blankets Delivered', value: '4,280' },
            { label: 'Winter Jackets Distributed', value: '1,960' },
            { label: 'Average Dispatch Time', value: '3.4 hrs' },
            { label: 'Duplicate Claims Prevented', value: '100%' },
          ].map((item) => (
            <div key={item.label} className="rounded-xl bg-[#FFF7F0] border border-[#EDE1D6] p-4">
              <p className="text-2xl font-extrabold text-[#152033] tabular-nums">{item.value}</p>
              <p className="text-xs text-[#6B7280] mt-1">{item.label}</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-[#4A5568] leading-relaxed mb-5">
          Across 28 verified neighborhood drop-off hubs and 16 emergency shelters, 142 volunteer
          drivers coordinated direct deliveries without duplicate pickups or wasted trips.
        </p>
        <button
          type="button"
          onClick={() => setReportOpen(false)}
          className="w-full py-2.5 rounded-lg bg-[#152033] text-white text-sm font-semibold cursor-pointer"
        >
          Close Report
        </button>
      </Modal>
    </section>
  );
};

export const PublicLandingScrollPage: React.FC = () => {
  const { setActivePublicSection } = useApp();

  useEffect(() => {
    const ids: Array<'home' | 'collection-points' | 'shelter-needs' | 'active-routes' | 'about'> = [
      'home',
      'collection-points',
      'shelter-needs',
      'active-routes',
      'about',
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) {
          const id = visible[0].target.id as (typeof ids)[number];
          setActivePublicSection(id);
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.25, 0.5] }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [setActivePublicSection]);

  return (
    <div className="w-full">
      <PublicHomePage />
      <PublicCollectionPointsPage />
      <PublicShelterNeedsPage />
      <PublicActiveRoutesPage />
      <PublicAboutPage />
    </div>
  );
};
